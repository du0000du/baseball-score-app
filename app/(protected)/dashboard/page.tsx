import RecordIcon from '@/app/(protected)/_components/ui/RecordIcon'
import { gameStatus } from '@/lib/game-status'
import { ensureUserRow } from '@/lib/ensure-user'
import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient, getCachedUser } from '@/lib/supabase/server'
import { calcBattingStats, calcPitchingStats, fmtAvg, fmtDec, fmtERA, formatIP } from '@/lib/stats'
import type { AtBat, Game, User, PitchingStat, BattingStats } from '@/lib/supabase/types'
import DashboardSeasonSelector from '@/app/(protected)/_components/DashboardSeasonSelector'
import DashboardTargetMeter from '@/app/(protected)/_components/DashboardTargetMeter'
import DashboardMilestoneToast from '@/app/(protected)/_components/DashboardMilestoneToast'
import WelcomeGuide from '@/app/(protected)/_components/WelcomeGuide'
import TeamSwitcher from '@/app/(protected)/_components/TeamSwitcher'
import StatCard from '@/app/(protected)/_components/ui/StatCard'
import SeasonFallbackNotice from '@/app/(protected)/_components/ui/SeasonFallbackNotice'
import { BADGES } from '@/lib/badges'
import { autoSeason, currentYearJst, seasonOptions } from '@/lib/season'
import SectionCard from '@/app/(protected)/_components/ui/SectionCard'
import { BarChart3, ChevronRight, MapPin, TriangleAlert } from 'lucide-react'
import { cookies } from 'next/headers'
import { ALL_TEAMS, TEAM_COOKIE, filterByTeam, resolveTeamFilter } from '@/lib/team-filter'
import type { Team } from '@/lib/supabase/types'
import {
  MIN_PA_FOR_RATE,
  aggregateBySeason,
  calcRecentPace,
  computeCareerBests,
  computeNextMilestones,
  computeRecommendations,
  computeSeasonBests,
} from '@/lib/records'

export const metadata: Metadata = {
  title: 'ホーム',
  description: 'シーズン打撃成績・チーム戦績・最近の活躍を確認',
}

// 実績バッジ（達成済みの表示のみ。未達成分は「次のマイルストーン」が担当する）

// 指標の種類に応じた表示フォーマット
function fmtByKind(kind: 'count' | 'rate', v: number | null): string {
  if (v === null) return '---'
  return kind === 'rate' ? fmtAvg(v) : String(v)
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

function ScoreDisplay({ game }: { game: Game }) {
  const score = (
    <span className="text-main">
      {game.score_us}<span className="text-sub2 font-normal mx-0.5">-</span>{game.score_them}
    </span>
  )
  if (game.result === 'win') return (
    <span className="flex items-center gap-1 text-base font-bold leading-none">
      <span className="text-pos-t">○</span>{score}
    </span>
  )
  if (game.result === 'loss') return (
    <span className="flex items-center gap-1 text-base font-bold leading-none">
      <span className="text-sub2">●</span>{score}
    </span>
  )
  return (
    <span className="flex items-center gap-1 text-base font-bold leading-none">
      <span className="text-neu-t">△</span>{score}
    </span>
  )
}

interface GameWithAtBats extends Game { at_bats: AtBat[]; pitching_stats?: { id: string }[] }

export default async function DashboardPage(props: { searchParams: Promise<{ year?: string; team?: string }> }) {
  const searchParams = await props.searchParams
  // PERF-8: layout と同一リクエスト内なのでキャッシュ済みの user を再利用（往復ゼロ）
  const [supabase, user] = await Promise.all([createClient(), getCachedUser()])
  const currentYear = currentYearJst()

  // PERF-1: 依存関係のない3クエリを並列化（従来は逐次awaitで4往復）
  // PERF-2: 全シーズンの games を1回だけ取得し、当年分はメモリ上で導出する
  //         （従来は「当年のgames」と「全期間のgames」を二重取得していた）
  // B-4: 投手成績はチームとシーズンで絞るため games の列も取得し、絞り込みはメモリ上で行う
  const [{ data: profile, error: profileError }, { data: careerGamesData, error: careerGamesError }, { data: allPitchingData, error: pitchingError }, { data: teamsData }, cookieStore] = await Promise.all([
    supabase.from('users').select('team_name, name').eq('id', user!.id).single(),
    supabase.from('games').select('*, at_bats(*), pitching_stats(id)').eq('user_id', user!.id)
      // 同じ日の試合は登録した順にする（連続安打や直近5試合の順番が入れ替わらないように）
      .order('game_date', { ascending: true }).order('created_at', { ascending: true }).order('id', { ascending: true }),
    supabase.from('pitching_stats').select('*, games!inner(season, user_id, team_id)').eq('games.user_id', user!.id),
    supabase.from('teams').select('id, name, is_default, status').eq('user_id', user!.id)
      .order('is_default', { ascending: false }).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    cookies(),
  ])
  // 読めなかったときに「試合がない」と見せない（error.tsx の「再試行する」を出す）
  if (careerGamesError || pitchingError) throw new Error(`dashboard load failed: ${(careerGamesError ?? pitchingError)!.code}`)
  // すでにログイン済みで users の行がない人のための予備（ログイン時にも作っている）。PGRST116 = 行がない
  if (!profile && profileError?.code === 'PGRST116') await ensureUserRow(supabase, user!.id, user!.displayName)
  const typedProfile = profile as Pick<User, 'team_name' | 'name'> | null

  // B-4: 表示するチーム（URL ?team= → cookie → 全チーム）
  const teams = (teamsData ?? []) as Pick<Team, 'id' | 'name' | 'is_default' | 'status'>[]
  const teamFilter = resolveTeamFilter(searchParams.team, cookieStore.get(TEAM_COOKIE)?.value, teams.map(t => t.id))
  const isAllTeams = teamFilter === ALL_TEAMS
  const multiTeam = teams.length > 1
  const selectedTeamName = isAllTeams ? null : teams.find(t => t.id === teamFilter)?.name ?? null

  // careerGames は昇順（古い順）。連続記録の走査はこの順序を前提にする。
  // B-4: チームを選んでいるときは、そのチームの試合だけで全ての集計を行う
  const allCareerGames = (careerGamesData ?? []) as GameWithAtBats[]
  const careerGames = filterByTeam(allCareerGames, teamFilter)
  // M7-1: URL の ?year= で切り替え。指定がなければ今年、今年の試合がまだなければ一番新しいシーズン（チームの選択では変えない）
  const seasons = allCareerGames.map(g => g.season)
  const requestedYear = parseInt(searchParams.year ?? '')
  const isAutoYear = Number.isNaN(requestedYear)
  const displayYear = isAutoYear ? autoSeason(seasons, currentYear) : requestedYear
  const pitchingData = (allPitchingData ?? []).filter((p: { games?: { season?: number } }) => p.games?.season === displayYear)
  // U-12: 打席も投手成績も「出場なし」も1件もなければ、はじめての人とみなす。③で開くのは一番新しい試合
  const showWelcome = allCareerGames.every(g => g.at_bats.length === 0 && !g.pitching_stats?.length && !g.did_not_play)
  const firstGame = allCareerGames[allCareerGames.length - 1] ?? null
  // 表示中シーズンの試合は降順（新しい順）— 従来のクエリ順序を再現
  const typedGames = careerGames
    .filter(g => g.season === displayYear)
    .reverse()

  const allAtBats = typedGames.flatMap((g) => g.at_bats)
  const stats = calcBattingStats(allAtBats)
  const recentGames = typedGames.slice(0, 5)
  // 直近5試合の成績は「出場した試合」= 1打席以上ある試合だけで数える（未入力・不出場の試合は飛ばす）
  const recentPlayed = typedGames.filter(g => g.at_bats.length > 0).slice(0, 5)

  const wins = typedGames.filter((g) => g.result === 'win').length
  const losses = typedGames.filter((g) => g.result === 'loss').length
  const draws = typedGames.filter((g) => g.result === 'draw').length
  const winRate = (wins + losses) > 0 ? (wins / (wins + losses)).toFixed(3).replace(/^0/, '') : '---'

  const pitchingStats = (isAllTeams
    ? pitchingData
    : pitchingData.filter((p: { games?: { team_id?: string } }) => p.games?.team_id === teamFilter)) as PitchingStat[]
  const pStats = calcPitchingStats(pitchingStats)

  // M8-6: 直近2登板（typedGames は game_date desc 順なので先頭から検索）
  const recentPitching = typedGames
    .filter(g => pitchingStats.some(ps => ps.game_id === g.id))
    .slice(0, 2)
    .map(g => ({
      game: g,
      ps: pitchingStats.find(ps => ps.game_id === g.id)!,
    }))

  // N-2: 連続安打ストリーク算出
  const sortedByDate = [...typedGames].sort((a, b) => b.game_date.localeCompare(a.game_date))
  let hitStreak = 0
  for (const game of sortedByDate) {
    if (game.at_bats.length === 0) continue  // 打席ゼロの試合はスキップ（連続を途切れさせない）
    const hasHit = game.at_bats.some(ab => ['hit', 'double', 'triple', 'hr'].includes(ab.result_type))
    if (hasHit) hitStreak++
    else break
  }

  // U-10: 未入力 = 打席も投手成績もなく、「出場なし」でもない試合（以前はメモがあるだけで外れていた）
  const pitchedGameIds = new Set(pitchingStats.map(p => p.game_id))
  const statusOf = (g: GameWithAtBats) => gameStatus(g.did_not_play, g.at_bats.length, pitchedGameIds.has(g.id) ? 1 : 0)
  const unrecordedCount = typedGames.filter(g => statusOf(g) === 'unrecorded').length

  const recentAtBats = recentPlayed.flatMap((g) => g.at_bats)
  const recentStats = calcBattingStats(recentAtBats)
  const recentN = recentPlayed.length
  const avgDiff = recentAtBats.length > 0 && stats.avg !== null ? (recentStats.avg ?? 0) - (stats.avg ?? 0) : null
  const diffClass = avgDiff === null ? '' : avgDiff >= 0.010 ? 'text-pos-t' : avgDiff <= -0.010 ? 'text-neg-t' : 'text-sub2'
  // U-4: 符号付きで「+.021」の形にそろえる（以前は負の値が -0.021 と表示されていた）
  const diffLabel = avgDiff === null ? '' : `${avgDiff >= 0 ? '+' : '−'}${fmtAvg(Math.abs(avgDiff))}`

  const card = "bg-lv1 rounded-xl shadow-sm border border-s2"
  const sectionTitle = "text-sm font-semibold text-sub1 uppercase tracking-wide"
  const bigStat = "text-xl font-bold text-main truncate tabular-nums"
  const subLabel = "text-xs text-sub2 mt-1"
  const smallVal = "text-xs font-semibold text-main"
  const smallLabel = "text-xs text-sub2"
  const divider = "border-t border-s2"

  // 達成トーストは全チーム合計の成績だけで判定する（チーム内の成績で「初達成」と誤表示しないため）
  const earnedIds = isAllTeams ? BADGES.filter(b => b.cond(stats)).map(b => b.id) : []

  // B-4: 全チーム表示のときのチーム別内訳（表示中シーズン）
  const teamBreakdown = isAllTeams && multiTeam
    ? teams.map(t => {
        const gs = typedGames.filter(g => g.team_id === t.id)
        const st = calcBattingStats(gs.flatMap(g => g.at_bats))
        return {
          id: t.id, name: t.name, games: gs.length,
          w: gs.filter(g => g.result === 'win').length,
          l: gs.filter(g => g.result === 'loss').length,
          d: gs.filter(g => g.result === 'draw').length,
          avg: st.avg,
        }
      }).filter(r => r.games > 0)
    : []
  const BADGE_LABELS: Record<string, string> = Object.fromEntries(
    BADGES.map(b => [b.id, b.label])
  )

  // ────────────────────────────────────────────────
  // T-1〜T-3: 記録分析（今季マイルストーン / シーズンベスト比較 / 通算ベスト / おすすめ）
  //   算出ロジックは lib/records.ts に集約している
  // ────────────────────────────────────────────────
  const seasonAggs   = aggregateBySeason(careerGames)
  const careerBests  = computeCareerBests(careerGames, seasonAggs)
  const careerStats  = careerBests.careerStats
  const seasonBests  = computeSeasonBests(seasonAggs, displayYear)
  // ペースは表示中シーズンの直近5試合から（typedGames は新しい順）
  const recentPace   = calcRecentPace(typedGames, 5)
  // 終わったシーズンは、これから伸びないので「次のマイルストーン」「狙える記録」を出さない
  const isCurrentSeason = displayYear === currentYear
  const nextMilestones = isCurrentSeason ? computeNextMilestones(stats, recentPace, 4) : []
  const recommendations = isCurrentSeason
    ? computeRecommendations(stats, seasonAggs, displayYear, careerBests, recentPace, 3)
    : []

  const hasPersonalBests = careerStats.pa > 0

  // U-4: 数値カードの比較（今季 − 通算）。±.010 未満は変化なしとして色を付けない
  const rateDelta = (cur: number | null, base: number | null) => {
    if (cur === null || base === null || careerStats.pa === stats.pa) return { text: undefined, tone: 'neutral' as const }
    const d = cur - base
    const text = (d >= 0 ? '+' : '−') + fmtAvg(Math.abs(d))
    return { text, tone: d >= 0.010 ? 'pos' as const : d <= -0.010 ? 'neg' as const : 'neutral' as const }
  }
  const avgCmp = rateDelta(stats.avg, careerStats.avg)
  const opsCmp = rateDelta(stats.ops, careerStats.ops)
  const fmtOps = (v: number | null) => v === null ? '---' : fmtDec(v, 3).replace(/^0/, '')
  // 直近出場5試合の帯は古い順（左）→ 新しい順（右）
  const recentStrip = [...recentPlayed].reverse()
  const homeRecentGames = recentGames.slice(0, 3)
  const goalsCount = nextMilestones.length + recommendations.length + (hasPersonalBests ? 2 : 0)
  const hasPastSeason = seasonAggs.some(s => s.season !== displayYear)

  // 未入力のお知らせと、試合がない年の表示
  const notices = (
    <>
      {isAutoYear && displayYear !== currentYear && <SeasonFallbackNotice currentYear={currentYear} shownYear={displayYear} />}

      {/* P-3: 打席未入力の試合 */}
      {unrecordedCount > 0 && (
        <Link href={`/games?record=unrecorded&period=${displayYear}`} className="flex items-center gap-2 min-h-11 px-4 rounded-xl bg-neu text-neu-t text-sm font-medium">
          <TriangleAlert className="w-4 h-4 shrink-0" aria-hidden />
          <span className="flex-1">成績が未入力の試合が {unrecordedCount} 件あります</span>
          <ChevronRight className="w-4 h-4 shrink-0" aria-hidden />
        </Link>
      )}

      {/* M-3: 試合ゼロ時 */}
      {typedGames.length === 0 && (
        <div className={`${card} p-5`}>
          <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
            <p className="text-main font-semibold text-lg">{displayYear}年の試合はまだありません</p>
            <p className="text-sub2 text-sm">右下の「試合を登録」から登録できます</p>
          </div>
        </div>
      )}
    </>
  )

  return (
    <div className="space-y-4">
      {/* L7-4: マイルストーン初回達成トースト */}
      <DashboardMilestoneToast earnedIds={earnedIds} badgeLabels={BADGE_LABELS} />

      {/* ① 見出し：シーズンとチームを選ぶ（U-4: 選択欄そのものを見出しにして1行に収める） */}
      <h1 className="sr-only">ホーム（{displayYear}年{selectedTeamName ? `・${selectedTeamName}` : ''}）</h1>
      <div className="flex items-center gap-2 min-h-11">
        <DashboardSeasonSelector compact years={seasonOptions(seasons, currentYear, displayYear)} selectedYear={displayYear} />
        {/* B-4: チーム切り替え（チームが2つ以上のときだけ表示） */}
        <TeamSwitcher compact teams={teams} selected={teamFilter} />
        {!multiTeam && typedProfile?.team_name && (
          <span className="text-sm text-sub1 truncate">{typedProfile.team_name}</span>
        )}
      </div>

      {/* U-12: はじめての人への案内（成績が1件もない人だけ。チームやシーズンの選択には左右されない）。閉じた人にはいつものお知らせを出す */}
      {showWelcome ? (
        <WelcomeGuide
          userId={user!.id}
          initialName={typedProfile?.name ?? user!.displayName ?? ''}
          hasTeam={teams.length > 0}
          game={firstGame ? { id: firstGame.id, opponent: firstGame.opponent } : null}
        >
          {notices}
        </WelcomeGuide>
      ) : notices}

      <div className="lg:grid lg:grid-cols-3 lg:gap-6 space-y-4 lg:space-y-0">
        {/* 左カラム */}
        <div className="lg:col-span-2 space-y-4">
          {/* ② 数値カード4枚（打率・OPS・安打・打点）。通算と比べる */}
          {allAtBats.length > 0 && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <StatCard label="打率" value={fmtAvg(stats.avg)} compare={`通算 ${fmtAvg(careerStats.avg)}`} delta={avgCmp.text} tone={avgCmp.tone} />
                <StatCard label="OPS" value={fmtOps(stats.ops)} compare={`通算 ${fmtOps(careerStats.ops)}`} delta={opsCmp.text} tone={opsCmp.tone} />
                <StatCard label="安打" value={String(stats.hits)} compare={`${stats.ab}打数・通算 ${careerStats.hits}`} />
                <StatCard label="打点" value={String(stats.rbi)} compare={`本塁打 ${stats.hrs}・通算 ${careerStats.rbi}`} />
              </div>
              {/* チーム戦績と連続安打は1行で */}
              <p className="px-1 text-xs text-sub1 flex flex-wrap gap-x-3 gap-y-1">
                <span>{multiTeam && isAllTeams ? '全チーム ' : ''}{typedGames.length}試合 {wins}勝{losses}敗{draws > 0 ? `${draws}分` : ''}（勝率 {winRate}）</span>
                {hitStreak >= 2 && <span className="text-pos-t font-semibold">{hitStreak}試合連続安打中</span>}
              </p>
            </div>
          )}

          {/* ③ 直近出場5試合の帯（1打席以上ある試合のみ） */}
          {recentAtBats.length > 0 && (
            <SectionCard
              title={`直近出場${recentN}試合`}
              aside={<span className="tabular-nums">打率 {fmtAvg(recentStats.avg)}{avgDiff !== null && <span className={`ml-1 ${diffClass}`}>（今季比 {diffLabel}）</span>}</span>}
            >
              <ol className="grid grid-cols-5 gap-1.5">
                {recentStrip.map(g => {
                  const gs = calcBattingStats(g.at_bats)
                  const tone = gs.hits > 0 ? 'bg-pos text-pos-t' : 'bg-lv2 text-sub1'
                  return (
                    <li key={g.id}>
                      <Link href={`/games/${g.id}`} className={`flex flex-col items-center justify-center min-h-14 rounded-lg ${tone}`}>
                        <span className="text-sm font-bold tabular-nums">{`${gs.hits}-${gs.ab}`}</span>
                        <span className="text-xs opacity-80 tabular-nums">{formatDate(g.game_date)}</span>
                      </Link>
                    </li>
                  )
                })}
              </ol>
              <p className="mt-2 text-xs text-sub2">数字は 安打-打数。本塁打 {recentStats.hrs}・打点 {recentStats.rbi}・盗塁 {recentStats.sb}</p>
            </SectionCard>
          )}

          {/* 試合前に、その球場での成績を振り返る */}
          {typedGames.length > 0 && (
            <Link href="/stats?view=stadium" className="flex items-center gap-3 min-h-14 px-4 rounded-xl border border-s2 bg-lv1 hover:bg-lv2 transition-colors">
              <MapPin className="w-5 h-5 text-theme shrink-0" aria-hidden />
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-main">球場別の成績を見る</span>
                <span className="block text-xs text-sub2 truncate">試合前に、打撃と投手を振り返る</span>
              </span>
              <ChevronRight className="w-4 h-4 text-sub2 shrink-0" aria-hidden />
            </Link>
          )}

          {/* U-6c: 出塁率・長打率・安打の内訳・実績バッジ・チーム別は成績画面へ移した */}
          {allAtBats.length > 0 && (
            <Link href="/stats" className="flex items-center gap-3 min-h-14 px-4 rounded-xl border border-s2 bg-lv1 hover:bg-lv2 transition-colors">
              <BarChart3 className="w-5 h-5 text-theme shrink-0" aria-hidden />
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-main">成績で詳しく見る</span>
                <span className="block text-xs text-sub2 truncate">出塁率・長打率・年度別・実績など</span>
              </span>
              <ChevronRight className="w-4 h-4 text-sub2 shrink-0" aria-hidden />
            </Link>
          )}

          {/* ⑤ 目標と記録（折りたたみ）：次のマイルストーン・狙える記録・目標打率・ベスト比較・通算ベスト */}
          {goalsCount > 0 && !showWelcome && (
            <SectionCard title="目標と記録" aside={`${goalsCount}件`} collapsible defaultOpen={false} storageKey="home-goals">
              <div className="space-y-5">
                {/* T-1: 次のマイルストーン */}
                {nextMilestones.length > 0 && (
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-2">
                      <h3 className="text-xs font-semibold text-sub1">次のマイルストーン</h3>
                      <span className="text-xs text-sub2">{displayYear}年の成績から</span>
                    </div>
                    <div className="space-y-3">
                      {nextMilestones.map(m => (
                        <div key={m.id}>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <RecordIcon name={m.icon} className="w-4 h-4 text-sub1" />
                              <span className="text-sm text-main font-medium truncate">{m.label}</span>
                            </div>
                            <span className="text-sm font-bold text-theme shrink-0 tabular-nums">{m.remainingText}</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-lv2 overflow-hidden">
                            <div className="h-full rounded-full bg-theme" style={{ width: `${Math.round(m.progress * 100)}%` }} />
                          </div>
                          {m.hint && <p className="text-xs text-sub2 mt-1">{m.hint}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* T-3: 狙える記録 */}
                {recommendations.length > 0 && (
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-2">
                      <h3 className="text-xs font-semibold text-sub1">狙える記録</h3>
                      {recentPace && <span className="text-xs text-sub2">直近{recentPace.games}試合のペースから</span>}
                    </div>
                    <div className="space-y-2">
                      {recommendations.map(r => (
                        <div key={r.id} className="flex items-start gap-2.5 rounded-lg bg-lv2 px-3 py-2.5">
                          <RecordIcon name={r.icon} className="w-5 h-5 mt-0.5 text-sub1" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-main">{r.title}</p>
                            <p className="text-xs text-sub1 mt-0.5 leading-relaxed">{r.detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* L7-3: 目標打率（設定画面で目標を決めたときだけ表示される） */}
                {allAtBats.length > 0 && <DashboardTargetMeter embedded currentAvg={stats.avg} />}

                {/* T-2a: シーズンベストとの比較 */}
                {hasPersonalBests && (
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-2">
                      <h3 className="text-xs font-semibold text-sub1">シーズンベストとの比較</h3>
                      <span className="text-xs text-sub2">{hasPastSeason ? `${displayYear}年 vs 歴代最高` : '今季が初シーズン'}</span>
                    </div>
                    <div className="space-y-1">
                      <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center pb-1.5 border-b border-s2">
                        <span className="text-xs text-sub2">指標</span>
                        <span className="text-xs text-sub2 w-12 text-right">今季</span>
                        <span className="text-xs text-sub2 w-14 text-right">ベスト</span>
                        <span className="text-xs text-sub2 w-12 text-right">差</span>
                      </div>
                      {seasonBests.map(b => {
                        const diff = b.current !== null && b.best !== null ? b.current - b.best : null
                        const diffText = diff === null ? '---'
                          : b.isCurrentBest ? '最高'
                          : b.kind === 'rate' ? (diff >= 0 ? '+' : '') + fmtAvg(diff)
                          : (diff >= 0 ? '+' : '') + String(diff)
                        const diffClassName = b.isCurrentBest ? 'text-pos-t font-bold'
                          : diff === null ? 'text-sub2'
                          : diff >= 0 ? 'text-pos-t' : 'text-sub2'
                        return (
                          <div key={b.key} className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center py-1.5">
                            <span className="text-xs text-sub1 truncate">{b.label}</span>
                            <span className="text-sm font-bold text-main w-12 text-right tabular-nums">{fmtByKind(b.kind, b.current)}</span>
                            <span className="text-xs text-sub1 w-14 text-right tabular-nums">
                              {fmtByKind(b.kind, b.best)}
                              {b.bestSeason !== null && !b.isCurrentBest && (
                                <span className="text-xs text-sub2 block leading-none">{b.bestSeason}年</span>
                              )}
                            </span>
                            <span className={`text-xs w-12 text-right tabular-nums ${diffClassName}`}>{diffText}</span>
                          </div>
                        )
                      })}
                    </div>
                    <p className="text-xs text-sub2 mt-2">打率とOPSは{MIN_PA_FOR_RATE}打席以上のシーズンのみを比較対象にしています</p>
                  </div>
                )}

                {/* T-2b: 通算ベスト */}
                {hasPersonalBests && (
                  <div>
                    <h3 className="text-xs font-semibold text-sub1 mb-2">{selectedTeamName ? `通算ベスト（${selectedTeamName}）` : '通算ベスト'}</h3>
                    <div className="grid grid-cols-4 gap-1.5 text-center pb-3 border-b border-s2">
                      <div><div className={bigStat}>{careerStats.pa}</div><div className={subLabel}>通算打席</div></div>
                      <div><div className={bigStat}>{careerStats.hits}</div><div className={subLabel}>通算安打</div></div>
                      <div><div className={bigStat}>{careerStats.hrs}</div><div className={subLabel}>通算本塁打</div></div>
                      <div><div className={`text-xl font-bold tabular-nums truncate ${avgColor(careerStats.avg)}`}>{fmtAvg(careerStats.avg)}</div><div className={subLabel}>通算打率</div></div>
                    </div>
                    <div className="space-y-2 pt-3">
                      {careerBests.mostHitsInGame && careerBests.mostHitsInGame.value > 0 && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-sub1">1試合最多安打</span>
                          <span className="text-xs text-main">
                            <span className="font-bold text-base text-main mr-1">{careerBests.mostHitsInGame.value}</span>本
                            <span className="text-sub2 ml-1.5">{formatDate(careerBests.mostHitsInGame.date)} vs {careerBests.mostHitsInGame.opponent}</span>
                          </span>
                        </div>
                      )}
                      {careerBests.mostRbiInGame && careerBests.mostRbiInGame.value > 0 && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-sub1">1試合最多打点</span>
                          <span className="text-xs text-main">
                            <span className="font-bold text-base text-main mr-1">{careerBests.mostRbiInGame.value}</span>打点
                            <span className="text-sub2 ml-1.5">{formatDate(careerBests.mostRbiInGame.date)} vs {careerBests.mostRbiInGame.opponent}</span>
                          </span>
                        </div>
                      )}
                      {careerBests.longestHitStreak >= 2 && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-sub1">最長連続試合安打</span>
                          <span className="text-xs text-main">
                            <span className="font-bold text-base text-main mr-1">{careerBests.longestHitStreak}</span>試合
                            {careerBests.currentHitStreak === careerBests.longestHitStreak && (
                              <span className="text-pos-t ml-1.5 font-semibold">更新中</span>
                            )}
                          </span>
                        </div>
                      )}
                      {careerBests.bestSeasonAvg && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-sub1">シーズン最高打率</span>
                          <span className="text-xs text-main">
                            <span className={`font-bold text-base mr-1 ${avgColor(careerBests.bestSeasonAvg.value)}`}>{fmtAvg(careerBests.bestSeasonAvg.value)}</span>
                            <span className="text-sub2">{careerBests.bestSeasonAvg.season}年</span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>
          )}
        </div>

        {/* 右カラム（スマホでは続けて下に） */}
        <div className="lg:col-span-1 space-y-4">
          {/* ④ 直近の試合3件 */}
          {homeRecentGames.length > 0 && (
            <SectionCard title="直近の試合" more={{ href: '/games', label: '試合一覧へ' }}>
              <ul className="divide-y divide-s2">
                {homeRecentGames.map((game) => {
                  const gameStats = calcBattingStats(game.at_bats)
                  return (
                    <li key={game.id}>
                      <Link href={`/games/${game.id}`} className="py-2.5 min-h-11 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ScoreDisplay game={game} />
                          <div className="min-w-0">
                            <span className="block text-sm font-medium text-main truncate">vs {game.opponent}</span>
                            <span className="block text-xs text-sub2">{formatDate(game.game_date)}</span>
                          </div>
                        </div>
                        <span className="shrink-0 text-sm text-main tabular-nums">
                          {game.at_bats.length > 0
                            ? <>{gameStats.hits}-{gameStats.ab}{gameStats.hrs > 0 && <span className="text-accent ml-1">{gameStats.hrs}HR</span>}</>
                            : <span className="text-xs text-sub2">{{ recorded: '打席なし', absent: '出場なし', unrecorded: '未入力' }[statusOf(game)]}</span>}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </SectionCard>
          )}

          {/* ⑥ 投手成績（登板があるときだけ） */}
          {pitchingStats.length > 0 && (
            <SectionCard title="投手成績" aside={`${pStats.games}登板 ${pStats.wins}勝${pStats.losses}敗`}>
              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="min-w-0"><div className="text-lg font-bold text-main tabular-nums truncate">{fmtERA(pStats.era)}</div><div className={subLabel}>防御率</div></div>
                <div className="min-w-0"><div className="text-lg font-bold text-main tabular-nums truncate">{fmtDec(pStats.whip, 2)}</div><div className={subLabel}>WHIP</div></div>
                <div className="min-w-0"><div className="text-lg font-bold text-main tabular-nums truncate">{pStats.strikeouts}</div><div className={subLabel}>奪三振</div></div>
                <div className="min-w-0"><div className="text-lg font-bold text-main tabular-nums truncate">{formatIP(pStats.innings_pitched)}</div><div className={subLabel}>投球回</div></div>
              </div>
              {(pStats.saves > 0 || pStats.holds > 0) && (
                <p className="mt-2 text-xs text-sub2">セーブ {pStats.saves}・ホールド {pStats.holds}</p>
              )}
              {recentPitching.length > 0 && (
                <div className={`pt-3 mt-3 ${divider} space-y-1.5`}>
                  {recentPitching.map(({ game, ps }) => {
                    const mark = ps.result === 'win' ? '勝' : ps.result === 'loss' ? '負' : ps.result === 'save' ? 'S' : ps.result === 'hold' ? 'H' : '-'
                    const markClass = ps.result === 'win' ? 'text-pos-t' : ps.result === 'loss' ? 'text-neg-t' : 'text-sub2'
                    return (
                      <Link key={ps.id} href={`/games/${game.id}`} className="flex items-center justify-between min-h-11 rounded-lg bg-lv2 px-3">
                        <span className="text-xs text-sub1 truncate"><span className="text-sub2">{formatDate(game.game_date)}</span><span className="ml-1.5">vs {game.opponent}</span></span>
                        <span className="flex items-center gap-2 text-xs shrink-0">
                          <span className="text-sub1">{formatIP(ps.innings_pitched)}回 {ps.earned_runs}自責</span>
                          <span className={`font-bold ${markClass}`}>{mark}</span>
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  )
}
