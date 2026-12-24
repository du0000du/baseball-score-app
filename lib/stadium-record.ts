/** 球場別の成績。試合前に「この球場ではどうだったか」を振り返るための集計 */
import type { AtBat, BattingStats, Game, PitchingStat } from './supabase/types'
import { calcBattingStats } from './stats'
import { groupByStadium, stadiumKey, type StadiumLine } from './hitting-insights'
import { pitchLine, toOutings, type PitchLine } from './pitching-insights'

export type RecordGame = Game & { at_bats: AtBat[]; pitching: PitchingStat[] }

const byDate = (a: Game, b: Game) => a.game_date.localeCompare(b.game_date) || (a.created_at ?? '').localeCompare(b.created_at ?? '')

/** 試合に投手成績を付け、「出場なし」の試合を除いて古い順に並べる */
export function toRecordGames(games: (Game & { at_bats: AtBat[] })[], pitching: PitchingStat[]): RecordGame[] {
  return games.filter(g => !g.did_not_play || g.at_bats.length > 0 || pitching.some(p => p.game_id === g.id))
    .map(g => ({ ...g, pitching: pitching.filter(p => p.game_id === g.id) })).sort(byDate)
}

export interface StadiumRecord {
  games: RecordGame[]
  win: number; loss: number; draw: number
  batting: BattingStats
  pitching: PitchLine
}

export function recordOf(list: RecordGame[]): StadiumRecord {
  const games = [...list].sort(byDate)
  const n = (r: string) => games.filter(g => g.result === r).length
  return {
    games, win: n('win'), loss: n('loss'), draw: n('draw'),
    batting: calcBattingStats(games.flatMap(g => g.at_bats)),
    pitching: pitchLine(toOutings(games.flatMap(g => g.pitching), games)),
  }
}

/** 試合の多い順。同じ数なら最近の順 */
export function stadiumList(games: RecordGame[]): StadiumLine<RecordGame>[] {
  return groupByStadium(games).sort((a, b) =>
    b.games.length - a.games.length || b.games.at(-1)!.game_date.localeCompare(a.games.at(-1)!.game_date))
}

const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '')

/** 球場名で探す。空白で区切ると、すべての言葉を含む球場にしぼる。書き方の違い（「野球場」「面」の有無）は無視する */
export function searchStadiums(list: StadiumLine<RecordGame>[], query: string): StadiumLine<RecordGame>[] {
  const words = query.normalize('NFKC').split(/\s+/).filter(Boolean)
  return list.filter(s => {
    const names = [...new Set(s.games.map(g => norm(g.stadium!)))]
    return words.every(w => {
      const key = stadiumKey(w).toLowerCase()
      return names.some(n => n.includes(norm(w))) || (key !== '' && s.key.toLowerCase().includes(key))
    })
  })
}

/** 打率は10打数、防御率は3回に届かないうちは、得意・苦手を決めない */
export const MIN_AB = 10
export const MIN_OUTS = 9

export const shortDate = (d: string) => { const [y, m, day] = d.split('-'); return `${y}/${Number(m)}/${Number(day)}` }
