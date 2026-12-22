'use client'

// U-6b: 年度別成績（旧 /stats/yearly ページ）を成績画面の打撃・投手タブへ取り込むための部品。
// 集計と列の定義は旧ページのものをそのまま移した（数字が変わらないように）。
import { calcBattingStats, calcPitchingStats, fmtAvg, fmtDec, fmtERA, formatIP } from '@/lib/stats'
import type { AtBat, BattingStats, Game, PitchingStat, PitchingStats } from '@/lib/supabase/types'

export interface YearlyGame extends Game { at_bats: AtBat[] }
export type YearlyPitching = PitchingStat & { games?: { season: number; team_id: string } }

// ─── 列定義（旧ページと同じ） ───────────────────────────────────────────────
type BatCol = { label: string; get: (s: BattingStats, games: number) => string | number; emphasis?: boolean }

const BAT_COLS: BatCol[] = [
  { label: '試合',   get: (_, g) => g },
  { label: '打席',   get: s => s.pa },
  { label: '打数',   get: s => s.ab },
  { label: '安打',   get: s => s.hits },
  { label: '二塁打', get: s => s.doubles },
  { label: '三塁打', get: s => s.triples },
  { label: '本塁打', get: s => s.hrs },
  { label: '塁打',   get: s => s.tb },
  { label: '打点',   get: s => s.rbi },
  { label: '得点',   get: s => s.runs },
  { label: '盗塁',   get: s => s.sb },
  { label: '四球',   get: s => s.walks },
  { label: '死球',   get: s => s.hbp },
  { label: '三振',   get: s => s.strikeouts },
  { label: '犠打',   get: s => s.sac_bunt },
  { label: '犠飛',   get: s => s.sac_fly },
  { label: '打率',   get: s => fmtAvg(s.avg), emphasis: true },
  { label: '出塁率', get: s => fmtAvg(s.obp) },
  { label: '長打率', get: s => fmtAvg(s.slg) },
  { label: 'OPS',    get: s => fmtDec(s.ops, 3).replace(/^0/, ''), emphasis: true },
]

type PitCol = { label: string; get: (s: PitchingStats) => string | number; emphasis?: boolean }

const PIT_COLS: PitCol[] = [
  { label: '登板',     get: s => s.games },
  { label: '勝',       get: s => s.wins },
  { label: '敗',       get: s => s.losses },
  { label: 'S',        get: s => s.saves },
  { label: 'H',        get: s => s.holds },
  { label: '完投',     get: s => s.complete_games },
  { label: '投球回',   get: s => formatIP(s.innings_pitched) },
  { label: '被安打',   get: s => s.hits_allowed },
  { label: '被本塁打', get: s => s.home_runs_allowed },
  { label: '奪三振',   get: s => s.strikeouts },
  { label: '与四球',   get: s => s.walks },
  { label: '与死球',   get: s => s.hit_batsmen },
  { label: '失点',     get: s => s.runs_allowed },
  { label: '自責点',   get: s => s.earned_runs },
  { label: '防御率',   get: s => fmtERA(s.era), emphasis: true },
  { label: 'WHIP',     get: s => fmtDec(s.whip, 2) },
]

// ─── 集計（旧ページと同じ） ────────────────────────────────────────────────
export function buildYearly(games: YearlyGame[], pitching: YearlyPitching[]) {
  const seasons = Array.from(new Set(games.map(g => g.season))).sort((a, b) => b - a)

  const batRows = seasons.map(season => {
    const gs = games.filter(g => g.season === season)
    return {
      season,
      gameCount: gs.filter(g => g.at_bats.length > 0).length,
      stats: calcBattingStats(gs.flatMap(g => g.at_bats)),
      teamRecord: {
        w: gs.filter(g => g.result === 'win').length,
        l: gs.filter(g => g.result === 'loss').length,
        d: gs.filter(g => g.result === 'draw').length,
      },
    }
  }).filter(r => r.stats.pa > 0)

  const pitRows = seasons.map(season => ({
    season,
    stats: calcPitchingStats(pitching.filter(p => p.games?.season === season)),
  })).filter(r => r.stats.games > 0)

  return {
    batRows,
    pitRows,
    careerBat: calcBattingStats(games.flatMap(g => g.at_bats)),
    careerBatGames: games.filter(g => g.at_bats.length > 0).length,
    careerPit: calcPitchingStats(pitching),
  }
}

export type YearlyData = ReturnType<typeof buildYearly>

const th = 'px-2.5 py-2 text-xs font-medium text-sub2 whitespace-nowrap border-b border-s2 text-right'
const td = 'px-2.5 py-2.5 text-sm text-main whitespace-nowrap border-b border-s2 text-right tabular-nums'
const stickyTh = 'sticky left-0 z-20 bg-lv2 px-3 py-2 text-xs font-medium text-sub2 whitespace-nowrap border-b border-r border-s2 text-left'
const stickyTd = 'sticky left-0 z-10 px-3 py-2.5 text-sm font-semibold whitespace-nowrap border-b border-r border-s2 text-left'

function Empty({ text }: { text: string }) {
  return <div className="bg-lv1 rounded-xl border border-s2 p-12 text-center text-sub2 text-sm">{text}</div>
}

/** 年度別の打撃成績。年度を押すとそのシーズンの累計へ */
export function YearlyBattingTable({ data, onPickSeason }: { data: YearlyData; onPickSeason: (season: number) => void }) {
  if (data.batRows.length === 0) return <Empty text="打撃成績がまだありません" />
  return (
    <section className="bg-lv1 rounded-xl border border-s2 overflow-hidden">
      <div className="px-5 py-3 border-b border-s2 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-sub1">年度別の打撃成績</h2>
        <span className="text-xs text-sub2">横にスクロールできます</span>
      </div>
      <div className="overflow-x-auto">
        <table className="border-collapse w-full">
          <thead>
            <tr className="bg-lv2">
              <th className={stickyTh}>年度</th>
              {BAT_COLS.map(c => <th key={c.label} className={th}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.batRows.map(row => (
              <tr key={row.season} className="hover:bg-lv2/60 transition-colors">
                <td className={`${stickyTd} !py-0 bg-lv1`}>
                  <button type="button" onClick={() => onPickSeason(row.season)} className="min-h-11 w-full text-left text-theme underline underline-offset-4 decoration-theme/40">
                    {row.season}
                  </button>
                </td>
                {BAT_COLS.map(c => (
                  <td key={c.label} className={`${td} ${c.emphasis ? 'font-semibold text-accent' : ''}`}>{c.get(row.stats, row.gameCount)}</td>
                ))}
              </tr>
            ))}
            <tr className="bg-theme/10 border-t-2 border-theme/40">
              <td className={`${stickyTd} bg-lv1 text-main`}>通算</td>
              {BAT_COLS.map(c => (
                <td key={c.label} className={`${td} font-bold ${c.emphasis ? 'text-accent' : ''}`}>{c.get(data.careerBat, data.careerBatGames)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** 年度別の投手成績 */
export function YearlyPitchingTable({ data }: { data: YearlyData }) {
  if (data.pitRows.length === 0) return <Empty text="投手成績がまだありません" />
  return (
    <section className="bg-lv1 rounded-xl border border-s2 overflow-hidden">
      <div className="px-5 py-3 border-b border-s2 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-sub1">年度別の投手成績</h2>
        <span className="text-xs text-sub2">横にスクロールできます</span>
      </div>
      <div className="overflow-x-auto">
        <table className="border-collapse w-full">
          <thead>
            <tr className="bg-lv2">
              <th className={stickyTh}>年度</th>
              {PIT_COLS.map(c => <th key={c.label} className={th}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.pitRows.map(row => (
              <tr key={row.season} className="hover:bg-lv2/60 transition-colors">
                <td className={`${stickyTd} bg-lv1 text-main`}>{row.season}</td>
                {PIT_COLS.map(c => (
                  <td key={c.label} className={`${td} ${c.emphasis ? 'font-semibold text-accent' : ''}`}>{c.get(row.stats)}</td>
                ))}
              </tr>
            ))}
            <tr className="bg-theme/10 border-t-2 border-theme/40">
              <td className={`${stickyTd} bg-lv1 text-main`}>通算</td>
              {PIT_COLS.map(c => (
                <td key={c.label} className={`${td} font-bold ${c.emphasis ? 'text-accent' : ''}`}>{c.get(data.careerPit)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** 年度別チーム戦績（U-6c で分析 › 全体サマリーへ移す。それまでは打撃の年度別の下に置く） */
export function YearlyTeamRecord({ data }: { data: YearlyData }) {
  if (data.batRows.length === 0) return null
  return (
    <section className="bg-lv1 rounded-xl border border-s2 overflow-hidden">
      <div className="px-5 py-3 border-b border-s2">
        <h2 className="text-sm font-semibold text-sub1">年度別チーム戦績</h2>
      </div>
      <div className="divide-y divide-s2">
        {data.batRows.map(row => {
          const { w, l, d } = row.teamRecord
          const total = w + l
          const rate = total > 0 ? (w / total).toFixed(3).replace(/^0/, '') : '---'
          const winPct = total > 0 ? (w / total) * 100 : 0
          return (
            <div key={row.season} className="px-5 py-3 flex items-center gap-4">
              <span className="text-sm font-semibold text-main w-14 shrink-0">{row.season}</span>
              <div className="flex-1 min-w-0">
                <div className="h-2 rounded-full bg-lv2 overflow-hidden flex">
                  <div className="h-full bg-pos-t/70" style={{ width: `${winPct}%` }} />
                  <div className="h-full bg-neg-t/50" style={{ width: `${100 - winPct}%` }} />
                </div>
              </div>
              <span className="text-xs text-sub1 shrink-0 tabular-nums">
                {w}勝{l}敗{d > 0 ? `${d}分` : ''}
                <span className="text-sub2 ml-1.5">勝率{rate}</span>
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
