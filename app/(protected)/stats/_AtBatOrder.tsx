'use client'

// 「深掘り」タブの打席別。その試合の何打席目かで打撃成績を分け、通算とシーズンごとに見せる。
import { useMemo, useState } from 'react'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import { fmtAvg, fmtDec } from '@/lib/stats'
import type { BattingStats } from '@/lib/supabase/types'
import type { RecordGame } from '@/lib/stadium-record'
import { bestSlots, MIN_SLOT_AB, SLOTS, slotLines, type SlotLine } from '@/lib/at-bat-order'

const CARD = 'rounded-xl border border-s2 bg-lv1 p-4'
const H2 = 'text-sm font-semibold text-main'
const mix = (pct: number) => `color-mix(in srgb, var(--theme) ${pct}%, var(--bg_lv1))`
const rate = (v: number | null) => (v === null ? '–' : fmtAvg(v))
const ops = (v: number | null) => (v === null ? '–' : fmtDec(v, 3).replace(/^0/, ''))

type Metric = 'avg' | 'ops' | 'hrs'
const METRICS: Record<Metric, { label: string; get: (s: BattingStats) => number | null; fmt: (s: BattingStats) => string }> = {
  avg: { label: '打率', get: s => s.avg, fmt: s => rate(s.avg) },
  ops: { label: 'OPS', get: s => s.ops, fmt: s => ops(s.ops) },
  hrs: { label: '本塁打', get: s => s.hrs, fmt: s => (s.pa === 0 ? '–' : String(s.hrs)) },
}

export default function AtBatOrder({ games }: { games: RecordGame[] }) {
  const { career, seasons } = useMemo(() => slotLines(games), [games])
  const [picked, setPicked] = useState('all')

  if (career.all.pa === 0) {
    return <div className={`${CARD} py-12 text-center text-sm text-sub2`}>打席を記録すると、ここに打席別の成績が出ます</div>
  }
  // チームを替えて、選んでいた年の記録がなくなったときは通算に戻す
  const season = seasons.find(s => String(s.season) === picked)
  const line = season ?? career
  const name = season ? `${season.season}年` : '通算'

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-main">打席別の打撃成績</h2>
          <p className="mt-0.5 text-sm text-sub1">その試合の何打席目かで分けた成績です。</p>
        </div>
        <select
          value={season ? picked : 'all'} aria-label="集計する範囲" onChange={e => setPicked(e.target.value)}
          className="h-11 shrink-0 rounded-xl border border-s2 bg-lv1 pl-3 pr-7 text-sm text-main focus:outline-none focus:ring-2 focus:ring-theme"
        >
          <option value="all">通算</option>
          {seasons.map(s => <option key={s.season} value={String(s.season)}>{s.season}年</option>)}
        </select>
      </div>
      <AvgBars line={line} name={name} />
      <Detail line={line} name={name} />
      <SeasonGrid career={career} seasons={seasons} />
    </div>
  )
}

function AvgBars({ line, name }: { line: SlotLine; name: string }) {
  const best = bestSlots(line, s => s.avg)
  const max = Math.max(0.001, line.all.avg ?? 0, ...line.slots.map(s => s.avg ?? 0))
  return (
    <section className={CARD} aria-label="打席別の打率">
      <h2 className={H2}>打席別の打率 <span className="text-xs font-normal text-sub2">{name}</span></h2>
      {best.length > 0 && (
        <p className="mt-1 text-sm text-sub1">
          一番打てるのは<b className="text-theme">{best.map(i => SLOTS[i].label).join('と')}</b>（{rate(line.slots[best[0]].avg)}）です。
        </p>
      )}
      <ul className="mt-3 space-y-2">
        {line.slots.map((s, i) => (
          <li key={SLOTS[i].label} className="grid grid-cols-[4.25rem_1fr_2.5rem] items-center gap-x-2 text-sm tabular-nums">
            <span className="whitespace-nowrap text-main">{SLOTS[i].label}</span>
            <span className="relative h-6 overflow-hidden rounded bg-lv2" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded" style={{
                width: `${((s.avg ?? 0) / max) * 100}%`,
                background: best.includes(i) ? 'var(--theme)' : mix(s.ab < MIN_SLOT_AB ? 20 : 45),
              }} />
              {line.all.avg !== null && <span className="absolute inset-y-0 border-l border-dashed border-main" style={{ left: `${Math.min(0.995, line.all.avg / max) * 100}%` }} />}
            </span>
            <span className={`text-right font-bold ${best.includes(i) ? 'text-theme' : 'text-main'}`}>{rate(s.avg)}</span>
            <span className="col-start-2 text-xs text-sub1">{s.pa === 0 ? '打席なし' : `${s.ab}打数${s.hits}安打`}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-sub2 leading-relaxed">
        点線は全打席の打率 {rate(line.all.avg)} です。
        {line.slots.some(s => s.pa > 0 && s.ab < MIN_SLOT_AB) && `色の薄い打席は${MIN_SLOT_AB}打数未満のため、比べる対象から外しています。`}
      </p>
    </section>
  )
}

type Row = { label: string; fmt: (s: BattingStats) => string; get?: (s: BattingStats) => number | null; low?: boolean }
const per = (n: number, d: number) => (d > 0 ? n / d : null)
const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`)
const ROWS: Row[] = [
  { label: '打席', fmt: s => String(s.pa) },
  { label: '打率', fmt: s => rate(s.avg), get: s => s.avg },
  { label: '出塁率', fmt: s => rate(s.obp), get: s => s.obp },
  { label: '長打率', fmt: s => rate(s.slg), get: s => s.slg },
  { label: 'OPS', fmt: s => ops(s.ops), get: s => s.ops },
  { label: '四死球率', fmt: s => pct(per(s.walks + s.hbp, s.pa)), get: s => per(s.walks + s.hbp, s.pa) },
  { label: '三振率', fmt: s => pct(per(s.strikeouts, s.pa)), get: s => per(s.strikeouts, s.pa), low: true },
  { label: '安打', fmt: s => String(s.hits) },
  { label: '二塁打', fmt: s => String(s.doubles) },
  { label: '三塁打', fmt: s => String(s.triples) },
  { label: '本塁打', fmt: s => String(s.hrs) },
  { label: '打点', fmt: s => String(s.rbi) },
  { label: '盗塁', fmt: s => String(s.sb) },
]
const TH = 'py-2 text-right font-medium whitespace-nowrap'

function Detail({ line, name }: { line: SlotLine; name: string }) {
  return (
    <section className={CARD} aria-label="打席別のくわしい成績">
      <h2 className={H2}>くわしい成績 <span className="text-xs font-normal text-sub2">{name}</span></h2>
      <table className="mt-2 w-full table-fixed text-right text-xs tabular-nums">
        <thead>
          <tr className="border-b border-s2 text-sub2">
            <th className="w-[3.5rem]"><span className="sr-only">項目</span></th>
            {SLOTS.map(s => <th key={s.label} scope="col" className={TH}>{s.short}</th>)}
            <th scope="col" className={TH}>全打席</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(r => {
            const best = r.get ? bestSlots(line, r.get, !r.low) : []
            return (
              <tr key={r.label} className="border-b border-s2 text-main last:border-0">
                <th scope="row" className="py-2 text-left font-medium whitespace-nowrap text-sub1">{r.label}</th>
                {line.slots.map((s, i) => <td key={i} className={best.includes(i) ? 'font-bold text-theme' : ''}>{s.pa === 0 ? '–' : r.fmt(s)}</td>)}
                <td className="text-sub1">{r.fmt(line.all)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-sub2 leading-relaxed">率の項目は、{MIN_SLOT_AB}打数以上の中で一番良い打席に色を付けています（三振率は低いほど良い）。</p>
    </section>
  )
}

function SeasonGrid({ career, seasons }: { career: SlotLine; seasons: SlotLine[] }) {
  const [metric, setMetric] = useState<Metric>('avg')
  const m = METRICS[metric]
  const row = (l: SlotLine) => {
    // 本数は打数が少なくても事実なので、打数の条件を付けない
    const top = metric === 'hrs' ? Math.max(...l.slots.map(s => s.hrs)) : 0
    const best = metric === 'hrs' ? l.slots.flatMap((s, i) => (top > 0 && s.hrs === top ? [i] : [])) : bestSlots(l, m.get)
    return (
      <tr key={l.season ?? 'all'}>
        <th scope="row" className="text-left font-medium text-sub1 whitespace-nowrap">{l.season ?? '通算'}</th>
        {l.slots.map((s, i) => (
          <td key={i} className={`h-10 rounded-md ${best.includes(i) ? 'font-bold text-main' : metric !== 'hrs' && s.ab < MIN_SLOT_AB ? 'bg-lv2 text-sub2' : 'bg-lv2 text-main'}`}
            style={best.includes(i) ? { background: mix(35) } : undefined}>{m.fmt(s)}</td>
        ))}
        <td className="text-sub1">{m.fmt(l.all)}</td>
      </tr>
    )
  }
  return (
    <section className={CARD} aria-label="シーズンごとの打席別成績">
      <h2 className={H2}>シーズンごとの比較</h2>
      <div className="mt-3">
        <SegmentedControl<Metric> size="sm" ariaLabel="比べる項目" value={metric} onChange={setMetric}
          options={(Object.keys(METRICS) as Metric[]).map(k => ({ value: k, label: METRICS[k].label }))} />
      </div>
      <table className="mt-3 w-full table-fixed border-separate border-spacing-0.5 text-center text-xs tabular-nums">
        <thead>
          <tr className="text-sub2">
            <th className="w-10"><span className="sr-only">シーズン</span></th>
            {SLOTS.map(s => <th key={s.label} scope="col" className="pb-1 font-medium whitespace-nowrap">{s.short}</th>)}
            <th scope="col" className="pb-1 font-medium whitespace-nowrap">全打席</th>
          </tr>
        </thead>
        <tbody>{seasons.map(row)}{seasons.length > 1 && row(career)}</tbody>
      </table>
      <p className="mt-2 text-xs text-sub2 leading-relaxed">
        色が付いているのが、その年に一番{metric === 'hrs' ? '多い' : '良い'}打席です。{metric !== 'hrs' && `文字の薄い打席は${MIN_SLOT_AB}打数未満です。`}
      </p>
    </section>
  )
}
