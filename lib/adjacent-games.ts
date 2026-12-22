/**
 * U-10: 前後の試合。4画面（試合詳細・編集・打席・投手）で共用する。
 * 以前は日付だけで比べていたため、同じ日にもう1試合あると飛ばされていた。
 * 並びは試合一覧と同じ（日付 → 登録した時刻 → id）。
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { NavGame } from '@/app/(protected)/_components/GameNavBar'

const COLS = 'id, game_date, opponent'

export async function fetchAdjacentGames(
  supabase: SupabaseClient,
  game: { id: string; game_date: string },
): Promise<{ prev: NavGame | null; next: NavGame | null }> {
  const [sameDay, before, after] = await Promise.all([
    supabase.from('games').select(COLS).eq('game_date', game.game_date)
      .order('created_at', { ascending: true }).order('id', { ascending: true }),
    supabase.from('games').select(COLS).lt('game_date', game.game_date)
      .order('game_date', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: false })
      .limit(1).maybeSingle(),
    supabase.from('games').select(COLS).gt('game_date', game.game_date)
      .order('game_date', { ascending: true }).order('created_at', { ascending: true }).order('id', { ascending: true })
      .limit(1).maybeSingle(),
  ])
  const list = (sameDay.data ?? []) as NavGame[]
  const i = list.findIndex(g => g.id === game.id)
  return {
    prev: (i > 0 ? list[i - 1] : (before.data as NavGame | null)) ?? null,
    next: (i >= 0 && i < list.length - 1 ? list[i + 1] : (after.data as NavGame | null)) ?? null,
  }
}
