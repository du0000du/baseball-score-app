/**
 * 最初に表示するシーズンと、シーズンの選択肢の決め方（ホーム・成績・設定で共用）
 * - 今年の試合が1件でもあれば今年、なければ試合がある一番新しい年
 *   （年が変わってから最初の試合を登録するまで、成績が空にならないように）
 */
import { todayJst } from './date'

/** 設定の「最初に表示するシーズン」。値は年。なければ自動 */
const DEFAULT_SEASON_KEY = 'baseball_default_season'
/** 成績画面で選んだシーズン（そのタブの間だけ残る） */
export const STATS_SEASON_KEY = 'baseball_stats_season'

/** 日本時間の今年。サーバーの時刻は UTC なので、元日の朝9時までは前の年になる */
export function currentYearJst(): number {
  return parseInt(todayJst().slice(0, 4))
}

/** 自動のときに表示する年 */
export function autoSeason(seasons: number[], currentYear: number): number {
  if (seasons.length === 0 || seasons.includes(currentYear)) return currentYear
  const past = seasons.filter(s => s < currentYear)
  return Math.max(...(past.length > 0 ? past : seasons))
}

/** 選択肢: 試合がある年すべてと今年（と、いま表示している年）。新しい順 */
export function seasonOptions(seasons: number[], currentYear: number, selected?: number): number[] {
  return Array.from(new Set([currentYear, ...seasons, ...(selected ? [selected] : [])]))
    .sort((a, b) => b - a)
}

export function loadDefaultSeason(): number | null {
  try {
    const n = parseInt(localStorage.getItem(DEFAULT_SEASON_KEY) ?? '')
    return Number.isNaN(n) ? null : n
  } catch {
    return null
  }
}

export function saveDefaultSeason(season: number | null): void {
  try {
    if (season === null) localStorage.removeItem(DEFAULT_SEASON_KEY)
    else localStorage.setItem(DEFAULT_SEASON_KEY, String(season))
    // 成績画面で前に選んだ年が残っていると設定が効かないので、消しておく
    sessionStorage.removeItem(STATS_SEASON_KEY)
  } catch {}
}
