/** 打席をある見方で4つに分けた打撃成績。打席別（何打席目か）と、前の打席別（同じ試合の1つ前の結果）で使う */
import type { AtBat, BattingStats, ResultType } from './supabase/types'
import { calcBattingStats } from './stats'
import type { RecordGame } from './stadium-record'

/** 打席と、同じ試合の1つ前の打席（第1打席や、1つ前の記録が抜けているときは null） */
export interface Turn { ab: AtBat; prev: AtBat | null; season: number }

export interface SplitDef {
  slots: { label: string; short: string }[]
  /** 何番目の区分に入るか。どれにも入れない打席は null */
  slotOf: (t: Turn) => number | null
}

export const BY_NUMBER: SplitDef = {
  // 第5打席以降は回数がとても少ないので、第4打席とまとめる
  slots: [
    { label: '第1打席', short: '第1' }, { label: '第2打席', short: '第2' },
    { label: '第3打席', short: '第3' }, { label: '第4打席〜', short: '第4〜' },
  ],
  slotOf: ({ ab }) => Math.min(ab.at_bat_number, 4) - 1,
}

const HITS: ResultType[] = ['hit', 'double', 'triple', 'hr']
const FREE: ResultType[] = ['walk', 'hbp']

export const BY_PREVIOUS: SplitDef = {
  slots: [
    { label: 'ヒットの次', short: 'ヒット' }, { label: '四死球の次', short: '四死球' },
    { label: '三振の次', short: '三振' }, { label: '凡打の次', short: '凡打' },
  ],
  slotOf: ({ prev }) => {
    if (!prev) return null
    if (HITS.includes(prev.result_type)) return 0
    if (FREE.includes(prev.result_type)) return 1
    return prev.result_type === 'strikeout' ? 2 : 3
  },
}

/** 一番良い区分を決めるのに必要な打数 */
export const MIN_SLOT_AB = 10

export interface SlotLine { season: number | null; slots: BattingStats[]; all: BattingStats }

export function toTurns(games: RecordGame[]): Turn[] {
  return games.flatMap(g => g.at_bats.map(ab => ({
    ab, season: g.season, prev: g.at_bats.find(p => p.at_bat_number === ab.at_bat_number - 1) ?? null,
  })))
}

function slotLine(turns: Turn[], def: SplitDef, season: number | null): SlotLine {
  const slots: AtBat[][] = def.slots.map(() => [])
  for (const t of turns) {
    const i = def.slotOf(t)
    if (i !== null) slots[i].push(t.ab)
  }
  return { season, slots: slots.map(calcBattingStats), all: calcBattingStats(slots.flat()) }
}

/** 通算と、記録があるシーズンごと（新しい順） */
export function slotLines(turns: Turn[], def: SplitDef): { career: SlotLine; seasons: SlotLine[] } {
  const years = [...new Set(turns.map(t => t.season))].sort((a, b) => b - a)
  return {
    career: slotLine(turns, def, null),
    seasons: years.map(y => slotLine(turns.filter(t => t.season === y), def, y)).filter(l => l.all.pa > 0),
  }
}

/** 一番良い値の番号。null は除く。比べる相手がいない・全部同じなら空 */
export function pickBest(values: (number | null)[], higherIsBetter: boolean): number[] {
  const vs = values.filter((v): v is number => v !== null)
  if (vs.length < 2) return []
  const top = higherIsBetter ? Math.max(...vs) : Math.min(...vs)
  if (vs.every(v => v === top)) return []
  return values.flatMap((v, i) => (v === top ? [i] : []))
}

/** 値が一番良い区分の番号。打数が足りない区分は除く */
export function bestSlots(line: SlotLine, get: (s: BattingStats) => number | null, higherIsBetter = true): number[] {
  return pickBest(line.slots.map(s => (s.ab >= MIN_SLOT_AB ? get(s) : null)), higherIsBetter)
}

/** 前の打席の結果を種類ごとに細かく分けた成績（打席の多い順） */
export function byPreviousResult(turns: Turn[]): { type: ResultType; stats: BattingStats }[] {
  const groups = new Map<ResultType, AtBat[]>()
  for (const { ab, prev } of turns) {
    if (prev) groups.set(prev.result_type, [...(groups.get(prev.result_type) ?? []), ab])
  }
  return [...groups].map(([type, abs]) => ({ type, stats: calcBattingStats(abs) })).sort((a, b) => b.stats.pa - a.stats.pa)
}
