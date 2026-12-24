'use client'

// 「深掘り」タブ。もっと細かく見たい人向けの分析を、分析の軸ごとに1つずつ置く。
// 軸を足すときは GROUPS の「打撃」か「投手」に1行加える（投打の両方を見る軸は新しいまとまりにする）。
// 記録はここで1回だけ読み、選んでいるチームで絞って各軸へ渡す。
import { Suspense, useCallback, useEffect, useMemo, useState, type ComponentType } from 'react'
import SegmentedControl from '@/app/(protected)/_components/ui/SegmentedControl'
import { createClient } from '@/lib/supabase/client'
import { ALL_TEAMS, filterByTeam, type TeamFilter } from '@/lib/team-filter'
import { toRecordGames, type RecordGame } from '@/lib/stadium-record'
import type { AtBat, Game, PitchingStat } from '@/lib/supabase/types'
import { AtBatNumber, PreviousAtBat } from './_AtBatSplits'
import { FreePasses, OwnBatting, PreviousOuting } from './_OutingSplits'
import StadiumRecords from './stadium/_StadiumRecords'

type Axis = { value: string; label: string; Component: ComponentType<{ games: RecordGame[]; oneTeam: boolean }> }
const GROUPS: { value: string; label: string; axes: Axis[] }[] = [
  { value: 'stadium', label: '球場別', axes: [{ value: 'stadium', label: '球場別', Component: StadiumRecords }] },
  { value: 'batting', label: '打撃', axes: [
    { value: 'at-bat', label: '打席別', Component: AtBatNumber },
    { value: 'previous', label: '前の打席別', Component: PreviousAtBat },
  ] },
  { value: 'pitching', label: '投手', axes: [
    { value: 'previous-outing', label: '前の登板別', Component: PreviousOuting },
    { value: 'free-passes', label: '四死球別', Component: FreePasses },
    { value: 'own-batting', label: '自分の打撃別', Component: OwnBatting },
  ] },
]
const AXES = GROUPS.flatMap(g => g.axes)
const AXIS_KEY = 'baseball_stats_deep_axis'
const CARD = 'rounded-xl border border-s2 bg-lv1 p-4'

/** 球場を指定した URL で開いたときは球場別、それ以外は前回見ていた軸 */
function initialAxis(): string {
  if (typeof window === 'undefined' || new URLSearchParams(window.location.search).get('view') === 'stadium') return AXES[0].value
  const saved = sessionStorage.getItem(AXIS_KEY)
  return AXES.some(a => a.value === saved) ? saved! : AXES[0].value
}

export default function DeepDive({ teamFilter }: { teamFilter: TeamFilter }) {
  const [axis, setAxis] = useState(initialAxis)
  const [loaded, setLoaded] = useState<RecordGame[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [g, p] = await Promise.all([
      supabase.from('games').select('*, at_bats(*)').order('game_date', { ascending: true }),
      supabase.from('pitching_stats').select('*'),
    ])
    // 片方だけ読めた状態で出すと「登板なし」などと誤って見えるので、両方そろったときだけ表示する
    if (g.error || p.error) { setFailed(true); return }
    setLoaded(toRecordGames(g.data as (Game & { at_bats: AtBat[] })[], p.data as PitchingStat[]))
  }, [])
  useEffect(() => { load() }, [load])
  const games = useMemo(() => loaded && filterByTeam(loaded, teamFilter), [loaded, teamFilter])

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
      {failed ? (
        <div role="alert" className={`${CARD} py-10 text-center text-sm text-main`}>
          <p>成績を読み込めませんでした。</p>
          <button type="button" onClick={() => { setFailed(false); load() }} className="btn mt-3 min-h-11 px-5 rounded-lg border border-s2 font-semibold text-theme">もう一度読み込む</button>
        </div>
      ) : !games ? (
        <div role="status" className={`${CARD} h-64 flex items-center justify-center text-sm text-sub2`}>読み込み中...</div>
      ) : (
        <Suspense><Component games={games} oneTeam={teamFilter !== ALL_TEAMS} /></Suspense>
      )}
    </div>
  )
}
