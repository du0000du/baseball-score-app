'use client'

// 分析 → 打撃分析に出す「月別の打率とHR」（推移）と「球場別HRランキング」（条件別）。
// 1シーズンだけでは打数が少なく傾向が見えないので、はじめは全シーズンの合計を出す。
import { useState } from 'react'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import { fmtAvg } from '@/lib/stats'
import {
  bestMonths, monthlyBySeason, monthlyLines, stadiumHrRanking, topHrMonths, type InsightGame,
} from '@/lib/hitting-insights'

interface Props {
  /** 全シーズンの試合（チームだけで絞ったもの）。読めていなければ null */
  careerGames: InsightGame[] | null
  /** 画面上部のシーズンと絞り込みを反映した試合 */
  games: InsightGame[]
  /** games の呼び名（「2026年」など）。全シーズンと同じ内容なら null */
  scopeLabel: string | null
}

const CARD = 'rounded-xl border border-s2 bg-lv1 p-4'
const H2 = 'text-sm font-semibold text-main'
const mix = (v: string, pct: number) => `color-mix(in srgb, var(${v}) ${Math.round(pct)}%, var(--bg_lv1))`
const monthNames = (ms: { month: number }[]) =>
  ms.length > 3 ? `${ms.slice(0, 3).map(m => m.month).join('・')}月ほか` : `${ms.map(m => m.month).join('・')}月`

type Scope = 'career' | 'selected'

function useScope({ careerGames, games, scopeLabel }: Props) {
  const [picked, setPicked] = useState<Scope>('career')
  const canSwitch = careerGames !== null && scopeLabel !== null
  const scope: Scope = careerGames === null ? 'selected' : scopeLabel === null ? 'career' : picked
  return {
    scope,
    shown: scope === 'career' ? careerGames! : games,
    control: canSwitch ? (
      <SegmentedControl<Scope>
        className="mt-3" size="sm" ariaLabel="集計する範囲" value={scope} onChange={setPicked}
        options={[{ value: 'career', label: '全シーズン' }, { value: 'selected', label: scopeLabel! }]}
      />
    ) : null,
  }
}

export function MonthlyHittingCard(props: Props) {
  const { scope, shown, control } = useScope(props)
  const lines = monthlyLines(shown)
  const totalAb = lines.reduce((s, l) => s + l.ab, 0)
  const totalAvg = totalAb > 0 ? lines.reduce((s, l) => s + l.hits, 0) / totalAb : null
  const minAb = scope === 'career' ? 10 : 5
  const best = bestMonths(lines, minAb)
  const hrTop = topHrMonths(lines)
  // 棒の右端。5割を基準にし、それより高い月があれば合わせて広げる
  const max = Math.max(0.5, ...lines.map(l => l.avg ?? 0))
  const { seasons, rows } = monthlyBySeason(shown)

  return (
    <>
      <section className={CARD} aria-label="月別の打率とHR">
        <h2 className={H2}>月別の打率とHR</h2>
        {control}
        {totalAvg === null ? (
          <p className="py-8 text-center text-sm text-sub2">打席を記録すると表示されます</p>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-lv2 p-3">
                <div className="text-xs text-sub1">打率が一番高い月</div>
                {best.length > 0 ? (
                  <>
                    <div className="mt-0.5 text-xl font-bold text-theme">{monthNames(best)}</div>
                    <div className="text-xs text-sub1 tabular-nums">{fmtAvg(best[0].avg)}{best.length === 1 && `（${best[0].ab}打数${best[0].hits}安打）`}</div>
                  </>
                ) : <div className="mt-1 text-sm text-sub2">打数が増えると出ます</div>}
              </div>
              <div className="rounded-lg bg-lv2 p-3">
                <div className="text-xs text-sub1">HRが一番多い月</div>
                {hrTop.length > 0 ? (
                  <>
                    <div className="mt-0.5 text-xl font-bold text-accent">{monthNames(hrTop)}</div>
                    <div className="text-xs text-sub1 tabular-nums">{hrTop.length > 1 && '各'}{hrTop[0].hrs}本</div>
                  </>
                ) : <div className="mt-1 text-sm text-sub2">まだHRがありません</div>}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-[2rem_1fr_2.5rem_2.75rem_1.5rem] gap-x-1.5 text-right text-xs text-sub2" aria-hidden>
              <span /><span /><span>打率</span><span>安/打数</span><span>HR</span>
            </div>
            <ul className="mt-1">
              {lines.map(l => {
                const isBest = best.some(b => b.month === l.month)
                const isHrTop = hrTop.some(b => b.month === l.month)
                return (
                  <li key={l.month} className="grid grid-cols-[2rem_1fr_2.5rem_2.75rem_1.5rem] items-center gap-x-1.5 h-7 text-right text-xs tabular-nums">
                    <span className={isBest ? 'font-bold text-theme' : 'text-sub1'}>{l.month}月</span>
                    {l.avg === null ? (
                      <span className="col-span-4 pl-1 text-left text-sub2">打数なし</span>
                    ) : (
                      <>
                        <span className="relative block h-full" aria-hidden>
                          <span
                            className="absolute inset-y-1 left-0 rounded-r"
                            style={{ width: `${(l.avg / max) * 100}%`, background: isBest ? 'var(--theme)' : mix('--theme', l.ab < minAb ? 20 : 45) }}
                          />
                          {/* 平均の線。行の高さいっぱいに引き、縦につながって見えるようにする */}
                          <span className="absolute inset-y-0 border-l border-dashed border-main" style={{ left: `${((totalAvg ?? 0) / max) * 100}%` }} />
                        </span>
                        <span className={isBest ? 'font-bold text-theme' : 'font-semibold text-main'}>{fmtAvg(l.avg)}</span>
                        <span className="text-sub1"><span className="sr-only">安打と打数 </span>{l.hits}/{l.ab}</span>
                        <span className={l.hrs === 0 ? 'text-sub2' : isHrTop ? 'font-bold text-accent' : 'font-semibold text-main'}><span className="sr-only">HR </span>{l.hrs}</span>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-xs text-sub2 leading-relaxed">
              点線は{scope === 'career' ? '全シーズン' : props.scopeLabel}の打率 {fmtAvg(totalAvg)}。
              {lines.some(l => l.ab > 0 && l.ab < minAb) && `色の薄い月は${minAb}打数未満のため、「一番高い月」の対象外です。`}
            </p>
          </>
        )}
      </section>

      {scope === 'career' && seasons.length >= 2 && (
        <section className={CARD} aria-label="月別の打率とHR（年ごと）">
          <h2 className={H2}>年ごとの変化</h2>
          <p className="mt-0.5 text-xs text-sub2">色が濃いほど高い打率です。下の数字はHRの本数です。</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full table-fixed border-separate border-spacing-0.5 text-center text-xs tabular-nums" style={{ minWidth: `${2 + seasons.length * 3}rem` }}>
              <thead>
                <tr className="text-sub1">
                  <th className="w-8"><span className="sr-only">月</span></th>
                  {seasons.map(s => <th key={s} scope="col" className="pb-1 font-medium">{s}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.month}>
                    <th scope="row" className="text-right pr-1 font-medium text-sub1 whitespace-nowrap">{r.month}月</th>
                    {r.cells.map((c, i) => (
                      <td
                        key={seasons[i]}
                        className="h-10 rounded-md text-main leading-tight"
                        style={{ background: c.avg === null ? 'var(--bg_lv2)' : mix('--theme', Math.min(c.avg, 0.6) * 70) }}
                      >
                        {c.avg === null ? <span className="text-sub2">–</span> : <span className="font-semibold">{fmtAvg(c.avg)}</span>}
                        {c.hrs > 0 && <span className="block font-bold">HR {c.hrs}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-sub2">1か月だけでは打数が少ないので、年ごとの差は目安です。</p>
        </section>
      )}
    </>
  )
}

export function StadiumHrCard(props: Props) {
  const { shown, control } = useScope(props)
  const { ranking, noHrCount, unknownHrs } = stadiumHrRanking(shown)
  const top = ranking[0]?.hrs ?? 1

  return (
    <section className={CARD} aria-label="球場別HRランキング">
      <h2 className={H2}>球場別HRランキング</h2>
      {control}
      {ranking.length === 0 ? (
        <p className="py-8 text-center text-sm text-sub2">{unknownHrs > 0 ? '球場を登録した試合のHRがありません' : 'まだHRがありません'}</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {ranking.map(r => (
            <li key={r.key} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-2">
              <span className={`text-center text-lg font-bold tabular-nums ${r.rank === 1 ? 'text-accent' : 'text-sub1'}`}>{r.rank}</span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-main break-words">{r.name}</span>
                <span className="mt-1 block h-2 rounded-full bg-lv2" aria-hidden>
                  <span className="block h-2 rounded-full" style={{ width: `${(r.hrs / top) * 100}%`, background: r.rank === 1 ? 'var(--accent)' : mix('--accent', 55) }} />
                </span>
                <span className="mt-1 block text-xs text-sub1 tabular-nums">
                  {r.games}試合{r.pa}打席・{Number(r.paPerHr.toFixed(1))}打席に1本
                </span>
              </span>
              <span className="text-xl font-bold text-main tabular-nums">{r.hrs}<span className="ml-0.5 text-xs font-normal text-sub1">本</span></span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-xs text-sub2 leading-relaxed">
        本数の多い順です。同じ本数なら、少ない打席で出ている球場が上になります。
        {ranking.length > 0 && noHrCount > 0 && `ほかの${noHrCount}球場は0本です。`}
        {unknownHrs > 0 && `球場の登録がない試合のHR ${unknownHrs}本は含みません。`}
      </p>
    </section>
  )
}
