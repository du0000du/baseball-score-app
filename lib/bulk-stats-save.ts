/**
 * 「成績をまとめて編集」の1行（1試合）から、打席の書き込みを組み立てる。
 * - 変えた項目だけを書き換える。守備位置・打順・得点・盗塁・方向は、触っていなければ打席ごとの値を残す
 * - セルと打席は最初の並びで対応づける。途中の打席を消しても、後ろの打席の方向などがずれない
 */
import type { AtBat, FieldingPosition, ResultType } from './supabase/types'
import { parseAtBatCode, reachedBase } from './at-bat-code'

type Row = Record<string, string>
export type AtBatWrite = Omit<AtBat, 'created_at'>

/** 空のセルと列の増減を無視した比較用の文字列 */
export function rowSignature(row: Row | undefined): string {
  return JSON.stringify(Object.entries(row ?? {}).filter(([, v]) => v !== '').sort(([a], [b]) => (a < b ? -1 : 1)))
}

/** 行の中で、打席が入っているセルの番号 */
export function atBatCells(row: Row): number[] {
  return Object.keys(row)
    .filter(k => /^ab\d+$/.test(k) && row[k] !== '')
    .map(k => Number(k.slice(2)))
    .sort((a, b) => a - b)
}

export function buildAtBatWrites({ gameId, userId, atBats, row, orig, position, idFor }: {
  gameId: string
  userId: string
  atBats: AtBat[]
  row: Row
  orig: Row
  position: FieldingPosition | null
  /** 新しい打席の ID。送り直しても同じ値を返すこと（二重登録を防ぐため） */
  idFor: (cell: number) => string
}): { upserts: AtBatWrite[]; deleteIds: string[] } {
  const existing = [...atBats].sort((a, b) => a.at_bat_number - b.at_bat_number)
  const orderChanged = (row.order ?? '') !== (orig.order ?? '')
  const posChanged = (row.pos ?? '') !== (orig.pos ?? '')
  const order = parseInt(row.order ?? '', 10) || 1

  const upserts: AtBatWrite[] = []
  const kept = new Set<string>()
  for (const cell of atBatCells(row)) {
    const parsed = parseAtBatCode(row[`ab${cell}`])
    if (!parsed) continue
    const ex = existing[cell]
    if (ex) {
      kept.add(ex.id)
      const { created_at: _created, ...base } = ex
      const w: AtBatWrite = { ...base, at_bat_number: upserts.length + 1 }
      if (orderChanged) w.batting_order = order
      if (posChanged) w.fielding_position = position
      if (row[`ab${cell}`] !== orig[`ab${cell}`]) {
        w.rbi_count = parsed.rbi
        w.is_rbi = parsed.rbi > 0
        if (parsed.result_type !== ex.result_type) {
          w.result_type = parsed.result_type
          w.hit_type = hitTypeOf(parsed.result_type)
          w.is_error = parsed.result_type === 'error'
          w.direction = null // 結果が変わったら打球方向は合わなくなる
        }
      }
      upserts.push(w)
    } else {
      upserts.push({
        id: idFor(cell), game_id: gameId, user_id: userId, at_bat_number: upserts.length + 1,
        batting_order: order, result_type: parsed.result_type, hit_type: hitTypeOf(parsed.result_type), direction: null,
        is_rbi: parsed.rbi > 0, rbi_count: parsed.rbi, is_run: false, is_stolen_base: false, stolen_base_count: 0,
        is_caught_stealing: false, is_error: parsed.result_type === 'error', input_method: 'manual',
        fielding_position: position, count_balls: null, count_strikes: null,
      })
    }
  }

  // 得点: 合計が合うように、足りなければ出塁した打席から順に付け、多ければ後ろから外す
  let runs = (parseInt(row.runs ?? '', 10) || 0) - upserts.filter(w => w.is_run).length
  for (const pass of [(w: AtBatWrite) => reachedBase(w.result_type), () => true]) {
    for (const w of upserts) if (runs > 0 && !w.is_run && pass(w)) { w.is_run = true; runs-- }
  }
  for (const w of [...upserts].reverse()) if (runs < 0 && w.is_run) { w.is_run = false; runs++ }

  // 盗塁: 増えた分は最初の打席に足し、減った分は後ろから引く
  let sb = (parseInt(row.sb ?? '', 10) || 0) - upserts.reduce((s, w) => s + (w.stolen_base_count ?? 0), 0)
  const changeSb = (w: AtBatWrite, n: number) => {
    w.stolen_base_count = (w.stolen_base_count ?? 0) + n
    w.is_stolen_base = w.stolen_base_count > 0
    sb -= n
  }
  if (sb > 0 && upserts[0]) changeSb(upserts[0], sb)
  for (const w of [...upserts].reverse()) if (sb < 0) changeSb(w, -Math.min(-sb, w.stolen_base_count ?? 0))

  return { upserts, deleteIds: existing.filter(a => !kept.has(a.id)).map(a => a.id) }
}

function hitTypeOf(t: ResultType): AtBat['hit_type'] {
  return t === 'hit' ? 'single' : t === 'double' || t === 'triple' || t === 'hr' ? t : null
}
