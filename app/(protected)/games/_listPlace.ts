/**
 * 試合を開いて一覧に戻ったとき、見ていた場所から続けられるようにする。
 * 試合を開くときに記録し、一覧を次に表示したときに1回だけ使う。
 * sessionStorage に置くので、ログアウト（clearLocalAppData）で消える。
 */
const KEY = 'games_place'
const KEEP_MS = 30 * 60 * 1000

export interface ListPlace {
  /** 開いた試合 */
  gameId: string
  /** その試合の、画面の上端からの位置（px） */
  top: number
  /** ページのスクロール位置。開いた試合が消えているときに使う */
  scrollY: number
  /** 表示していた件数 */
  limit: number
  /** 対戦相手の検索の文字 */
  search: string
}

export function saveListPlace(place: ListPlace): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...place, at: Date.now() }))
  } catch {}
}

export function readListPlace(): ListPlace | null {
  try {
    const p = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
    if (!p || typeof p.gameId !== 'string' || typeof p.search !== 'string') return null
    if (![p.at, p.top, p.scrollY, p.limit].every(Number.isFinite)) return null
    return Date.now() - p.at < KEEP_MS ? p : null
  } catch {
    return null
  }
}

export function clearListPlace(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {}
}
