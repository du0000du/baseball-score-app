/**
 * 全シーズンの試合（打席つき）と投手成績をまとめて読む。成績画面の各タブは、この1回分をメモリ上で絞って使う。
 * 途中で失敗したら throw する（一部だけ読めた状態や空の状態を「記録なし」と見せないため）。
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { safeLoad } from './safe-write'
import type { AtBat, Game, PitchingStat } from './supabase/types'

export type GameRecord = Game & { at_bats: AtBat[] }
export type PitchingRecord = PitchingStat & { games: { season: number; team_id: string } }
/** games は古い順。同じ日の試合は登録した順 */
export interface AllRecords { games: GameRecord[]; pitching: PitchingRecord[] }

// 1回の通信で返る上限（Supabase の既定は1,000行）。超えた分は続けて読む
const CHUNK = 1000

export async function fetchAllRecords(supabase: SupabaseClient): Promise<AllRecords> {
  const gamesPage = (from: number) => supabase.from('games').select('*, at_bats(*)')
    .order('game_date', { ascending: true }).order('created_at', { ascending: true }).order('id', { ascending: true })
    .range(from, from + CHUNK - 1)
  const pitchingPage = (from: number) => supabase.from('pitching_stats').select('*').order('id', { ascending: true })
    .range(from, from + CHUNK - 1)

  const [g, p] = await safeLoad(Promise.all([gamesPage(0), pitchingPage(0)]))
  const games = [...(g.data ?? [])] as GameRecord[]
  const pitching = [...(p.data ?? [])] as PitchingStat[]
  for (let from = CHUNK; games.length === from; from += CHUNK) {
    const [next] = await safeLoad(Promise.all([gamesPage(from)]))
    games.push(...(next.data ?? []) as GameRecord[])
  }
  for (let from = CHUNK; pitching.length === from; from += CHUNK) {
    const [next] = await safeLoad(Promise.all([pitchingPage(from)]))
    pitching.push(...(next.data ?? []) as PitchingStat[])
  }

  const byId = new Map(games.map(x => [x.id, x]))
  return {
    games,
    pitching: pitching.flatMap(ps => {
      const game = byId.get(ps.game_id)
      return game ? [{ ...ps, games: { season: game.season, team_id: game.team_id } }] : []
    }),
  }
}
