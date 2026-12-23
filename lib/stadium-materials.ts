/**
 * 試合前の材料。その球場での記録から出せる項目をすべて通算と比べ、「気持ちよく入る材料」と「言い訳の材料」に分ける。
 *
 * 点数の付け方: 通算どおりだった場合に見込まれる数との差を、1回ごとのばらつきと機会の数で割る。
 * 差が大きいほど、また機会が多いほど 0 から離れる。良い方向がプラス、悪い方向がマイナス
 */
import type { AtBat, PitchingStat } from './supabase/types'
import { calcBattingStats, fmtAvg, fmtERA, formatIP } from './stats'
import { MIN_AB, MIN_OUTS, shortDate, type RecordGame, type StadiumRecord } from './stadium-record'

export type Level = 'best' | 'good' | 'even' | 'bad' | 'worst' | 'few'
export type Group = '打撃' | '投手' | 'チーム' | 'いまの調子'

export interface Material {
  key: string
  group: Group
  label: string
  here: string
  all: string
  /** 記録が少なくて判定しないときは null */
  score: number | null
  level: Level
}
export interface Fact { tone: 'good' | 'excuse'; text: string }

/** 1回分の記録。率は num の合計 ÷ den の合計 */
interface Sample { num: number; den: number }
const total = (xs: Sample[], k: keyof Sample) => xs.reduce((s, x) => s + x[k], 0)
const rate = (xs: Sample[]) => { const d = total(xs, 'den'); return d > 0 ? total(xs, 'num') / d : null }

export function scoreOf(here: Sample[], all: Sample[], higherIsBetter: boolean): number | null {
  const r = rate(all)
  if (r === null || here.length === 0) return null
  const gap = (x: Sample) => x.num - r * x.den
  const sd = Math.sqrt(all.reduce((s, x) => s + gap(x) ** 2, 0) / all.length)
  if (sd < 1e-9) return 0
  const z = here.reduce((s, x) => s + gap(x), 0) / (sd * Math.sqrt(here.length))
  return higherIsBetter ? z : -z
}

export function levelOf(score: number | null): Level {
  if (score === null) return 'few'
  return score >= 1 ? 'best' : score >= 0.4 ? 'good' : score <= -1 ? 'worst' : score <= -0.4 ? 'bad' : 'even'
}

const HIT = ['hit', 'double', 'triple', 'hr']
const BASES: Record<string, number> = { hit: 1, double: 2, triple: 3, hr: 4 }
const isHit = (a: AtBat) => HIT.includes(a.result_type)
const isAb = (a: AtBat) => !['walk', 'hbp', 'sac_bunt', 'sac_fly'].includes(a.result_type)
const absOf = (gs: RecordGame[]) => gs.flatMap(g => g.at_bats)
const one = (b: boolean) => (b ? 1 : 0)

const perAb = (f: (a: AtBat) => number) => (gs: RecordGame[]) => absOf(gs).filter(isAb).map(a => ({ num: f(a), den: 1 }))
const perPa = (f: (a: AtBat) => number) => (gs: RecordGame[]) => absOf(gs).map(a => ({ num: f(a), den: 1 }))
const perGame = (keep: (g: RecordGame) => boolean, f: (g: RecordGame) => number) => (gs: RecordGame[]) =>
  gs.filter(keep).map(g => ({ num: f(g), den: 1 }))
const perOuting = (num: (p: PitchingStat) => number, den: (p: PitchingStat) => number = p => p.innings_pitched) => (gs: RecordGame[]) =>
  gs.flatMap(g => g.pitching).map(p => ({ num: num(p), den: den(p) }))

const batted = (g: RecordGame) => g.at_bats.some(isAb)
const free = (p: PitchingStat) => p.walks + p.hit_batsmen
const runners = (p: PitchingStat) => p.hits_allowed + free(p) - p.home_runs_allowed
const pct = (n: number) => `${Math.round(n * 100)}%`
const per7 = (n: number) => (n * 21).toFixed(1)
const perG = (n: number) => n.toFixed(1)
const hitAvg = perAb(a => one(isHit(a)))
const era = perOuting(p => p.earned_runs)
const fmtEra = (n: number) => fmtERA(n * 21)

interface Def {
  key: string; group: Group; label: string; samples: (gs: RecordGame[]) => Sample[]
  fmt: (n: number) => string; higherIsBetter: boolean
  /** 判定に必要な den の合計 */
  min: number
}
const DEFS: Def[] = [
  { key: 'avg', group: '打撃', label: '打率', samples: hitAvg, fmt: fmtAvg, higherIsBetter: true, min: MIN_AB },
  { key: 'obp', group: '打撃', label: '出塁率', samples: gs => absOf(gs).filter(a => a.result_type !== 'sac_bunt').map(a => ({ num: one(isHit(a) || a.result_type === 'walk' || a.result_type === 'hbp'), den: 1 })), fmt: fmtAvg, higherIsBetter: true, min: 10 },
  { key: 'slg', group: '打撃', label: '長打率', samples: perAb(a => BASES[a.result_type] ?? 0), fmt: fmtAvg, higherIsBetter: true, min: 10 },
  { key: 'hr', group: '打撃', label: '本塁打の割合', samples: perPa(a => one(a.result_type === 'hr')), fmt: n => `${(n * 100).toFixed(1)}%`, higherIsBetter: true, min: 10 },
  { key: 'k', group: '打撃', label: '三振の割合', samples: perPa(a => one(a.result_type === 'strikeout')), fmt: pct, higherIsBetter: false, min: 10 },
  { key: 'bb', group: '打撃', label: '四死球の割合', samples: perPa(a => one(a.result_type === 'walk' || a.result_type === 'hbp')), fmt: pct, higherIsBetter: true, min: 10 },
  { key: 'first', group: '打撃', label: '第1打席の打率', samples: gs => absOf(gs).filter(a => a.at_bat_number === 1 && isAb(a)).map(a => ({ num: one(isHit(a)), den: 1 })), fmt: fmtAvg, higherIsBetter: true, min: 4 },
  { key: 'hitGame', group: '打撃', label: 'ヒットが出た試合', samples: perGame(batted, g => one(g.at_bats.some(isHit))), fmt: pct, higherIsBetter: true, min: 3 },
  { key: 'multi', group: '打撃', label: '2安打以上の試合', samples: perGame(batted, g => one(g.at_bats.filter(isHit).length >= 2)), fmt: pct, higherIsBetter: true, min: 3 },
  { key: 'rbi', group: '打撃', label: '1試合の打点', samples: perGame(g => g.at_bats.length > 0, g => calcBattingStats(g.at_bats).rbi), fmt: perG, higherIsBetter: true, min: 3 },
  { key: 'run', group: '打撃', label: '1試合の生還', samples: perGame(g => g.at_bats.length > 0, g => calcBattingStats(g.at_bats).runs), fmt: perG, higherIsBetter: true, min: 3 },
  { key: 'sb', group: '打撃', label: '1試合の盗塁', samples: perGame(g => g.at_bats.length > 0, g => calcBattingStats(g.at_bats).sb), fmt: perG, higherIsBetter: true, min: 3 },

  { key: 'era', group: '投手', label: '防御率', samples: era, fmt: fmtEra, higherIsBetter: false, min: MIN_OUTS },
  { key: 'k7', group: '投手', label: '奪三振（7回）', samples: perOuting(p => p.strikeouts), fmt: per7, higherIsBetter: true, min: 9 },
  { key: 'free7', group: '投手', label: '四死球（7回）', samples: perOuting(free), fmt: per7, higherIsBetter: false, min: 9 },
  { key: 'hit7', group: '投手', label: '被安打（7回）', samples: perOuting(p => p.hits_allowed), fmt: per7, higherIsBetter: false, min: 9 },
  { key: 'hr7', group: '投手', label: '被本塁打（7回）', samples: perOuting(p => p.home_runs_allowed), fmt: n => (n * 21).toFixed(2), higherIsBetter: false, min: 9 },
  { key: 'strand', group: '投手', label: '走者をかえさない率', samples: perOuting(p => Math.max(0, runners(p) - (p.runs_allowed - p.home_runs_allowed)), runners), fmt: pct, higherIsBetter: true, min: 5 },
  { key: 'zero', group: '投手', label: '無失点の登板', samples: gs => gs.flatMap(g => g.pitching).filter(p => p.innings_pitched > 0 || p.runs_allowed > 0).map(p => ({ num: one(p.runs_allowed === 0), den: 1 })), fmt: pct, higherIsBetter: true, min: 3 },

  { key: 'win', group: 'チーム', label: 'チームの勝率', samples: perGame(g => g.result === 'win' || g.result === 'loss', g => one(g.result === 'win')), fmt: fmtAvg, higherIsBetter: true, min: 3 },
  { key: 'rs', group: 'チーム', label: 'チームの得点', samples: perGame(() => true, g => g.score_us), fmt: perG, higherIsBetter: true, min: 3 },
  { key: 'ra', group: 'チーム', label: 'チームの失点', samples: perGame(() => true, g => g.score_them), fmt: perG, higherIsBetter: false, min: 3 },
]

function compare(d: Def, here: RecordGame[], all: RecordGame[]): Material | null {
  const h = d.samples(here), a = d.samples(all)
  const hr = rate(h), ar = rate(a)
  // 通算でも一度もない項目（盗塁0など）は、比べても何も分からないので出さない
  if (hr === null || ar === null || total(a, 'num') === 0) return null
  const score = total(h, 'den') < d.min ? null : scoreOf(h, a, d.higherIsBetter)
  return { key: d.key, group: d.group, label: d.label, here: d.fmt(hr), all: d.fmt(ar), score, level: levelOf(score) }
}

/** 球場に関係なく、いまの状態を表す項目 */
function condition(all: RecordGame[], today: string): Material[] {
  const played = all.filter(g => g.game_date <= today)
  const month = Number(today.slice(5, 7))
  const form = (key: string, label: string, samples: Def['samples'], games: RecordGame[], fmt: Def['fmt'], higherIsBetter: boolean, min: number) =>
    compare({ key, group: 'いまの調子', label, samples, fmt, higherIsBetter, min }, games, all)
  return [
    form('recent', '直近5試合の打率', hitAvg, played.filter(batted).slice(-5), fmtAvg, true, 5),
    form('month', `${month}月の打率`, hitAvg, played.filter(g => Number(g.game_date.slice(5, 7)) === month), fmtAvg, true, 10),
    form('recentEra', '直近3登板の防御率', era, played.filter(g => g.pitching.length > 0).slice(-3), fmtEra, false, 6),
    form('monthEra', `${month}月の防御率`, era, played.filter(g => Number(g.game_date.slice(5, 7)) === month), fmtEra, false, 9),
  ].filter((m): m is Material => m !== null)
}

export function materials(here: StadiumRecord, all: StadiumRecord, today: string): Material[] {
  return [...DEFS.map(d => compare(d, here.games, all.games)).filter((m): m is Material => m !== null), ...condition(all.games, today)]
}

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000)

/** 新しい順に見て、条件を満たす試合が何試合続いているか */
function streak(games: RecordGame[], ok: (g: RecordGame) => boolean): number {
  const i = [...games].reverse().findIndex(g => !ok(g))
  return i === -1 ? games.length : i
}

/** 率では表せない、その球場でのできごと */
export function facts(here: StadiumRecord, all: StadiumRecord, today: string): Fact[] {
  const out: Fact[] = []
  const good = (text: string) => out.push({ tone: 'good', text })
  const excuse = (text: string) => out.push({ tone: 'excuse', text })
  const bat = here.games.filter(batted)
  const line = (g: RecordGame) => { const s = calcBattingStats(g.at_bats); return `${s.ab}打数${s.hits}安打` }

  const prev = bat.at(-1)
  if (prev) {
    const s = calcBattingStats(prev.at_bats)
    if (s.hits > 0) good(`前回（${shortDate(prev.game_date)}）は${line(prev)}`)
    else excuse(`前回（${shortDate(prev.game_date)}）は${s.ab}打数ノーヒット`)
    const on = streak(bat, g => g.at_bats.some(isHit))
    const off = streak(bat, g => !g.at_bats.some(isHit))
    if (on >= 2) good(`ここで${on}試合続けてヒット中`)
    if (off >= 2) excuse(`ここで${off}試合ヒットなし`)
    const best = [...bat].sort((a, b) => {
      const x = calcBattingStats(a.at_bats), y = calcBattingStats(b.at_bats)
      return y.hits - x.hits || y.tb - x.tb || b.game_date.localeCompare(a.game_date)
    })[0]
    if (best.id !== prev.id && calcBattingStats(best.at_bats).hits >= 2) good(`ベストは${shortDate(best.game_date)}の${line(best)}`)
  }
  const hrs = here.batting.hrs
  if (hrs > 0) {
    const last = here.games.filter(g => g.at_bats.some(a => a.result_type === 'hr')).at(-1)!
    good(`本塁打${hrs}本（最後は${shortDate(last.game_date)}）`)
  }

  const outings = here.games.flatMap(g => g.pitching.map(p => ({ g, p })))
  const lastOut = outings.at(-1)
  if (lastOut) {
    const { g, p } = lastOut
    const text = `前回の登板（${shortDate(g.game_date)}）は${formatIP(p.innings_pitched)}回`
    if (p.runs_allowed === 0 && p.innings_pitched > 0) good(`${text}無失点`)
    if (p.runs_allowed >= 3) excuse(`${text}${p.runs_allowed}失点`)
  }
  const wins = outings.filter(o => o.p.result === 'win').length
  const losses = outings.filter(o => o.p.result === 'loss').length
  if (wins > 0) good(`投手としてここで${wins}勝`)
  if (losses > 0) excuse(`投手としてここで${losses}敗`)

  const won = streak(here.games, g => g.result === 'win')
  const lost = streak(here.games, g => g.result === 'loss')
  if (won >= 2) good(`チームはここで${won}連勝中`)
  if (lost >= 2) excuse(`チームはここで${lost}連敗中`)

  const last = here.games.at(-1)
  if (last) {
    const months = Math.floor(days(last.game_date, today) / 30.4)
    if (months >= 6) excuse(`${months >= 24 ? `${Math.floor(months / 12)}年` : `${months}か月`}ぶりの球場`)
  }
  const pa = here.batting.pa
  if (pa > 0 && pa < 10) excuse(`まだ${pa}打席しか立っていない`)
  if (here.pitching.outings === 0 && all.pitching.outings > 0) excuse('ここではまだ投げていない')
  const lastPlayed = all.games.filter(g => g.game_date <= today).at(-1)
  if (lastPlayed && days(lastPlayed.game_date, today) >= 21) excuse(`試合そのものが${days(lastPlayed.game_date, today)}日ぶり`)
  return out
}
