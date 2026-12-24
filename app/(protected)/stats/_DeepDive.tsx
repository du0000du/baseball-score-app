'use client'

// 「深掘り」タブ。もっと細かく見たい人向けの分析を、分析の軸ごとに1つずつ置く。
// 軸を足すときは AXES に1行加える（2つ以上になると、上に切り替えが出る）。
import { Suspense, useState, type ComponentType } from 'react'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import type { TeamFilter } from '@/lib/team-filter'
import StadiumRecords from './stadium/_StadiumRecords'

const AXES: { value: string; label: string; Component: ComponentType<{ teamFilter: TeamFilter }> }[] = [
  { value: 'stadium', label: '球場別', Component: StadiumRecords },
]

export default function DeepDive({ teamFilter }: { teamFilter: TeamFilter }) {
  const [axis, setAxis] = useState(AXES[0].value)
  const { Component } = AXES.find(a => a.value === axis) ?? AXES[0]
  return (
    <div className="space-y-4">
      {AXES.length > 1 && <SegmentedControl size="sm" ariaLabel="深掘りの軸" value={axis} onChange={setAxis} options={AXES} />}
      <Suspense><Component teamFilter={teamFilter} /></Suspense>
    </div>
  )
}
