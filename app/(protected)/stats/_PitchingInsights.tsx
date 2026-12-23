'use client'

// 投手分析。失点は「どんな走者を出したか」と「その走者をかえしたか」で決まる、という見方で分ける。
//   内訳：打者との結果、登板ごとの失点、勝敗
//   投球内容：奪三振・四死球・被安打・被本塁打・走者をかえさない力、ベスト登板
//   推移：月別、年ごと、試合ごと（防御率推移）
//   条件別：投げた長さ、登板間隔、対戦相手、球場
import { useState, type ReactNode } from 'react'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import { fmtERA, formatIP } from '@/lib/stats'
import {
  bestOutings, byLength, byMonth, byOpponent, byRest, bySeason, byStadium, facedBreakdown, pitchLine,
  RUN_BANDS, scorelessStreak, type Outing, type PitchLine, type Split,
} from '@/lib/pitching-insights'
import { PitchingResultBreakdown } from './_AnalysisSections'

export type PitchingAnalysis = 'breakdown' | 'quality' | 'trend' | 'conditions'

const CARD = 'rounded-xl border border-s2 bg-lv1 p-4'
const H2 = 'text-sm font-semibold text-main'
const NOTE = 'mt-3 text-xs text-sub2 leading-relaxed'
const mix = (v: string, pct: number) => `color-mix(in srgb, var(${v}) ${Math.round(pct)}%, var(--bg_lv1))`
const dec = (n: number | null, d = 1) => (n === null ? '–' : n.toFixed(d))
const pct = (n: number | null) => (n === null ? '–' : `${Math.round(n * 100)}%`)

type Metric = { key: string; label: string; unit: string; help: string; get: (l: PitchLine) => number | null; fmt: (n: number | null) => string; higherIsBetter: boolean }
const METRICS: Metric[] = [
  { key: 'k', label: '奪三振', unit: '7回あたり', help: '自分の力でアウトを取る', get: l => l.k7, fmt: n => dec(n), higherIsBetter: true },
  { key: 'free', label: '四死球', unit: '7回あたり', help: 'ただで走者を出さない', get: l => l.free7, fmt: n => dec(n), higherIsBetter: false },
  { key: 'hit', label: '被安打', unit: '7回あたり', help: '打たせない', get: l => l.hits7, fmt: n => dec(n), higherIsBetter: false },
  { key: 'hr', label: '被本塁打', unit: '7回あたり', help: '一発を防ぐ', get: l => l.hr7, fmt: n => dec(n, 2), higherIsBetter: false },
  { key: 'strand', label: '走者をかえさない率', unit: '', help: '出した走者を残塁にする', get: l => l.strand, fmt: pct, higherIsBetter: true },
]

interface Props {
  view: PitchingAnalysis
  /** 全シーズンの登板（チームだけで絞ったもの、古い順） */
  career: Outing[]
  /** 画面上部のシーズンと絞り込みを反映した登板（古い順） */
  selected: Outing[]
  /** selected の呼び名。全シーズンと同じ内容なら null */
  scopeLabel: string | null
  /** 試合ごとの防御率のグラフ。登板を渡すと描く */
  renderEraTrend: (outings: Outing[]) => ReactNode
}

export default function PitchingInsights({ view, career: loaded, selected, scopeLabel, renderEraTrend }: Props) {
  // 全シーズン分を読めなかったときは、選んでいる範囲だけで出す
  const career = loaded.length > 0 ? loaded : selected
  const [scope, setScope] = useState<'career' | 'selected'>('career')
  const showSelected = scopeLabel !== null && scope === 'selected'
  const outings = showSelected ? selected : career
  const control = scopeLabel !== null && (
    <SegmentedControl<'career' | 'selected'>
      size="sm" ariaLabel="集計する範囲" value={scope} onChange={setScope}
      options={[{ value: 'career', label: '全シーズン' }, { value: 'selected', label: scopeLabel }]}
    />
  )
  if (career.length === 0) {
    return <div className={`${CARD} py-12 text-center text-sm text-sub2`}>投手成績を記録すると、ここに分析が表示されます</div>
  }
  const empty = outings.length === 0 && <div className={`${CARD} py-12 text-center text-sm text-sub2`}>{scopeLabel}の登板はありません</div>

  if (view === 'quality') {
    return (
      <div className="space-y-4">
        <AbilityCard career={career} selected={selected} scopeLabel={scopeLabel} />
        {control}
        {empty || <><BestOutings outings={outings} /><Records outings={outings} /></>}
      </div>
    )
  }
  return (
    <div className="space-y-4">
      {control}
      {empty || (
        view === 'breakdown' ? (
          <>
            <FacedCard line={pitchLine(outings)} />
            <RunsCard outings={outings} />
            <PitchingResultBreakdown pitchingStats={outings.map(o => o.ps)} />
          </>
        ) : view === 'trend' ? (
          <>
            <MonthlyCard outings={outings} minOuts={showSelected ? 6 : 15} />
            {!showSelected && <SeasonCard outings={outings} />}
            {renderEraTrend(outings)}
          </>
        ) : (
          <>
            <SplitTable title="投げた長さ別" rows={byLength(outings)} head="投球回" note="長く投げた試合ほど、もともと調子がよかった場合もあります。" />
            <SplitTable title="登板間隔別" rows={byRest(outings, career)} head="前回から" />
            <SplitTable title="対戦相手別" rows={byOpponent(outings)} head="相手" limit={8} />
            <SplitTable title="球場別" rows={byStadium(outings)} head="球場" limit={8} />
          </>
        )
      )}
    </div>
  )
}

// ─── 内訳 ─────────────────────────────────────────────────────────────

function FacedCard({ line }: { line: PitchLine }) {
  const b = facedBreakdown(line)
  const outs = [
    { label: '三振', n: b.strikeout, color: 'var(--theme)' },
    { label: '打たせてアウト', n: b.otherOut, color: mix('--theme', 45) },
  ]
  const runners = [
    { label: '四死球', n: b.free, color: mix('--accent', 45) },
    { label: 'ヒット', n: b.hit, color: mix('--accent', 72) },
    { label: '本塁打', n: b.hr, color: 'var(--accent)' },
  ]
  const allowed = b.free + b.hit + b.hr
  const freeShare = allowed > 0 ? b.free / allowed : null
  const group = (title: string, rows: typeof outs) => {
    const n = rows.reduce((s, r) => s + r.n, 0)
    return (
      <div>
        <div className="flex items-baseline justify-between border-b border-s2 pb-1 text-sm font-semibold text-main">
          <span>{title}</span><span className="tabular-nums">{n}人<span className="ml-1.5 text-xs font-normal text-sub1">{pct(line.faced ? n / line.faced : null)}</span></span>
        </div>
        <ul className="mt-1.5 space-y-1.5">
          {rows.map(r => (
            <li key={r.label} className="flex items-center gap-2 text-sm">
              <span className="w-3 h-3 shrink-0 rounded-sm" style={{ background: r.color }} aria-hidden />
              <span className="flex-1 text-sub1">{r.label}</span>
              <span className="font-semibold text-main tabular-nums">{r.n}</span>
              <span className="w-10 text-right text-xs text-sub1 tabular-nums">{pct(line.faced ? r.n / line.faced : null)}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }
  return (
    <section className={CARD} aria-label="打者との結果">
      <h2 className={H2}>打者との結果</h2>
      {freeShare !== null && (
        <p className="mt-1 text-sm text-sub1">
          出した走者の<span className="font-bold text-accent">{pct(freeShare)}が四死球</span>、{pct(1 - freeShare)}がヒットです。
        </p>
      )}
      <div className="mt-3 flex h-6 gap-px overflow-hidden rounded-md" aria-hidden>
        {[...outs, ...runners].filter(r => r.n > 0).map(r => <span key={r.label} style={{ width: `${(r.n / line.faced) * 100}%`, background: r.color }} />)}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{group('アウト', outs)}{group('出した走者', runners)}</div>
      <p className={NOTE}>人数はアウト・被安打・四死球の合計による目安です。失策の走者や併殺は記録がないため含みません。</p>
    </section>
  )
}

function RunsCard({ outings }: { outings: Outing[] }) {
  const max = Math.max(...RUN_BANDS.map(b => outings.filter(o => b.test(o.ps.runs_allowed)).length))
  return (
    <section className={CARD} aria-label="登板ごとの失点">
      <h2 className={H2}>登板ごとの失点 <span className="text-xs font-normal text-sub2">{outings.length}登板</span></h2>
      <ul className="mt-3 space-y-2">
        {RUN_BANDS.map((b, i) => {
          const n = outings.filter(o => b.test(o.ps.runs_allowed)).length
          return (
            <li key={b.label} className="grid grid-cols-[4rem_1fr_2.5rem_2.5rem] items-center gap-x-2 text-sm">
              <span className="text-sub1">{b.label}</span>
              <span className="h-4 rounded bg-lv2" aria-hidden>
                <span className="block h-4 rounded" style={{ width: `${(n / max) * 100}%`, background: i === 0 ? 'var(--theme)' : mix('--theme', 45) }} />
              </span>
              <span className="text-right font-semibold text-main tabular-nums">{n}回</span>
              <span className="text-right text-xs text-sub1 tabular-nums">{pct(n / outings.length)}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// ─── 投球内容 ──────────────────────────────────────────────────────────

function AbilityCard({ career, selected, scopeLabel }: Pick<Props, 'career' | 'selected' | 'scopeLabel'>) {
  // 比べる相手は、選んでいる範囲。全シーズンを選んでいるときは、投げた一番新しい年
  const latest = Math.max(...career.map(o => o.game.season))
  const recent = scopeLabel !== null ? selected : career.filter(o => o.game.season === latest)
  const recentLabel = scopeLabel ?? `${latest}年`
  const all = pitchLine(career)
  const now = pitchLine(recent)
  // 7回あたりの数字は、1試合の偶然で大きく動く。5回に届かないうちは、良し悪しを付けない
  const judge = now.outs >= 15 && recent.length < career.length
  const rows = METRICS.map(m => {
    const a = m.get(all), b = m.get(now)
    const diff = a === null || b === null ? 0 : m.key === 'strand' ? (b - a) * 10 : a === 0 ? (b > 0 ? 1 : 0) : (b - a) / a
    const change = !judge || Math.abs(diff) < 0.1 ? 'same' : (diff > 0) === m.higherIsBetter ? 'better' : 'worse'
    return { ...m, a, b, change }
  })
  return (
    <section className={CARD} aria-label="投球の5つの力">
      <h2 className={H2}>投球の5つの力</h2>
      <p className="mt-0.5 text-xs text-sub2">{recentLabel}と全シーズンを比べます。</p>
      <div className="mt-3 grid grid-cols-[1fr_4.25rem_4.25rem] gap-x-2 border-b border-s2 pb-1 text-right text-xs text-sub1" aria-hidden>
        <span /><span className="break-keep">{recentLabel.replace('・', '・\u200b')}</span><span>全シーズン</span>
      </div>
      <ul className="divide-y divide-s2">
        {rows.map(r => (
          <li key={r.key} className="grid grid-cols-[1fr_4.25rem_4.25rem] items-center gap-x-2 py-2.5">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-main">{r.label}{r.unit && <span className="ml-1 text-xs font-normal text-sub2">{r.unit}</span>}</span>
              <span className="block text-xs text-sub1">{r.help}</span>
            </span>
            <span className="text-right">
              <span className="sr-only">{recentLabel} </span>
              <span className="block text-lg font-bold text-main tabular-nums leading-tight">{r.fmt(r.b)}</span>
              {r.change !== 'same' && (
                <span className={`text-xs font-semibold whitespace-nowrap ${r.change === 'better' ? 'text-pos-t' : 'text-neg-t'}`}>{r.change === 'better' ? '良い' : '課題'}</span>
              )}
            </span>
            <span className="text-right text-sm text-sub1 tabular-nums"><span className="sr-only">全シーズン </span>{r.fmt(r.a)}</span>
          </li>
        ))}
      </ul>
      <p className={NOTE}>
        {judge ? '「良い」「課題」は、全シーズンの自分と比べて1割以上（走者をかえさない率は10ポイント以上）違うときに付きます。'
          : now.outs < 15 && recent.length < career.length ? `${recentLabel}は5回未満のため、良し悪しは付けていません。` : ''}
        走者をかえさない率は、失策の走者を区別できないため目安です。
      </p>
    </section>
  )
}

const shortDate = (d: string) => { const [y, m, day] = d.split('-'); return `${y}/${Number(m)}/${Number(day)}` }

function BestOutings({ outings }: { outings: Outing[] }) {
  const best = bestOutings(outings)
  if (best.length === 0) return null
  return (
    <section className={CARD} aria-label="ベスト登板">
      <h2 className={H2}>ベスト登板</h2>
      <ol className="mt-2 divide-y divide-s2">
        {best.map(({ outing: { ps, game }, score }, i) => (
          <li key={ps.id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-2 py-2.5">
            <span className={`text-center text-lg font-bold tabular-nums ${i === 0 ? 'text-accent' : 'text-sub1'}`}>{i + 1}</span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-main break-words">vs {game.opponent}</span>
              <span className="block text-xs text-sub1 tabular-nums">
                {shortDate(game.game_date)}・{formatIP(ps.innings_pitched)}回 {ps.runs_allowed}失点 {ps.hits_allowed}安打 {ps.strikeouts}奪三振 {ps.walks + ps.hit_batsmen}四死球
              </span>
            </span>
            <span className="text-right text-xl font-bold text-main tabular-nums">{score}<span className="ml-0.5 text-xs font-normal text-sub1">点</span></span>
          </li>
        ))}
      </ol>
      <p className={NOTE}>40点から始め、アウトと奪三振で増え、走者・失点・被本塁打で減ります。大リーグの「ゲームスコア」をもとにした点数です。</p>
    </section>
  )
}

function Records({ outings }: { outings: Outing[] }) {
  const streak = scorelessStreak(outings)
  const items = [
    { label: '最長の投球回', value: formatIP(Math.max(...outings.map(o => o.ps.innings_pitched))), unit: '回' },
    { label: '最多の奪三振', value: Math.max(...outings.map(o => o.ps.strikeouts)), unit: '個' },
    { label: '四死球なしの登板', value: outings.filter(o => o.ps.innings_pitched > 0 && o.ps.walks + o.ps.hit_batsmen === 0).length, unit: '回' },
    { label: '無失点の最長記録', value: streak.longest, unit: '登板' + (streak.current > 0 && streak.current === streak.longest ? '（継続中）' : '') },
  ]
  return (
    <section className={CARD} aria-label="自己記録">
      <h2 className={H2}>自己記録</h2>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        {items.map(it => (
          <div key={it.label} className="rounded-lg bg-lv2 p-3">
            <dt className="text-xs text-sub1">{it.label}</dt>
            <dd className="mt-0.5 text-xl font-bold text-main tabular-nums">{it.value}<span className="ml-0.5 text-xs font-normal text-sub1">{it.unit}</span></dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

// ─── 推移 ─────────────────────────────────────────────────────────────

function MonthlyCard({ outings, minOuts }: { outings: Outing[]; minOuts: number }) {
  const rows = byMonth(outings)
  const total = pitchLine(outings)
  const ok = rows.filter(r => r.line.outs >= minOuts)
  const low = Math.min(...ok.map(r => r.line.era!))
  const best = ok.filter(r => r.line.era === low)
  const kTop = Math.max(...rows.map(r => r.line.k))
  const kMonths = kTop > 0 ? rows.filter(r => r.line.k === kTop) : []
  const max = Math.max(1, ...ok.map(r => r.line.era!), total.era ?? 0)
  const names = (rs: typeof rows) => (rs.length > 3 ? `${rs.slice(0, 3).map(r => r.month).join('・')}月ほか` : `${rs.map(r => r.month).join('・')}月`)
  const COLS = 'grid grid-cols-[2rem_1fr_2.75rem_2.5rem_2.25rem] gap-x-1.5 text-right text-xs'
  return (
    <section className={CARD} aria-label="月別の防御率と奪三振">
      <h2 className={H2}>月別の防御率と奪三振</h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-lv2 p-3">
          <div className="text-xs text-sub1">防御率が一番良い月</div>
          {best.length > 0 ? (
            <><div className="mt-0.5 text-xl font-bold text-theme">{names(best)}</div>
              <div className="text-xs text-sub1 tabular-nums">{fmtERA(low)}{best.length === 1 && `（${formatIP(best[0].line.outs)}回）`}</div></>
          ) : <div className="mt-1 text-sm text-sub2">投球回が増えると出ます</div>}
        </div>
        <div className="rounded-lg bg-lv2 p-3">
          <div className="text-xs text-sub1">奪三振が一番多い月</div>
          {kMonths.length > 0 ? (
            <><div className="mt-0.5 text-xl font-bold text-accent">{names(kMonths)}</div>
              <div className="text-xs text-sub1 tabular-nums">{kMonths.length > 1 && '各'}{kTop}個</div></>
          ) : <div className="mt-1 text-sm text-sub2">まだありません</div>}
        </div>
      </div>
      <div className={`${COLS} mt-4 text-sub2`} aria-hidden><span /><span className="text-left">短いほど良い</span><span>防御率</span><span>投球回</span><span>三振</span></div>
      <ul className="mt-1">
        {rows.map(r => {
          const isBest = best.includes(r)
          const l = r.line
          return (
            <li key={r.month} className={`${COLS} h-7 items-center tabular-nums`}>
              <span className={isBest ? 'font-bold text-theme' : 'text-sub1'}>{r.label}</span>
              {l.outings === 0 ? <span className="col-span-4 pl-1 text-left text-sub2">登板なし</span> : (
                <>
                  <span className="relative block h-full overflow-hidden" aria-hidden>
                    <span className="absolute inset-y-1 left-0 min-w-0.5 rounded-r" style={{
                      width: `${Math.min(1, l.era === null ? 0 : l.era / max) * 100}%`,
                      background: isBest ? 'var(--theme)' : mix('--theme', l.outs < minOuts ? 20 : 45),
                    }} />
                    {total.era !== null && <span className="absolute inset-y-0 border-l border-dashed border-main" style={{ left: `${Math.min(0.99, total.era / max) * 100}%` }} />}
                  </span>
                  <span className={isBest ? 'font-bold text-theme' : 'font-semibold text-main'}>{l.era === null ? '–' : fmtERA(l.era)}</span>
                  <span className="text-sub1">{formatIP(l.outs)}</span>
                  <span className={l.k > 0 && l.k === kTop ? 'font-bold text-accent' : 'text-main'}>{l.k}</span>
                </>
              )}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-sub2 leading-relaxed">
        {total.era !== null && `点線は全体の防御率 ${fmtERA(total.era)}（7回換算）。`}
        {rows.some(r => r.line.outings > 0 && r.line.outs < minOuts) && `色の薄い月は${minOuts / 3}回未満のため、「一番良い月」の対象外です。`}
      </p>
    </section>
  )
}

function SeasonCard({ outings }: { outings: Outing[] }) {
  const seasons = bySeason(outings)
  if (seasons.length < 2) return null
  const rows: { label: string; get: (l: PitchLine) => number | null; fmt: (n: number | null) => string; better?: 'high' | 'low' }[] = [
    { label: '防御率', get: l => l.era, fmt: n => dec(n, 2), better: 'low' },
    ...METRICS.map(m => ({ label: m.key === 'strand' ? 'かえさない率' : m.label, get: m.get, fmt: m.fmt, better: (m.higherIsBetter ? 'high' : 'low') as 'high' | 'low' })),
    { label: '投球回', get: l => l.outs, fmt: n => formatIP(n ?? 0) },
  ]
  return (
    <section className={CARD} aria-label="年ごとの変化">
      <h2 className={H2}>年ごとの変化</h2>
      <p className="mt-0.5 text-xs text-sub2">色が付いているのが、その項目の一番良い年です。</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-separate border-spacing-0.5 text-center text-xs tabular-nums" style={{ minWidth: `${4.5 + seasons.length * 2.25}rem` }}>
          <thead><tr className="text-sub1"><th className="w-[4.5rem]"><span className="sr-only">項目</span></th>{seasons.map(s => <th key={s.label} scope="col" className="pb-1 font-medium">{s.label}</th>)}</tr></thead>
          <tbody>
            {rows.map(r => {
              // 5回に届かない年は、たまたまの良い数字になりやすいので「一番良い」から外す
              const vals = seasons.map(s => (s.line.outs >= 15 ? r.get(s.line) : null)).filter((v): v is number => v !== null)
              const top = r.better && vals.length > 1 ? (r.better === 'high' ? Math.max(...vals) : Math.min(...vals)) : null
              return (
                <tr key={r.label}>
                  <th scope="row" className="pr-1 text-left font-medium text-sub1 whitespace-nowrap">{r.label}</th>
                  {seasons.map(s => {
                    const v = r.get(s.line)
                    const isTop = top !== null && v === top && s.line.outs >= 15
                    return <td key={s.label} className={`h-9 rounded-md text-main ${isTop ? 'font-bold' : 'bg-lv2'}`} style={isTop ? { background: mix('--theme', 35) } : undefined}>{r.fmt(v)}</td>
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-sub2">奪三振・四死球・被安打・被本塁打は7回あたりの数です。</p>
    </section>
  )
}

// ─── 条件別 ────────────────────────────────────────────────────────────

function SplitTable({ title, rows, head, note, limit }: { title: string; rows: Split[]; head: string; note?: string; limit?: number }) {
  const [open, setOpen] = useState(false)
  if (rows.length === 0) return null
  const shown = limit && !open ? rows.slice(0, limit) : rows
  return (
    <section className={CARD} aria-label={title}>
      <h2 className={H2}>{title}</h2>
      <table className="mt-2 w-full table-fixed text-xs tabular-nums">
        <thead>
          <tr className="border-b border-s2 text-sub2">
            <th className="w-[25%] min-[360px]:w-[30%] py-2 text-left font-medium">{head}</th>
            {['登板', '投球回', '防御率', '三振', '四死球'].map(h => <th key={h} className="py-2 text-right font-medium whitespace-nowrap">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {shown.map(r => (
            <tr key={r.label} className="border-b border-s2 last:border-0 text-right text-main">
              <th scope="row" className="py-2.5 pr-1 text-left font-medium break-words">{r.label}</th>
              <td>{r.line.outings}</td>
              <td>{formatIP(r.line.outs)}</td>
              <td className="font-semibold">{r.line.era === null ? '–' : fmtERA(r.line.era)}</td>
              <td>{r.line.k}</td>
              <td>{r.line.free}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {limit && rows.length > limit && (
        <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} className="btn mt-1 w-full min-h-11 text-sm font-medium text-theme">
          {open ? '閉じる' : `すべて見る（${rows.length}件）`}
        </button>
      )}
      {note && <p className="mt-2 text-xs text-sub2">{note}</p>}
    </section>
  )
}
