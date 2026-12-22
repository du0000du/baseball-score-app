// 打席入力の選択肢と表示名（U-9a: page.tsx から分離）
import type { Direction, InfieldPosition, OutfieldDirection, ResultType } from '@/lib/supabase/types'

// 外野方向を表示する結果タイプ
export const SHOW_OUTFIELD_DIRECTION: ResultType[] = [
  'hit', 'double', 'triple', 'hr',
  'flyout', 'sac_fly',
]

// 内野守備位置を表示する結果タイプ
export const SHOW_INFIELD_POSITION: ResultType[] = ['groundout', 'infield_flyout']


// ライナーアウト時に守備位置を表示
export const SHOW_LINER_POSITION: ResultType[] = ['liner_out']

// ライナー守備位置（内野5種 + 外野3種）
export const LINER_POSITIONS: { value: Direction; label: string }[] = [
  { value: 'pitcher',     label: 'ピッチャーライナー' },
  { value: 'first_base',  label: 'ファーストライナー' },
  { value: 'second_base', label: 'セカンドライナー' },
  { value: 'third_base',  label: 'サードライナー' },
  { value: 'shortstop',   label: 'ショートライナー' },
  { value: 'left',        label: 'レフトライナー' },
  { value: 'center',      label: 'センターライナー' },
  { value: 'right',       label: 'ライトライナー' },
]

export const RESULT_GROUPS: { label: string; color: string; activeColor: string; cols: string; items: ResultType[] }[] = [
  {
    label: '安打',
    color: 'bg-pos border-pos text-pos-t hover:opacity-90',
    activeColor: 'bg-pos-t border-pos-t text-lv1',
    cols: 'grid-cols-4',
    items: ['hit', 'double', 'triple', 'hr'],
  },
  {
    label: 'アウト',
    color: 'bg-lv2 border-s2 text-main hover:bg-lv2',
    activeColor: 'bg-main border-main text-lv1',
    cols: 'grid-cols-4',
    items: ['strikeout', 'groundout', 'outfield_groundout', 'flyout', 'infield_flyout', 'liner_out', 'foul_flyout'],
  },
  {
    label: '出塁',
    color: 'bg-neu border-neu text-neu-t hover:opacity-90',
    activeColor: 'bg-neu-t border-neu-t text-lv1',
    cols: 'grid-cols-2',
    items: ['walk', 'hbp'],
  },
  {
    label: 'その他',
    color: 'bg-lv2 border-s2 text-sub1 hover:text-main',
    activeColor: 'bg-theme border-theme text-on-theme',
    cols: 'grid-cols-4',
    items: ['sac_bunt', 'sac_fly', 'error', 'fc'],
  },
]

export const RESULT_SHORT: Record<ResultType, string> = {
  hit: '単打', double: '二塁打', triple: '三塁打', hr: '本塁打',
  strikeout: '三振', groundout: '内野ゴロ', outfield_groundout: '外野ゴロ', flyout: '外野フライ', infield_flyout: '内野フライ', liner_out: 'ライナー', foul_flyout: 'ファールフライ',
  walk: '四球', hbp: '死球',
  sac_bunt: '犠打', sac_fly: '犠飛', error: 'エラー', fc: 'FC',
}

export const OUTFIELD_DIRECTIONS: { value: OutfieldDirection; label: string }[] = [
  { value: 'left', label: 'レフト' },
  { value: 'left_center', label: '左中間' },
  { value: 'center', label: 'センター' },
  { value: 'right_center', label: '右中間' },
  { value: 'right', label: 'ライト' },
]

// 内野ゴロ守備位置（頻度順）
export const GROUNDOUT_POSITIONS: { value: InfieldPosition; label: string }[] = [
  { value: 'third_base', label: 'サードゴロ' },
  { value: 'shortstop', label: 'ショートゴロ' },
  { value: 'second_base', label: 'セカンドゴロ' },
  { value: 'first_base', label: 'ファーストゴロ' },
  { value: 'pitcher', label: 'ピッチャーゴロ' },
  { value: 'catcher', label: 'キャッチャーゴロ' },
]

// 内野フライ守備位置
export const INFIELD_FLY_POSITIONS: { value: InfieldPosition; label: string }[] = [
  { value: 'third_base', label: 'サードフライ' },
  { value: 'shortstop', label: 'ショートフライ' },
  { value: 'second_base', label: 'セカンドフライ' },
  { value: 'first_base', label: 'ファーストフライ' },
  { value: 'pitcher', label: 'ピッチャーフライ' },
  { value: 'catcher', label: 'キャッチャーフライ' },
]

// 外野ゴロ打球方向（外野3ポジション）
export const OUTFIELD_GROUNDOUT_POSITIONS: { value: Direction; label: string }[] = [
  { value: 'left',   label: 'レフトゴロ' },
  { value: 'center', label: 'センターゴロ' },
  { value: 'right',  label: 'ライトゴロ' },
]

// ファールフライ守備位置（全9ポジション）
export const FOUL_FLY_POSITIONS: { value: Direction; label: string }[] = [
  { value: 'pitcher',     label: 'ピッチャー' },
  { value: 'catcher',     label: 'キャッチャー' },
  { value: 'first_base',  label: 'ファースト' },
  { value: 'second_base', label: 'セカンド' },
  { value: 'third_base',  label: 'サード' },
  { value: 'shortstop',   label: 'ショート' },
  { value: 'left',        label: 'レフト' },
  { value: 'center',      label: 'センター' },
  { value: 'right',       label: 'ライト' },
]

// エラー守備位置（全9ポジション）
export const ERROR_POSITIONS: { value: Direction; label: string }[] = [
  { value: 'pitcher',     label: 'ピッチャー' },
  { value: 'catcher',     label: 'キャッチャー' },
  { value: 'first_base',  label: 'ファースト' },
  { value: 'second_base', label: 'セカンド' },
  { value: 'third_base',  label: 'サード' },
  { value: 'shortstop',   label: 'ショート' },
  { value: 'left',        label: 'レフト' },
  { value: 'center',      label: 'センター' },
  { value: 'right',       label: 'ライト' },
]

// FC守備位置（内野6ポジション）
export const FC_POSITIONS: { value: InfieldPosition; label: string }[] = [
  { value: 'third_base',  label: 'サードFC' },
  { value: 'shortstop',   label: 'ショートFC' },
  { value: 'second_base', label: 'セカンドFC' },
  { value: 'first_base',  label: 'ファーストFC' },
  { value: 'pitcher',     label: 'ピッチャーFC' },
  { value: 'catcher',     label: 'キャッチャーFC' },
]

// 内野安打守備位置（5ポジション）
// 内野安打の打球方向（他の守備位置リストと同じ頻度順に並べる）
export const INFIELD_HIT_POSITIONS: { value: InfieldPosition; label: string }[] = [
  { value: 'third_base',  label: 'サード内野安打' },
  { value: 'shortstop',   label: 'ショート内野安打' },
  { value: 'second_base', label: 'セカンド内野安打' },
  { value: 'first_base',  label: 'ファースト内野安打' },
  { value: 'pitcher',     label: 'ピッチャー内野安打' },
  { value: 'catcher',     label: 'キャッチャー内野安打' },
]
