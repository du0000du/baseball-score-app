// U-1: 数値カード
// 大きな数字＋ラベル＋比較（通算比など）。2列の格子（grid-cols-2）で並べる前提。
// 色は比較の差分だけに付ける（数字そのものは本文色）。
import type { ReactNode } from 'react'

interface Props {
  label: ReactNode
  value: string
  /** 比較の文言（例: "通算 .298"） */
  compare?: string
  /** 比較の差分（例: "+.014"）。tone で色を決める */
  delta?: string
  tone?: 'pos' | 'neg' | 'neutral'
}

export default function StatCard({ label, value, compare, delta, tone = 'neutral' }: Props) {
  const toneClass = tone === 'pos' ? 'text-pos-t' : tone === 'neg' ? 'text-neg-t' : 'text-sub2'
  return (
    <div className="rounded-xl border border-s2 bg-lv1 px-4 py-3 min-w-0">
      <div className="text-xs text-sub2 truncate">{label}</div>
      <div className="mt-1 text-2xl font-bold text-main tabular-nums leading-tight truncate">{value}</div>
      {(compare || delta) && (
        <div className="mt-1 flex items-baseline gap-1.5 text-xs min-w-0">
          {compare && <span className="text-sub2 truncate">{compare}</span>}
          {delta && <span className={`${toneClass} font-medium tabular-nums shrink-0`}>{delta}</span>}
        </div>
      )}
    </div>
  )
}
