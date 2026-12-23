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

/** この端末のログイン用 cookie（sb-…-auth-token と、分割された .0 .1 …）を消す */
function clearAuthCookies(): void {
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0].trim()
    if (/^sb-.+-auth-token/.test(name)) document.cookie = `${name}=; path=/; max-age=0; samesite=lax`
  }
}

/**
 * ログアウトする。電波があれば全端末から、届かなければこの端末からだけログアウトする。
 * Supabase の signOut() は通信に失敗するとログイン情報を端末に残すので、そのときは自分で消す。
 */
export async function signOutAndClear(supabase: SupabaseClient): Promise<{ everywhere: boolean }> {
  let everywhere = false
  // 消したあとに、裏の自動更新がログイン情報を書き戻さないようにする
  await supabase.auth.stopAutoRefresh().catch(() => {})
  // 電波が弱いときに「ログアウト中」のまま止まらないよう、10秒で打ち切る
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 10_000) })
    const { error } = await Promise.race([supabase.auth.signOut(), timeout])
    everywhere = !error
  } catch {}
  clearTimeout(timer)
  await clearLocalAppData()
  clearAuthCookies()
  return { everywhere }
}

/** ログイン画面へ移る。画面ごと読み直して、メモリに残った成績も消す */
export function openLoginAfterSignOut(): void {
  // 打ち切った通信があとから成功して書き戻していても、ここで必ず消える
  clearAuthCookies()
  window.location.replace('/login')
}
