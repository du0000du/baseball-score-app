/**
 * U-10: 試合一覧のデータ取得
 * 検索・絞り込みを全試合で行うため、まず打席の中身を含まない軽い一覧を全件取り、
 * 画面に出す試合だけ、打席・投手成績つきで取りにいく。
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Game } from '@/lib/supabase/types'

export type GameIndexRow = Pick<Game,
  'id' | 'game_date' | 'opponent' | 'result' | 'score_us' | 'score_them' | 'stadium' | 'season' | 'team_id' | 'did_not_play'
> & { atBatCount: number; pitchingCount: number }

type RawRow = Omit<GameIndexRow, 'atBatCount' | 'pitchingCount'> & {
  at_bats: { count: number }[]
  pitching_stats: { count: number }[]
}

// 1回の通信で返る上限（Supabase の既定は1,000行）
const CHUNK = 1000

export async function fetchGameIndex(supabase: SupabaseClient, teamId: string | null): Promise<GameIndexRow[]> {
  const all: GameIndexRow[] = []
  for (let from = 0; ; from += CHUNK) {
    let q = supabase
      .from('games')
      .select('id, game_date, opponent, result, score_us, score_them, stadium, season, team_id, did_not_play, at_bats(count), pitching_stats(count)')
      // 同じ日に2試合あっても順番が入れ替わらないよう、登録した時刻と id まで決める
      .order('game_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
    if (teamId) q = q.eq('team_id', teamId)
    const { data, error } = await q.range(from, from + CHUNK - 1)
    if (error) throw error
    const page = (data ?? []) as unknown as RawRow[]
    for (const { at_bats, pitching_stats, ...g } of page) {
      all.push({ ...g, atBatCount: at_bats?.[0]?.count ?? 0, pitchingCount: pitching_stats?.[0]?.count ?? 0 })
    }
    if (page.length < CHUNK) return all
  }
}

export async function fetchGameRows(supabase: SupabaseClient, ids: string[]): Promise<Game[]> {
  // id は URL に並ぶので、長くなりすぎないよう50件ずつに分ける（戻ってきたときは一度に多く取りにいく）
  const chunks: string[][] = []
  for (let i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50))
  const pages = await Promise.all(chunks.map(async chunk => {
    const { data, error } = await supabase.from('games').select('*, at_bats(*), pitching_stats(*)').in('id', chunk)
    if (error) throw error
    return (data ?? []) as Game[]
  }))
  return pages.flat()
}
