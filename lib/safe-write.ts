/**
 * U-8: 保存・削除の共通処理
 * - 本人確認は端末にあるログイン情報を使う（getUser() は毎回通信し、圏外で失敗すると「保存中」のまま止まっていた）。
 *   書き込みの権限は、これまでどおり DB 側（RLS）で確認される。
 * - 10秒で打ち切る。どの失敗でも必ず結果を返す（例外を投げない・固まらない）。
 * - 失敗の理由を「圏外」「ログイン切れ」「その他」に分ける。
 */
import type { SupabaseClient } from '@supabase/supabase-js'

export type SaveFailure = 'network' | 'auth' | 'server'
export type SaveResult = { ok: true } | { ok: false; reason: SaveFailure }

const TIMEOUT_MS = 10_000

type DbResponse = { error: { code?: string; message?: string } | null; status: number }

class TimeoutError extends Error {}

function withTimeout<T>(p: PromiseLike<T>, ms = TIMEOUT_MS, onTimeout?: () => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      onTimeout?.()
      reject(new TimeoutError('timeout'))
    }, ms)
    Promise.resolve(p).then(
      v => { clearTimeout(timer); resolve(v) },
      e => { clearTimeout(timer); reject(e) },
    )
  })
}

/** 端末のログイン情報から本人の ID を得る。圏外で更新できないときは network、ログインしていなければ auth */
export async function getLocalUserId(
  supabase: SupabaseClient,
): Promise<{ userId: string } | { userId: null; reason: SaveFailure }> {
  try {
    const { data, error } = await withTimeout(supabase.auth.getSession())
    if (data.session) return { userId: data.session.user.id }
    if (error?.name === 'AuthRetryableFetchError') return { userId: null, reason: 'network' }
    return { userId: null, reason: 'auth' }
  } catch {
    return { userId: null, reason: 'network' }
  }
}

function classify(res: DbResponse): SaveResult {
  if (!res.error) return { ok: true }
  // status 0 = サーバーに届かなかった（圏外・切断・打ち切り）
  if (!res.status) return { ok: false, reason: 'network' }
  if (res.status === 401 || res.error.code === 'PGRST301' || res.error.code === 'PGRST303') {
    return { ok: false, reason: 'auth' }
  }
  return { ok: false, reason: 'server' }
}

/** DB への書き込みを1回行う。run には本人の ID と、打ち切り用の signal が渡る */
export async function safeWrite(
  supabase: SupabaseClient,
  run: (userId: string, signal: AbortSignal) => PromiseLike<DbResponse>,
): Promise<SaveResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, reason: 'network' }
  }
  const who = await getLocalUserId(supabase)
  if (who.userId === null) return { ok: false, reason: who.reason }
  const ctrl = new AbortController()
  try {
    return classify(await withTimeout(run(who.userId, ctrl.signal), TIMEOUT_MS, () => ctrl.abort()))
  } catch {
    return { ok: false, reason: 'network' }
  }
}

/** 画面を開くときの読み込み。通信の失敗で throw するので、「データなし」と区別できる */
export async function safeLoad<T extends DbResponse[]>(p: Promise<T>): Promise<T> {
  const results = await withTimeout(p)
  for (const r of results) {
    // PGRST116 = 該当する行がない（通信の失敗ではない）
    if (r.error && r.error.code !== 'PGRST116') throw new Error(r.error.message ?? 'load failed')
  }
  return results
}

/** 端末側で決める ID。再送しても同じ行になるので二重登録にならない */
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
