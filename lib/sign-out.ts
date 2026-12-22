/**
 * S-5: ログアウト時に、この端末に残る画面とデータを消す（共有端末で前の人の画面が残らないように）。
 * - Service Worker が保存したページ（Cache Storage）: 成績などが含まれるため削除
 * - sessionStorage（一覧の絞り込み状態など）: 削除
 * - 入力中の下書き（localStorage の draft:*）: 削除
 * - localStorage のほかの項目（目標打率・表示テーマ・達成通知の表示済みなど端末の好み設定）は残す
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { clearAllDrafts } from './draft'

export async function clearLocalAppData(): Promise<void> {
  try {
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
    }
  } catch {}
  try {
    sessionStorage.clear()
  } catch {}
  clearAllDrafts()
}

export async function signOutAndClear(supabase: SupabaseClient): Promise<void> {
  await supabase.auth.signOut()
  await clearLocalAppData()
}
