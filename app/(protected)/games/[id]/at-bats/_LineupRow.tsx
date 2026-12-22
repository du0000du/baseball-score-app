'use client'

// 「この試合 4番・一」の1行と、変更するシート（U-9b）
import { useState } from 'react'
import BottomSheet from '@/app/(protected)/_components/ui/BottomSheet'
import { FIELDING_POSITIONS } from '@/lib/supabase/types'
import type { AtBatEntry } from './_useAtBatEntry'

const choice = (on: boolean) =>
  `btn min-h-11 rounded-xl border text-sm font-semibold ${on ? 'bg-theme border-theme text-on-theme' : 'bg-lv2 border-s2 text-main'}`

export default function LineupRow({ entry }: { entry: AtBatEntry }) {
  const { battingOrder: order, fieldingPosition: position, changeLineup, editingAtBatId } = entry
  const [open, setOpen] = useState(false)
  const posLabel = FIELDING_POSITIONS.find(p => p.value === position)?.label

  return (
    // 親の余白（space-y）がシートの背景に付かないよう div で包む
    <div>
      <button type="button" onClick={() => setOpen(true)} aria-label={`打順と守備を変更（いまは${order}番${posLabel ? `・${posLabel}` : ''}）`}
        className="btn w-full min-h-11 px-4 flex items-center gap-3 rounded-xl bg-lv1 border border-s2 text-left">
        <span className="text-sm text-sub1">{editingAtBatId ? 'この打席' : 'この試合'}</span>
        <span className="flex-1 text-base font-bold text-main">{order}番{posLabel && `・${posLabel}`}</span>
        <span className="text-sm font-semibold text-theme">変更</span>
      </button>

      <BottomSheet open={open} onClose={() => setOpen(false)} title="打順と守備"
        footer={
          <button type="button" onClick={() => setOpen(false)}
            className="btn w-full min-h-12 rounded-xl bg-theme text-on-theme font-semibold">決定</button>
        }>
        <div className="space-y-5">
          <p className="text-xs text-sub2">
            {editingAtBatId ? 'この打席だけ変わります。' : '次の打席から使います。記録済みの打席は変わりません。'}
          </p>
          <div role="group" aria-label="打順">
            <p className="text-sm font-medium text-sub1 mb-2">打順</p>
            <div className="grid grid-cols-6 gap-2">
              {Array.from({ length: 12 }, (_, i) => i + 1).map(n => (
                <button key={n} type="button" aria-pressed={order === n} aria-label={`${n}番`}
                  onClick={() => changeLineup({ order: n, position })} className={choice(order === n)}>{n}</button>
              ))}
            </div>
          </div>
          <div role="group" aria-label="守備">
            <p className="text-sm font-medium text-sub1 mb-2">守備（任意・もう一度押すと外れます）</p>
            <div className="grid grid-cols-5 gap-2">
              {FIELDING_POSITIONS.map(({ value, label, full }) => (
                <button key={value} type="button" aria-pressed={position === value} aria-label={full}
                  onClick={() => changeLineup({ order, position: position === value ? null : value })}
                  className={choice(position === value)}>{label}</button>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
