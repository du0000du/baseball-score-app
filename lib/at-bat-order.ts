/** 打席別（その試合の何打席目か）の打撃成績 */
import type { AtBat, BattingStats } from './supabase/types'
import { calcBattingStats } from './stats'
import type { RecordGame } from './stadium-record'

/** 第5打席以降は回数がとても少ないので、第4打席とまとめる */
export const SLOTS = [
  { label: '第1打席', short: '第1', test: (n: number) => n === 1 },
  { label: '第2打席', short: '第2', test: (n: number) => n === 2 },
  { label: '第3打席', short: '第3', test: (n: number) => n === 3 },
  { label: '第4打席〜', short: '第4〜', test: (n: number) => n >= 4 },
]
/** 一番良い打席を決めるのに必要な打数 */
export const MIN_SLOT_AB = 10

export interface SlotLine { season: number | null; slots: BattingStats[]; all: BattingStats }

export function slotLine(atBats: AtBat[], season: number | null = null): SlotLine {
  return {
    season,
    slots: SLOTS.map(s => calcBattingStats(atBats.filter(a => s.test(a.at_bat_number)))),
    all: calcBattingStats(atBats),
  }
}

/** 通算と、打席の記録があるシーズンごと（新しい順） */
export function slotLines(games: RecordGame[]): { career: SlotLine; seasons: SlotLine[] } {
  const batted = games.filter(g => g.at_bats.length > 0)
  const years = [...new Set(batted.map(g => g.season))].sort((a, b) => b - a)
  return {
    career: slotLine(batted.flatMap(g => g.at_bats)),
    seasons: years.map(y => slotLine(batted.filter(g => g.season === y).flatMap(g => g.at_bats), y)),
  }
}

/** 値が一番良い打席の番号（0〜3）。打数が足りない打席は除く。比べる相手がいない・全部同じなら空 */
export function bestSlots(line: SlotLine, get: (s: BattingStats) => number | null, higherIsBetter = true): number[] {
  const rows = line.slots.map((s, i) => ({ i, v: s.ab >= MIN_SLOT_AB ? get(s) : null }))
    .filter((r): r is { i: number; v: number } => r.v !== null)
  if (rows.length < 2) return []
  const vs = rows.map(r => r.v)
  const top = higherIsBetter ? Math.max(...vs) : Math.min(...vs)
  if (vs.every(v => v === top)) return []
  return rows.filter(r => r.v === top).map(r => r.i)
}
