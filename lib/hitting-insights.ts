/** 分析タブの「月別の打率とHR」「球場別HRランキング」の集計 */
import type { AtBat, Game } from './supabase/types'
import { calcBattingStats } from './stats'

export type InsightGame = Pick<Game, 'game_date' | 'season' | 'stadium'> & { at_bats: AtBat[] }
export interface MonthLine { month: number; ab: number; hits: number; hrs: number; avg: number | null }

const toLine = (month: number, abs: AtBat[]): MonthLine => {
  const s = calcBattingStats(abs)
  return { month, ab: s.ab, hits: s.hits, hrs: s.hrs, avg: s.avg }
}
const monthOf = (g: InsightGame) => Number(g.game_date.slice(5, 7))

/** 1月〜12月の成績。打席のない月も入れる */
export function monthlyLines(games: InsightGame[]): MonthLine[] {
  return Array.from({ length: 12 }, (_, i) => toLine(i + 1, games.filter(g => monthOf(g) === i + 1).flatMap(g => g.at_bats)))
}

/** 打率が一番高い月（同率はすべて）。打数が minAb に届かない月は、たまたまの高打率になりやすいので除く */
export function bestMonths(lines: MonthLine[], minAb: number): MonthLine[] {
  const ok = lines.filter(l => l.ab >= minAb && l.hits > 0)
  const top = Math.max(...ok.map(l => l.avg ?? 0))
  return ok.filter(l => l.avg === top)
}

/** HR が一番多い月（同数はすべて） */
export function topHrMonths(lines: MonthLine[]): MonthLine[] {
  const top = Math.max(...lines.map(l => l.hrs))
  return top > 0 ? lines.filter(l => l.hrs === top) : []
}

/** 年ごとの月別成績。seasons は古い順 */
export function monthlyBySeason(games: InsightGame[]): { seasons: number[]; rows: { month: number; cells: MonthLine[] }[] } {
  const played = games.filter(g => g.at_bats.length > 0)
  const seasons = [...new Set(played.map(g => g.season))].sort((a, b) => a - b)
  const bySeason = seasons.map(s => monthlyLines(played.filter(g => g.season === s)))
  const rows = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, cells: bySeason.map(l => l[i]) }))
  return { seasons, rows: rows.filter(r => r.cells.some(c => c.ab > 0 || c.hrs > 0)) }
}

/**
 * 同じ球場の書き方の違い（「駒沢公園軟式」と「駒沢公園軟式野球場」、「…B」と「…B面」）をまとめるためのキー。
 * 面の違い（A と B）は別の球場として扱う
 */
export function stadiumKey(name: string): string {
  return name.normalize('NFKC').replace(/\s+/g, '').replace(/野球場/g, '').replace(/面$/, '')
}

export interface StadiumLine<G> { key: string; name: string; games: G[] }

/** 球場ごとに試合をまとめる。名前は一番多く使われている書き方にする。球場の登録がない試合は含めない */
export function groupByStadium<G extends Pick<Game, 'stadium'>>(games: G[]): StadiumLine<G>[] {
  const map = new Map<string, G[]>()
  for (const g of games) {
    if (!g.stadium?.trim()) continue
    const key = stadiumKey(g.stadium)
    map.set(key, [...(map.get(key) ?? []), g])
  }
  return [...map].map(([key, gs]) => {
    const count = new Map<string, number>()
    for (const g of gs) count.set(g.stadium!, (count.get(g.stadium!) ?? 0) + 1)
    return { key, name: [...count].sort((a, b) => b[1] - a[1])[0][0], games: gs }
  })
}

export interface StadiumHr { key: string; name: string; rank: number; games: number; pa: number; hrs: number; paPerHr: number }

/** HR の多い順。同じ本数なら、少ない打席で出ている球場を上にする */
export function stadiumHrRanking(games: InsightGame[]): { ranking: StadiumHr[]; noHrCount: number; unknownHrs: number } {
  const played = games.filter(g => g.at_bats.length > 0)
  const all = groupByStadium(played).map(({ key, name, games: gs }) => {
    const s = calcBattingStats(gs.flatMap(g => g.at_bats))
    return { key, name, rank: 0, games: gs.length, pa: s.pa, hrs: s.hrs, paPerHr: s.hrs > 0 ? s.pa / s.hrs : 0 }
  })
  const ranking = all.filter(r => r.hrs > 0).sort((a, b) => b.hrs - a.hrs || a.paPerHr - b.paPerHr)
  ranking.forEach((r, i) => {
    const prev = ranking[i - 1]
    r.rank = prev && prev.hrs === r.hrs && prev.paPerHr === r.paPerHr ? prev.rank : i + 1
  })
  const unknown = played.filter(g => !g.stadium?.trim()).flatMap(g => g.at_bats)
  return { ranking, noHrCount: all.length - ranking.length, unknownHrs: calcBattingStats(unknown).hrs }
}
