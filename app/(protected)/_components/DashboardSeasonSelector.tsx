'use client'

import { useRouter, useSearchParams } from 'next/navigation'

interface Props {
  currentYear: number
  selectedYear: number
  /** U-4: ホームの見出し行に置くとき。高さ44px・太字で見出しとして見せる */
  compact?: boolean
}

export default function DashboardSeasonSelector({ currentYear, selectedYear, compact = false }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)

  return (
    <select
      value={selectedYear}
      onChange={(e) => {
        // B-4: チームの選択（?team=）を残したままシーズンを切り替える
        const params = new URLSearchParams(searchParams.toString())
        params.set('year', e.target.value)
        router.replace(`/dashboard?${params.toString()}`, { scroll: false })
      }}
      aria-label="表示するシーズン"
      className={`border border-s2 bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme transition-shadow duration-150 ${compact ? 'h-11 rounded-xl pl-3 pr-7 text-base font-bold' : 'rounded-lg px-3 py-1.5 text-sm'}`}
    >
      {years.map((y) => (
        <option key={y} value={y}>{y}年</option>
      ))}
    </select>
  )
}
