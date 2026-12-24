'use client'

import { useEffect, useState, useRef, useContext, useMemo } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import TeamSwitcher from '@/app/(protected)/_components/TeamSwitcher'
import PageHeader, { type PageMenuItem } from '@/app/(protected)/_components/ui/PageHeader'
import SeasonFallbackNotice from '@/app/(protected)/_components/ui/SeasonFallbackNotice'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import { ChevronDown, Copy, Download, SlidersHorizontal } from 'lucide-react'
import { BadgesCard, SummaryKpis } from './_AnalysisSections'
import { YearlyBattingTable, YearlyPitchingTable, YearlyTeamRecord, buildYearly, type YearlyGame, type YearlyPitching } from './_YearlyTables'
import { useTeams } from '@/app/(protected)/_components/TeamSelect'
import { safeLoad } from '@/lib/safe-write'
import { STATS_SEASON_KEY, autoSeason, currentYearJst, loadDefaultSeason, seasonOptions } from '@/lib/season'
import { MonthlyHittingCard, StadiumHrCard } from './_HittingInsights'
import DeepDive from './_DeepDive'
import PitchingInsights, { type PitchingAnalysis } from './_PitchingInsights'
import { toOutings } from '@/lib/pitching-insights'
import { ALL_TEAMS, TEAM_COOKIE, filterByTeam, resolveTeamFilter } from '@/lib/team-filter'
import { calcBattingStats, calcPitchingStats, fmtAvg, fmtDec, fmtERA, formatIP } from '@/lib/stats'
import { RESULT_TYPE_LABELS, DIRECTION_LABELS, FIELDING_POSITIONS } from '@/lib/supabase/types'
import type { AtBat, BattingStats, Direction, Game, ResultType, PitchingStat } from '@/lib/supabase/types'
// フェーズ4: 打球方向・スプレーチャートはタブを開いたときに読み込む（最初の表示を軽くする）
const ChartLoading = () => <div className="py-12 text-center text-sm text-sub2">読み込み中...</div>
const DirectionChart = dynamic(() => import('@/app/(protected)/_components/DirectionChart'), { loading: ChartLoading })
const SprayChart = dynamic(() => import('@/app/(protected)/_components/SprayChart'), { loading: ChartLoading })
import { ThemeContext } from '@/app/(protected)/_components/ThemeProvider'
import StatTooltip from '@/app/(protected)/_components/StatTooltip'

// PERF-9: recharts を使うのは「分析」タブだけなので遅延ロードする。
// 既定表示のシーズン累計タブでは約104kB(gzip)のダウンロードが不要になる。
const AnalyticsTab = dynamic(() => import('./_AnalyticsTab'), {
  ssr: false,
  loading: () => (
    <div className="space-y-4 min-h-[520px]">
      {[1, 2].map(i => (
        <div key={i} className="bg-lv1 rounded-xl border border-s2 p-5 animate-pulse">
          <div className="h-4 w-32 bg-lv2 rounded mb-4" />
          <div className="h-48 bg-lv2 rounded" />
        </div>
      ))}
    </div>
  ),
})

interface GameWithAtBats extends Game {
  at_bats: AtBat[]
}

// U-6a: 打撃・投手・打席ログ・分析・深掘り。打撃と分析は中で表示を切り替える
type Tab = 'batting' | 'pitching' | 'log' | 'analytics' | 'deep'
type BattingView = 'season' | 'per-game' | 'yearly'
type PitchingView = 'season' | 'per-game' | 'yearly'
// U-6c: 分析は「全体サマリー／打撃分析／投手分析」。打撃分析の中は「内訳／推移／条件別／打球」
type AnalyticsView = 'summary' | 'batting' | 'pitching'
type BattingAnalysis = 'breakdown' | 'trend' | 'conditions' | 'hits'
// 以前のタブ名（sessionStorage に残っている値）を新しい場所へ移す
const LEGACY_TAB: Record<string, { tab: Tab; batting?: BattingView; analytics?: AnalyticsView; ba?: BattingAnalysis }> = {
  'season':     { tab: 'batting', batting: 'season' },
  'per-game':   { tab: 'batting', batting: 'per-game' },
  'log':        { tab: 'log' },
  'pitching':   { tab: 'pitching' },
  'direction':  { tab: 'analytics', analytics: 'batting', ba: 'hits' },
  'direction2': { tab: 'analytics', analytics: 'batting', ba: 'hits' },
  'analytics':  { tab: 'analytics', analytics: 'summary' },
}

function formatDate(dateStr: string) {
  const [, m, d] = dateStr.split('-')
  return `${parseInt(m)}/${parseInt(d)}`
}

function avgColor(avg: number | null): string {
  if (avg === null) return 'text-accent'
  if (avg >= 0.300) return 'text-pos-t'
  if (avg >= 0.250) return 'text-neu-t'
  return 'text-neg-t'
}

function opsColor(ops: number | null): string {
  if (ops === null) return 'text-accent'
  if (ops >= 0.800) return 'text-pos-t'
  if (ops >= 0.700) return 'text-neu-t'
  return 'text-neg-t'
}

function ResultBadge({ result }: { result: Game['result'] }) {
  if (result === 'win') return <span className="text-xs px-1.5 py-0.5 rounded bg-pos text-pos-t font-bold">勝</span>
  if (result === 'loss') return <span className="text-xs px-1.5 py-0.5 rounded bg-neg text-neg-t font-bold">負</span>
  return <span className="text-xs px-1.5 py-0.5 rounded bg-neu text-neu-t font-bold">分</span>
}

// 2カラムリスト形式の1行（左右それぞれラベル+値）
function StatRow({ left, right }: {
  left: { label: React.ReactNode; value: string | number }
  right?: { label: React.ReactNode; value: string | number }
}) {
  return (
    <div className="grid grid-cols-2 divide-x divide-s2 odd:bg-lv1 even:bg-lv2 dark:odd:bg-lv1 dark:even:bg-lv2">
      <div className="flex items-center justify-between px-5 py-3.5">
        <span className="text-sm text-sub1">{left.label}</span>
        <span className="text-xl font-bold text-main tabular-nums">{left.value}</span>
      </div>
      {right ? (
        <div className="flex items-center justify-between px-5 py-3.5">
          <span className="text-sm text-sub1">{right.label}</span>
          <span className="text-xl font-bold text-main tabular-nums">{right.value}</span>
        </div>
      ) : (
        <div />
      )}
    </div>
  )
}

// ────────────────────────────────────────────────
// S-2: KPIカード用スパークライン（軸ラベルなしの極小推移線）
//   単独で値を読ませるものではなく、「上り調子か下り調子か」の文脈だけを与える。
// ────────────────────────────────────────────────
function Sparkline({ values, colorVar = 'var(--theme)' }: { values: number[]; colorVar?: string }) {
  if (values.length < 2) return <div className="h-[14px]" />
  const w = 44
  const h = 14
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w
    const y = h - ((v - min) / range) * (h - 2) - 1
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
  const last = values[values.length - 1]
  const lastX = w
  const lastY = h - ((last - min) / range) * (h - 2) - 1
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={colorVar} strokeWidth="1.4" strokeOpacity="0.75"
        strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastX} cy={lastY.toFixed(1)} r="1.8" fill={colorVar} />
    </svg>
  )
}

// S-2: 通算との差分表示（▲▼で形状も併用し、色のみに依存しない）
function DiffBadge({ diff, digits = 3 }: { diff: number | null; digits?: number }) {
  if (diff === null || !isFinite(diff)) return <div className="h-[13px]" />
  const threshold = 0.005
  const cls = diff >= threshold ? 'text-pos-t' : diff <= -threshold ? 'text-neg-t' : 'text-sub2'
  const mark = diff >= threshold ? '▲' : diff <= -threshold ? '▼' : '→'
  const abs = Math.abs(diff).toFixed(digits).replace(/^0/, '')
  return (
    <div className={`text-xs font-semibold leading-none ${cls}`}>
      {mark}{abs}
    </div>
  )
}

type PeriodPreset = 'all' | 'last5' | 'last10' | 'month' | 'custom'

const PERIOD_LABELS: Record<PeriodPreset, string> = {
  all: '全期間',
  last5: '直近出場5試合',
  last10: '直近出場10試合',
  month: '今月',
  custom: '期間指定',
}

const TAB_LIST: { key: Tab; label: string }[] = [
  { key: 'batting',   label: '打撃' },
  { key: 'pitching',  label: '投手' },
  { key: 'log',       label: '打席ログ' },
  { key: 'analytics', label: '分析' },
  { key: 'deep',      label: '深掘り' },
]

// B-5: CSV の1セル。カンマ・改行・ダブルクォートを含む値（チーム名・対戦相手など）を囲む
function csvCell(v: unknown): string {
  const t = v === null || v === undefined ? '' : String(v)
  return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

export default function StatsPage() {
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current
  const { theme } = useContext(ThemeContext)
  const currentYear = currentYearJst()
  const [season, setSeason] = useState<number | 'all'>(currentYear)
  // 試合がある年の一覧。null = まだ読んでいない（年が決まるまで「データなし」を出さない）
  const [seasons, setSeasons] = useState<number[] | null>(null)
  // 年をどう決めたか。user = このタブで選んだ年、setting = 設定で保存した年、auto = 自動
  const [seasonSource, setSeasonSource] = useState<'user' | 'setting' | 'auto'>('auto')
  const [allGames, setAllGames] = useState<GameWithAtBats[]>([])
  const [allPitchingStats, setAllPitchingStats] = useState<PitchingStat[]>([])
  const [fetching, setLoading] = useState(true)
  // S-3: 任意軸フィルタ（全タブ横断）
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [opponentFilter, setOpponentFilter] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  // S-2: 通算成績（KPIカードの比較基準）
  // B-4b: 通算の打席（チームで絞れるよう試合の team_id 付き）。集計は careerStats の useMemo で行う
  const [careerAtBats, setCareerAtBats] = useState<(AtBat & { games: { team_id: string } | null })[] | null>(null)
  // B-4b: 表示するチーム（cookie に保存された最後の選択 → 全チーム）
  const { teams } = useTeams(supabase)
  const [teamFilter, setTeamFilter] = useState<string>(ALL_TEAMS)
  useEffect(() => {
    if (teams.length === 0) return
    const m = document.cookie.match(new RegExp(`(?:^|; )${TEAM_COOKIE}=([^;]*)`))
    setTeamFilter(resolveTeamFilter(null, m ? decodeURIComponent(m[1]) : null, teams.map(t => t.id)))
  }, [teams])
  const [tab, setTab] = useState<Tab>('batting')
  const [battingView, setBattingView] = useState<BattingView>('season')
  const [analyticsView, setAnalyticsView] = useState<AnalyticsView>('summary')
  const [battingAnalysis, setBattingAnalysis] = useState<BattingAnalysis>('breakdown')
  const [pitchingAnalysis, setPitchingAnalysis] = useState<PitchingAnalysis>('breakdown')
  const changePitchingAnalysis = (v: PitchingAnalysis) => { setPitchingAnalysis(v); sessionStorage.setItem('baseball_stats_pitching_analysis', v) }
  const changeBattingAnalysis = (v: BattingAnalysis) => { setBattingAnalysis(v); sessionStorage.setItem('baseball_stats_batting_analysis', v) }
  const [pitchingView, setPitchingView] = useState<PitchingView>('season')
  const changeBattingView = (v: BattingView) => { setBattingView(v); sessionStorage.setItem('baseball_stats_batting_view', v) }
  const changePitchingView = (v: PitchingView) => { setPitchingView(v); sessionStorage.setItem('baseball_stats_pitching_view', v) }
  // U-6b: 年度別（全シーズン分）のデータ。年度別を開いたときだけ読み込む
  const [yearlyRaw, setYearlyRaw] = useState<{ games: YearlyGame[]; pitching: YearlyPitching[] } | null>(null)
  const [yearlyLoading, setYearlyLoading] = useState(false)
  const changeAnalyticsView = (v: AnalyticsView) => { setAnalyticsView(v); sessionStorage.setItem('baseball_stats_analytics_view', v) }
  const [tabVisible, setTabVisible] = useState(true)
  const [copiedFlash, setCopiedFlash] = useState(false)
  const [csvFlash, setCsvFlash] = useState(false)
  const [logFilter, setLogFilter] = useState<ResultType | 'all'>('all')
  // M7-2: 対戦相手検索フィルター
  const [opponentSearch, setOpponentSearch] = useState('')

  // M-1: スワイプ検出用 ref
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)
  // M7-3: タブ切り替え時のスクロール位置保存
  const scrollPositions = useRef<Record<string, number>>({})

  // P-2: シーズンごとのクライアントキャッシュ（タブ切り替え時のチラつき防止）
  const cacheRef = useRef<Map<number | 'all', { games: GameWithAtBats[]; pitchingStats: PitchingStat[] }>>(new Map())

  // sessionStorage からタブ・シーズンを復元（SSR対策: useEffect で実行）
  useEffect(() => {
    const saved = sessionStorage.getItem('baseball_stats_tab')
    const validTabs: Tab[] = TAB_LIST.map(t => t.key)
    if (saved && validTabs.includes(saved as Tab)) {
      setTab(saved as Tab)
    } else if (saved && LEGACY_TAB[saved]) {
      // U-6a: 以前の7タブの値を新しいタブと表示に移す
      const m = LEGACY_TAB[saved]
      setTab(m.tab)
      if (m.batting) setBattingView(m.batting)
      if (m.analytics) setAnalyticsView(m.analytics)
      if (m.ba) setBattingAnalysis(m.ba)
      sessionStorage.setItem('baseball_stats_tab', m.tab)
    }
    const bv = sessionStorage.getItem('baseball_stats_batting_view')
    if (bv === 'season' || bv === 'per-game' || bv === 'yearly') setBattingView(bv)
    const pv = sessionStorage.getItem('baseball_stats_pitching_view')
    if (pv === 'season' || pv === 'per-game' || pv === 'yearly') setPitchingView(pv)
    // U-6b: 旧 /stats/yearly からの転送（/stats?view=yearly）。打撃タブの年度別を開く
    const params = new URLSearchParams(window.location.search)
    if (params.get('view') === 'yearly') {
      setTab('batting')
      setBattingView('yearly')
      sessionStorage.setItem('baseball_stats_tab', 'batting')
      sessionStorage.setItem('baseball_stats_batting_view', 'yearly')
      window.history.replaceState(null, '', window.location.pathname)
    }
    // ホームや試合詳細の球場名から（/stats?view=stadium&name=球場）。深掘りタブの球場別を開く
    if (params.get('view') === 'stadium') {
      setTab('deep')
      sessionStorage.setItem('baseball_stats_tab', 'deep')
    }
    const av = sessionStorage.getItem('baseball_stats_analytics_view')
    if (av === 'summary' || av === 'batting' || av === 'pitching') setAnalyticsView(av)
    // U-6a 時点の値（グラフ／打球方向／スプレー）を U-6c の区分へ移す
    else if (av === 'charts') setAnalyticsView('summary')
    else if (av === 'direction' || av === 'spray') { setAnalyticsView('batting'); setBattingAnalysis('hits') }
    const ba = sessionStorage.getItem('baseball_stats_batting_analysis')
    if (ba === 'breakdown' || ba === 'trend' || ba === 'conditions' || ba === 'hits') setBattingAnalysis(ba)
    const pa = sessionStorage.getItem('baseball_stats_pitching_analysis')
    if (pa === 'breakdown' || pa === 'quality' || pa === 'trend' || pa === 'conditions') setPitchingAnalysis(pa)
    // 通算選択も復元する
    // 優先順: このタブで選んだ年 → 設定で保存した年 → 自動（下の effect で決める）
    const savedSeason = sessionStorage.getItem(STATS_SEASON_KEY)
    const parsed = savedSeason === 'all' ? 'all' : parseInt(savedSeason ?? '')
    const preferred = loadDefaultSeason()
    if (parsed === 'all' || !isNaN(parsed)) {
      setSeason(parsed)
      setSeasonSource('user')
    } else if (preferred !== null) {
      setSeason(preferred)
      setSeasonSource('setting')
    }
  }, [])

  // 試合がある年を読む（選択肢と、自動の年に使う）。読めないときは今年だけにする
  useEffect(() => {
    let stale = false
    safeLoad(Promise.all([supabase.from('games').select('season')]))
      .then(([{ data }]) => { if (!stale) setSeasons(((data ?? []) as { season: number }[]).map(g => g.season)) })
      .catch(() => { if (!stale) setSeasons([]) })
    return () => { stale = true }
  }, [supabase])

  // 今年の試合がまだない・設定で選んだ年に試合がないときは、一番新しいシーズンにする
  useEffect(() => {
    if (!seasons?.length || seasonSource === 'user') return
    if (seasonSource === 'setting' && (season === currentYear || seasons.includes(season as number))) return
    setSeason(autoSeason(seasons, currentYear))
    setSeasonSource('auto')
  }, [seasons, seasonSource, season, currentYear])

  // 自動の年がまだ決まっていない間も読み込み中とする（今年の空の成績を一瞬出さないため）
  const loading = fetching || (seasonSource === 'auto' && (seasons === null || season !== autoSeason(seasons, currentYear)))

  const years = seasonOptions(seasons ?? [], currentYear, season === 'all' ? undefined : season)

  // M7-5: タブに応じてドキュメントタイトルを更新
  const TAB_TITLES: Record<Tab, string> = {
    'batting':   '打撃成績',
    'pitching':  '投手成績',
    'log':       '打席ログ',
    'analytics': '分析',
    'deep':      '深掘り',
  }
  useEffect(() => {
    document.title = `${TAB_TITLES[tab]} | 草野球記録`
    return () => { document.title = '草野球記録' }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  useEffect(() => {
    // 年を切り替えたあとに、前の年の返事で上書きしない
    let stale = false
    const fetchData = async () => {
      // P-2: キャッシュヒット時はネットワーク取得をスキップ
      const cached = cacheRef.current.get(season)
      if (cached) {
        setAllGames(cached.games)
        setAllPitchingStats(cached.pitchingStats)
        setLoading(false)
        return
      }

      setLoading(true)

      // 通算の場合は season フィルタなし
      const [{ data }, { data: ps }] = season === 'all'
        ? await Promise.all([
            supabase.from('games').select('*, at_bats(*)').order('game_date', { ascending: false }),
            supabase.from('pitching_stats').select('*, games!inner(team_id)'),
          ])
        : await Promise.all([
            supabase.from('games').select('*, at_bats(*)').eq('season', season).order('game_date', { ascending: false }),
            supabase.from('pitching_stats').select('*, games!inner(season, team_id)').eq('games.season', season),
          ])
      const gamesData = (data ?? []) as GameWithAtBats[]
      const psData = (ps ?? []) as PitchingStat[]
      cacheRef.current.set(season, { games: gamesData, pitchingStats: psData })
      if (stale) return
      setAllGames(gamesData)
      setAllPitchingStats(psData)
      setLoading(false)
    }
    fetchData()
    return () => { stale = true }
  }, [supabase, season])

  // S-2: 通算打撃成績を1回だけ取得（KPIカードの比較基準として使う）
  // B-4b / P-3: 集計に必要な列だけ取得し、チームの切り替えはメモリ上で行う（再取得しない）
  useEffect(() => {
    const fetchCareer = async () => {
      const { data } = await supabase
        .from('at_bats')
        .select('result_type, rbi_count, is_rbi, is_run, stolen_base_count, is_stolen_base, is_caught_stealing, games!inner(team_id)')
      if (data) setCareerAtBats(data as unknown as (AtBat & { games: { team_id: string } | null })[])
    }
    fetchCareer()
  }, [supabase])
  const careerStats = useMemo<BattingStats | null>(() => {
    if (!careerAtBats) return null
    const rows = teamFilter === ALL_TEAMS ? careerAtBats : careerAtBats.filter(a => a.games?.team_id === teamFilter)
    return calcBattingStats(rows)
  }, [careerAtBats, teamFilter])

  // S-3: sessionStorage からフィルタ状態を復元
  useEffect(() => {
    const saved = sessionStorage.getItem('baseball_stats_filter')
    if (!saved) return
    try {
      const f = JSON.parse(saved)
      if (f.periodPreset) setPeriodPreset(f.periodPreset)
      if (f.customFrom) setCustomFrom(f.customFrom)
      if (f.customTo) setCustomTo(f.customTo)
      if (f.opponentFilter) setOpponentFilter(f.opponentFilter)
    } catch { /* 破損時は無視 */ }
  }, [])

  // S-3: フィルタ状態を保存
  useEffect(() => {
    sessionStorage.setItem('baseball_stats_filter', JSON.stringify({
      periodPreset, customFrom, customTo, opponentFilter,
    }))
  }, [periodPreset, customFrom, customTo, opponentFilter])

  // M-1: スワイプでタブ遷移（縦スクロール競合防止）
  const SWIPE_TABS: Tab[] = TAB_LIST.map(t => t.key)
  const handleTouchStart = (e: React.TouchEvent) => {
    // 横スクロールできる表（年度別・試合別など）の上で始まったスワイプは、表のスクロールとして扱いタブを切り替えない
    if (startsInHorizontalScroller(e.target, e.currentTarget)) {
      touchStartX.current = null
      touchStartY.current = null
      return
    }
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
  }
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return
    const deltaX = e.changedTouches[0].clientX - touchStartX.current
    const deltaY = e.changedTouches[0].clientY - touchStartY.current
    touchStartX.current = null
    touchStartY.current = null
    // 縦方向が横方向より大きい場合はスクロールとみなしてスキップ
    if (Math.abs(deltaY) > Math.abs(deltaX)) return
    const currentIndex = SWIPE_TABS.indexOf(tab)
    if (deltaX < -50 && currentIndex < SWIPE_TABS.length - 1) handleTabChange(SWIPE_TABS[currentIndex + 1])
    if (deltaX > 50 && currentIndex > 0) handleTabChange(SWIPE_TABS[currentIndex - 1])
  }

  const handleSeasonChange = (val: number | 'all') => {
    setSeason(val)
    setSeasonSource('user')
    sessionStorage.setItem(STATS_SEASON_KEY, String(val))
    // S-3: シーズンを変えたら絞り込みは解除（前シーズンの対戦相手が残ると0件になるため）
    setPeriodPreset('all')
    setCustomFrom('')
    setCustomTo('')
    setOpponentFilter('')
  }

  const handleTabChange = (newTab: Tab) => {
    if (newTab === tab) {
      // 球場の詳細を見ているときに「深掘り」を押したら、球場の一覧へ戻す
      if (tab === 'deep' && window.location.search) {
        window.history.pushState(null, '', '/stats')
        window.scrollTo({ top: 0 })
      }
      return
    }
    // 別のタブへ移ったら、深掘りで選んでいた球場は URL から外す
    if (window.location.search) window.history.replaceState(null, '', '/stats')
    // M7-3: 現在のスクロール位置を保存してからタブ切り替え
    scrollPositions.current[tab] = window.scrollY
    sessionStorage.setItem('baseball_stats_tab', newTab)
    setTabVisible(false)
    setTab(newTab)
    // PERF-5: 二重 requestAnimationFrame は約2フレーム（≒32ms）の空白を生んでいた。
    // 新タブのDOMは setTab の再レンダリングで既に構築済みなので、1フレームで十分。
    requestAnimationFrame(() => {
      // M7-3: 新タブの前回スクロール位置を復元（初回は0）
      window.scrollTo({ top: scrollPositions.current[newTab] ?? 0, behavior: 'instant' })
      setTabVisible(true)
    })
  }


  // ────────────────────────────────────────────────
  // S-3: 任意軸フィルタの適用
  //   allGames（取得結果）→ games（表示対象）に絞り込む。
  //   以降の全タブは games / pitchingStats のみを参照するため、
  //   1箇所の絞り込みが全タブに横断で効く。
  // ────────────────────────────────────────────────
  const opponentOptions = useMemo(
    () => [...new Set(allGames.map(g => g.opponent).filter(Boolean))].sort(),
    [allGames]
  )

  const games = useMemo(() => {
    // allGames は game_date の降順
    // B-4b: まずチームで絞る（以降の期間・対戦相手フィルタと全タブがこの結果を使う）
    let gs = filterByTeam(allGames, teamFilter)
    if (opponentFilter) gs = gs.filter(g => g.opponent === opponentFilter)
    if (periodPreset === 'month') {
      const now = new Date()
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
      gs = gs.filter(g => g.game_date.startsWith(ym))
    } else if (periodPreset === 'custom') {
      if (customFrom) gs = gs.filter(g => g.game_date >= customFrom)
      if (customTo)   gs = gs.filter(g => g.game_date <= customTo)
    } else if (periodPreset === 'last5' || periodPreset === 'last10') {
      // 直近N試合は「出場した試合」で数える：1打席以上ある試合（投手のみの出場も含める）。
      // 打席未入力・不出場の試合は飛ばして、さかのぼって N 試合そろえる
      const pitched = new Set(allPitchingStats.map(ps => ps.game_id))
      gs = gs
        .filter(g => g.at_bats.length > 0 || pitched.has(g.id))
        .slice(0, periodPreset === 'last5' ? 5 : 10)
    }
    return gs
  }, [allGames, allPitchingStats, teamFilter, opponentFilter, periodPreset, customFrom, customTo])

  const pitchingStats = useMemo(() => {
    if (games.length === allGames.length) return allPitchingStats
    const ids = new Set(games.map(g => g.id))
    return allPitchingStats.filter(ps => ids.has(ps.game_id))
  }, [allPitchingStats, games, allGames])

  const filterActive = periodPreset !== 'all' || opponentFilter !== ''
  const activeFilterCount = (periodPreset !== 'all' ? 1 : 0) + (opponentFilter ? 1 : 0)
  const resetFilters = () => {
    setPeriodPreset('all')
    setCustomFrom('')
    setCustomTo('')
    setOpponentFilter('')
  }

  // PERF-6: calcBattingStats は配列を13回走査するため、タブ切替のたびの再計算は無視できない
  const allAtBats = useMemo(() => games.flatMap((g) => g.at_bats), [games])
  const stats = useMemo(() => calcBattingStats(allAtBats), [allAtBats])
  const pStats = useMemo(() => calcPitchingStats(pitchingStats), [pitchingStats])

  // ────────────────────────────────────────────────
  // S-2: KPIカードの比較値とスパークライン
  //   比較基準は通算成績。「打率.285」だけでは良否が判断できないため、
  //   参照値を必ず添えるというダッシュボード設計の原則に従う。
  // ────────────────────────────────────────────────
  const sparkSeries = useMemo(() => {
    // 古い順に累積成績を積み上げ、直近12点を返す
    const chrono = [...games].sort((a, b) => a.game_date.localeCompare(b.game_date))
    const avg: number[] = [], obp: number[] = [], slg: number[] = [], ops: number[] = []
    let acc: AtBat[] = []
    for (const g of chrono) {
      if (g.at_bats.length === 0) continue
      acc = acc.concat(g.at_bats)
      const s = calcBattingStats(acc)
      if (s.avg !== null) avg.push(s.avg)
      if (s.obp !== null) obp.push(s.obp)
      if (s.slg !== null) slg.push(s.slg)
      if (s.ops !== null) ops.push(s.ops)
    }
    const tail = (arr: number[]) => arr.slice(-12)
    return { avg: tail(avg), obp: tail(obp), slg: tail(slg), ops: tail(ops) }
  }, [games])

  // 通算のサンプルが極端に少ない場合は比較を出さない（誤解を招くため）
  const careerBaselineReady = careerStats !== null && careerStats.pa >= 20
  const diffOf = (cur: number | null, base: number | null): number | null =>
    careerBaselineReady && cur !== null && base !== null ? cur - base : null

  const wins = games.filter((g) => g.result === 'win').length
  const losses = games.filter((g) => g.result === 'loss').length
  const draws = games.filter((g) => g.result === 'draw').length
  const winRate = (wins + losses) > 0 ? (wins / (wins + losses)).toFixed(3).replace(/^0/, '') : '---'

  // B-5: チーム名の引き当て（CSV のチーム列・チーム別比較で使う）
  const teamNameById = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams])

  // B-5: 全チーム表示かつ2チーム以上のとき、同じ期間・対戦相手条件でチームごとに集計する
  const teamCompare = useMemo(() => {
    if (teamFilter !== ALL_TEAMS || teams.length < 2) return []
    return teams
      .map(t => {
        const tg = games.filter(g => g.team_id === t.id)
        const w = tg.filter(g => g.result === 'win').length
        const l = tg.filter(g => g.result === 'loss').length
        const d = tg.filter(g => g.result === 'draw').length
        return { id: t.id, name: t.name, games: tg.length, w, l, d, s: calcBattingStats(tg.flatMap(g => g.at_bats)) }
      })
      .filter(r => r.games > 0)
  }, [teamFilter, teams, games])

  // U-6b: 年度別を開いたら全シーズン分を1度だけ読み込む（旧 /stats/yearly と同じ取り方）
  const needYearly = (tab === 'batting' && battingView === 'yearly') || (tab === 'pitching' && pitchingView === 'yearly')
  // U-6c: 全体サマリーの「年度別チーム戦績」でも全シーズン分を使う
  // 「月別の打率とHR」「球場別HRランキング」と投手分析でも全シーズン分を使う
  const needYearlyData = needYearly || (tab === 'analytics' && (analyticsView === 'summary' || analyticsView === 'pitching'
    || (analyticsView === 'batting' && (battingAnalysis === 'trend' || battingAnalysis === 'conditions'))))
  useEffect(() => {
    if (!needYearlyData || yearlyRaw || yearlyLoading) return
    setYearlyLoading(true)
    Promise.all([
      supabase.from('games').select('*, at_bats(*)').order('game_date', { ascending: true }),
      supabase.from('pitching_stats').select('*, games!inner(season, team_id)'),
    ]).then(([{ data }, { data: ps }]) => {
      setYearlyRaw({ games: (data ?? []) as YearlyGame[], pitching: (ps ?? []) as YearlyPitching[] })
      setYearlyLoading(false)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needYearlyData])
  const yearlyData = useMemo(() => {
    if (!yearlyRaw) return null
    const gs = filterByTeam(yearlyRaw.games, teamFilter)
    const ps = yearlyRaw.pitching.filter(p => teamFilter === ALL_TEAMS || p.games?.team_id === teamFilter)
    return buildYearly(gs, ps)
  }, [yearlyRaw, teamFilter])
  // 全シーズン分を読み終えるまでの表示（先に今年だけの数字を出して、あとから入れ替わるのを防ぐ）
  const insightLoading = <div role="status" className="rounded-xl border border-s2 bg-lv1 h-64 flex items-center justify-center text-sm text-sub2">読み込み中...</div>
  const insightProps = {
    careerGames: yearlyRaw?.games.length ? filterByTeam(yearlyRaw.games, teamFilter) : null,
    games,
    scopeLabel: season !== 'all' ? `${season}年${filterActive ? '・絞り込み中' : ''}` : filterActive ? '絞り込み中' : null,
  }
  const pickSeasonFromYearly = (y: number) => {
    handleSeasonChange(y)
    changeBattingView('season')
    window.scrollTo({ top: 0 })
  }

  // U-6a: CSV 出力とコピーは見出しの「…」メニューへ（表示中のタブの分だけ出す）
  const exportBattingCsv = () => {
                          const headers = ['日付', 'チーム', '対戦相手', '打順', '結果', 'RBI', '方向', '最終カウント']
                          const rows = games.flatMap(g =>
                            g.at_bats.map(ab => [
                              g.game_date,
                              teamNameById.get(g.team_id) ?? '',
                              g.opponent,
                              ab.batting_order,
                              RESULT_TYPE_LABELS[ab.result_type] ?? ab.result_type,
                              ab.rbi_count ?? 0,
                              ab.direction ? (DIRECTION_LABELS[ab.direction] ?? ab.direction) : '',
                              ab.count_balls !== null && ab.count_strikes !== null
                                ? `${ab.count_balls}B-${ab.count_strikes}S`
                                : '',
                            ])
                          )
                          const csv = [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\n')
                          const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
                          const url = URL.createObjectURL(blob)
                          const a = document.createElement('a')
                          a.href = url
                          a.download = `batting_stats_${season}.csv`
                          a.click()
                          URL.revokeObjectURL(url)
                          setCsvFlash(true)
                          setTimeout(() => setCsvFlash(false), 1500)
                        }
  const copyBattingSummary = () => {
                          const label = season === 'all' ? '通算' : `${season}年`
                          const prefix = '⚾'
                          const themeLine = ''
                          const text = `${prefix}【${label}シーズン成績】\n打率 ${fmtAvg(stats.avg)} / OPS ${fmtDec(stats.ops, 3).replace(/^0/, '')}\n${stats.hits}安打 ${stats.hrs}本塁打 ${stats.rbi}打点\n#草野球 #baseball${themeLine}`
                          navigator.clipboard.writeText(text).then(() => {
                            setCopiedFlash(true)
                            setTimeout(() => setCopiedFlash(false), 800)
                          })
                        }
  const exportPitchingCsv = () => {
                          const headers = ['日付', 'チーム', '対戦相手', '結果', '投球回', '被安打', '被本塁打', '奪三振', '与四球', '与死球', '失点', '自責点', '投球数', '完投']
                          const resultLabels: Record<string, string> = { win: '勝', loss: '敗', save: 'S', hold: 'H', none: '-' }
                          const rows = pitchingStats.map(ps => {
                            const g = games.find(gm => gm.id === ps.game_id)
                            return [
                              g?.game_date ?? '',
                              (g && teamNameById.get(g.team_id)) ?? '',
                              g?.opponent ?? '',
                              resultLabels[ps.result] ?? '-',
                              formatIP(ps.innings_pitched),
                              ps.hits_allowed,
                              ps.home_runs_allowed,
                              ps.strikeouts,
                              ps.walks,
                              ps.hit_batsmen,
                              ps.runs_allowed,
                              ps.earned_runs,
                              ps.pitch_count ?? '',
                              ps.complete_game ? '○' : '',
                            ]
                          })
                          const csv = [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\n')
                          const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
                          const url = URL.createObjectURL(blob)
                          const a = document.createElement('a')
                          a.href = url
                          a.download = `pitching_stats_${season}.csv`
                          a.click()
                          URL.revokeObjectURL(url)
                          setCsvFlash(true)
                          setTimeout(() => setCsvFlash(false), 1500)
                        }
  const copyPitchingSummary = () => {
                          const label = season === 'all' ? '通算' : `${season}年`
                          const prefix = '⚾'
                          const themeLine = ''
                          const text = `${prefix}【${label} 投手成績】\n防御率 ${fmtERA(pStats.era)} / WHIP ${fmtDec(pStats.whip, 2)} / K/9 ${fmtDec(pStats.k9, 1)}\n${pStats.games}登板 ${pStats.wins}勝${pStats.losses}敗 ${formatIP(pStats.innings_pitched)}回 ${pStats.strikeouts}奪三振\n#草野球 #baseball${themeLine}`
                          navigator.clipboard.writeText(text).then(() => {
                            setCopiedFlash(true)
                            setTimeout(() => setCopiedFlash(false), 800)
                          })
                        }
  const headerMenu: PageMenuItem[] = [
    ...(tab === 'batting' && allAtBats.length > 0 ? [
      { label: '打撃成績を CSV で保存', onSelect: exportBattingCsv, icon: Download },
      { label: '打撃成績をコピー', onSelect: copyBattingSummary, icon: Copy },
    ] : []),
    ...(tab === 'pitching' && pitchingStats.length > 0 ? [
      { label: '投手成績を CSV で保存', onSelect: exportPitchingCsv, icon: Download },
      { label: '投手成績をコピー', onSelect: copyPitchingSummary, icon: Copy },
    ] : []),
  ]

  return (
    <div className="space-y-4">
      {/* U-6a: 見出し＋シーズン選択＋「…」メニュー（CSV・コピー・年度別） */}
      {/* 深掘りは全シーズンの記録を使うので、シーズンと絞り込みは出さない */}
      <PageHeader title="成績" menu={headerMenu}>
        {tab !== 'deep' && <select
          value={season}
          aria-label="シーズン"
          onChange={(e) => handleSeasonChange(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
          className="h-11 border border-s2 rounded-xl pl-3 pr-7 text-sm bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme"
        >
          <option value="all">通算</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}年</option>
          ))}
        </select>}
      </PageHeader>
      {tab !== 'deep' && seasonSource === 'auto' && season !== 'all' && season !== currentYear && (
        <SeasonFallbackNotice currentYear={currentYear} shownYear={season} />
      )}
      {/* S-3: 任意軸フィルタバー（全タブ横断） */}
      <div className="space-y-2">
        {/* U-11: チームと絞り込みを1行にまとめる（チームは2つ以上のときだけ出る） */}
        <div className="flex items-center gap-2">
          <TeamSwitcher compact teams={teams} selected={teamFilter} onChange={setTeamFilter} />
          {tab !== 'deep' && <button
            type="button"
            onClick={() => setFilterOpen(o => !o)}
            className={`flex items-center gap-1.5 px-3 h-11 shrink-0 whitespace-nowrap rounded-xl border text-sm font-medium transition-colors ${
              filterActive
                ? 'bg-theme/10 border-theme/50 text-theme'
                : 'bg-lv1 border-s2 text-sub1 hover:text-main'
            }`}
            aria-expanded={filterOpen}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden />
            <span>絞り込み</span>
            {activeFilterCount > 0 && (
              <span className="bg-theme text-on-theme text-xs font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown className={`w-4 h-4 text-sub2 transition-transform ${filterOpen ? 'rotate-180' : ''}`} aria-hidden />
          </button>}

        </div>
          {tab !== 'deep' && filterActive && (
            <div className="flex items-center gap-x-2 min-h-11 px-1">
              <span className="text-xs text-sub1 shrink-0">
                <span className="font-semibold text-main">{games.length}</span>
                <span className="text-sub2"> / {allGames.length} 試合</span>
              </span>
              <span className="text-xs text-theme min-w-0 truncate">
                {periodPreset !== 'all' && (
                  <span className="mr-1.5">
                    {periodPreset === 'custom'
                      ? `${customFrom || '最初'}〜${customTo || '最新'}`
                      : PERIOD_LABELS[periodPreset]}
                  </span>
                )}
                {opponentFilter && <span>vs {opponentFilter}</span>}
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto shrink-0 min-h-11 px-3 text-sm text-theme font-medium"
              >
                解除
              </button>
            </div>
          )}

        {tab !== 'deep' && filterOpen && (
          <div className="bg-lv1 border border-s2 rounded-xl p-4 space-y-3">
            {/* 期間 */}
            <div>
              <p className="text-xs font-medium text-sub1 mb-1.5">期間</p>
              <div className="flex gap-1.5 flex-wrap">
                {(['all', 'last5', 'last10', 'month', 'custom'] as PeriodPreset[]).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriodPreset(p)}
                    className={`px-3 min-h-11 text-xs rounded-full border transition-colors ${
                      periodPreset === p
                        ? 'bg-theme border-theme text-on-theme font-medium'
                        : 'bg-lv2 border-s2 text-sub1 hover:text-main'
                    }`}
                  >
                    {PERIOD_LABELS[p]}
                  </button>
                ))}
              </div>
              {periodPreset === 'custom' && (
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="date"
                    value={customFrom}
                    onChange={e => setCustomFrom(e.target.value)}
                    className="flex-1 min-w-0 border border-s2 rounded-lg px-2 min-h-11 text-sm bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme"
                    aria-label="開始日"
                  />
                  <span className="text-sub2 text-sm shrink-0">〜</span>
                  <input
                    type="date"
                    value={customTo}
                    onChange={e => setCustomTo(e.target.value)}
                    className="flex-1 min-w-0 border border-s2 rounded-lg px-2 min-h-11 text-sm bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme"
                    aria-label="終了日"
                  />
                </div>
              )}
            </div>

            {/* 対戦相手 */}
            {opponentOptions.length > 1 && (
              <div>
                <p className="text-xs font-medium text-sub1 mb-1.5">対戦相手</p>
                <select
                  value={opponentFilter}
                  onChange={e => setOpponentFilter(e.target.value)}
                  className="w-full border border-s2 rounded-lg px-3 min-h-11 text-sm bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme"
                >
                  <option value="">すべての対戦相手</option>
                  {opponentOptions.map(o => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            )}

            {filterActive && (
              <button
                type="button"
                onClick={resetFilters}
                className="w-full min-h-11 rounded-lg border border-s2 text-sm text-sub1 hover:bg-lv2 transition-colors"
              >
                絞り込みを解除
              </button>
            )}
          </div>
        )}
      </div>

      {/* U-6a: タブは5つ。320px でも横スクロールせずに収まる（均等割り） */}
      <div className="sticky top-0 z-30 bg-lv2 border-b border-s2 -mx-4 px-4">
        <div role="tablist" aria-label="成績の表示" className="max-w-5xl mx-auto flex">
          {TAB_LIST.map(({ key, label }) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => handleTabChange(key)}
              className={`flex-auto min-h-11 px-1 text-sm font-medium whitespace-nowrap border-b-2 -mb-px outline-none transition-colors duration-150 ${
                tab === key
                  ? 'text-theme border-theme'
                  : 'text-sub2 hover:text-main border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* U-6a: タブの中の表示切り替え（打撃：累計／試合別、分析：グラフ／打球方向／スプレー） */}
      {!loading && tab === 'batting' && (
        <SegmentedControl
          ariaLabel="打撃成績の表示"
          size="sm"
          value={battingView}
          onChange={changeBattingView}
          options={[{ value: 'season', label: 'シーズン累計' }, { value: 'per-game', label: '試合別' }, { value: 'yearly', label: '年度別' }]}
        />
      )}
      {!loading && tab === 'pitching' && (
        <SegmentedControl
          ariaLabel="投手成績の表示"
          size="sm"
          value={pitchingView}
          onChange={changePitchingView}
          options={[{ value: 'season', label: 'シーズン累計' }, { value: 'per-game', label: '試合別' }, { value: 'yearly', label: '年度別' }]}
        />
      )}
      {!loading && tab === 'analytics' && (
        <SegmentedControl
          ariaLabel="分析の表示"
          size="sm"
          value={analyticsView}
          onChange={changeAnalyticsView}
          options={[{ value: 'summary', label: '全体サマリー' }, { value: 'batting', label: '打撃分析' }, { value: 'pitching', label: '投手分析' }]}
        />
      )}
      {!loading && tab === 'analytics' && analyticsView === 'pitching' && (
        <SegmentedControl<PitchingAnalysis>
          ariaLabel="投手分析の区分"
          size="sm"
          value={pitchingAnalysis}
          onChange={changePitchingAnalysis}
          options={[{ value: 'breakdown', label: '内訳' }, { value: 'quality', label: '投球内容' }, { value: 'trend', label: '推移' }, { value: 'conditions', label: '条件別' }]}
        />
      )}
      {!loading && tab === 'analytics' && analyticsView === 'batting' && (
        <SegmentedControl
          ariaLabel="打撃分析の表示"
          size="sm"
          value={battingAnalysis}
          onChange={changeBattingAnalysis}
          options={[{ value: 'breakdown', label: '内訳' }, { value: 'trend', label: '推移' }, { value: 'conditions', label: '条件別' }, { value: 'hits', label: '打球' }]}
        />
      )}

      {loading ? (
        <div className="space-y-3 min-h-[520px]">
          {[1,2,3].map(i => (
            <div key={i} className="bg-lv1 rounded-xl border border-s2 p-6 animate-pulse">
              <div className="h-4 bg-lv2 rounded w-1/4 mb-4" />
              <div className="grid grid-cols-4 gap-3">
                {[1,2,3,4].map(j => <div key={j} className="h-10 bg-lv2 rounded" />)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="space-y-4 min-h-[520px]"
          style={{
            opacity: tabVisible ? 1 : 0,
            transition: tabVisible ? 'opacity 0.08s ease-out' : 'none',
            overflowAnchor: 'none',
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >

          {tab === 'deep' && <DeepDive teamFilter={teamFilter} />}

          {/* タブ1: シーズン累計 */}
          {tab === 'batting' && battingView === 'season' && (
            <div className="space-y-4">
              {/* B-5: チーム別比較（全チーム表示・2チーム以上のときだけ） */}
              {teamCompare.length > 1 && (
                <div className="bg-lv1 rounded-xl shadow-sm border border-s2 overflow-hidden">
                  <div className="px-5 py-4 border-b border-s2">
                    <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide">チーム別</h2>
                  </div>
                  <table className="w-full table-fixed text-xs">
                    <thead>
                      <tr className="text-sub2 border-b border-s2">
                        <th className="w-[34%] text-left font-medium px-3 py-2">チーム</th>
                        <th className="text-right font-medium px-1 py-2">試合</th>
                        <th className="text-right font-medium px-1 py-2">打率</th>
                        <th className="text-right font-medium px-1 py-2">OPS</th>
                        <th className="text-right font-medium px-1 py-2">安打</th>
                        <th className="text-right font-medium px-1 py-2 pr-3">打点</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teamCompare.map(r => (
                        <tr key={r.id} className="border-b border-s2 last:border-0">
                          <td className="px-3 py-2.5">
                            <div className="truncate font-medium text-main">{r.name}</div>
                            <div className="text-xs text-sub2">{r.w}勝{r.l}敗{r.d > 0 ? `${r.d}分` : ''}</div>
                          </td>
                          <td className="text-right px-1 py-2.5 text-main tabular-nums">{r.games}</td>
                          <td className="text-right px-1 py-2.5 font-semibold text-main tabular-nums">{fmtAvg(r.s.avg)}</td>
                          <td className="text-right px-1 py-2.5 text-main tabular-nums">{fmtAvg(r.s.ops)}</td>
                          <td className="text-right px-1 py-2.5 text-main tabular-nums">{r.s.hits}</td>
                          <td className="text-right px-1 py-2.5 pr-3 text-main tabular-nums">{r.s.rbi}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="bg-lv1 rounded-xl shadow-sm border border-s2 overflow-hidden">
                <div className="px-5 py-4 border-b border-s2">
                  <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide">打撃成績</h2>
                </div>
                {allAtBats.length === 0 ? (
                  <p className="text-sub2 text-center py-8">まだ打席記録がありません</p>
                ) : (
                  <>
                    {/* 主要指標ハイライト（S-2: 通算比とスパークラインを併記） */}
                    <div className="grid grid-cols-4 divide-x divide-s2 border-b border-s2">
                      {[
                        { label: '打率',   value: fmtAvg(stats.avg), colorClass: avgColor(stats.avg),
                          diff: diffOf(stats.avg, careerStats?.avg ?? null), spark: sparkSeries.avg },
                        { label: '出塁率', value: fmtAvg(stats.obp), colorClass: 'text-main',
                          diff: diffOf(stats.obp, careerStats?.obp ?? null), spark: sparkSeries.obp },
                        { label: '長打率', value: fmtAvg(stats.slg), colorClass: 'text-main',
                          diff: diffOf(stats.slg, careerStats?.slg ?? null), spark: sparkSeries.slg },
                        { label: 'OPS',    value: fmtDec(stats.ops, 3).replace(/^0/, ''), colorClass: opsColor(stats.ops),
                          diff: diffOf(stats.ops, careerStats?.ops ?? null), spark: sparkSeries.ops },
                      ].map(({ label, value, colorClass, diff, spark }) => (
                        <div key={label} className="flex flex-col items-center py-3.5 px-1.5 gap-1">
                          <span className="text-xs text-sub2">
                            <StatTooltip label={label} />
                          </span>
                          <span className={`text-2xl font-bold leading-none ${colorClass}`}>{value}</span>
                          <DiffBadge diff={diff} />
                          <Sparkline values={spark} />
                        </div>
                      ))}
                    </div>
                    {careerBaselineReady && (
                      <div className="px-5 py-1.5 border-b border-s2 bg-lv2/50">
                        <p className="text-xs text-sub2">
                          ▲▼は通算成績（{careerStats!.pa}打席・打率{fmtAvg(careerStats!.avg)}）との差。折れ線は直近の推移。
                        </p>
                      </div>
                    )}
                    {/* 詳細成績 2カラムリスト */}
                    <div className="divide-y divide-s2">
                      <StatRow left={{ label: '打席', value: stats.pa }}        right={{ label: '打数', value: stats.ab }} />
                      <StatRow left={{ label: '安打', value: stats.hits }}      right={{ label: '本塁打', value: stats.hrs }} />
                      <StatRow left={{ label: '二塁打', value: stats.doubles }} right={{ label: '三塁打', value: stats.triples }} />
                      <StatRow left={{ label: '打点', value: stats.rbi }}       right={{ label: '得点', value: stats.runs }} />
                      <StatRow left={{ label: '盗塁', value: stats.sb }}        right={{ label: '盗塁死', value: stats.cs }} />
                      <StatRow left={{ label: '三振', value: stats.strikeouts }} right={{ label: '四球', value: stats.walks }} />
                      <StatRow left={{ label: '死球', value: stats.hbp }}       right={{ label: '犠打', value: stats.sac_bunt }} />
                      <StatRow left={{ label: '犠飛', value: stats.sac_fly }}   right={{ label: <StatTooltip label="RC27" />, value: fmtDec(stats.rc27, 2) }} />
                      <StatRow left={{ label: <StatTooltip label="IsoD" />, value: fmtAvg(stats.isod) }} right={{ label: <StatTooltip label="IsoP" />, value: fmtAvg(stats.isop) }} />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* タブ2: 試合別 */}
          {tab === 'batting' && battingView === 'per-game' && (() => {
            return (
            <div className="space-y-4">
              <div className="bg-lv1 rounded-xl shadow-sm border border-s2 overflow-hidden">
              {games.length === 0 ? (
                <div className="p-12 text-center text-sub2">試合データがありません</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-lv2 text-sub2 text-xs">
                        <th className="text-left px-4 py-3 font-medium">日付</th>
                        <th className="text-left px-4 py-3 font-medium">相手</th>
                        <th className="px-3 py-3 font-medium">勝敗</th>
                        <th className="px-3 py-3 font-medium">打席</th>
                        <th className="px-3 py-3 font-medium">打数</th>
                        <th className="px-3 py-3 font-medium">安打</th>
                        <th className="px-3 py-3 font-medium">打率</th>
                        <th className="px-3 py-3 font-medium">打点</th>
                        <th className="px-3 py-3 font-medium">盗塁</th>
                        <th className="px-3 py-3 font-medium">三振</th>
                        <th className="px-3 py-3 font-medium">四死球</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-s2">
                      {games.map((game) => {
                        const gs = calcBattingStats(game.at_bats)
                        return (
                          <tr key={game.id} className="hover:bg-lv2 dark:hover:bg-lv1 transition-colors duration-100">
                            <td className="px-4 py-3 text-sub1">{formatDate(game.game_date)}</td>
                            <td className="px-4 py-3 font-medium text-main">{game.opponent}</td>
                            <td className="px-3 py-3 text-center"><ResultBadge result={game.result} /></td>
                            <td className="px-3 py-3 text-center text-main">{gs.pa}</td>
                            <td className="px-3 py-3 text-center text-main">{gs.ab}</td>
                            <td className="px-3 py-3 text-center text-main">{gs.hits}</td>
                            <td className={`px-3 py-3 text-center font-medium ${avgColor(gs.avg)}`}>{fmtAvg(gs.avg)}</td>
                            <td className="px-3 py-3 text-center text-main">{gs.rbi}</td>
                            <td className="px-3 py-3 text-center text-main">{gs.sb}</td>
                            <td className="px-3 py-3 text-center text-main">{gs.strikeouts}</td>
                            <td className="px-3 py-3 text-center text-main">{gs.walks + gs.hbp}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              </div>
            </div>
            )
          })()}

          {/* タブ3: 打席ログ（試合別タイムライン） */}
          {tab === 'log' && (
            <div className="space-y-3">
              {/* M7-2: 対戦相手検索フィルター */}
              {games.length > 0 && (
                <input
                  type="search"
                  placeholder="対戦相手で検索"
                  value={opponentSearch}
                  onChange={(e) => setOpponentSearch(e.target.value)}
                  className="w-full border border-s2 rounded-xl px-3 min-h-11 text-base bg-lv1 text-main placeholder:text-sub2 focus:outline-none focus:ring-2 focus:ring-theme transition-shadow duration-150"
                />
              )}
              {/* M-4: ログフィルタ */}
              {allAtBats.length > 0 && (() => {
                const LOG_FILTERS: { value: ResultType | 'all'; label: string }[] = [
                  { value: 'all',       label: '全部' },
                  { value: 'hit',       label: '安打' },
                  { value: 'double',    label: '二塁打' },
                  { value: 'triple',    label: '三塁打' },
                  { value: 'hr',        label: '本塁打' },
                  { value: 'strikeout', label: '三振' },
                  { value: 'walk',      label: '四球' },
                  { value: 'hbp',       label: '死球' },
                ]
                return (
                  <div className="grid grid-cols-4 gap-1.5">
                    {LOG_FILTERS.map(({ value, label }) => (
                      <button
                        key={value}
                        onClick={() => setLogFilter(value)}
                        className={`min-h-11 text-xs rounded-lg border font-medium transition-colors ${
                          logFilter === value
                            ? 'bg-theme text-on-theme border-theme'
                            : 'bg-lv1 border-s2 text-sub2 hover:text-main'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )
              })()}
              {allAtBats.length === 0 ? (
                <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-12 text-center text-sub2">
                  打席データがありません
                </div>
              ) : (
                games
                  // M7-2: 対戦相手名でフィルタ
                  .filter(g => !opponentSearch || g.opponent?.toLowerCase().includes(opponentSearch.toLowerCase()))
                  .map((game) => {
                  const sorted = [...game.at_bats]
                    .filter(ab => logFilter === 'all' || ab.result_type === logFilter)
                    .sort((a, b) => a.at_bat_number - b.at_bat_number)
                  if (sorted.length === 0 && logFilter !== 'all') return null
                  if (sorted.length === 0) return null
                  return (
                    <div key={game.id} className="bg-lv1 rounded-xl shadow-sm border border-s2 p-4">
                      {/* 試合ヘッダー */}
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-sm font-medium text-main">{formatDate(game.game_date)} vs {game.opponent}</span>
                        <ResultBadge result={game.result} />
                        <span className="text-xs text-sub2 ml-auto">{sorted.length}打席</span>
                      </div>
                      {/* 打席バッジ横並び */}
                      <div className="flex flex-wrap gap-2">
                        {sorted.map((ab) => {
                          const isHit = ['hit', 'double', 'triple', 'hr'].includes(ab.result_type)
                          const isK = ab.result_type === 'strikeout'
                          const isWalk = ['walk', 'hbp'].includes(ab.result_type)
                          const badgeClass = isHit
                            ? 'bg-pos text-pos-t'
                            : isK
                            ? 'bg-neg text-neg-t'
                            : isWalk
                            ? 'bg-theme/15 text-theme'
                            : 'bg-lv2 text-sub1'
                          const label = RESULT_TYPE_LABELS[ab.result_type as ResultType] ?? ab.result_type
                          const rbiVal = ab.rbi_count ?? (ab.is_rbi ? 1 : 0)
                          const sbVal = ab.stolen_base_count ?? (ab.is_stolen_base ? 1 : 0)
                          return (
                            <div key={ab.id} className="flex flex-col items-center gap-0.5">
                              <span className="text-xs text-sub2">{ab.at_bat_number}</span>
                              <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${badgeClass}`}>
                                {label}
                              </span>
                              {(rbiVal > 0 || sbVal > 0 || ab.is_run) && (
                                <span className="text-xs text-sub2">
                                  {rbiVal > 0 && `打${rbiVal}`}
                                  {sbVal > 0 && `盗${sbVal}`}
                                  {ab.is_run && '得'}
                                </span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}

          {/* タブ4: 投手成績 */}
          {tab === 'pitching' && pitchingView !== 'yearly' && (
            <div className="space-y-4">
              {pitchingStats.length === 0 ? (
                <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-12 text-center text-sub2">
                  投手成績が登録されていません
                </div>
              ) : (
                <>
                  {pitchingView === 'season' && (
                  <div className="bg-lv1 rounded-xl shadow-sm border border-s2 overflow-hidden">
                    <div className="px-5 py-4 border-b border-s2">
                      {/* H8-4: 「シーズン投手成績」→「投手成績」（通算切替対応） */}
                      <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide">投手成績</h2>
                    </div>
                    {/* 主要指標ハイライト（H8-2: ⓘ ツールチップ付き） */}
                    <div className="grid grid-cols-4 divide-x divide-s2 border-b border-s2">
                      {[
                        { label: '防御率', value: fmtERA(pStats.era) },
                        { label: 'WHIP', value: fmtDec(pStats.whip, 2) },
                        { label: 'K/9', value: fmtDec(pStats.k9, 1) },
                        { label: 'K/BB', value: fmtDec(pStats.kbb, 2) },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex flex-col items-center py-4 px-2">
                          <span className="text-xs text-sub2 mb-1">
                            <StatTooltip label={label} />
                          </span>
                          <span className={`text-2xl font-bold ${label === '防御率' ? 'text-accent' : 'text-main'}`}>{value}</span>
                        </div>
                      ))}
                    </div>
                    {/* 詳細成績 2カラムリスト（H8-2/H8-3: ⓘ 付き・被打率/WHIP/K/BB 追加） */}
                    <div className="divide-y divide-s2">
                      <StatRow left={{ label: '登板', value: pStats.games }}          right={{ label: '投球回', value: formatIP(pStats.innings_pitched) }} />
                      <StatRow left={{ label: '勝', value: pStats.wins }}             right={{ label: '敗', value: pStats.losses }} />
                      <StatRow left={{ label: 'セーブ', value: pStats.saves }}        right={{ label: 'ホールド', value: pStats.holds }} />
                      <StatRow left={{ label: '完投', value: pStats.complete_games }} right={{ label: '被安打', value: pStats.hits_allowed }} />
                      <StatRow left={{ label: '被本塁打', value: pStats.home_runs_allowed }} right={{ label: '奪三振', value: pStats.strikeouts }} />
                      <StatRow left={{ label: '与四球', value: pStats.walks }}        right={{ label: '与死球', value: pStats.hit_batsmen }} />
                      <StatRow left={{ label: '失点', value: pStats.runs_allowed }}   right={{ label: '自責点', value: pStats.earned_runs }} />
                      <StatRow
                        left={{ label: <StatTooltip label="FIP" />, value: fmtDec(pStats.fip, 2) }}
                        right={{ label: <StatTooltip label="被打率" />, value: fmtAvg(pStats.baa) }}
                      />
                      <StatRow
                        left={{ label: <StatTooltip label="WHIP" />, value: fmtDec(pStats.whip, 2) }}
                        right={{ label: <StatTooltip label="K/BB" />, value: fmtDec(pStats.kbb, 2) }}
                      />
                      {pStats.pitch_count !== null && (
                        <StatRow
                          left={{ label: <StatTooltip label="K/9" />, value: fmtDec(pStats.k9, 1) }}
                          right={{ label: '総投球数', value: pStats.pitch_count }}
                        />
                      )}
                      {pStats.pitch_count === null && (
                        <StatRow left={{ label: <StatTooltip label="K/9" />, value: fmtDec(pStats.k9, 1) }} />
                      )}
                    </div>
                  </div>
                  )}
                  {pitchingView === 'per-game' && (
                  <div className="bg-lv1 rounded-xl shadow-sm border border-s2 overflow-hidden">
                    <div className="px-5 py-3 border-b border-s2">
                      <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide">試合別投手成績</h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-lv2 text-sub2 text-xs">
                            <th className="text-left px-4 py-3 font-medium">日付</th>
                            <th className="text-left px-4 py-3 font-medium">相手</th>
                            <th className="px-3 py-3 font-medium">結果</th>
                            <th className="px-3 py-3 font-medium">投球回</th>
                            <th className="px-3 py-3 font-medium">被安</th>
                            <th className="px-3 py-3 font-medium">K</th>
                            <th className="px-3 py-3 font-medium">BB</th>
                            <th className="px-3 py-3 font-medium">失点</th>
                            <th className="px-3 py-3 font-medium">自責</th>
                            <th className="px-3 py-3 font-medium">防御率</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-s2">
                          {games.map((game) => {
                            const ps = pitchingStats.find(p => p.game_id === game.id)
                            if (!ps) return null
                            const resultLabels: Record<string, string> = { win: '勝', loss: '敗', save: 'S', hold: 'H', none: '-' }
                            const resultColors: Record<string, string> = {
                              win: 'text-pos-t font-bold', loss: 'text-neg-t font-bold',
                              save: 'text-pos-t font-bold', hold: 'text-theme font-bold', none: 'text-sub2'
                            }
                            return (
                              <tr key={game.id} className="hover:bg-lv2 dark:hover:bg-lv1 transition-colors duration-100">
                                <td className="px-4 py-3 text-sub1">{formatDate(game.game_date)}</td>
                                <td className="px-4 py-3 font-medium text-main">{game.opponent}</td>
                                <td className={`px-3 py-3 text-center ${resultColors[ps.result]}`}>{resultLabels[ps.result]}</td>
                                <td className="px-3 py-3 text-center text-main">{formatIP(ps.innings_pitched)}</td>
                                <td className="px-3 py-3 text-center text-main">{ps.hits_allowed}</td>
                                <td className="px-3 py-3 text-center text-main">{ps.strikeouts}</td>
                                <td className="px-3 py-3 text-center text-main">{ps.walks}</td>
                                <td className="px-3 py-3 text-center text-main">{ps.runs_allowed}</td>
                                <td className="px-3 py-3 text-center text-main">{ps.earned_runs}</td>
                                {/* M8-4: 単試合防御率 */}
                                <td className="px-3 py-3 text-center text-main whitespace-nowrap">
                                  {ps.innings_pitched > 0
                                    ? fmtERA((ps.earned_runs * 21) / ps.innings_pitched)
                                    : '-'}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* タブ5: 打球方向 */}
          {/* U-6b: 年度別（打撃・投手）。季節の選択に関係なく全シーズンを並べる。チームの選択は効く */}
          {needYearly && (
            !yearlyData ? (
              <div className="bg-lv1 rounded-xl border border-s2 p-12 text-center text-sub2 text-sm animate-pulse">年度別の成績を読み込んでいます…</div>
            ) : tab === 'batting' ? (
              <>
                <YearlyBattingTable data={yearlyData} onPickSeason={pickSeasonFromYearly} />
                <p className="text-xs text-sub2">年度を押すと、その年のシーズン累計を表示します。年度別はシーズンの選択や絞り込みに関係なく、全シーズンを並べます。</p>
              </>
            ) : (
              <YearlyPitchingTable data={yearlyData} />
            )
          )}

          {/* タブ6: 分析 */}
          {/* U-6c: 分析タブ（全体サマリー／打撃分析／投手分析）。MECE：打者だけ→打撃分析、投手だけ→投手分析、両方とチームの勝敗→全体サマリー */}
          {tab === 'analytics' && analyticsView === 'summary' && (
            <div className="space-y-4">
              <SummaryKpis stats={stats} pStats={pStats} wins={wins} losses={losses} draws={draws} />
                {games.length > 0 && (
                <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-5">
                  <h2 className="text-sm font-semibold text-sub1 mb-3">チーム戦績</h2>
                  <div className="grid grid-cols-5 gap-2 text-center text-sm">
                    <div>
                      <div className="text-xl font-bold text-main">{games.length}</div>
                      <div className="text-xs text-sub2 mt-0.5">試合</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-main">{wins}</div>
                      <div className="text-xs text-sub2 mt-0.5">勝</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-main">{losses}</div>
                      <div className="text-xs text-sub2 mt-0.5">負</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-main">{draws}</div>
                      <div className="text-xs text-sub2 mt-0.5">分</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-accent">{winRate}</div>
                      <div className="text-xs text-sub2 mt-0.5">勝率</div>
                    </div>
                  </div>
                </div>
              )}

              <AnalyticsTab part="summary" games={games} stats={stats} pitchingStats={pitchingStats} allAtBats={allAtBats} season={season} />
              {season !== 'all' && (
                <p className="text-xs text-sub2 px-1">シーズンの選択を「通算」にすると、マルチシーズン比較も表示します。</p>
              )}
              {yearlyData ? <YearlyTeamRecord data={yearlyData} /> : null}
              <BadgesCard stats={stats} />
            </div>
          )}
          {tab === 'analytics' && analyticsView === 'batting' && (
            battingAnalysis === 'hits' ? (
              allAtBats.length === 0 ? (
                <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-12 text-center text-sub2">打席データがありません</div>
              ) : (
                <div className="space-y-4">
                  <DirectionChart atBats={allAtBats} />
                  <SprayChart games={games} />
                </div>
              )
            ) : (
              <div className="space-y-4">
                {battingAnalysis === 'trend' && (yearlyRaw ? <MonthlyHittingCard {...insightProps} /> : insightLoading)}
                {battingAnalysis === 'conditions' && (yearlyRaw ? <StadiumHrCard {...insightProps} /> : insightLoading)}
                <AnalyticsTab part={battingAnalysis} games={games} stats={stats} pitchingStats={pitchingStats} allAtBats={allAtBats} season={season} />
              </div>
            )
          )}
          {tab === 'analytics' && analyticsView === 'pitching' && (
            !yearlyRaw ? insightLoading : (
              <PitchingInsights
                view={pitchingAnalysis}
                career={toOutings(yearlyRaw.pitching, filterByTeam(yearlyRaw.games, teamFilter))}
                selected={toOutings(pitchingStats, games)}
                scopeLabel={insightProps.scopeLabel}
                renderEraTrend={outings => (
                  <AnalyticsTab part="pitching" games={yearlyRaw.games} stats={stats} pitchingStats={outings.map(o => o.ps)} allAtBats={allAtBats} season={season} />
                )}
              />
            )
          )}

        </div>
      )}

      {/* L-2: コピートースト */}
      {copiedFlash && (
        <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-6 left-1/2 -translate-x-1/2 bg-pos text-pos-t text-sm font-semibold px-4 py-2 rounded-full shadow-lg animate-fade-in-out z-50 whitespace-nowrap">
          ✓ コピーしました
        </div>
      )}
      {/* L6-2: CSV ダウンロードトースト */}
      {csvFlash && (
        <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-6 left-1/2 -translate-x-1/2 bg-lv1 border border-s2 text-main text-sm font-semibold px-4 py-2 rounded-full shadow-lg animate-fade-in-out z-50 whitespace-nowrap">
          CSV を保存しました
        </div>
      )}
    </div>
  )
}

// タッチの開始位置から外側へたどり、横にスクロールできる要素（はみ出していて overflow-x が auto/scroll）の中か調べる
function startsInHorizontalScroller(target: EventTarget, boundary: EventTarget): boolean {
  let el = target instanceof Element ? target : null
  while (el && el !== boundary) {
    if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 1) {
      const ox = getComputedStyle(el).overflowX
      if (ox === 'auto' || ox === 'scroll') return true
    }
    el = el.parentElement
  }
  return false
}
