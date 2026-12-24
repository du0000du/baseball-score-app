'use client'

// 「深掘り」タブの投手の軸。登板をいくつかに分けた投手成績を、通算とシーズンごとに見せる。
// 投げた長さ・登板間隔・対戦相手・球場・月は「分析」の投手分析にあるので、ここでは扱わない。
import { useMemo, useState } from 'react'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import { fmtERA, formatIP } from '@/lib/stats'
import { MIN_OUTS, shortDate, type RecordGame } from '@/lib/stadium-record'
import {
  bestOutingSlots, BY_FREE_PASSES, BY_OWN_BATTING, BY_PREVIOUS_OUTING, nextSlot, outingLines, toAppearances,
  type Appearance, type OutingLine, type OutingSplitDef, type OutingStats,
} from '@/lib/outing-splits'

const CARD = 'rounded-xl border border-s2 bg-lv1 p-4'
const H2 = 'text-sm font-semibold text-main'
const TH = 'py-2 text-right font-medium whitespace-nowrap'
const MIN_IP = MIN_OUTS / 3
const mix = (pct: number) => `color-mix(in srgb, var(--theme) ${pct}%, var(--bg_lv1))`
const era = (v: number | null) => (v === null ? '–' : fmtERA(v))
const dec = (v: number | null, d = 1) => (v === null ? '–' : v.toFixed(d))
const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`)

interface View { def: OutingSplitDef; title: string; description: string; note?: string }
const PREVIOUS: View = {
  def: BY_PREVIOUS_OUTING, title: '前の登板別の投手成績',
  description: '1つ前の登板の失点で分けた成績です。一番はじめの登板は含みません。',
}
const FREE: View = {
  def: BY_FREE_PASSES, title: '四死球の数別の投手成績', description: 'その登板で出した四死球の数で分けた成績です。',
  note: '長く投げた登板ほど四死球の数は増えやすいので、投球回も合わせて見てください。',
}
const BATTING: View = {
  def: BY_OWN_BATTING, title: '自分の打撃別の投手成績', description: '同じ試合で自分が打ったヒットの数で分けた成績です。打席のない試合は含みません。',
}

export const PreviousOuting = ({ games }: { games: RecordGame[] }) => <Splits games={games} view={PREVIOUS} />
export const FreePasses = ({ games }: { games: RecordGame[] }) => <Splits games={games} view={FREE} />
export const OwnBatting = ({ games }: { games: RecordGame[] }) => <Splits games={games} view={BATTING} />

function Splits({ games, view }: { games: RecordGame[]; view: View }) {
  const list = useMemo(() => toAppearances(games), [games])
  const { career, seasons } = useMemo(() => outingLines(list, view.def), [list, view])
  const [picked, setPicked] = useState('all')

  if (career.all.outings === 0) {
    return (
      <div className={`${CARD} py-12 text-center text-sm text-sub2`}>
        {list.length === 0 ? '投手成績を記録すると、ここに成績が出ます' : 'この見方で分けられる登板がまだありません'}
      </div>
    )
  }
  // チームを替えて、選んでいた年の記録がなくなったときは通算に戻す
  const season = seasons.find(s => String(s.season) === picked)
  const line = season ?? career
  const name = season ? `${season.season}年` : '通算'

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-main">{view.title}</h2>
          <p className="mt-0.5 text-sm text-sub1">{view.description}</p>
        </div>
        <select
          value={season ? picked : 'all'} aria-label="集計する範囲" onChange={e => setPicked(e.target.value)}
          className="h-11 shrink-0 rounded-xl border border-s2 bg-lv1 pl-3 pr-7 text-sm text-main focus:outline-none focus:ring-2 focus:ring-theme"
        >
          <option value="all">通算</option>
          {seasons.map(s => <option key={s.season} value={String(s.season)}>{s.season}年</option>)}
        </select>
      </div>
      {view.def === BY_PREVIOUS_OUTING && <NextOuting list={list} career={career} />}
      <EraBars line={line} name={name} view={view} />
      <Detail line={line} name={name} view={view} />
      <SeasonGrid career={career} seasons={seasons} view={view} />
    </div>
  )
}

/** 最後の登板から見て、次の登板がどの区分になるか */
function NextOuting({ list, career }: { list: Appearance[]; career: OutingLine }) {
  const next = nextSlot(list)
  if (!next) return null
  const { ps, game } = next.last.outing
  const s = career.slots[next.slot]
  return (
    <section className={CARD} aria-label="次の登板">
      <h2 className={H2}>次の登板は「{BY_PREVIOUS_OUTING.slots[next.slot].label}」</h2>
      <p className="mt-1 text-sm text-sub1">
        前回（{shortDate(game.game_date)}）は{formatIP(ps.innings_pitched)}回{ps.runs_allowed === 0 ? '無失点' : `${ps.runs_allowed}失点`}でした。
        {s.outings > 0 && <>同じ状況の{s.outings}登板では、防御率<b className="text-main">{era(s.era)}</b>、無失点が{s.scoreless}回です。</>}
      </p>
    </section>
  )
}

function EraBars({ line, name, view }: { line: OutingLine; name: string; view: View }) {
  const { slots } = view.def
  const best = bestOutingSlots(line, s => s.era, false)
  const max = Math.max(0.01, line.all.era ?? 0, ...line.slots.map(s => s.era ?? 0))
  const thin = line.slots.some(s => s.outings > 0 && s.outs < MIN_OUTS)
  return (
    <section className={CARD} aria-label="防御率の比較">
      <h2 className={H2}>防御率の比較 <span className="text-xs font-normal text-sub2">{name}・短いほど良い</span></h2>
      {best.length > 0 && (
        <p className="mt-1 text-sm text-sub1">
          一番抑えているのは<b className="text-theme">{best.map(i => slots[i].label).join('と')}</b>（{era(line.slots[best[0]].era)}）です。
        </p>
      )}
      <ul className="mt-3 space-y-2">
        {line.slots.map((s, i) => (
          <li key={slots[i].label} className="grid grid-cols-[6.25rem_1fr_2.75rem] items-center gap-x-2 text-sm tabular-nums">
            <span className="whitespace-nowrap text-main">{slots[i].label}</span>
            <span className="relative h-6 overflow-hidden rounded bg-lv2" aria-hidden>
              {s.era !== null && (
                <span className="absolute inset-y-0 left-0 min-w-0.5 rounded" style={{
                  width: `${(s.era / max) * 100}%`,
                  background: best.includes(i) ? 'var(--theme)' : mix(s.outs < MIN_OUTS ? 20 : 45),
                }} />
              )}
              {line.all.era !== null && <span className="absolute inset-y-0 border-l border-dashed border-main" style={{ left: `${Math.min(0.99, line.all.era / max) * 100}%` }} />}
            </span>
            <span className={`text-right font-bold ${best.includes(i) ? 'text-theme' : 'text-main'}`}>{era(s.era)}</span>
            <span className="col-start-2 text-xs text-sub1 whitespace-nowrap">{s.outings === 0 ? '登板なし' : `${s.outings}登板・${formatIP(s.outs)}回`}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-sub2 leading-relaxed">
        点線は全体の防御率 {era(line.all.era)}（7回換算）です。
        {thin && `色の薄い棒は${MIN_IP}回未満のため、比べる対象から外しています。`}{view.note}
      </p>
    </section>
  )
}

type Row = { label: string; fmt: (s: OutingStats) => string; get?: (s: OutingStats) => number | null; high?: boolean }
const ROWS: Row[] = [
  { label: '登板', fmt: s => String(s.outings) },
  { label: '投球回', fmt: s => formatIP(s.outs) },
  { label: '防御率', fmt: s => era(s.era), get: s => s.era },
  { label: '奪三振', fmt: s => dec(s.k7), get: s => s.k7, high: true },
  { label: '四死球', fmt: s => dec(s.free7), get: s => s.free7 },
  { label: '被安打', fmt: s => dec(s.hits7), get: s => s.hits7 },
  { label: '被本塁打', fmt: s => dec(s.hr7, 2), get: s => s.hr7 },
  { label: '残塁率', fmt: s => pct(s.strand), get: s => s.strand, high: true },
  { label: '無失点', fmt: s => `${s.scoreless}回` },
  { label: '勝–負', fmt: s => `${s.wins}–${s.losses}` },
]

function Detail({ line, name, view }: { line: OutingLine; name: string; view: View }) {
  return (
    <section className={CARD} aria-label="くわしい成績">
      <h2 className={H2}>くわしい成績 <span className="text-xs font-normal text-sub2">{name}</span></h2>
      <table className="mt-2 w-full table-fixed text-right text-xs tabular-nums">
        <thead>
          <tr className="border-b border-s2 text-sub2">
            <th className="w-[3.25rem]"><span className="sr-only">項目</span></th>
            {view.def.slots.map(s => <th key={s.label} scope="col" className={TH}>{s.short}</th>)}
            <th scope="col" className={`${TH} w-[2.75rem]`}>全体</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(r => {
            // 四死球の数で分けた表で、四死球が一番少ない列に色を付けても意味がない
            const best = r.get && !(view.def === BY_FREE_PASSES && r.label === '四死球') ? bestOutingSlots(line, r.get, !!r.high) : []
            return (
              <tr key={r.label} className="border-b border-s2 text-main last:border-0">
                <th scope="row" className="py-2 text-left font-medium whitespace-nowrap text-sub1">{r.label}</th>
                {line.slots.map((s, i) => <td key={i} className={best.includes(i) ? 'font-bold text-theme' : ''}>{s.outings === 0 ? '–' : r.fmt(s)}</td>)}
                <td className="text-sub1">{r.fmt(line.all)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-sub2 leading-relaxed">
        奪三振・四死球・被安打・被本塁打は7回あたりの数です。残塁率は、出した走者をかえさなかった割合の目安です。{MIN_IP}回以上の中で一番良いところに色を付けています。
      </p>
    </section>
  )
}

type Metric = 'era' | 'k7' | 'hits7'
const METRICS: Record<Metric, { label: string; get: (s: OutingStats) => number | null; fmt: (s: OutingStats) => string; high: boolean }> = {
  era: { label: '防御率', get: s => s.era, fmt: s => era(s.era), high: false },
  k7: { label: '奪三振', get: s => s.k7, fmt: s => dec(s.k7), high: true },
  hits7: { label: '被安打', get: s => s.hits7, fmt: s => dec(s.hits7), high: false },
}

function SeasonGrid({ career, seasons, view }: { career: OutingLine; seasons: OutingLine[]; view: View }) {
  const [metric, setMetric] = useState<Metric>('era')
  const m = METRICS[metric]
  const row = (l: OutingLine) => {
    const best = bestOutingSlots(l, m.get, m.high)
    return (
      <tr key={l.season ?? 'all'}>
        <th scope="row" className="text-left font-medium text-sub1 whitespace-nowrap">{l.season ?? '通算'}</th>
        {l.slots.map((s, i) => (
          <td key={i} className={`h-10 rounded-md ${best.includes(i) ? 'font-bold text-main' : s.outs < MIN_OUTS ? 'bg-lv2 text-sub2' : 'bg-lv2 text-main'}`}
            style={best.includes(i) ? { background: mix(35) } : undefined}>{m.fmt(s)}</td>
        ))}
        <td className="text-sub1">{m.fmt(l.all)}</td>
      </tr>
    )
  }
  return (
    <section className={CARD} aria-label="シーズンごとの比較">
      <h2 className={H2}>シーズンごとの比較</h2>
      <div className="mt-3">
        <SegmentedControl<Metric> size="sm" ariaLabel="比べる項目" value={metric} onChange={setMetric}
          options={(Object.keys(METRICS) as Metric[]).map(k => ({ value: k, label: METRICS[k].label }))} />
      </div>
      <table className="mt-3 w-full table-fixed border-separate border-spacing-0.5 text-center text-xs tabular-nums">
        <thead>
          <tr className="text-sub2">
            <th className="w-10"><span className="sr-only">シーズン</span></th>
            {view.def.slots.map(s => <th key={s.label} scope="col" className="pb-1 font-medium whitespace-nowrap">{s.short}</th>)}
            <th scope="col" className="pb-1 font-medium whitespace-nowrap">全体</th>
          </tr>
        </thead>
        <tbody>{seasons.map(row)}{seasons.length > 1 && row(career)}</tbody>
      </table>
      <p className="mt-2 text-xs text-sub2 leading-relaxed">
        色が付いているのが、その年に一番良いところです。文字の薄いところは{MIN_IP}回未満です。{metric !== 'era' && '数字は7回あたりです。'}
      </p>
    </section>
  )
}
