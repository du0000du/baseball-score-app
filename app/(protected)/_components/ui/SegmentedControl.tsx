'use client'

// U-1: 切り替えボタン（セグメント）
// 2〜5択を横並びで。高さ44px、幅は均等割り。size="sm" は文字だけ小さくする（U-11: 押せる高さはどちらも44px）。
import type { LucideIcon } from 'lucide-react'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
}

interface Props<T extends string> {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  size?: 'md' | 'sm'
  /** true で親の幅いっぱいに広げる（既定）。false で中身の幅 */
  block?: boolean
  className?: string
}

export default function SegmentedControl<T extends string>({
  options, value, onChange, ariaLabel, size = 'md', block = true, className = '',
}: Props<T>) {
  const h = size === 'md' ? 'h-11 text-sm' : 'h-11 text-xs'
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`${block ? 'flex w-full' : 'inline-flex'} p-1 gap-1 rounded-xl bg-lv2 border border-s2 ${className}`}
    >
      {options.map(({ value: v, label, icon: Icon }) => {
        const active = v === value
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(v)}
            className={`${block ? 'flex-1' : ''} ${h} min-w-0 px-1 min-[360px]:px-3 inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
              active ? 'bg-theme text-on-theme shadow-sm' : 'text-sub1 hover:text-main'
            }`}
          >
            {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden />}
            <span className="truncate">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
