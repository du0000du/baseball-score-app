'use client'

// U-6c: 分析タブで新しく作る部品
//  - 全体サマリー：主要指標（打率・OPS・防御率・チーム勝率）、実績バッジ
//  - 投手分析：登板結果の内訳（ほかは _PitchingInsights.tsx）
// どれも今あるデータから計算するだけ（DB 変更なし）。
import RecordIcon from '@/app/(protected)/_components/ui/RecordIcon'
import StatCard from '@/app/(protected)/_components/ui/StatCard'
import { BADGES } from '@/lib/badges'
import { fmtAvg, fmtDec, fmtERA, formatIP } from '@/lib/stats'
import type { BattingStats, PitchingStat, PitchingStats } from '@/lib/supabase/types'

const card = 'bg-lv1 rounded-xl shadow-sm border border-s2'
const h2 = 'text-sm font-semibold text-sub1 mb-3'

/** 全体サマリーの主要指標。打者・投手・チームを1列に並べる（投手は登板があるときだけ） */
export function SummaryKpis({ stats, pStats, wins, losses, draws }: {
  stats: BattingStats; pStats: PitchingStats; wins: number; losses: number; draws: number
}) {
  const rate = wins + losses > 0 ? (wins / (wins + losses)).toFixed(3).replace(/^0/, '') : '---'
  return (
    <div className="grid grid-cols-2 gap-2">
      <StatCard label="打率（打者）" value={fmtAvg(stats.avg)} compare={`${stats.hits}安打 / ${stats.ab}打数`} />
      <StatCard label="OPS（打者）" value={stats.ops === null ? '---' : fmtDec(stats.ops, 3).replace(/^0/, '')} compare={`本塁打 ${stats.hrs}・打点 ${stats.rbi}`} />
      {pStats.games > 0
        ? <StatCard label="防御率（投手）" value={fmtERA(pStats.era)} compare={`${pStats.games}登板 ${formatIP(pStats.innings_pitched)}回`} />
        : <StatCard label="防御率（投手）" value="---" compare="登板なし" />}
      <StatCard label="勝率（チーム）" value={rate} compare={`${wins}勝${losses}敗${draws > 0 ? `${draws}分` : ''}`} />
    </div>
  )
}

/** 実績バッジ（表示中の期間の打撃成績で判定） */
export function BadgesCard({ stats }: { stats: BattingStats }) {
  const earned = BADGES.filter(b => b.cond(stats))
  const rest = BADGES.filter(b => !b.cond(stats))
  return (
    <div className={`${card} p-5`}>
      <h2 className={h2}>実績バッジ <span className="text-xs font-normal text-sub2">{earned.length} / {BADGES.length}</span></h2>
      <div className="flex flex-wrap gap-1.5">
        {earned.map(b => (
          <span key={b.id} className="flex items-center gap-1 text-xs bg-pos text-pos-t rounded-full px-2.5 py-1 font-medium">
            <RecordIcon name={b.icon} className="w-3.5 h-3.5" /><span>{b.label}</span>
          </span>
        ))}
        {rest.map(b => (
          <span key={b.id} className="flex items-center gap-1 text-xs bg-lv2 border border-s2 rounded-full px-2.5 py-1 text-sub2">
            <RecordIcon name={b.icon} className="w-3.5 h-3.5 opacity-50" /><span>{b.label}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

const RESULT_ORDER: { key: PitchingStat['result']; label: string; tone: string }[] = [
  { key: 'win',  label: '勝',       tone: 'bg-pos-t' },
  { key: 'loss', label: '負',       tone: 'bg-neg-t' },
  // セーブはテーマ色にすると、グラウンド（芝の緑）で「勝」と見分けがつかないため濃い灰色にする
  { key: 'save', label: 'セーブ',   tone: 'bg-sub1' },
  { key: 'hold', label: 'ホールド', tone: 'bg-neu-t' },
  { key: 'none', label: '記録なし', tone: 'bg-s1' },
]

/** 投手分析：登板結果の内訳（勝・負・S・H・記録なし） */
export function PitchingResultBreakdown({ pitchingStats }: { pitchingStats: PitchingStat[] }) {
  const total = pitchingStats.length
  if (total === 0) return null
  const rows = RESULT_ORDER.map(r => ({ ...r, n: pitchingStats.filter(p => p.result === r.key).length }))
  return (
    <div className={`${card} p-4`}>
      <h2 className="mb-3 text-sm font-semibold text-main">勝敗の内訳 <span className="text-xs font-normal text-sub2">{total}登板</span></h2>
      <div className="flex h-3 rounded-full overflow-hidden bg-lv2" aria-hidden>
        {rows.filter(r => r.n > 0).map(r => (
          <div key={r.key} className={r.tone} style={{ width: `${(r.n / total) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-5 gap-1 text-center">
        {rows.map(r => (
          <li key={r.key} className="min-w-0">
            <div className="text-lg font-bold text-main tabular-nums">{r.n}</div>
            <div className="text-xs text-sub2 flex items-center justify-center gap-1 truncate">
              <span className={`inline-block w-2 h-2 rounded-full ${r.tone}`} aria-hidden />{r.label}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
