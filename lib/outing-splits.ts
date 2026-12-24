/** 登板をある見方で分けた投手成績。前の登板別・四死球の数別・自分の打撃別で使う */
import type { PitchingStat } from './supabase/types'
import { calcBattingStats } from './stats'
import { pickBest } from './at-bat-splits'
import { pitchLine, toOutings, type Outing, type PitchLine } from './pitching-insights'
import { MIN_OUTS, type RecordGame } from './stadium-record'

export interface Appearance { outing: Outing; game: RecordGame; prev: PitchingStat | null }

export interface OutingSplitDef {
  slots: { label: string; short: string }[]
  /** 何番目の区分に入るか。どれにも入れない登板は null */
  slotOf: (a: Appearance) => number | null
}

const runsSlot = (p: PitchingStat) => (p.runs_allowed === 0 ? 0 : p.runs_allowed <= 2 ? 1 : 2)

export const BY_PREVIOUS_OUTING: OutingSplitDef = {
  slots: [
    { label: '無失点の次', short: '無失点' }, { label: '1〜2失点の次', short: '1〜2点' }, { label: '3失点以上の次', short: '3点〜' },
  ],
  slotOf: ({ prev }) => (prev ? runsSlot(prev) : null),
}

export const BY_FREE_PASSES: OutingSplitDef = {
  slots: [
    { label: '0個', short: '0個' }, { label: '1〜2個', short: '1〜2個' }, { label: '3〜4個', short: '3〜4個' }, { label: '5個以上', short: '5個〜' },
  ],
  slotOf: ({ outing: { ps } }) => {
    const n = ps.walks + ps.hit_batsmen
    return n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : 3
  },
}

export const BY_OWN_BATTING: OutingSplitDef = {
  slots: [
    { label: '無安打の日', short: '無安打' }, { label: '1安打の日', short: '1安打' }, { label: '2安打以上の日', short: '2安打〜' },
  ],
  slotOf: ({ game }) => (game.at_bats.length === 0 ? null : Math.min(calcBattingStats(game.at_bats).hits, 2)),
}

/** 登板を古い順に並べ、1つ前の登板（年をまたいでもよい）を付ける */
export function toAppearances(games: RecordGame[]): Appearance[] {
  const byId = new Map(games.map(g => [g.id, g]))
  const outings = toOutings(games.flatMap(g => g.pitching), games)
  return outings.map((outing, i) => ({ outing, game: byId.get(outing.game.id)!, prev: outings[i - 1]?.ps ?? null }))
}

export interface OutingStats extends PitchLine { wins: number; losses: number; scoreless: number }
export interface OutingLine { season: number | null; slots: OutingStats[]; all: OutingStats }

function statsOf(outings: Outing[]): OutingStats {
  const n = (f: (p: PitchingStat) => boolean) => outings.filter(o => f(o.ps)).length
  return {
    ...pitchLine(outings),
    wins: n(p => p.result === 'win'), losses: n(p => p.result === 'loss'),
    scoreless: n(p => p.runs_allowed === 0 && p.innings_pitched > 0),
  }
}

function lineOf(list: Appearance[], def: OutingSplitDef, season: number | null): OutingLine {
  const slots: Outing[][] = def.slots.map(() => [])
  for (const a of list) {
    const i = def.slotOf(a)
    if (i !== null) slots[i].push(a.outing)
  }
  return { season, slots: slots.map(statsOf), all: statsOf(slots.flat()) }
}

/** 通算と、記録があるシーズンごと（新しい順） */
export function outingLines(list: Appearance[], def: OutingSplitDef): { career: OutingLine; seasons: OutingLine[] } {
  const years = [...new Set(list.map(a => a.game.season))].sort((a, b) => b - a)
  return {
    career: lineOf(list, def, null),
    seasons: years.map(y => lineOf(list.filter(a => a.game.season === y), def, y)).filter(l => l.all.outings > 0),
  }
}

/** 値が一番良い区分の番号。投球回が足りない区分は除く */
export function bestOutingSlots(line: OutingLine, get: (s: OutingStats) => number | null, higherIsBetter: boolean): number[] {
  return pickBest(line.slots.map(s => (s.outs >= MIN_OUTS ? get(s) : null)), higherIsBetter)
}

/** 次に投げるときに入る「前の登板」の区分と、その元になる最後の登板 */
export function nextSlot(list: Appearance[]): { slot: number; last: Appearance } | null {
  const last = list.at(-1)
  return last ? { slot: runsSlot(last.outing.ps), last } : null
}
