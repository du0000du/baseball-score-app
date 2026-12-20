'use client'

import { useRouter, useSearchParams } from 'next/navigation'

interface Props {
  currentYear: number
  selectedYear: number
}

export default function DashboardSeasonSelector({ currentYear, selectedYear }: Props) {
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
      className="border border-s2 rounded-lg px-3 py-1.5 text-sm bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme transition-shadow duration-150"
    >
      {years.map((y) => (
        <option key={y} value={y}>{y}年</option>
      ))}
    </select>
  )
}
