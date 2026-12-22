// 打席入力の選択肢と、結果ごとに聞く項目（U-9b）
import type { AtBat, Direction, ResultType } from '@/lib/supabase/types'
import { isInfieldPosition } from '@/lib/supabase/types'

/** 結果のほかに聞く項目。ここにないものは「詳細」の中に出す */
export type Field = 'rbi' | 'run' | 'sb' | 'cs'

type Rule = {
  /** ボタンに出す名前 */
  name: string
  /** 選べる方向（空なら聞かない） */
  directions: Direction[]
  directionLabel: string
  fields: Field[]
  /** 結果を選んだ時点で入れておく値 */
  rbi?: number
  run?: boolean
}

const OUTFIELD: Direction[] = ['left', 'left_center', 'center', 'right_center', 'right']
const OUTFIELD3: Direction[] = ['left', 'center', 'right']
// 内野は打球の多い順
export const INFIELD: Direction[] = ['third_base', 'shortstop', 'second_base', 'first_base', 'pitcher', 'catcher']
const ALL9: Direction[] = [...INFIELD, ...OUTFIELD3]
const REACHED: Field[] = ['rbi', 'run', 'sb', 'cs']
const OUT: Field[] = ['rbi', 'run']

export const RULES: Record<ResultType, Rule> = {
  hit:                { name: '単打',         directions: OUTFIELD,  directionLabel: '打球方向', fields: REACHED },
  double:             { name: '二塁打',       directions: OUTFIELD,  directionLabel: '打球方向', fields: REACHED },
  triple:             { name: '三塁打',       directions: OUTFIELD,  directionLabel: '打球方向', fields: REACHED },
  hr:                 { name: '本塁打',       directions: OUTFIELD,  directionLabel: '打球方向', fields: OUT, rbi: 1, run: true },
  strikeout:          { name: '三振',         directions: [],        directionLabel: '',         fields: [] },
  groundout:          { name: '内ゴロ',       directions: INFIELD,   directionLabel: '守備位置', fields: OUT },
  infield_flyout:     { name: '内飛',         directions: INFIELD,   directionLabel: '守備位置', fields: OUT },
  flyout:             { name: '外飛',         directions: OUTFIELD,  directionLabel: '打球方向', fields: OUT },
  walk:               { name: '四球',         directions: [],        directionLabel: '',         fields: REACHED },
  hbp:                { name: '死球',         directions: [],        directionLabel: '',         fields: REACHED },
  error:              { name: '失策',         directions: ALL9,      directionLabel: '守備位置', fields: REACHED },
  sac_fly:            { name: '犠飛',         directions: OUTFIELD,  directionLabel: '打球方向', fields: OUT, rbi: 1 },
  sac_bunt:           { name: '犠打',         directions: [],        directionLabel: '',         fields: OUT },
  liner_out:          { name: 'ライナー',     directions: ALL9.filter(d => d !== 'catcher'), directionLabel: '守備位置', fields: OUT },
  outfield_groundout: { name: '外ゴロ',       directions: OUTFIELD3, directionLabel: '打球方向', fields: OUT },
  foul_flyout:        { name: 'ファウル飛',   directions: ALL9,      directionLabel: '守備位置', fields: OUT },
  fc:                 { name: '野選',         directions: INFIELD,   directionLabel: '守備位置', fields: REACHED },
}

/** 最初に出す15種。残りは「その他」の中 */
export const MAIN_RESULTS: ResultType[] = [
  'hit', 'double', 'triple', 'hr',
  'strikeout', 'groundout', 'infield_flyout', 'flyout',
  'walk', 'hbp', 'error', 'sac_fly',
  'sac_bunt', 'liner_out', 'outfield_groundout',
]
export const OTHER_RESULTS: ResultType[] = ['foul_flyout', 'fc']

export function resultTone(rt: ResultType): 'pos' | 'neu' | 'plain' {
  if (rt === 'hit' || rt === 'double' || rt === 'triple' || rt === 'hr') return 'pos'
  if (rt === 'walk' || rt === 'hbp') return 'neu'
  return 'plain'
}

export const DIRECTION_SHORT: Record<Direction, string> = {
  left: '左', left_center: '左中', center: '中', right_center: '右中', right: '右',
  pitcher: '投', catcher: '捕', first_base: '一', second_base: '二', third_base: '三', shortstop: '遊',
}

/** その結果で選べる方向か（単打だけは内野安打として内野も選べる） */
export function isDirectionAllowed(rt: ResultType, d: Direction): boolean {
  return RULES[rt].directions.includes(d) || (rt === 'hit' && isInfieldPosition(d))
}

/** 記録済みの打席に出す短い名前（左安・遊ゴロ・四球 など） */
export function shortLabel(ab: Pick<AtBat, 'result_type' | 'direction'>): string {
  const rt = ab.result_type as ResultType
  const dir = ab.direction as Direction | null
  if (!dir || RULES[rt].directions.length === 0) return RULES[rt].name
  const d = DIRECTION_SHORT[dir]
  switch (rt) {
    case 'hit': return isInfieldPosition(dir) ? `${d}内安` : `${d}安`
    case 'groundout':
    case 'outfield_groundout': return `${d}ゴロ`
    case 'infield_flyout':
    case 'flyout': return `${d}飛`
    case 'liner_out': return `${d}直`
    case 'foul_flyout': return `${d}邪飛`
    case 'error': return `${d}失`
    default: return `${d}・${RULES[rt].name}`
  }
}
