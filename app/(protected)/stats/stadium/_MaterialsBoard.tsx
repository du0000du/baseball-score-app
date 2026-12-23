'use client'

// 試合前の材料。同じ項目をグラフ（良い順）と表（種類ごと）で見せる。
import { CloudRain, Sun } from 'lucide-react'
import type { Fact, Group, Level, Material } from '@/lib/stadium-materials'

const CARD = 'rounded-xl border border-s2 bg-lv1 p-4'
const H2 = 'text-sm font-semibold text-main'
const GROUPS: Group[] = ['打撃', '投手', 'チーム', 'いまの調子']
const LEVEL: Record<Level, { label: string; cls: string }> = {
  best: { label: 'とても良い', cls: 'font-bold text-pos-t' },
  good: { label: '良い', cls: 'font-semibold text-pos-t' },
  even: { label: 'ふつう', cls: 'text-sub1' },
  bad: { label: '悪い', cls: 'font-semibold text-neg-t' },
  worst: { label: 'とても悪い', cls: 'font-bold text-neg-t' },
  few: { label: '記録少', cls: 'text-sub2' },
}
const isGood = (l: Level) => l === 'best' || l === 'good'
const isExcuse = (l: Level) => l === 'bad' || l === 'worst'

/** 棒が端まで届く点数 */
const FULL = 2

function headline(good: number, excuse: number): string {
  if (good + excuse === 0) return '比べられる記録がまだ少なめです'
  if (good >= excuse * 2) return '気持ちよく試合に入れます'
  if (excuse >= good * 2) return '言い訳には困りません'
  return good >= excuse ? '良い材料がやや多めです' : '言い訳の材料がやや多めです'
}

export default function MaterialsBoard({ items, facts }: { items: Material[]; facts: Fact[] }) {
  const goodFacts = facts.filter(f => f.tone === 'good')
  const excuseFacts = facts.filter(f => f.tone === 'excuse')
  const good = items.filter(m => isGood(m.level)).length + goodFacts.length
  const excuse = items.filter(m => isExcuse(m.level)).length + excuseFacts.length
  const scored = items.filter(m => m.score !== null).sort((a, b) => b.score! - a.score!)
  const few = items.length - scored.length

  return (
    <>
      <section className={CARD} aria-label="試合前の材料">
        <h2 className="text-lg font-bold text-main">{headline(good, excuse)}</h2>
        <div className="mt-3 flex justify-between gap-2 whitespace-nowrap text-xs min-[360px]:text-sm">
          <span className="flex items-center gap-1.5 text-main"><Sun className="h-5 w-5 shrink-0 text-pos-t" aria-hidden />気持ちよく入る材料<b className="text-pos-t tabular-nums">{good}</b></span>
          <span className="flex items-center gap-1.5 text-main"><CloudRain className="h-5 w-5 shrink-0 text-neg-t" aria-hidden />言い訳<b className="text-neg-t tabular-nums">{excuse}</b></span>
        </div>
        {good + excuse > 0 && (
          <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {good > 0 && <span className="bg-pos-t" style={{ flexGrow: good }} />}
            {excuse > 0 && <span className="bg-neg-t" style={{ flexGrow: excuse }} />}
          </div>
        )}
      </section>

      {scored.length > 0 && (
        <section className={CARD} aria-label="通算との差">
          <h2 className={H2}>通算との差 <span className="text-xs font-normal text-sub2">良い順</span></h2>
          <div className="mt-2 grid grid-cols-[8.25rem_1fr_1fr] text-xs text-sub1" aria-hidden>
            <span /><span className="pr-1.5 text-right">← 言い訳</span><span className="pl-1.5">良い →</span>
          </div>
          <ul className="mt-1">
            {scored.map(m => {
              const width = `${Math.min(1, Math.abs(m.score!) / FULL) * 100}%`
              const color = isGood(m.level) ? 'bg-pos-t' : isExcuse(m.level) ? 'bg-neg-t' : 'bg-sub2'
              return (
                <li key={m.key} className="grid h-6 grid-cols-[8.25rem_1fr_1fr] items-center">
                  <span className="whitespace-nowrap text-xs text-main">{m.label}<span className="sr-only">：{LEVEL[m.level].label}</span></span>
                  <span className="flex h-full items-center justify-end border-r border-sub2" aria-hidden>
                    {m.score! < 0 && <span className={`h-3 min-w-0.5 rounded-l ${color}`} style={{ width }} />}
                  </span>
                  <span className="flex h-full items-center" aria-hidden>
                    {m.score! >= 0 && <span className={`h-3 min-w-0.5 rounded-r ${color}`} style={{ width }} />}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-xs text-sub2 leading-relaxed">
            棒は、通算との差が大きいほど、また機会が多いほど長くなります。灰色はふつうの範囲です。
            {few > 0 && `記録が少ない${few}項目は、下の表だけに出しています。`}
          </p>
        </section>
      )}

      {facts.length > 0 && (
        <section className={CARD} aria-label="ここでのできごと">
          <h2 className={H2}>ここでのできごと</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <FactList title="気持ちよく入る材料" facts={goodFacts} good />
            <FactList title="言い訳の材料" facts={excuseFacts} />
          </div>
        </section>
      )}

      {items.length > 0 && (
        <section className={CARD} aria-label="材料の一覧">
          <h2 className={H2}>材料の一覧</h2>
          <table className="mt-2 w-full table-fixed text-right text-xs tabular-nums">
            <thead>
              <tr className="border-b border-s2 text-sub2">
                <th scope="col" className="py-2 text-left font-medium">項目</th>
                <th scope="col" className="w-12 py-2 font-medium">ここ</th>
                <th scope="col" className="w-12 py-2 font-medium">通算</th>
                <th scope="col" className="w-[4.5rem] py-2 font-medium">判定</th>
              </tr>
            </thead>
            {GROUPS.map(g => {
              const rows = items.filter(m => m.group === g)
              if (rows.length === 0) return null
              return (
                <tbody key={g}>
                  <tr><th colSpan={4} scope="rowgroup" className="pb-1 pt-3 text-left font-semibold text-sub1">{g}{g === 'いまの調子' && <span className="font-normal text-sub2">（全球場）</span>}</th></tr>
                  {rows.map(m => (
                    <tr key={m.key} className="border-b border-s2 text-main">
                      <th scope="row" className="py-2 text-left font-medium">{m.label}</th>
                      <td className="font-semibold">{m.here}</td>
                      <td className="text-sub1">{m.all}</td>
                      <td className={`whitespace-nowrap ${LEVEL[m.level].cls}`}>{LEVEL[m.level].label}</td>
                    </tr>
                  ))}
                </tbody>
              )
            })}
          </table>
          <p className="mt-3 text-xs text-sub2 leading-relaxed">「記録少」は、10打席や3試合などの目安に届いていない項目です。（7回）は7回あたりの数です。</p>
        </section>
      )}
    </>
  )
}

function FactList({ title, facts, good = false }: { title: string; facts: Fact[]; good?: boolean }) {
  const Icon = good ? Sun : CloudRain
  return (
    <div>
      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-sub1"><Icon className={`h-4 w-4 shrink-0 ${good ? 'text-pos-t' : 'text-neg-t'}`} aria-hidden />{title}</h3>
      {facts.length === 0 ? <p className="mt-1.5 text-sm text-sub1">{good ? 'まだありません。今日つくりましょう。' : '見つかりません。打つしかない球場です。'}</p> : (
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-main marker:text-sub2">{facts.map(f => <li key={f.text}>{f.text}</li>)}</ul>
      )}
    </div>
  )
}
