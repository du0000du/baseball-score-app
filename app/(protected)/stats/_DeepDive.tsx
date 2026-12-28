'use client'

// 「深掘り」タブ。もっと細かく見たい人向けの分析を、分析の軸ごとに1つずつ置く。
// 軸を足すときは GROUPS の「打撃」か「投手」に1行加える（投打の両方を見る軸は新しいまとまりにする）。
// 記録は成績画面が読んだものを受け取り、選んでいるチームで絞って各軸へ渡す。
import { Suspense, useMemo, useState, type ComponentType } from 'react'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import type { AllRecords } from '@/lib/all-records'
import { ALL_TEAMS, filterByTeam, type TeamFilter } from '@/lib/team-filter'
import { toRecordGames, type RecordGame } from '@/lib/stadium-record'
import { AtBatNumber, PreviousAtBat } from './_AtBatSplits'
import HomeRunLog from './_HomeRunLog'
import { FreePasses, OwnBatting, PreviousOuting } from './_OutingSplits'
import StadiumRecords from './stadium/_StadiumRecords'

type Axis = { value: string; label: string; Component: ComponentType<{ games: RecordGame[]; oneTeam: boolean }> }
const GROUPS: { value: string; label: string; axes: Axis[] }[] = [
  { value: 'stadium', label: '球場別', axes: [{ value: 'stadium', label: '球場別', Component: StadiumRecords }] },
  { value: 'batting', label: '打撃', axes: [
    { value: 'at-bat', label: '打席別', Component: AtBatNumber },
    { value: 'previous', label: '前の打席別', Component: PreviousAtBat },
    { value: 'home-run', label: 'ホームラン', Component: HomeRunLog },
  ] },
  { value: 'pitching', label: '投手', axes: [
    { value: 'previous-outing', label: '前の登板別', Component: PreviousOuting },
    { value: 'free-passes', label: '四死球別', Component: FreePasses },
    { value: 'own-batting', label: '自分の打撃別', Component: OwnBatting },
  ] },
]
const AXES = GROUPS.flatMap(g => g.axes)
const AXIS_KEY = 'baseball_stats_deep_axis'

/** 球場を指定した URL で開いたときは球場別、それ以外は前回見ていた軸 */
function initialAxis(): string {
  if (typeof window === 'undefined' || new URLSearchParams(window.location.search).get('view') === 'stadium') return AXES[0].value
  const saved = sessionStorage.getItem(AXIS_KEY)
  return AXES.some(a => a.value === saved) ? saved! : AXES[0].value
}

export default function DeepDive({ records, teamFilter }: { records: AllRecords; teamFilter: TeamFilter }) {
  const [axis, setAxis] = useState(initialAxis)
  const all = useMemo(() => toRecordGames(records.games, records.pitching), [records])
  const games = useMemo(() => filterByTeam(all, teamFilter), [all, teamFilter])

  const changeAxis = (v: string) => {
    setAxis(v)
    sessionStorage.setItem(AXIS_KEY, v)
    // 選んでいた球場は URL から外す
    if (window.location.search) window.history.replaceState(null, '', '/stats')
  }
  const { Component } = AXES.find(a => a.value === axis) ?? AXES[0]
  const group = GROUPS.find(g => g.axes.some(a => a.value === axis)) ?? GROUPS[0]

  return (
    <div className="space-y-4">
      <SegmentedControl
        ariaLabel="深掘りの対象" size="sm" value={group.value} options={GROUPS}
        onChange={v => { if (v !== group.value) changeAxis(GROUPS.find(g => g.value === v)!.axes[0].value) }}
      />
      {group.axes.length > 1 && <SegmentedControl size="sm" ariaLabel="深掘りの軸" value={axis} onChange={changeAxis} options={group.axes} />}
      <Suspense><Component games={games} oneTeam={teamFilter !== ALL_TEAMS} /></Suspense>
    </div>
  )
}
