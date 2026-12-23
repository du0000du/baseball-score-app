/**
 * 投手分析の集計。1試合の合計（投球回・被安打・四死球など）だけから計算する。
 * 率は、防御率と同じく7回あたりにそろえる
 */
import type { Game, PitchingStat } from './supabase/types'
import { groupByStadium } from './hitting-insights'

export type PitchGame = Pick<Game, 'id' | 'game_date' | 'created_at' | 'season' | 'opponent' | 'stadium'>
export interface Outing { ps: PitchingStat; game: PitchGame }

/** 投手成績と試合を結び付け、古い順に並べる */
export function toOutings(pitching: PitchingStat[], games: PitchGame[]): Outing[] {
  const byId = new Map(games.map(g => [g.id, g]))
  return pitching
    .flatMap(ps => { const game = byId.get(ps.game_id); return game ? [{ ps, game }] : [] })
    .sort((a, b) => a.game.game_date.localeCompare(b.game.game_date)
      || (a.game.created_at ?? '').localeCompare(b.game.created_at ?? '') || a.game.id.localeCompare(b.game.id))
}

export interface PitchLine {
  outings: number; outs: number; hits: number; hrs: number; k: number; free: number; runs: number; er: number
  /** 対戦した打者の数の目安（アウト＋被安打＋四死球）。失策や併殺があると実際とずれる */
  faced: number
  era: number | null
  /** 7回あたり */
  k7: number | null; free7: number | null; hits7: number | null; hr7: number | null
  /** 本塁打以外で出した走者のうち、かえさなかった割合 */
  strand: number | null
}

export function pitchLine(outings: Outing[]): PitchLine {
  const sum = (f: (p: PitchingStat) => number) => outings.reduce((s, o) => s + f(o.ps), 0)
  const outs = sum(p => p.innings_pitched)
  const hits = sum(p => p.hits_allowed)
  const hrs = sum(p => p.home_runs_allowed)
  const k = sum(p => p.strikeouts)
  const free = sum(p => p.walks + p.hit_batsmen)
  const runs = sum(p => p.runs_allowed)
  const er = sum(p => p.earned_runs)
  const per7 = (n: number) => (outs > 0 ? (n * 21) / outs : null)
  const runners = hits + free - hrs
  return {
    outings: outings.length, outs, hits, hrs, k, free, runs, er, faced: outs + hits + free,
    era: per7(er), k7: per7(k), free7: per7(free), hits7: per7(hits), hr7: per7(hrs),
    strand: runners > 0 ? Math.min(1, Math.max(0, 1 - (runs - hrs) / runners)) : null,
  }
}

/** 打者との結果。すべて足すと faced になる（奪三振がアウトより多い記録は、アウトの数までにする） */
export function facedBreakdown(l: PitchLine) {
  const k = Math.min(l.k, l.outs)
  const hrs = Math.min(l.hrs, l.hits)
  return { strikeout: k, otherOut: l.outs - k, free: l.free, hit: l.hits - hrs, hr: hrs }
}

export const RUN_BANDS = [
  { label: '無失点', test: (r: number) => r === 0 },
  { label: '1〜2点', test: (r: number) => r >= 1 && r <= 2 },
  { label: '3〜4点', test: (r: number) => r >= 3 && r <= 4 },
  { label: '5点以上', test: (r: number) => r >= 5 },
]

/**
 * 登板スコア。大リーグの「ゲームスコア」（2.0）の式をもとに、与死球も四球と同じに数える。
 * 40点から始め、アウトと奪三振で増え、走者・失点・被本塁打で減る
 */
export function gameScore(p: PitchingStat): number {
  return 40 + p.innings_pitched * 2 + p.strikeouts
    - (p.walks + p.hit_batsmen) * 2 - p.hits_allowed * 2 - p.runs_allowed * 3 - p.home_runs_allowed * 6
}

export function bestOutings(outings: Outing[], n = 3): { outing: Outing; score: number }[] {
  return outings.filter(o => o.ps.innings_pitched > 0)
    .map(outing => ({ outing, score: gameScore(outing.ps) }))
    .sort((a, b) => b.score - a.score || b.outing.game.game_date.localeCompare(a.outing.game.game_date)).slice(0, n)
}

/** 連続無失点登板の最長と、今も続いている本数。1アウトも取っていない登板は、失点がなければ数えずに飛ばす */
export function scorelessStreak(outings: Outing[]): { longest: number; current: number } {
  let longest = 0
  let current = 0
  for (const { ps } of outings) {
    if (ps.runs_allowed > 0) current = 0
    else if (ps.innings_pitched > 0) current++
    longest = Math.max(longest, current)
  }
  return { longest, current }
}

export interface Split { label: string; line: PitchLine }
const split = (label: string, outings: Outing[]): Split => ({ label, line: pitchLine(outings) })
const nonEmpty = (s: Split) => s.line.outings > 0

export function byMonth(outings: Outing[]): (Split & { month: number })[] {
  return Array.from({ length: 12 }, (_, i) => ({
    month: i + 1, ...split(`${i + 1}月`, outings.filter(o => Number(o.game.game_date.slice(5, 7)) === i + 1)),
  }))
}

export function bySeason(outings: Outing[]): Split[] {
  return [...new Set(outings.map(o => o.game.season))].sort((a, b) => a - b)
    .map(s => split(String(s), outings.filter(o => o.game.season === s)))
}

export function byLength(outings: Outing[]): Split[] {
  const of = (label: string, min: number, max: number) =>
    split(label, outings.filter(o => o.ps.innings_pitched >= min && o.ps.innings_pitched <= max))
  return [of('1回まで', 0, 3), of('1回超〜3回', 4, 9), of('3回超', 10, Infinity)].filter(nonEmpty)
}

/** 登板間隔別。間隔は all（全シーズンの登板）で数え、outings に入っている登板だけを集計する */
export function byRest(outings: Outing[], all: Outing[]): Split[] {
  const gap = new Map<string, number | null>()
  all.forEach((o, i) => {
    gap.set(o.ps.id, i === 0 ? null : Math.round((Date.parse(o.game.game_date) - Date.parse(all[i - 1].game.game_date)) / 86400000))
  })
  const of = (label: string, test: (d: number | null) => boolean) =>
    split(label, outings.filter(o => test(gap.get(o.ps.id) ?? null)))
  return [
    of('1週間以内', d => d !== null && d <= 7),
    of('1〜2週間', d => d !== null && d > 7 && d <= 14),
    of('2週間〜1か月', d => d !== null && d > 14 && d <= 31),
    of('1か月超', d => d !== null && d > 31),
    of('最初の登板', d => d === null),
  ].filter(nonEmpty)
}

const byOuts = (a: Split, b: Split) => b.line.outs - a.line.outs || b.line.outings - a.line.outings

export function byOpponent(outings: Outing[]): Split[] {
  return [...new Set(outings.map(o => o.game.opponent))]
    .map(opp => split(opp, outings.filter(o => o.game.opponent === opp))).sort(byOuts)
}

export function byStadium(outings: Outing[]): Split[] {
  return groupByStadium(outings.map(o => ({ stadium: o.game.stadium, o })))
    .map(s => split(s.name, s.games.map(g => g.o))).sort(byOuts)
}
