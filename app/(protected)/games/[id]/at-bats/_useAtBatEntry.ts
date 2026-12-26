'use client'

// 打席入力の状態と保存処理（U-9a: page.tsx から分離）
// 画面の部品は、ここが返す値と関数だけを使う
import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { AtBat, Direction, FieldingPosition, Game, ResultType } from '@/lib/supabase/types'
import { getLocalUserId, newId, safeLoad, safeWrite, type SaveFailure } from '@/lib/safe-write'
import { fetchAdjacentGames } from '@/lib/adjacent-games'
import { clearDraft, loadDraft, saveDraft } from '@/lib/draft'
import type { NavGame } from '@/app/(protected)/_components/GameNavBar'
import { RULES, isDirectionAllowed } from './_constants'

// 打順と守備位置。前の打席 → 同じチームの前の試合 → 端末に残した打順 の順で引き継ぐ
export type Lineup = { order: number; position: FieldingPosition | null }

function storedOrder(): number {
  try {
    const n = parseInt(localStorage.getItem('baseball_preferred_order') ?? '', 10)
    return n >= 1 && n <= 12 ? n : 1
  } catch {
    return 1
  }
}

const nextAtBatNumber = (list: AtBat[]) => Math.max(0, ...list.map(ab => ab.at_bat_number)) + 1
const sortAtBats = (list: AtBat[]) => [...list].sort((a, b) => a.at_bat_number - b.at_bat_number)

// U-8: 入力中の打席の下書き。id は端末で決めた打席の ID（再送しても同じ行になる）
type AtBatDraft = {
  id: string
  editingId: string | null
  battingOrder: number | null
  resultType: ResultType | null
  direction: Direction | null
  fieldingPosition: FieldingPosition | null
  rbiCount: number
  isRun: boolean
  stolenBaseCount: number
  caughtStealing?: boolean
  touched?: boolean
  countBalls: number | null
  countStrikes: number | null
}

// 同じチームの、ひとつ前に打席を記録した試合の打順・守備。3秒で取れなければ諦めて画面を出す
async function fetchPreviousLineup(supabase: ReturnType<typeof createClient>, game: Game): Promise<Lineup | null> {
  try {
    let q = supabase
      .from('games')
      .select('id, at_bats!inner(batting_order, fielding_position, at_bat_number)')
      .lte('game_date', game.game_date)
      .neq('id', game.id)
    if (game.team_id) q = q.eq('team_id', game.team_id)
    const res = await Promise.race([
      q.order('game_date', { ascending: false }).order('created_at', { ascending: false }).limit(1),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 3000)),
    ])
    const rows = (res?.data?.[0]?.at_bats ?? []) as Pick<AtBat, 'batting_order' | 'fielding_position' | 'at_bat_number'>[]
    const last = [...rows].sort((a, b) => b.at_bat_number - a.at_bat_number)[0]
    return last ? { order: last.batting_order, position: last.fielding_position as FieldingPosition | null } : null
  } catch {
    return null
  }
}

export function useAtBatEntry(gameId: string) {
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current

  const [game, setGame] = useState<Game | null>(null)
  const [atBats, setAtBats] = useState<AtBat[]>([])
  const [loading, setLoading] = useState(true)
  const [prevGame, setPrevGame] = useState<NavGame | null>(null)
  const [nextGame, setNextGame] = useState<NavGame | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  // N-3: カウント記録（任意）
  const [countBalls, setCountBalls] = useState<number | null>(null)
  const [countStrikes, setCountStrikes] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [movingId, setMovingId] = useState<string | null>(null)
  // U-8: 保存の失敗・下書き・削除の取り消し
  const [loadFailed, setLoadFailed] = useState(false)
  const [saveFailure, setSaveFailure] = useState<SaveFailure | null>(null)
  const [listFailure, setListFailure] = useState<{ reason: SaveFailure; action: string; retry?: () => void } | null>(null)
  const [draftReady, setDraftReady] = useState(false)
  const [draftRestored, setDraftRestored] = useState(false)
  const [undoAtBat, setUndoAtBat] = useState<AtBat | null>(null)
  const newAtBatId = useRef<string | null>(null)
  const userIdRef = useRef<string | null>(null)
  const busyRef = useRef(false)
  const draftKey = `at-bat:${gameId}`

  // 編集モード
  const [editingAtBatId, setEditingAtBatId] = useState<string | null>(null)

  // フォーム状態
  const [battingOrder, setBattingOrder] = useState(1)
  const [resultType, setResultType] = useState<ResultType | null>(null)
  const [direction, setDirection] = useState<Direction | null>(null)
  const [fieldingPosition, setFieldingPosition] = useState<FieldingPosition | null>(null)
  const [rbiCount, setRbiCount] = useState<number>(0)
  const [isRun, setIsRun] = useState(false)
  const [stolenBaseCount, setStolenBaseCount] = useState<number>(0)
  const [caughtStealing, setCaughtStealing] = useState(false)
  // 新しい打席に使う打順・守備。編集中に別の値を出していても、終わったらここへ戻す
  const lineupRef = useRef<Lineup>({ order: 1, position: null })
  // 打点・得点を本人が触ったか。触るまでは、結果に合わせた値（本塁打なら打点1・得点あり）を入れておく
  const [touched, setTouched] = useState(false)

  const applyLineup = useCallback((l: Lineup) => {
    setBattingOrder(l.order)
    setFieldingPosition(l.position)
  }, [])

  const fetchData = useCallback(async () => {
    try {
      const [{ data: gameData }, { data: atBatsData }] = await safeLoad(Promise.all([
        supabase.from('games').select('*').eq('id', gameId).single(),
        supabase.from('at_bats').select('*').eq('game_id', gameId).order('at_bat_number'),
      ]))
      const who = await getLocalUserId(supabase)
      userIdRef.current = who.userId
      const list = (atBatsData ?? []) as AtBat[]
      const last = list[list.length - 1]
      const lineup: Lineup = last
        ? { order: last.batting_order, position: last.fielding_position as FieldingPosition | null }
        : (gameData && await fetchPreviousLineup(supabase, gameData as Game)) || { order: storedOrder(), position: null }
      lineupRef.current = lineup
      applyLineup(lineup)
      setGame(gameData)
      setAtBats(list)
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
    }
    setLoading(false)
  }, [gameId, supabase, applyLineup])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // 前後ゲームナビ取得（game がロードされた後に一度だけ）
  useEffect(() => {
    if (!game) return
    fetchAdjacentGames(supabase, game).then(({ prev, next }) => { setPrevGame(prev); setNextGame(next) })
  }, [game?.id, supabase]) // eslint-disable-line react-hooks/exhaustive-deps

  // U-8: 最初の読み込みが終わったら、下書きを戻す
  useEffect(() => {
    if (loading || loadFailed || draftReady) return
    const d = userIdRef.current ? loadDraft<AtBatDraft>(draftKey, userIdRef.current) : null
    // 新規の下書きと同じ ID がもう一覧にある = 返事だけ届かず、保存はできていた
    const alreadySaved = !!d && !d.editingId && atBats.some(ab => ab.id === d.id)
    // 編集中だった打席が消えている = 戻す先がない
    const targetGone = !!d?.editingId && !atBats.some(ab => ab.id === d.editingId)
    if (d && !alreadySaved && !targetGone) {
      newAtBatId.current = d.id
      setEditingAtBatId(d.editingId)
      setBattingOrder(d.battingOrder ?? 1)
      setResultType(d.resultType)
      setDirection(d.direction)
      setFieldingPosition(d.fieldingPosition)
      setRbiCount(d.rbiCount)
      setIsRun(d.isRun)
      setStolenBaseCount(d.stolenBaseCount)
      // 以前の版の下書きには盗塁死がないので、編集中の打席の値を使う
      setCaughtStealing(d.caughtStealing ?? atBats.find(ab => ab.id === d.editingId)?.is_caught_stealing ?? false)
      setTouched(d.touched ?? true)
      setCountBalls(d.countBalls)
      setCountStrikes(d.countStrikes)
      setDraftRestored(true)
    } else if (d) {
      clearDraft(draftKey)
    }
    setDraftReady(true)
  }, [loading, loadFailed, draftReady, atBats, draftKey])

  // U-8: 入力が変わるたびに下書きを残す。結果を選ぶ前は残さない
  useEffect(() => {
    if (!draftReady || !userIdRef.current) return
    if (!resultType) {
      clearDraft(draftKey)
      return
    }
    newAtBatId.current ??= newId()
    saveDraft<AtBatDraft>(draftKey, userIdRef.current, {
      id: newAtBatId.current, editingId: editingAtBatId, battingOrder, resultType, direction,
      fieldingPosition, rbiCount, isRun, stolenBaseCount, caughtStealing, touched, countBalls, countStrikes,
    })
  }, [draftReady, draftKey, editingAtBatId, battingOrder, resultType, direction,
      fieldingPosition, rbiCount, isRun, stolenBaseCount, caughtStealing, touched, countBalls, countStrikes])

  // U-8: 「取り消す」は5秒で消す
  useEffect(() => {
    if (!undoAtBat) return
    const t = setTimeout(() => setUndoAtBat(null), 5000)
    return () => clearTimeout(t)
  }, [undoAtBat])

  const resetForm = () => {
    setEditingAtBatId(null)
    applyLineup(lineupRef.current)
    setResultType(null)
    setDirection(null)
    setRbiCount(0)
    setIsRun(false)
    setStolenBaseCount(0)
    setCaughtStealing(false)
    setTouched(false)
    setCountBalls(null)
    setCountStrikes(null)
    clearSaveState()
  }

  const discardDraft = () => {
    clearDraft(draftKey)
    resetForm()
  }

  // U-8: 次の打席は新しい ID にする
  const clearSaveState = () => {
    newAtBatId.current = null
    setSaveFailure(null)
    setDraftRestored(false)
  }

  // 打順・守備の変更。編集中はその打席だけ、それ以外は次の打席からずっと使う
  const changeLineup = (l: Lineup) => {
    applyLineup(l)
    if (editingAtBatId) return
    lineupRef.current = l
    try { localStorage.setItem('baseball_preferred_order', String(l.order)) } catch {}
  }

  const handleResultTypeChange = (rt: ResultType) => {
    setResultType(rt)
    // 新しい結果でも選べる方向は残す
    if (direction && !isDirectionAllowed(rt, direction)) setDirection(null)
    if (!touched) {
      setRbiCount(RULES[rt].rbi ?? 0)
      setIsRun(RULES[rt].run ?? false)
    }
  }
  const changeRbi = (n: number) => { setTouched(true); setRbiCount(n) }
  const changeRun = (v: boolean) => { setTouched(true); setIsRun(v) }

  // 編集開始：記録済みの値をそのまま出す（結果に合わせた値で上書きしない）
  const handleEditAtBat = (ab: AtBat) => {
    setEditingAtBatId(ab.id)
    setBattingOrder(ab.batting_order)
    setResultType(ab.result_type as ResultType)
    setDirection(ab.direction as Direction | null)
    setFieldingPosition(ab.fielding_position as FieldingPosition | null)
    setRbiCount(ab.rbi_count ?? (ab.is_rbi ? 1 : 0))
    setIsRun(ab.is_run)
    setStolenBaseCount(ab.stolen_base_count ?? (ab.is_stolen_base ? 1 : 0))
    setCaughtStealing(ab.is_caught_stealing)
    setTouched(true)
    setCountBalls(ab.count_balls ?? null)
    setCountStrikes(ab.count_strikes ?? null)
    clearSaveState()
    window.scrollTo({ top: 0 })
  }

  const handleSubmit = async () => {
    if (!resultType) return
    if (busyRef.current) return
    busyRef.current = true
    setSaveFailure(null)
    setSubmitting(true)

    const hitType =
      resultType === 'hit' ? 'single'
      : resultType === 'double' ? 'double'
      : resultType === 'triple' ? 'triple'
      : resultType === 'hr' ? 'hr'
      : null

    const directionValue = RULES[resultType].directions.length > 0 ? direction : null

    const values = {
      batting_order: battingOrder,
      result_type: resultType,
      hit_type: hitType,
      direction: directionValue,
      fielding_position: fieldingPosition ?? null,
      is_rbi: rbiCount > 0,
      rbi_count: rbiCount,
      is_run: isRun,
      is_stolen_base: stolenBaseCount > 0,
      stolen_base_count: stolenBaseCount,
      is_caught_stealing: caughtStealing,
      is_error: resultType === 'error',
      count_balls: countBalls,
      count_strikes: countStrikes,
    }
    const id = editingAtBatId ?? (newAtBatId.current ??= newId())

    let savedRow: AtBat | null = null
    const res = await safeWrite(supabase, async (userId, signal) => {
      const q = editingAtBatId
        ? supabase.from('at_bats').update(values).eq('id', id)
        // U-8: 同じ ID で送り直すと上書きになる。1回目が実は届いていても2件にならず、直した内容が残る
        : supabase.from('at_bats').upsert({
            id,
            game_id: gameId,
            user_id: userId,
            // 途中の打席を消した後でも重複しないよう、件数ではなく最大の番号から決める
            at_bat_number: nextAtBatNumber(atBats),
            ...values,
            input_method: 'manual',
          })
      const r = await q.select().abortSignal(signal).single()
      savedRow = r.data as AtBat | null
      return r
    })
    busyRef.current = false
    if (!res.ok) {
      setSubmitting(false)
      setSaveFailure(res.reason)
      return
    }
    // 保存された行をそのまま一覧に入れる（直後に電波が切れても、一覧と次の打席番号がずれない）
    if (savedRow) {
      const row: AtBat = savedRow
      setAtBats(prev => sortAtBats([...prev.filter(ab => ab.id !== row.id), row]))
    }

    clearDraft(draftKey)
    resetForm()
    setSubmitting(false)
    window.scrollTo({ top: 0 })
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 1200)
  }

  // U-10: 「出場なし」を付ける（打席がまだない試合だけ）
  const [markingAbsent, setMarkingAbsent] = useState(false)
  const markDidNotPlay = async (): Promise<boolean> => {
    setMarkingAbsent(true)
    setListFailure(null)
    const res = await safeWrite(supabase, (uid, signal) =>
      supabase.from('games').update({ did_not_play: true }).eq('id', gameId).eq('user_id', uid).abortSignal(signal))
    setMarkingAbsent(false)
    if (!res.ok) setListFailure({ reason: res.reason, action: '「出場なし」を記録' })
    return res.ok
  }

  const handleDeleteAtBat = async (target: AtBat) => {
    setDeletingId(target.id)
    setListFailure(null)
    const res = await safeWrite(supabase, (_uid, signal) =>
      supabase.from('at_bats').delete().eq('id', target.id).abortSignal(signal))
    setDeletingId(null)
    if (!res.ok) {
      setListFailure({ reason: res.reason, action: '削除', retry: () => handleDeleteAtBat(target) })
      return
    }
    if (editingAtBatId === target.id) resetForm()
    setAtBats(prev => prev.filter(ab => ab.id !== target.id))
    setUndoAtBat(target)
  }

  // U-8: 削除した打席を同じ ID・番号で戻す。その番号をもう使っていたら最後に付ける
  const handleUndoDelete = async (target: AtBat) => {
    setUndoAtBat(null)
    setListFailure(null)
    const taken = atBats.some(ab => ab.at_bat_number === target.at_bat_number)
    const row = taken ? { ...target, at_bat_number: nextAtBatNumber(atBats) } : target
    const res = await safeWrite(supabase, (_uid, signal) =>
      supabase.from('at_bats').upsert(row).abortSignal(signal))
    if (!res.ok) {
      setListFailure({ reason: res.reason, action: '削除の取り消し', retry: () => handleUndoDelete(target) })
      return
    }
    setAtBats(prev => sortAtBats([...prev, row]))
  }

  // M6-4: 打席並び替え。U-8: 2件を1回の通信でまとめて更新し、片方だけ入れ替わるのを防ぐ
  const handleMove = async (index: number, delta: -1 | 1) => {
    const cur = atBats[index]
    const other = atBats[index + delta]
    if (!cur || !other) return
    setMovingId(cur.id)
    setListFailure(null)
    const swapped = [
      { ...cur, at_bat_number: other.at_bat_number },
      { ...other, at_bat_number: cur.at_bat_number },
    ]
    const res = await safeWrite(supabase, (_uid, signal) =>
      supabase.from('at_bats').upsert(swapped).abortSignal(signal))
    setMovingId(null)
    if (!res.ok) {
      setListFailure({ reason: res.reason, action: '並び替え', retry: () => handleMove(index, delta) })
      return
    }
    setAtBats(prev => sortAtBats(prev.map(ab => swapped.find(x => x.id === ab.id) ?? ab)))
  }

  return {
    game, atBats, loading, setLoading, loadFailed, fetchData, prevGame, nextGame,
    // 入力中の打席
    editingAtBatId, battingOrder, fieldingPosition, changeLineup,
    resultType, handleResultTypeChange, direction, setDirection,
    rbiCount, changeRbi, isRun, changeRun, stolenBaseCount, setStolenBaseCount,
    caughtStealing, setCaughtStealing, countBalls, setCountBalls, countStrikes, setCountStrikes,
    // 保存
    submitting, savedFlash, saveFailure, handleSubmit, resetForm, draftRestored, discardDraft,
    // 記録済みの打席
    handleEditAtBat, handleDeleteAtBat, handleUndoDelete, handleMove,
    deletingId, movingId, listFailure, undoAtBat, markingAbsent, markDidNotPlay,
  }
}

export type AtBatEntry = ReturnType<typeof useAtBatEntry>
