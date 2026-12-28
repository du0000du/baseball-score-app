'use client'

import { useEffect, useState, useCallback, useRef, useMemo, type MouseEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SaveError, LoadError } from '@/app/(protected)/_components/ui/SaveNotice'
import { safeWrite, type SaveFailure } from '@/lib/safe-write'
import { gameStatus, type GameStatus } from '@/lib/game-status'
import { fetchGameIndex, fetchGameRows, type GameIndexRow } from './_gameIndex'
import { clearListPlace, readListPlace, saveListPlace } from './_listPlace'
import TeamSwitcher from '@/app/(protected)/_components/TeamSwitcher'
import { useTeams } from '@/app/(protected)/_components/TeamSelect'
import { ALL_TEAMS, TEAM_COOKIE, resolveTeamFilter } from '@/lib/team-filter'
import { type GameWithAtBats, type PitchingStat } from '@/lib/supabase/types'
import GamesCalendar from './_components/GamesCalendar'
import GamesTableView from './_components/GamesTableView'
import GamesListCard from './_components/GamesListCard'
import PageHeader from '@/app/(protected)/_components/ui/PageHeader'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import { CalendarDays, List, ListPlus, Search, SearchX, SlidersHorizontal, Table2, X } from 'lucide-react'
import BottomSheet from '@/app/(protected)/_components/ui/BottomSheet'

// M8-5 / R-4: pitching_stats を一括取得して投手サマリも算出
interface GameWithPitching extends GameWithAtBats {
  pitching_stats: PitchingStat[]
}

// P-1: 期間フィルターヘルパー
function matchPeriod(gameDate: string, filter: string): boolean {
  if (filter === 'all') return true
  const y = parseInt(gameDate.slice(0, 4))
  const m = parseInt(gameDate.slice(5, 7))
  if (filter.includes('-H1')) return y === parseInt(filter.split('-')[0]) && m >= 1 && m <= 6
  if (filter.includes('-H2')) return y === parseInt(filter.split('-')[0]) && m >= 7 && m <= 12
  return y === parseInt(filter)
}

function SkeletonRow() {
  return (
    <div className="px-4 py-4 animate-pulse">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-12 h-5 bg-lv2 rounded" />
        <div className="h-5 bg-lv2 rounded w-40" />
      </div>
      <div className="h-3 bg-lv2 rounded w-28" />
    </div>
  )
}

type ResultFilter = 'all' | 'win' | 'loss' | 'draw'
type ViewMode = 'list' | 'calendar' | 'table'
type RecordFilter = 'all' | GameStatus

const PAGE_SIZE = 50

// U-3: 使用中の絞り込みを示す小さな札。× で外す
function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`${label} の絞り込みを外す`}
      className="inline-flex items-center gap-1 h-8 pl-3 pr-2 rounded-full bg-lv1 border border-theme text-theme text-xs font-medium max-w-[12rem]"
    >
      <span className="truncate">{label}</span>
      <X className="w-3.5 h-3.5 shrink-0" aria-hidden />
    </button>
  )
}

export default function GamesPage() {
  const searchParams = useSearchParams()
  // 試合を見て戻ったときは、見ていた場所から続ける。ホームの「未入力の試合」から来たときは最初から
  const [place] = useState(() =>
    typeof window !== 'undefined' && searchParams.get('record') !== 'unrecorded' ? readListPlace() : null
  )
  const placePending = useRef(place !== null)
  useEffect(() => { clearListPlace() }, [])

  // U-10: 検索・絞り込みは全試合の軽い一覧（games）で行い、打席などの中身（rows）は表示する分だけ取りにいく
  const [games, setGames] = useState<GameIndexRow[]>([])
  const [rows, setRows] = useState<Map<string, GameWithPitching>>(new Map())
  const [limit, setLimit] = useState(place?.limit ?? PAGE_SIZE)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [rowsFailed, setRowsFailed] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [failure, setFailure] = useState<{ reason: SaveFailure; action: string; retry: () => void } | null>(null)
  const [searchText, setSearchText] = useState(place?.search ?? '')
  const [resultFilter, setResultFilter] = useState<ResultFilter>(
    () => (typeof window !== 'undefined' ? (sessionStorage.getItem('games_result') as ResultFilter) ?? 'all' : 'all')
  )
  const [stadiumFilter, setStadiumFilter] = useState(
    () => (typeof window !== 'undefined' ? sessionStorage.getItem('games_stadium') ?? '' : '')
  )
  const [periodFilter, setPeriodFilter] = useState<string>(
    () => (typeof window !== 'undefined' ? sessionStorage.getItem('games_period') ?? 'all' : 'all')
  )
  const [recordFilter, setRecordFilter] = useState<RecordFilter>(
    () => (typeof window !== 'undefined' ? (sessionStorage.getItem('games_record') as RecordFilter) ?? 'all' : 'all')
  )
  // S-4b: viewMode を sessionStorage から復元
  const [viewMode, setViewMode] = useState<ViewMode>(
    () => (typeof window !== 'undefined'
      ? (sessionStorage.getItem('games_view') as ViewMode) ?? 'list'
      : 'list')
  )
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current

  // B-4c: 表示するチーム（cookie の最後の選択 → 全チーム）。ページ送りがあるため絞り込みは DB 側で行う
  const { teams, loaded: teamsLoaded } = useTeams(supabase)
  const [teamFilter, setTeamFilter] = useState<string | null>(null)
  useEffect(() => {
    if (!teamsLoaded) return
    const m = document.cookie.match(new RegExp(`(?:^|; )${TEAM_COOKIE}=([^;]*)`))
    setTeamFilter(resolveTeamFilter(null, m ? decodeURIComponent(m[1]) : null, teams.map(t => t.id)))
  }, [teams, teamsLoaded])
  const teamNameById = useMemo(() => new Map(teams.map(t => [t.id, t.name])), [teams])
  const multiTeam = teams.length > 1

  const fetchGames = useCallback(async () => {
    if (teamFilter === null) return
    setLoading(true)
    try {
      setGames(await fetchGameIndex(supabase, teamFilter === ALL_TEAMS ? null : teamFilter))
      setRows(new Map())
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
    }
    setLoading(false)
  }, [supabase, teamFilter])

  useEffect(() => { fetchGames() }, [fetchGames])

  // U-10: ホームの「未入力の試合が○件」から来たとき、該当する試合だけを出す。
  // 選んだ条件は端末に残すので、1試合入力して戻っても続きから始められる
  const router = useRouter()
  const pathname = usePathname()
  useEffect(() => {
    if (searchParams.get('record') !== 'unrecorded') return
    const period = searchParams.get('period') ?? 'all'
    setSearchText('')
    setResultFilter('all')
    setStadiumFilter('')
    setPeriodFilter(period)
    setRecordFilter('unrecorded')
    setViewMode('list')
    sessionStorage.removeItem('games_result')
    sessionStorage.removeItem('games_stadium')
    sessionStorage.setItem('games_period', period)
    sessionStorage.setItem('games_record', 'unrecorded')
    sessionStorage.setItem('games_view', 'list')
    router.replace(pathname, { scroll: false })
  }, [searchParams, router, pathname])

  // 球場リストを動的取得
  const stadiums = useMemo(() => {
    const s = new Set<string>()
    for (const g of games) { if (g.stadium) s.add(g.stadium) }
    return Array.from(s).sort()
  }, [games])

  // P-1: 期間オプションを動的生成
  const periodOptions = useMemo(() => {
    const years = new Set<number>()
    for (const g of games) years.add(parseInt(g.game_date.slice(0, 4)))
    const opts: { value: string; label: string }[] = []
    const sortedYears = Array.from(years).sort((a, b) => b - a)
    for (const y of sortedYears) {
      opts.push({ value: `${y}`,     label: `${y}年` })
      opts.push({ value: `${y}-H1`, label: `${y}年 上期（1〜6月）` })
      opts.push({ value: `${y}-H2`, label: `${y}年 下期（7〜12月）` })
    }
    return opts
  }, [games])

  // フィルタリング
  const filteredGames = useMemo(() => {
    return games.filter(g => {
      const needle = searchText.trim().normalize('NFKC').toLowerCase()
      const hay = g.opponent.normalize('NFKC').toLowerCase()
      const matchText    = needle === '' || hay.includes(needle)
      const matchResult  = resultFilter === 'all' || g.result === resultFilter
      const matchStadium = stadiumFilter === '' || g.stadium === stadiumFilter
      const matchPd      = matchPeriod(g.game_date, periodFilter)
      const matchRecord  = recordFilter === 'all' || gameStatus(g.did_not_play, g.atBatCount, g.pitchingCount) === recordFilter
      return matchText && matchResult && matchStadium && matchPd && matchRecord
    })
  }, [games, searchText, resultFilter, stadiumFilter, periodFilter, recordFilter])

  // 条件が変わったら最初の50件に戻す
  // （開いた直後にチームが決まっただけのときは「変わった」と数えない。戻ってきたときの件数を保つため）
  const filterKey = teamFilter === null ? null
    : JSON.stringify([searchText, resultFilter, stadiumFilter, periodFilter, recordFilter, teamFilter, viewMode])
  const lastFilterKey = useRef<string | null>(null)
  useEffect(() => {
    if (filterKey === null) return
    if (lastFilterKey.current !== null && lastFilterKey.current !== filterKey) setLimit(PAGE_SIZE)
    lastFilterKey.current = filterKey
  }, [filterKey])

  // U-10: 表示する試合のうち、まだ中身のないものを取りにいく
  const visible = useMemo(() => filteredGames.slice(0, limit), [filteredGames, limit])
  const missingKey = viewMode === 'calendar' ? '' : visible.filter(g => !rows.has(g.id)).map(g => g.id).join(',')
  const [rowsRetry, setRowsRetry] = useState(0)
  useEffect(() => {
    if (!missingKey) return
    let alive = true
    fetchGameRows(supabase, missingKey.split(','))
      .then(fetched => {
        if (!alive) return
        setRowsFailed(false)
        setRows(prev => {
          const next = new Map(prev)
          for (const r of fetched) next.set(r.id, r as GameWithPitching)
          return next
        })
      })
      .catch(() => { if (alive) setRowsFailed(true) })
    return () => { alive = false }
  }, [missingKey, rowsRetry, supabase])
  const shownGames = useMemo(
    () => visible.flatMap(g => { const r = rows.get(g.id); return r ? [r] : [] }),
    [visible, rows]
  )
  const hasMore = filteredGames.length > limit

  // 試合を開くときに、見ていた場所を残す（打席入力・編集などへ直接進むときも同じ）
  const listRef = useRef<HTMLDivElement>(null)
  const rememberPlace = (e: MouseEvent) => {
    const gameId = (e.target as Element).closest('a')?.getAttribute('href')?.match(/^\/games\/([0-9a-f-]{36})/)?.[1]
    if (!gameId) return
    const row = listRef.current?.querySelector(`a[href="/games/${gameId}"]`)
    saveListPlace({ gameId, top: row?.getBoundingClientRect().top ?? 0, scrollY: window.scrollY, limit, search: searchText })
  }
  // 戻ってきたら、中身がそろってから、開いた試合を元の位置に出す
  useEffect(() => {
    if (!place || !placePending.current || loading || loadFailed || games.length === 0 || missingKey) return
    placePending.current = false
    if (viewMode === 'calendar') return
    const row = listRef.current?.querySelector(`a[href="/games/${place.gameId}"]`)
    const y = row ? window.scrollY + row.getBoundingClientRect().top - place.top : place.scrollY
    window.scrollTo({ top: y, behavior: 'instant' })
  }, [place, loading, loadFailed, games, missingKey, viewMode])
  // 「月別」で試合を開いたときは、その試合の月に戻る
  const placeDate = place ? filteredGames.find(g => g.id === place.gameId)?.game_date : undefined

  // S-2: リストビュー用・年別グルーピング
  const groupedByYear = useMemo(() => {
    const map = new Map<number, GameWithPitching[]>()
    for (const g of shownGames) {
      const yr = g.season ?? parseInt(g.game_date.slice(0, 4))
      if (!map.has(yr)) map.set(yr, [])
      map.get(yr)!.push(g)
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]) // 年降順
  }, [shownGames])
  // 年ごとの試合数・勝敗は、まだ表示していない試合も含めて数える
  const yearTotals = useMemo(() => {
    const map = new Map<number, { win: number; loss: number; draw: number }>()
    for (const g of filteredGames) {
      const t = map.get(g.season) ?? { win: 0, loss: 0, draw: 0 }
      t[g.result]++
      map.set(g.season, t)
    }
    return map
  }, [filteredGames])

  const isFiltered = searchText.trim() !== '' || resultFilter !== 'all' || stadiumFilter !== '' || periodFilter !== 'all' || recordFilter !== 'all'
  // U-3: シートの中の絞り込み（勝敗・期間・球場）の使用数。検索欄は数えない
  const activeFilterCount = (resultFilter !== 'all' ? 1 : 0) + (periodFilter !== 'all' ? 1 : 0) + (stadiumFilter !== '' ? 1 : 0) + (recordFilter !== 'all' ? 1 : 0)
  const [filterOpen, setFilterOpen] = useState(false)
  const closeFilter = useCallback(() => setFilterOpen(false), [])

  // P-2: 一括リセット
  const resetFilters = () => {
    setSearchText('')
    setResultFilter('all')
    setStadiumFilter('')
    setPeriodFilter('all')
    setRecordFilter('all')
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('games_result')
      sessionStorage.removeItem('games_stadium')
      sessionStorage.removeItem('games_period')
      sessionStorage.removeItem('games_record')
    }
  }

  // S-4b: viewMode セッター（sessionStorage 同時保存）
  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode)
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('games_view', mode)
    }
  }

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    setFailure(null)
    const res = await safeWrite(supabase, (_uid, signal) =>
      supabase.from('games').delete().eq('id', id).abortSignal(signal))
    setConfirmId(null)
    setDeletingId(null)
    // U-8: 失敗を知らせる（以前は消えていなくても何も出なかった）
    if (!res.ok) { setFailure({ reason: res.reason, action: '試合を削除', retry: () => handleDelete(id) }); return }
    setGames(prev => prev.filter(g => g.id !== id))
  }

  // U-10: 「出場なし」を付ける・外す
  const handleSetAbsent = async (id: string, value: boolean) => {
    setFailure(null)
    const res = await safeWrite(supabase, (uid, signal) =>
      supabase.from('games').update({ did_not_play: value }).eq('id', id).eq('user_id', uid).abortSignal(signal))
    if (!res.ok) { setFailure({ reason: res.reason, action: '「出場なし」を変更', retry: () => handleSetAbsent(id, value) }); return }
    setGames(prev => prev.map(g => g.id === id ? { ...g, did_not_play: value } : g))
    setRows(prev => {
      const row = prev.get(id)
      return row ? new Map(prev).set(id, { ...row, did_not_play: value }) : prev
    })
  }

  const card = "bg-lv1 rounded-xl shadow-sm border border-s2"

  const RESULT_FILTERS: { value: ResultFilter; label: string }[] = [
    { value: 'all',  label: 'すべて' },
    { value: 'win',  label: '勝' },
    { value: 'loss', label: '負' },
    { value: 'draw', label: '分' },
  ]

  const RECORD_FILTERS: { value: RecordFilter; label: string }[] = [
    { value: 'all',        label: 'すべて' },
    { value: 'recorded',   label: '入力済み' },
    { value: 'unrecorded', label: '未入力' },
    { value: 'absent',     label: '出場なし' },
  ]

  return (
    <div className="space-y-4">
      {/* U-1/U-2: 共通ヘッダー（見出し＋「…」メニュー）→ チーム切り替え → 表示切り替え。登録は右下のボタン */}
      <div className="space-y-3">
        <PageHeader
          title="試合一覧"
          menu={[
            { label: 'まとめて登録', href: '/games/bulk-new', icon: ListPlus },
            { label: '成績をまとめて編集', href: '/games/bulk-stats', icon: Table2 },
          ]}
        >
          {/* B-4c: チーム切り替え（チームが2つ以上のときだけ表示）。U-3: 見出しの行に入れて縦を詰める */}
          {teams.length > 1 && teamFilter !== null && (
            <TeamSwitcher compact teams={teams} selected={teamFilter} onChange={setTeamFilter} />
          )}
        </PageHeader>

        {/* S-4a: 表示切り替え（リスト→表→月別） */}
        {!loading && games.length > 0 && (
          <SegmentedControl
            ariaLabel="表示の切り替え"
            value={viewMode}
            onChange={changeViewMode}
            options={[
              { value: 'list', label: 'リスト', icon: List },
              { value: 'table', label: '表', icon: Table2 },
              { value: 'calendar', label: '月別', icon: CalendarDays },
            ]}
          />
        )}
      </div>

      {failure && (
        <SaveError reason={failure.reason} action={failure.action} keepsInput={false}
          onRetry={failure.retry} retrying={!!deletingId} />
      )}

      {/* ─── 検索 ＋ 絞り込み（U-3: 勝敗・期間・球場は下から出るシートへ） ─── */}
      {!loading && games.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <label className="relative flex-1 min-w-0">
              <span className="sr-only">対戦相手で検索</span>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sub2" aria-hidden />
              <input
                type="search"
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                placeholder="対戦相手で検索"
                className="w-full h-11 pl-9 pr-3 text-sm border border-s2 rounded-xl bg-lv1 text-main placeholder-sub2 focus:outline-none focus:ring-2 focus:ring-theme"
              />
            </label>
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              aria-label={activeFilterCount > 0 ? `絞り込み（${activeFilterCount}件適用中）` : '絞り込み'}
              className={`btn shrink-0 h-11 px-3 inline-flex items-center gap-1.5 rounded-xl border text-sm font-medium ${
                activeFilterCount > 0 ? 'border-theme text-theme bg-lv1' : 'border-s2 text-sub1 bg-lv1 hover:text-main'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden />
              絞り込み
              {activeFilterCount > 0 && (
                <span className="min-w-5 h-5 px-1 inline-flex items-center justify-center rounded-full bg-theme text-on-theme text-xs font-bold">{activeFilterCount}</span>
              )}
            </button>
          </div>

          {/* 使用中の絞り込み（タップで外せる） */}
          {isFiltered && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {resultFilter !== 'all' && (
                <FilterChip label={RESULT_FILTERS.find(r => r.value === resultFilter)?.label ?? ''} onRemove={() => { setResultFilter('all'); sessionStorage.setItem('games_result', 'all') }} />
              )}
              {recordFilter !== 'all' && (
                <FilterChip label={RECORD_FILTERS.find(r => r.value === recordFilter)?.label ?? ''} onRemove={() => { setRecordFilter('all'); sessionStorage.setItem('games_record', 'all') }} />
              )}
              {periodFilter !== 'all' && (
                <FilterChip label={periodOptions.find(o => o.value === periodFilter)?.label ?? periodFilter} onRemove={() => { setPeriodFilter('all'); sessionStorage.setItem('games_period', 'all') }} />
              )}
              {stadiumFilter !== '' && (
                <FilterChip label={stadiumFilter} onRemove={() => { setStadiumFilter(''); sessionStorage.setItem('games_stadium', '') }} />
              )}
              <span className="text-xs text-sub2 whitespace-nowrap ml-1">{filteredGames.length}件 / 全{games.length}件</span>
              <button type="button" onClick={resetFilters} className="min-h-8 px-1 text-xs text-theme font-medium whitespace-nowrap">
                すべて解除
              </button>
            </div>
          )}
        </div>
      )}

      <BottomSheet
        open={filterOpen}
        onClose={closeFilter}
        title="絞り込み"
        footer={
          <div className="flex gap-2">
            <button type="button" onClick={resetFilters} className="btn h-11 px-4 rounded-xl border border-s2 text-sm font-medium text-main">
              解除
            </button>
            <button type="button" onClick={closeFilter} className="btn flex-1 h-11 rounded-xl bg-theme text-on-theme text-sm font-semibold">
              {filteredGames.length}件を表示
            </button>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <p className="text-sm font-medium text-sub1">勝敗</p>
            <SegmentedControl
              ariaLabel="勝敗で絞り込み"
              value={resultFilter}
              onChange={v => {
                setResultFilter(v)
                sessionStorage.setItem('games_result', v)
              }}
              options={RESULT_FILTERS}
            />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium text-sub1">成績の入力</p>
            <SegmentedControl
              ariaLabel="成績の入力で絞り込み"
              value={recordFilter}
              onChange={v => {
                setRecordFilter(v)
                sessionStorage.setItem('games_record', v)
              }}
              options={RECORD_FILTERS}
            />
          </div>
          {periodOptions.length > 0 && (
            <label className="block space-y-2">
              <span className="block text-sm font-medium text-sub1">期間</span>
              <select
                value={periodFilter}
                onChange={e => {
                  setPeriodFilter(e.target.value)
                  sessionStorage.setItem('games_period', e.target.value)
                }}
                className="w-full h-11 border border-s2 rounded-xl px-3 bg-lv1 text-main text-sm focus:outline-none focus:ring-2 focus:ring-theme"
              >
                <option value="all">すべて</option>
                {periodOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
          )}
          {stadiums.length > 0 && (
            <label className="block space-y-2">
              <span className="block text-sm font-medium text-sub1">球場</span>
              <select
                value={stadiumFilter}
                onChange={e => {
                  setStadiumFilter(e.target.value)
                  sessionStorage.setItem('games_stadium', e.target.value)
                }}
                className="w-full h-11 border border-s2 rounded-xl px-3 bg-lv1 text-main text-sm focus:outline-none focus:ring-2 focus:ring-theme"
              >
                <option value="">すべて</option>
                {stadiums.map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </BottomSheet>

      <div ref={listRef} onClickCapture={rememberPlace} className="space-y-4">
      {/* P-8: カレンダービュー */}
      {!loading && !loadFailed && viewMode === 'calendar' && (
        <GamesCalendar games={filteredGames} initialDate={placeDate} />
      )}

      {/* S-1: 表ビュー */}
      {!loading && !loadFailed && viewMode === 'table' && (filteredGames.length === 0 || shownGames.length > 0) && (
        <GamesTableView games={shownGames} />
      )}

      {/* リストビュー */}
      {loadFailed && !loading && <LoadError onRetry={fetchGames} />}
      {viewMode === 'list' && !(loadFailed && !loading) && (loading || (visible.length > 0 && shownGames.length === 0 && !rowsFailed) ? (
        <div className={`min-h-[520px] ${card} divide-y divide-s2`}>
          {[1,2,3].map(i => <SkeletonRow key={i} />)}
        </div>
      ) : games.length === 0 ? (
        <div className={`${card} p-12 text-center`}>
          <p className="text-sub2 mb-4">試合が登録されていません</p>
          <Link href="/games/new" className="btn inline-flex items-center min-h-11 bg-theme hover:opacity-90 text-on-theme px-6 rounded-xl text-sm font-medium">
            最初の試合を登録する
          </Link>
        </div>
      ) : filteredGames.length === 0 ? (
        <div className={`${card} p-12 text-center`}>
          <SearchX className="w-8 h-8 mx-auto mb-3 text-sub2" aria-hidden />
          <p className="text-sub2">{recordFilter === 'unrecorded' ? '未入力の試合はありません' : '条件に一致する試合がありません'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* S-2: 年別セクション */}
          {groupedByYear.map(([yr, yearGames]) => {
            const { win: wins, loss: losses, draw: draws } = yearTotals.get(yr) ?? { win: 0, loss: 0, draw: 0 }
            return (
              <div key={yr}>
                {/* 年セクションヘッダー */}
                <div className="flex items-center gap-2 px-1 mb-2">
                  <span className="text-sm font-semibold text-sub1">{yr}年</span>
                  <span className="text-xs text-sub2">{wins + losses + draws}試合</span>
                  <span className="text-xs text-sub2">
                    {wins}勝{losses}敗{draws > 0 ? `${draws}分` : ''}
                  </span>
                </div>
                {/* 試合カードリスト（S-1・S-3） */}
                <div className="space-y-2">
                  {yearGames.map(game => (
                    <GamesListCard
                      key={game.id}
                      game={game}
                      teamName={multiTeam ? teamNameById.get((game as { team_id?: string }).team_id ?? '') ?? null : null}
                      confirmId={confirmId}
                      deletingId={deletingId}
                      onConfirm={setConfirmId}
                      onDelete={handleDelete}
                      onSetAbsent={handleSetAbsent}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ))}
      </div>

      {/* 中身の取得に失敗したとき（残りの試合） */}
      {rowsFailed && !loading && viewMode !== 'calendar' && missingKey && (
        <LoadError onRetry={() => { setRowsFailed(false); setRowsRetry(n => n + 1) }} />
      )}

      {/* さらに表示（リスト・表で共通） */}
      {!loading && hasMore && viewMode !== 'calendar' && shownGames.length > 0 && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setLimit(n => n + PAGE_SIZE)}
            disabled={!!missingKey}
            className="btn min-h-11 px-6 text-sm font-medium text-sub1 border border-s2 rounded-xl bg-lv1 disabled:opacity-50"
          >
            {missingKey ? '読み込み中...' : `さらに表示（残り${filteredGames.length - limit}件）`}
          </button>
        </div>
      )}
    </div>
  )
}
