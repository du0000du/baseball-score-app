/** ホームランの記録。いつ・どこで・どの方向に打ったかを、1本ずつ取り出す */
import type { Direction } from './supabase/types'
import { groupByStadium } from './hitting-insights'
import type { RecordGame } from './stadium-record'

export interface HomeRun {
  id: string
  /** 何本目か（1 が最初の1本） */
  no: number
  gameId: string
  date: string
  season: number
  opponent: string
  /** 書き方の違いをまとめた球場。登録がなければ null */
  stadium: { key: string; name: string } | null
  direction: Direction | null
  atBatNumber: number
  rbi: number
}

/** 新しい順。games は古い順（toRecordGames の並び）で受け取る */
export function homeRuns(games: RecordGame[]): HomeRun[] {
  const stadiumOf = new Map<string, { key: string; name: string }>()
  for (const s of groupByStadium(games)) for (const g of s.games) stadiumOf.set(g.id, { key: s.key, name: s.name })
  return games.flatMap(g =>
    g.at_bats.filter(ab => ab.result_type === 'hr').sort((a, b) => a.at_bat_number - b.at_bat_number).map(ab => ({
      id: ab.id, gameId: g.id, date: g.game_date, season: g.season, opponent: g.opponent,
      stadium: stadiumOf.get(g.id) ?? null, direction: ab.direction, atBatNumber: ab.at_bat_number, rbi: ab.rbi_count,
    })),
  ).map((hr, i) => ({ ...hr, no: i + 1 })).reverse()
}

export interface StadiumCount { key: string; name: string; count: number }

/** 球場ごとの本数。多い順、同じなら最近打った順 */
export function countByStadium(list: HomeRun[]): StadiumCount[] {
  const map = new Map<string, StadiumCount>()
  for (const { stadium } of list) {
    if (!stadium) continue
    const c = map.get(stadium.key) ?? { ...stadium, count: 0 }
    c.count++
    map.set(stadium.key, c)
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count)
}

/** 打点から見た呼び方。打点が入っていないときは出さない */
export function homeRunKind(rbi: number): string | null {
  return ['ソロ', '2ラン', '3ラン', '満塁'][rbi - 1] ?? null
}
