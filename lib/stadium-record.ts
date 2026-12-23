/** 球場別の成績。試合前に「この球場ではどうだったか」を振り返るための集計 */
import type { AtBat, BattingStats, Game, PitchingStat } from './supabase/types'
import { calcBattingStats, fmtAvg, fmtERA } from './stats'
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

export type Verdict = 'good' | 'bad' | 'even' | 'few'
/** 打率は10打数、防御率は3回に届かないうちは、得意・苦手を決めない */
export const MIN_AB = 10
export const MIN_OUTS = 9

export function battingVerdict(here: BattingStats, all: BattingStats): Verdict {
  if (here.ab < MIN_AB || here.avg === null || all.avg === null) return 'few'
  const d = here.avg - all.avg
  return d >= 0.03 ? 'good' : d <= -0.03 ? 'bad' : 'even'
}

export function pitchingVerdict(here: PitchLine, all: PitchLine): Verdict {
  if (here.outs < MIN_OUTS || here.era === null || all.era === null) return 'few'
  const d = here.era - all.era
  return d <= -0.5 ? 'good' : d >= 0.5 ? 'bad' : 'even'
}

export const shortDate = (d: string) => { const [y, m, day] = d.split('-'); return `${y}/${Number(m)}/${Number(day)}` }

/** 試合前の材料。good は気持ちよく入るためのもの、excuse は言い訳にするためのもの。どちらも大事な順に3つまで */
export function materials(here: StadiumRecord, all: StadiumRecord, today: string): { good: string[]; excuse: string[] } {
  const good: string[] = []
  const excuse: string[] = []
  const b = here.batting, cb = all.batting, p = here.pitching, cp = all.pitching
  const batted = here.games.filter(g => g.at_bats.length > 0)

  const bv = battingVerdict(b, cb)
  if (bv === 'good') good.push(`打率${fmtAvg(b.avg)}。通算の${fmtAvg(cb.avg)}より打てている`)
  if (bv === 'bad') excuse.push(`打率${fmtAvg(b.avg)}。通算の${fmtAvg(cb.avg)}より打てていない`)
  const pv = pitchingVerdict(p, cp)
  if (pv === 'good') good.push(`防御率${fmtERA(p.era)}。通算の${fmtERA(cp.era)}より抑えている`)
  if (pv === 'bad') excuse.push(`防御率${fmtERA(p.era)}。通算の${fmtERA(cp.era)}より打たれている`)

  if (b.hrs > 0) {
    const last = batted.filter(g => g.at_bats.some(a => a.result_type === 'hr')).at(-1)!
    good.push(`ここで本塁打${b.hrs}本（最後は${shortDate(last.game_date)}）`)
  } else if (b.pa >= 10 && cb.hrs > 0) excuse.push(`${b.pa}打席で本塁打がまだない`)

  const prev = batted.at(-1)
  if (prev) {
    let streak = 0
    for (const g of [...batted].reverse()) {
      const s = calcBattingStats(g.at_bats)
      if (s.hits > 0) streak++
      else if (s.ab > 0) break
    }
    const s = calcBattingStats(prev.at_bats)
    if (streak >= 3) good.push(`この球場で${streak}試合続けてヒット`)
    else if (s.hits >= 2) good.push(`前回は${s.ab}打数${s.hits}安打`)
    if (s.hits === 0 && s.ab >= 2) excuse.push(`前回は${s.ab}打数ノーヒット`)
  }

  const decided = here.win + here.loss
  if (decided >= 3 && here.win / decided >= 0.6) good.push(`チームはここで${here.win}勝${here.loss}敗`)
  if (decided >= 3 && here.win / decided <= 0.4) excuse.push(`チームはここで${here.win}勝${here.loss}敗`)

  if (p.outs >= MIN_OUTS && p.free7 && cp.free7 && p.free7 >= cp.free7 * 1.25) excuse.push(`四死球が多い（7回あたり${p.free7.toFixed(1)}個）`)
  if (b.pa >= 10 && b.strikeouts >= 2 && b.strikeouts / b.pa >= (cb.strikeouts / cb.pa) * 1.3) excuse.push(`三振が多い（${b.pa}打席で${b.strikeouts}個）`)

  const last = here.games.at(-1)
  if (last) {
    const months = Math.floor((Date.parse(today) - Date.parse(last.game_date)) / 86400000 / 30.4)
    if (months >= 6) excuse.push(`${months >= 24 ? `${Math.floor(months / 12)}年` : `${months}か月`}ぶりの球場`)
  }
  if (b.pa > 0 && b.pa < 10) excuse.push(`まだ${b.pa}打席しか立っていない`)
  return { good: good.slice(0, 3), excuse: excuse.slice(0, 3) }
}
