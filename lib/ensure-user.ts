/**
 * はじめてログインした人の users の行を作る。
 *
 * games / teams / at_bats などは users(id) を参照しているので、この行がないと試合もチームも登録できない。
 * 以前は DB のトリガー（auth.users への handle_new_user）が作っていたが、同じ DB にある別アプリが
 * 同名の関数を自分用に書き換えたため、このアプリの行は作られなくなっていた（2026-12-22 に確認）。
 * 別アプリの関数には触らず、このアプリの側で行を用意する。すでに行がある人には何もしない。
 */
import type { SupabaseClient } from '@supabase/supabase-js'

export async function ensureUserRow(supabase: SupabaseClient, userId: string, name: string | null): Promise<boolean> {
  const { error } = await supabase
    .from('users')
    .upsert({ id: userId, name }, { onConflict: 'id', ignoreDuplicates: true })
  if (error) console.error('[ensure-user] users の行を作れませんでした:', error.code)
  return !error
}

/** Google の表示名（本人があとで設定から変えられる） */
export function displayNameOf(meta: unknown): string | null {
  const m = (meta ?? {}) as { full_name?: unknown; name?: unknown }
  const v = typeof m.full_name === 'string' ? m.full_name : typeof m.name === 'string' ? m.name : ''
  return v.trim().slice(0, 50) || null
}
