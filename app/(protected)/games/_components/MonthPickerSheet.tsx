'use client'

// 「月別」で年と月を直接選ぶシート。いまの絞り込みに当てはまる試合がある年だけを、新しい順に並べる
import { useEffect, useRef } from 'react'
import BottomSheet from '@/app/(protected)/_components/ui/BottomSheet'

interface Props {
  open: boolean
  onClose: () => void
  games: { game_date: string }[]
  year: number
  /** 0 始まり */
  month: number
  onSelect: (year: number, month: number) => void
}

export default function MonthPickerSheet({ open, onClose, games, year, month, onSelect }: Props) {
  const currentRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (open) currentRef.current?.scrollIntoView({ block: 'center' })
  }, [open])

  const counts = new Map<string, number>()
  for (const g of games) {
    const key = g.game_date.slice(0, 7)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const years = Array.from(new Set(games.map(g => parseInt(g.game_date.slice(0, 4))))).sort((a, b) => b - a)

  return (
    <BottomSheet open={open} onClose={onClose} title="年と月を選ぶ">
      <div className="space-y-5">
        {years.map(y => (
          <section key={y} aria-label={`${y}年`} className="space-y-2">
            <h3 className="text-sm font-semibold text-sub1">{y}年</h3>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 12 }, (_, m) => {
                const n = counts.get(`${y}-${String(m + 1).padStart(2, '0')}`) ?? 0
                const current = y === year && m === month
                return (
                  <button
                    key={m}
                    ref={current ? currentRef : undefined}
                    type="button"
                    disabled={n === 0}
                    aria-current={current ? 'true' : undefined}
                    onClick={() => onSelect(y, m)}
                    className={`btn min-h-12 rounded-xl border flex flex-col items-center justify-center text-sm font-medium leading-tight ${
                      current ? 'bg-theme text-on-theme border-theme' : 'bg-lv1 text-main border-s2'
                    } ${n === 0 ? 'opacity-40' : ''}`}
                  >
                    {m + 1}月
                    {n > 0 && <span className={`text-xs font-normal ${current ? '' : 'text-sub1'}`}>{n}試合</span>}
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </BottomSheet>
  )
}
