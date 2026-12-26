/**
 * 試合の所属チームを用意する。チームが1つもない人には、試合を保存する前にここで作る。
 *
 * games.team_id は必須。DB のトリガー（games_set_default_team）もチームを自動で作るが、同じ命令の中で作った行は
 * games の RLS（自分のチームかどうかの確認）から見えないため、はじめの1試合は保存が必ず拒否される。
 * 先に別の命令でチームを作っておけば、確認に通る。
 */
import type { SupabaseClient } from '@supabase/supabase-js'

type DbResponse = { error: { code?: string; message?: string } | null; status: number }

const FALLBACK_NAME = '所属チーム'
const NAME_MAX = 40

function firstTeam(supabase: SupabaseClient, userId: string, signal: AbortSignal) {
  // 並びは画面の既定チーム（useTeams の defaultId）と同じ
  return supabase.from('teams').select('id').eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(1).abortSignal(signal)
}

/** teamId が決まっていればそのまま、なければ既定のチーム（なければ作る）を使って write を行う。safeWrite の中で呼ぶ */
export async function writeWithTeam(
  supabase: SupabaseClient, userId: string, signal: AbortSignal, teamId: string,
  write: (teamId: string) => PromiseLike<DbResponse>,
): Promise<DbResponse> {
  if (teamId) return write(teamId)

  const found = await firstTeam(supabase, userId, signal)
  if (found.error) return found
  if (found.data[0]) return write(found.data[0].id)

  // 名前は、プロフィールのチーム名があればそれを使う（あとで設定から変えられる）
  const profile = await supabase.from('users').select('team_name').eq('id', userId).abortSignal(signal)
  if (profile.error) return profile
  const name = String(profile.data[0]?.team_name ?? '').trim().slice(0, NAME_MAX).trim() || FALLBACK_NAME
  const made = await supabase.from('teams').insert({ user_id: userId, name, is_default: true, sort_order: 0 })
    .select('id').abortSignal(signal)
  if (!made.error) return write(made.data[0].id)

  // 23505 = 別の画面から同時に作られていた。できているチームを使う
  if (made.error.code !== '23505') return made
  const again = await firstTeam(supabase, userId, signal)
  if (again.error) return again
  return again.data[0] ? write(again.data[0].id) : made
}
