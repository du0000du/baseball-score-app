'use client'

// 打席の入力（U-9b）: 結果 → 方向 → 記録。結果を選ぶと、その結果に必要な項目だけが続く
import { useEffect, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react'
import { DIRECTION_LABELS, isInfieldPosition } from '@/lib/supabase/types'
import type { Direction, ResultType } from '@/lib/supabase/types'
import { DIRECTION_SHORT, INFIELD, MAIN_RESULTS, OTHER_RESULTS, RULES, resultTone, type Field } from './_constants'
import type { AtBatEntry } from './_useAtBatEntry'

const IDLE = { pos: 'bg-pos border-pos text-pos-t', neu: 'bg-neu border-neu text-neu-t', plain: 'bg-lv1 border-s2 text-main' }
const ACTIVE = { pos: 'bg-pos-t border-pos-t text-lv1', neu: 'bg-neu-t border-neu-t text-lv1', plain: 'bg-main border-main text-lv1' }

function Stepper({ label, value, onChange, max }: { label: string; value: number; onChange: (n: number) => void; max: number }) {
  const btn = 'btn w-12 h-11 inline-flex items-center justify-center rounded-xl border border-s2 bg-lv1 text-main disabled:opacity-30'
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2 py-1.5">
      <span className="flex-1 text-sm text-main">{label}</span>
      <button type="button" className={btn} aria-label={`${label}を減らす`} disabled={value <= 0} onClick={() => onChange(value - 1)}><Minus className="w-4 h-4" aria-hidden /></button>
      <output className="w-8 text-center text-base font-bold text-main tabular-nums">{value}</output>
      <button type="button" className={btn} aria-label={`${label}を増やす`} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus className="w-4 h-4" aria-hidden /></button>
    </div>
  )
}

function Toggle({ label, on, text, onChange }: { label: string; on: boolean; text: string; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2 py-1.5">
      <span className="flex-1 text-sm text-main">{label}</span>
      <button type="button" aria-pressed={on} aria-label={`${label}：${text}`} onClick={() => onChange(!on)}
        className={`btn min-w-[8.5rem] h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold ${on ? 'bg-theme border-theme text-on-theme' : 'bg-lv1 border-s2 text-sub1'}`}>
        {on && <Check className="w-4 h-4" aria-hidden />}{text}
      </button>
    </div>
  )
}

function CountRow({ label, max, value, onChange }: { label: string; max: number; value: number | null; onChange: (n: number | null) => void }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2 py-1.5">
      <span className="flex-1 text-sm text-main whitespace-nowrap">{label}</span>
      {Array.from({ length: max + 1 }, (_, n) => (
        <button key={n} type="button" aria-pressed={value === n} aria-label={`${label}${n}`} onClick={() => onChange(value === n ? null : n)}
          className={`btn w-11 h-11 rounded-xl border text-sm font-semibold ${value === n ? 'bg-theme border-theme text-on-theme' : 'bg-lv1 border-s2 text-sub1'}`}>{n}</button>
      ))}
    </div>
  )
}

export default function AtBatForm({ entry }: { entry: AtBatEntry }) {
  const {
    resultType, handleResultTypeChange, direction, setDirection, editingAtBatId, atBats,
    rbiCount, changeRbi, isRun, changeRun, stolenBaseCount, setStolenBaseCount,
    caughtStealing, setCaughtStealing, countBalls, setCountBalls, countStrikes, setCountStrikes,
  } = entry
  const [picking, setPicking] = useState(false)
  const [showOther, setShowOther] = useState(false)
  const [showInfield, setShowInfield] = useState(false)
  const [showDetail, setShowDetail] = useState(false)

  // 次の打席・別の打席に移ったら、開いていたものを閉じる
  useEffect(() => {
    setPicking(false)
    setShowOther(false)
    setShowInfield(false)
    setShowDetail(false)
  }, [editingAtBatId, atBats.length])

  const choose = (rt: ResultType) => {
    handleResultTypeChange(rt)
    setPicking(false)
    setShowOther(false)
    setShowInfield(false)
  }

  const resultButton = (rt: ResultType) => {
    const tone = resultTone(rt)
    return (
      <button key={rt} type="button" aria-pressed={resultType === rt} onClick={() => choose(rt)}
        className={`btn min-h-[3.25rem] rounded-xl border text-sm font-semibold whitespace-nowrap ${resultType === rt ? ACTIVE[tone] : IDLE[tone]}`}>
        {RULES[rt].name}
      </button>
    )
  }

  if (!resultType || picking) {
    const otherOpen = showOther || (!!resultType && OTHER_RESULTS.includes(resultType))
    return (
      <section aria-label="結果" className="space-y-2">
        <h2 className="text-sm font-semibold text-sub1">結果</h2>
        <div className="grid grid-cols-4 gap-2">
          {MAIN_RESULTS.map(resultButton)}
          <button type="button" aria-expanded={otherOpen} onClick={() => setShowOther(v => !v)}
            className="btn min-h-[3.25rem] rounded-xl border border-s2 bg-lv1 text-main text-sm font-semibold">その他</button>
          {otherOpen && OTHER_RESULTS.map(resultButton)}
        </div>
      </section>
    )
  }

  const rule = RULES[resultType]
  const tone = resultTone(resultType)
  const infieldDir = isInfieldPosition(direction)
  const infieldOpen = resultType === 'hit' && (showInfield || infieldDir)
  // 記録済みの方向がいまの選択肢にないとき（過去の一括登録など）も、見えるようにして残す
  const dirs: Direction[] = direction && !rule.directions.includes(direction) && !(resultType === 'hit' && infieldDir)
    ? [...rule.directions, direction] : rule.directions

  const dirButton = (d: Direction, label: string) => (
    <button key={d} type="button" aria-pressed={direction === d} aria-label={DIRECTION_LABELS[d]}
      onClick={() => setDirection(direction === d ? null : d)}
      className={`btn min-h-12 rounded-xl border text-sm font-semibold whitespace-nowrap ${direction === d ? ACTIVE[tone] : IDLE[tone]}`}>
      {label}
    </button>
  )
  const fiveOutfield = dirs.length === 5 && !dirs.some(isInfieldPosition)

  // この結果でふつう使う項目と、値が入っている項目は外に出す。残りは「詳細」へ
  const has: Record<Field, boolean> = { rbi: rbiCount > 0, run: isRun, sb: stolenBaseCount > 0, cs: caughtStealing }
  const FIELDS: Field[] = ['rbi', 'run', 'sb', 'cs']
  const main = FIELDS.filter(f => rule.fields.includes(f))
  const rest = FIELDS.filter(f => !rule.fields.includes(f))
  const hasCount = countBalls !== null || countStrikes !== null
  const detailOpen = showDetail || hasCount || rest.some(f => has[f])

  const field = (f: Field) => {
    if (f === 'rbi') return <Stepper key={f} label="打点" value={rbiCount} onChange={changeRbi} max={Math.max(4, rbiCount)} />
    if (f === 'run') return <Toggle key={f} label="得点" on={isRun} text="生還した" onChange={changeRun} />
    if (f === 'sb') return <Stepper key={f} label="盗塁" value={stolenBaseCount} onChange={setStolenBaseCount} max={Math.max(3, stolenBaseCount)} />
    return <Toggle key={f} label="盗塁死" on={caughtStealing} text="アウトになった" onChange={setCaughtStealing} />
  }

  return (
    <section aria-label="打席の内容" className="space-y-4">
      <button type="button" onClick={() => setPicking(true)} aria-label={`結果は${rule.name}。選び直す`}
        className={`btn w-full min-h-12 px-4 flex items-center justify-between rounded-xl border ${ACTIVE[tone]}`}>
        <span className="text-base font-bold">{rule.name}</span>
        <span className="text-sm font-semibold">選び直す</span>
      </button>

      {dirs.length > 0 && (
        <div role="group" aria-label={rule.directionLabel || '方向'} className="space-y-2">
          <h2 className="text-sm font-semibold text-sub1">{rule.directionLabel || '方向'}（任意）</h2>
          <div className={`grid gap-2 ${fiveOutfield ? 'grid-cols-5' : 'grid-cols-3'}`}>
            {dirs.map(d => dirButton(d, fiveOutfield ? DIRECTION_SHORT[d] : DIRECTION_LABELS[d]))}
          </div>
          {resultType === 'hit' && (
            <>
              <button type="button" aria-expanded={infieldOpen} onClick={() => setShowInfield(v => !v)}
                className="btn w-full min-h-11 px-4 flex items-center justify-between rounded-xl border border-s2 bg-lv1 text-sm text-main">
                内野安打のとき
                {infieldOpen ? <ChevronUp className="w-4 h-4 text-sub2" aria-hidden /> : <ChevronDown className="w-4 h-4 text-sub2" aria-hidden />}
              </button>
              {infieldOpen && <div className="grid grid-cols-3 gap-2">{INFIELD.map(d => dirButton(d, DIRECTION_LABELS[d]))}</div>}
            </>
          )}
        </div>
      )}

      <div className="divide-y divide-s2 border-y border-s2">
        {main.map(field)}
        <button type="button" aria-expanded={detailOpen} onClick={() => setShowDetail(v => !v)}
          className="btn w-full min-h-11 flex items-center justify-between text-sm text-sub1">
          詳細（{[...rest.map(f => ({ rbi: '打点', run: '得点', sb: '盗塁', cs: '盗塁死' })[f]), 'カウント'].join('・')}）
          {detailOpen ? <ChevronUp className="w-4 h-4 shrink-0" aria-hidden /> : <ChevronDown className="w-4 h-4 shrink-0" aria-hidden />}
        </button>
        {detailOpen && (
          <>
            {rest.map(field)}
            <CountRow label="ボール" max={3} value={countBalls} onChange={setCountBalls} />
            <CountRow label="ストライク" max={2} value={countStrikes} onChange={setCountStrikes} />
          </>
        )}
      </div>
    </section>
  )
}
