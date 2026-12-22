'use client'

// 打席入力の状態と保存処理（U-9a: page.tsx から分離）
// 画面の部品（_AtBatForm / _AtBatList）は、ここが返す値と関数だけを使う
import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { AtBat, Direction, FieldingPosition, Game, ResultType } from '@/lib/supabase/types'
import { getLocalUserId, newId, safeLoad, safeWrite, type SaveFailure } from '@/lib/safe-write'
import { clearDraft, loadDraft, saveDraft } from '@/lib/draft'
import type { NavGame } from '@/app/(protected)/_components/GameNavBar'
import { SHOW_OUTFIELD_DIRECTION, SHOW_INFIELD_POSITION } from './_constants'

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
  countBalls: number | null
  countStrikes: number | null
}

export function useAtBatEntry(gameId: string) {
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current
  const formRef = useRef<HTMLDivElement>(null)

  const [game, setGame] = useState<Game | null>(null)
  const [atBats, setAtBats] = useState<AtBat[]>([])
  const [loading, setLoading] = useState(true)
  const [prevGame, setPrevGame] = useState<NavGame | null>(null)
  const [nextGame, setNextGame] = useState<NavGame | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [saved, setSaved] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  // N-3: カウント記録（任意）
  const [countBalls, setCountBalls] = useState<number | null>(null)
  const [countStrikes, setCountStrikes] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [movingId, setMovingId] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState('')
  // U-8: 保存の失敗・下書き・削除の取り消し
  const [loadFailed, setLoadFailed] = useState(false)
  const [saveFailure, setSaveFailure] = useState<SaveFailure | null>(null)
  const [listFailure, setListFailure] = useState<{ reason: SaveFailure; action: string; retry: () => void } | null>(null)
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
  const [battingOrder, setBattingOrder] = useState<number | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('baseball_preferred_order')
      return saved ? parseInt(saved, 10) : 1
    }
    return 1
  })
  const [resultType, setResultType] = useState<ResultType | null>(null)
  const [direction, setDirection] = useState<Direction | null>(null)
  const [fieldingPosition, setFieldingPosition] = useState<FieldingPosition | null>(null)
  const [rbiCount, setRbiCount] = useState<number>(0)
  const [isRun, setIsRun] = useState(false)
  const [stolenBaseCount, setStolenBaseCount] = useState<number>(0)

  const fetchData = useCallback(async () => {
    try {
      const [{ data: gameData }, { data: atBatsData }] = await safeLoad(Promise.all([
        supabase.from('games').select('*').eq('id', gameId).single(),
        supabase.from('at_bats').select('*').eq('game_id', gameId).order('at_bat_number'),
      ]))
      const who = await getLocalUserId(supabase)
      userIdRef.current = who.userId
      setGame(gameData)
      setAtBats(atBatsData ?? [])
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
    }
    setLoading(false)
  }, [gameId, supabase])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // 前後ゲームナビ取得（game がロードされた後に一度だけ）
  useEffect(() => {
    if (!game) return
    const fetchNavGames = async () => {
      const [{ data: prev }, { data: next }] = await Promise.all([
        supabase.from('games').select('id, game_date, opponent')
          .lt('game_date', game.game_date)
          .order('game_date', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from('games').select('id, game_date, opponent')
          .gt('game_date', game.game_date)
          .order('game_date', { ascending: true })
          .limit(1)
          .maybeSingle(),
      ])
      setPrevGame(prev as NavGame ?? null)
      setNextGame(next as NavGame ?? null)
    }
    fetchNavGames()
  }, [game?.game_date, supabase]) // eslint-disable-line react-hooks/exhaustive-deps

  // 同一試合内で最後の打席のポジションを引き継ぐ（新規入力モード時のみ）
  useEffect(() => {
    if (atBats.length > 0 && !editingAtBatId) {
      const lastAb = atBats[atBats.length - 1]
      if (lastAb.fielding_position) {
        setFieldingPosition(lastAb.fielding_position as FieldingPosition)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atBats])

  // U-8: 最初の読み込みが終わったら、下書きを戻す（上の守備位置の引き継ぎより後に実行される）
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
      setBattingOrder(d.battingOrder)
      setResultType(d.resultType)
      setDirection(d.direction)
      setFieldingPosition(d.fieldingPosition)
      setRbiCount(d.rbiCount)
      setIsRun(d.isRun)
      setStolenBaseCount(d.stolenBaseCount)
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
      fieldingPosition, rbiCount, isRun, stolenBaseCount, countBalls, countStrikes,
    })
  }, [draftReady, draftKey, editingAtBatId, battingOrder, resultType, direction,
      fieldingPosition, rbiCount, isRun, stolenBaseCount, countBalls, countStrikes])

  // U-8: 「取り消す」は5秒で消す
  useEffect(() => {
    if (!undoAtBat) return
    const t = setTimeout(() => setUndoAtBat(null), 5000)
    return () => clearTimeout(t)
  }, [undoAtBat])

  const resetForm = () => {
    setEditingAtBatId(null)
    setBattingOrder(() => {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('baseball_preferred_order')
        return saved ? parseInt(saved, 10) : 1
      }
      return 1
    })
    setResultType(null)
    setDirection(null)
    setFieldingPosition(null)
    setRbiCount(0)
    setIsRun(false)
    setStolenBaseCount(0)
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
    setSubmitError('')
    setDraftRestored(false)
  }

  const resetFormKeepOrder = () => {
    setEditingAtBatId(null)
    setResultType(null)
    setDirection(null)
    // fieldingPosition はリセットしない（同試合内で前打席のポジションを引き継ぐ）
    setRbiCount(0)
    setIsRun(false)
    setStolenBaseCount(0)
    setCountBalls(null)
    setCountStrikes(null)
    clearSaveState()
  }

  const handleResultTypeChange = (rt: ResultType) => {
    setResultType(rt)
    setDirection(null)
  }

  // 編集開始：フォームに既存データをセットしてスクロール
  const handleEditAtBat = (ab: AtBat) => {
    setEditingAtBatId(ab.id)
    setBattingOrder(ab.batting_order)
    setResultType(ab.result_type as ResultType)
    setDirection(ab.direction as Direction | null)
    setFieldingPosition(ab.fielding_position as FieldingPosition | null)
    setRbiCount(ab.rbi_count ?? (ab.is_rbi ? 1 : 0))
    setIsRun(ab.is_run)
    setStolenBaseCount(ab.stolen_base_count ?? (ab.is_stolen_base ? 1 : 0))
    setCountBalls(ab.count_balls ?? null)
    setCountStrikes(ab.count_strikes ?? null)
    clearSaveState()
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSubmit = async () => {
    if (!battingOrder) {
      setSubmitError('打順を選択してください')
      return
    }
    if (!resultType) {
      setSubmitError('結果を選択してください')
      return
    }
    if (busyRef.current) return
    busyRef.current = true
    setSubmitError('')
    setSaveFailure(null)
    setSubmitting(true)

    const hitType =
      resultType === 'hit' ? 'single'
      : resultType === 'double' ? 'double'
      : resultType === 'triple' ? 'triple'
      : resultType === 'hr' ? 'hr'
      : null

    const saveDirection = SHOW_OUTFIELD_DIRECTION.includes(resultType) ||
                          SHOW_INFIELD_POSITION.includes(resultType) ||
                          resultType === 'error' ||
                          resultType === 'fc' ||
                          resultType === 'liner_out' ||
                          resultType === 'outfield_groundout' ||
                          resultType === 'foul_flyout'
    const directionValue = saveDirection ? direction : null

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
            is_caught_stealing: false,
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
    resetFormKeepOrder()
    setSubmitting(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 800)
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
    formRef, game, atBats, loading, setLoading, prevGame, nextGame, submitting, saved, savedFlash,
    countBalls, setCountBalls, countStrikes, setCountStrikes, deletingId, movingId, submitError,
    loadFailed, saveFailure, listFailure, draftRestored, undoAtBat, editingAtBatId,
    battingOrder, setBattingOrder, resultType, setResultType, direction, setDirection,
    fieldingPosition, setFieldingPosition, rbiCount, setRbiCount, isRun, setIsRun, stolenBaseCount,
    setStolenBaseCount, fetchData, resetForm, handleResultTypeChange, handleEditAtBat, handleSubmit,
    handleDeleteAtBat, handleUndoDelete, handleMove, discardDraft,
  }
}

export type AtBatEntry = ReturnType<typeof useAtBatEntry>
