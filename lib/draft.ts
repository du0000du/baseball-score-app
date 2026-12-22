/**
 * U-8: 入力中の内容を端末に残す下書き
 * - 保存できたら消す。ログアウト時はすべて消す（lib/sign-out.ts）
 * - 別の人のログインに切り替わったときに出さないよう、本人の ID を一緒に残す
 */
const PREFIX = 'draft:'

type Stored<T> = { userId: string; data: T }

export function saveDraft<T>(key: string, userId: string, data: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ userId, data } satisfies Stored<T>))
  } catch {
    // 保存領域が使えない・いっぱいのときは下書きなしで続ける
  }
}

export function loadDraft<T>(key: string, userId: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return null
    const stored = JSON.parse(raw) as Stored<T>
    return stored.userId === userId && stored.data ? stored.data : null
  } catch {
    return null
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {}
}

export function clearAllDrafts(): void {
  try {
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(PREFIX)) localStorage.removeItem(k)
    }
  } catch {}
}
