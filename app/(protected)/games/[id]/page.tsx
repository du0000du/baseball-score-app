'use client'

import BackLink from '@/app/(protected)/_components/ui/BackLink'
import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { fetchAdjacentGames } from '@/lib/adjacent-games'
import { gameStatus } from '@/lib/game-status'
import { SaveError, LoadError } from '@/app/(protected)/_components/ui/SaveNotice'
import { safeLoad, safeWrite, type SaveFailure } from '@/lib/safe-write'
import { calcBattingStats, calcPitchingStats, fmtAvg, fmtERA, formatIP } from '@/lib/stats'
import { getAtBatLabel, DIRECTION_LABELS, FIELDING_POSITIONS, RESULT_TYPE_LABELS } from '@/lib/supabase/types'
import type { AtBat, Game, PitchingStat, Direction, ResultType } from '@/lib/supabase/types'
import GameNavBar from '@/app/(protected)/_components/GameNavBar'
import type { NavGame } from '@/app/(protected)/_components/GameNavBar'
import { OverflowMenu } from '@/app/(protected)/_components/ui/PageHeader'
import { Check, ChevronLeft, ChevronRight, ClipboardList, CircleDot, Copy, MapPin, Pencil, Trash2, UserX } from 'lucide-react'

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${y}年${parseInt(m)}月${parseInt(d)}日`
}

const PITCHING_RESULT_LABELS: Record<string, string> = {
  win: '勝利', loss: '敗戦', save: 'セーブ', hold: 'ホールド', none: '-',
}

export default function GameDetailPage() {
  const params = useParams()
  const router = useRouter()
  const gameId = params.id as string
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current

  const [game, setGame] = useState<Game | null>(null)
  const [atBats, setAtBats] = useState<AtBat[]>([])
  const [pitching, setPitching] = useState<PitchingStat | null>(null)
  const [loading, setLoading] = useState(true)
  const [memo, setMemo] = useState('')
  const [savingMemo, setSavingMemo] = useState(false)
  const [savedMemo, setSavedMemo] = useState(false)
  const [isEditingNote, setIsEditingNote] = useState(false)
  const [prevGame, setPrevGame] = useState<NavGame | null>(null)
  const [nextGame, setNextGame] = useState<NavGame | null>(null)
  // U-7a: 削除は「…」メニュー → 確認 → 削除 の2段階
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<SaveFailure | null>(null)
  // U-8: 読み込み・メモ保存の失敗
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [memoError, setMemoError] = useState<SaveFailure | null>(null)
  // U-10: 「出場なし」の切り替え
  const [savingAbsent, setSavingAbsent] = useState(false)
  const [absentError, setAbsentError] = useState<SaveFailure | null>(null)

  useEffect(() => {
    const load = async () => {
      const loaded = await safeLoad(Promise.all([
        supabase.from('games').select('*').eq('id', gameId).single(),
        supabase.from('at_bats').select('*').eq('game_id', gameId).order('at_bat_number'),
        supabase.from('pitching_stats').select('*').eq('game_id', gameId).maybeSingle(),
      ])).catch(() => null)
      setLoadFailed(!loaded)
      if (!loaded) { setLoading(false); return }
      const [{ data: g }, { data: ab }, { data: ps }] = loaded
      setGame(g)
      setAtBats(ab ?? [])
      setPitching(ps)
      setMemo((g as Game)?.notes ?? '')
      setLoading(false)
      // 前後ナビ用
      if (g) {
        const { prev, next } = await fetchAdjacentGames(supabase, g as Game)
        setPrevGame(prev)
        setNextGame(next)
      }
    }
    load()
  }, [gameId, supabase, reloadKey])

  if (loading) {
    return <div className="min-h-[520px] flex items-center justify-center text-sub2">読み込み中...</div>
  }

  if (loadFailed) {
    return <LoadError onRetry={() => { setLoading(true); setReloadKey(k => k + 1) }} />
  }

  if (!game) {
    return (
      <div className="text-center py-12">
        <p className="text-sub2">試合が見つかりません</p>
        <Link href="/games" className="text-theme hover:underline mt-2 min-h-11 inline-flex items-center">試合一覧へ</Link>
      </div>
    )
  }

  const batting = calcBattingStats(atBats)
  const pStats = pitching ? calcPitchingStats([pitching]) : null

  const resultMark = game.result === 'win' ? '○' : game.result === 'loss' ? '●' : '△'
  const resultLabel = game.result === 'win' ? '勝利' : game.result === 'loss' ? '敗戦' : '引き分け'
  // U-7a: 勝敗はテーマの状態色（勝ち＝pos・負け＝neg・引き分け＝neu）
  const resultBadgeClass = game.result === 'win'
    ? 'bg-pos text-pos-t'
    : game.result === 'loss'
    ? 'bg-neg text-neg-t'
    : 'bg-neu text-neu-t'

  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    const res = await safeWrite(supabase, (_uid, signal) =>
      supabase.from('games').delete().eq('id', game.id).abortSignal(signal))
    if (!res.ok) {
      setDeleting(false)
      setDeleteError(res.reason)
      return
    }
    router.push('/games')
  }

  const status = gameStatus(game.did_not_play, atBats.length, pitching ? 1 : 0)
  const setDidNotPlay = async (value: boolean) => {
    setSavingAbsent(true)
    setAbsentError(null)
    const res = await safeWrite(supabase, (uid, signal) =>
      supabase.from('games').update({ did_not_play: value }).eq('id', gameId).eq('user_id', uid).abortSignal(signal))
    setSavingAbsent(false)
    if (!res.ok) { setAbsentError(res.reason); return }
    setGame(prev => prev && { ...prev, did_not_play: value })
  }

  // U-8: 保存できたときだけ「保存しました」と出し、失敗したら入力欄を開いたままにする
  const handleSaveMemo = async () => {
    setSavingMemo(true)
    setMemoError(null)
    const res = await safeWrite(supabase, (uid, signal) =>
      supabase.from('games').update({ notes: memo || null }).eq('id', gameId).eq('user_id', uid).abortSignal(signal))
    setSavingMemo(false)
    if (!res.ok) {
      setMemoError(res.reason)
      return
    }
    setGame(prev => prev && { ...prev, notes: memo || null })
    setSavedMemo(true)
    setIsEditingNote(false)
    setTimeout(() => setSavedMemo(false), 2000)
  }

  const card = 'bg-lv1 rounded-xl shadow-sm border border-s2'
  const sectionTitle = 'text-sm font-semibold text-sub1 uppercase tracking-wide'

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* U-7a: 戻るリンク + 「…」メニュー（編集・複製・削除）+ 前後ナビ */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <BackLink />
          <OverflowMenu
            items={[
              { label: '試合情報を編集', href: `/games/${game.id}/edit`, icon: Pencil },
              { label: '複製して登録（相手・球場を引き継ぐ）', href: `/games/new?copy=${game.id}`, icon: Copy },
              { label: 'この試合を削除', onSelect: () => setConfirmDelete(true), icon: Trash2, danger: true },
            ]}
          />
        </div>
        {confirmDelete && (
          <div role="alertdialog" aria-label="試合の削除" className="rounded-xl border border-neg-t/40 bg-neg p-3">
            <p className="text-sm text-neg-t font-medium">この試合と打席・投手の記録をすべて削除しますか？元に戻せません。</p>
            {deleteError && <div className="mt-2"><SaveError reason={deleteError} action="削除" keepsInput={false} /></div>}
            <div className="flex justify-end gap-2 mt-3">
              <button type="button" onClick={() => setConfirmDelete(false)} disabled={deleting}
                className="btn min-h-11 px-4 rounded-lg text-sm bg-lv1 text-main border border-s2">
                やめる
              </button>
              <button type="button" onClick={handleDelete} disabled={deleting}
                className="btn min-h-11 px-4 rounded-lg text-sm font-semibold bg-neg-t text-lv1 disabled:opacity-50">
                {deleting ? '削除中…' : '削除する'}
              </button>
            </div>
          </div>
        )}
        <GameNavBar prevGame={prevGame} nextGame={nextGame} />
      </div>

      {/* 試合ヘッダー（U-7a: 塗りつぶしをやめ、勝敗はバッジで示す） */}
      <div className={`${card} p-4`}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-sub1">{formatDate(game.game_date)}</div>
            {game.stadium && (
              <Link
                href={`/stats?view=stadium&name=${encodeURIComponent(game.stadium)}`}
                aria-label={`${game.stadium}での成績を見る`}
                className="-my-1.5 flex min-h-11 items-center gap-1 min-w-0 text-xs text-theme"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden />
                <span className="truncate">{game.stadium}</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden />
              </Link>
            )}
            <div className="text-xl font-bold text-main mt-1 truncate">vs {game.opponent}</div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-3xl font-bold tabular-nums text-main">
              {game.score_us}
              <span className="text-sub2 mx-1 text-xl font-normal">-</span>
              {game.score_them}
            </div>
            <span className={`inline-block mt-1 text-sm font-bold px-2.5 py-0.5 rounded-full ${resultBadgeClass}`}>
              {resultMark} {resultLabel}
            </span>
          </div>
        </div>
      </div>

      {/* P-6: メモ — クリックで編集 */}
      <div className={`${card} p-4`}>
        <div className="flex items-center justify-between mb-2">
          <h2 className={sectionTitle}>ひとことメモ</h2>
          {!isEditingNote && (
            <button
              type="button"
              onClick={() => setIsEditingNote(true)}
              className="inline-flex items-center gap-1 min-h-11 px-3 -mr-3 -my-2 text-sm text-theme hover:opacity-70 transition-opacity"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden />編集
            </button>
          )}
        </div>
        {isEditingNote ? (
          <>
            <textarea
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="コンディション・天気・反省点など..."
              rows={3}
              maxLength={2000}
              autoFocus
              className="w-full border border-s2 rounded-lg px-3 py-2 text-sm bg-lv2 text-main placeholder:text-sub2 focus:outline-none focus:ring-2 focus:ring-theme resize-none"
            />
            {memoError && (
              <div className="mt-2"><SaveError reason={memoError} onRetry={handleSaveMemo} retrying={savingMemo} /></div>
            )}
            <div className="flex items-center justify-between mt-2">
              {savedMemo && <span className="inline-flex items-center gap-1 text-xs text-pos-t font-medium"><Check className="w-3.5 h-3.5" aria-hidden />保存しました</span>}
              {!savedMemo && <span className="text-xs text-sub2">{memo.length}/2000</span>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setMemo(game.notes ?? ''); setMemoError(null); setIsEditingNote(false) }}
                  className="text-sm min-h-11 bg-lv2 text-main border border-s2 px-4 rounded-lg hover:bg-s2 transition-colors"
                >
                  キャンセル
                </button>
                <button
                  type="button"
                  disabled={savingMemo}
                  onClick={handleSaveMemo}
                  className="text-sm min-h-11 bg-theme text-on-theme px-4 rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {savingMemo ? '保存中...' : '保存'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setIsEditingNote(true)}
            className="w-full min-h-11 text-left text-sm rounded-lg px-2 -mx-2 py-1.5 hover:bg-lv2 transition-colors group"
          >
            {savedMemo
              ? <span className="inline-flex items-center gap-1 text-xs text-pos-t font-medium"><Check className="w-3.5 h-3.5" aria-hidden />保存しました</span>
              : memo
              ? <span className="text-main whitespace-pre-wrap">{memo}</span>
              : <span className="text-sub2">タップしてメモを追加…</span>
            }
          </button>
        )}
      </div>

      {/* 入力ボタン（M8-2: 入力済みで文言・色を出し分け。U-7a: 試合情報の編集は「…」へ、絵文字はアイコンに） */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href={`/games/${game.id}/at-bats`}
          className={`flex items-center justify-center gap-2 min-h-12 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-sm ${
            atBats.length > 0
              ? 'bg-lv2 text-main border border-s2'
              : 'bg-theme text-on-theme'
          }`}
        >
          <ClipboardList className="w-5 h-5" aria-hidden />
          <span>{atBats.length > 0 ? '打席を編集' : '打席を入力'}</span>
        </Link>
        <Link
          href={`/games/${game.id}/pitching`}
          className={`flex items-center justify-center gap-2 min-h-12 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-sm ${
            pitching
              ? 'bg-lv2 text-main border border-s2'
              : atBats.length > 0 ? 'bg-theme text-on-theme' : 'bg-lv1 text-main border border-s2'
          }`}
        >
          <CircleDot className="w-5 h-5" aria-hidden />
          <span>{pitching ? '投球を編集' : '投球を入力'}</span>
        </Link>
      </div>

      {/* U-10: 成績のない試合が「入力忘れ」か「出場なし」かを記録する */}
      {status !== 'recorded' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl bg-lv1 border border-s2 pl-4 pr-1 py-1">
            <UserX className="w-4 h-4 shrink-0 text-sub1" aria-hidden />
            <span className="flex-1 text-sm text-main">{status === 'absent' ? '出場なしとして記録しています' : '成績が未入力です'}</span>
            <button type="button" disabled={savingAbsent} onClick={() => setDidNotPlay(status !== 'absent')}
              className="btn shrink-0 min-h-11 px-3 text-sm font-semibold text-theme disabled:opacity-40">
              {savingAbsent ? '記録中...' : status === 'absent' ? '取り消す' : '出場なしにする'}
            </button>
          </div>
          {absentError && <SaveError reason={absentError} action="記録" keepsInput={false} />}
        </div>
      )}

      {/* 打撃成績 */}
      <div className={`${card} p-4`}>
        <h2 className={`${sectionTitle} mb-3`}>打撃成績</h2>

        {atBats.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-sub2 text-sm mb-2">{status === 'absent' ? 'この試合は出場なしです' : '打席記録がありません'}</p>
            <Link href={`/games/${game.id}/at-bats`} className="inline-flex items-center min-h-11 px-4 text-theme text-sm font-medium hover:underline">
              打席を入力する
            </Link>
          </div>
        ) : (
          <>
            {/* 集計 */}
            <div className="grid grid-cols-4 gap-x-1 gap-y-3 text-center text-xs bg-lv2 rounded-lg p-3 mb-3">
              <div>
                <div className="font-bold text-lg leading-tight text-accent">{fmtAvg(batting.avg)}</div>
                <div className="text-sub2 mt-0.5 whitespace-nowrap">打率</div>
              </div>
              <div>
                <div className="font-semibold text-main text-lg leading-tight">{batting.ab}</div>
                <div className="text-sub2 mt-0.5 whitespace-nowrap">打数</div>
              </div>
              <div>
                <div className="font-semibold text-main text-lg leading-tight">{batting.hits}</div>
                <div className="text-sub2 mt-0.5 whitespace-nowrap">安打</div>
              </div>
              <div>
                <div className="font-semibold text-main text-lg leading-tight">{batting.hrs}</div>
                <div className="text-sub2 mt-0.5 whitespace-nowrap">HR</div>
              </div>
              <div>
                <div className="font-semibold text-main text-lg leading-tight">{batting.rbi}</div>
                <div className="text-sub2 mt-0.5 whitespace-nowrap">打点</div>
              </div>
              <div>
                <div className="font-semibold text-main text-lg leading-tight">{batting.sb}</div>
                <div className="text-sub2 mt-0.5 whitespace-nowrap">盗塁</div>
              </div>
              <div>
                <div className="font-semibold text-main text-lg leading-tight">{batting.strikeouts}</div>
                <div className="text-sub2 mt-0.5 whitespace-nowrap">三振</div>
              </div>
              <div>
                <div className="font-semibold text-main text-lg leading-tight">{batting.walks + batting.hbp}</div>
                <div className="text-sub2 mt-0.5 whitespace-nowrap">四死球</div>
              </div>
            </div>

            {/* 打席リスト */}
            <div className="space-y-1.5">
              {atBats.map((ab, index) => {
                const label = getAtBatLabel(ab.result_type as ResultType, ab.direction as Direction | null)
                // U-11: 「センター安打」のように結果に方向が入っているときは、方向をくり返さない
                const labelHasDirection = label !== RESULT_TYPE_LABELS[ab.result_type as ResultType]
                const isHit = ['hit', 'double', 'triple', 'hr'].includes(ab.result_type)
                const rbiVal = ab.rbi_count ?? (ab.is_rbi ? 1 : 0)
                const sbVal = ab.stolen_base_count ?? (ab.is_stolen_base ? 1 : 0)
                // H8-1: 守備位置バッジ用ラベル
                const posDef = ab.fielding_position
                  ? FIELDING_POSITIONS.find(p => p.value === ab.fielding_position) ?? null
                  : null
                return (
                  <div key={ab.id} className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-lv2">
                    <span className="text-xs text-sub2 w-5 shrink-0 text-right">{index + 1}</span>
                    <span className="text-xs bg-lv1 border border-s2 text-sub1 px-1 py-0.5 rounded font-medium shrink-0 w-9 tabular-nums text-center">
                      {ab.batting_order}番
                    </span>
                    {/* H8-1: 守備位置バッジ（記録があるときのみ） */}
                    {posDef && (
                      <span
                        className="text-xs bg-lv1 border border-s2 text-sub1 px-1.5 py-0.5 rounded font-medium shrink-0 w-7 text-center"
                        title={posDef.full}
                      >
                        {posDef.label}
                      </span>
                    )}
                    <span className={`text-sm font-medium flex-1 min-w-0 truncate ${isHit ? 'text-pos-t' : 'text-main'}`}>
                      {label}
                    </span>
                    {/* M8-3: 最終カウント・打球方向バッジ */}
                    {(ab.count_balls !== null && ab.count_strikes !== null) && (
                      <span className="text-xs text-sub2 shrink-0 tabular-nums">
                        {ab.count_balls}-{ab.count_strikes}
                      </span>
                    )}
                    {ab.direction && !labelHasDirection && (
                      <span className="text-xs text-sub2 shrink-0">
                        {DIRECTION_LABELS[ab.direction as Direction] ?? ab.direction}
                      </span>
                    )}
                    <div className="flex gap-1 shrink-0 flex-wrap justify-end">
                      {rbiVal > 0 && (
                        <span className="text-xs bg-neu text-neu-t px-1.5 py-0.5 rounded">
                          打点{rbiVal > 1 ? rbiVal : ''}
                        </span>
                      )}
                      {ab.is_run && (
                        <span className="text-xs bg-theme/10 text-theme px-1.5 py-0.5 rounded">得点</span>
                      )}
                      {sbVal > 0 && (
                        <span className="text-xs bg-pos text-pos-t px-1.5 py-0.5 rounded">
                          盗塁{sbVal > 1 ? sbVal : ''}
                        </span>
                      )}
                      {ab.is_caught_stealing && (
                        <span className="text-xs bg-neg text-neg-t px-1.5 py-0.5 rounded">盗塁死</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* 投手成績 */}
      <div className={`${card} p-4`}>
        <h2 className={`${sectionTitle} mb-3`}>投手成績</h2>

        {!pitching ? (
          <div className="text-center py-4">
            <p className="text-sub2 text-sm mb-2">投手成績が記録されていません</p>
            <Link href={`/games/${game.id}/pitching`} className="inline-flex items-center min-h-11 px-4 text-theme text-sm font-medium hover:underline">
              投手成績を入力する
            </Link>
          </div>
        ) : (
          <>
            {/* 主要スタッツ */}
            <div className="grid grid-cols-4 gap-1 text-center text-xs bg-lv2 rounded-lg p-3 mb-3">
              <div>
                <div className="font-bold text-sm text-accent">{fmtERA(pStats!.era)}</div>
                <div className="text-sub2 mt-0.5">防御率</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{formatIP(pitching.innings_pitched)}</div>
                <div className="text-sub2 mt-0.5">投球回</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{pitching.strikeouts}</div>
                <div className="text-sub2 mt-0.5">奪三振</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{pitching.earned_runs}</div>
                <div className="text-sub2 mt-0.5">自責点</div>
              </div>
            </div>

            {/* 詳細スタッツ */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {[
                { label: '登板結果', value: PITCHING_RESULT_LABELS[pitching.result] ?? '-' },
                { label: '被安打', value: pitching.hits_allowed },
                { label: '被本塁打', value: pitching.home_runs_allowed },
                { label: '与四球', value: pitching.walks },
                { label: '与死球', value: pitching.hit_batsmen },
                { label: '失点', value: pitching.runs_allowed },
                ...(pitching.complete_game ? [{ label: '完投', value: '○' }] : []),
                ...(pitching.pitch_count !== null ? [{ label: '投球数', value: pitching.pitch_count }] : []),
              ].map(({ label, value }) => (
                <div key={label} className="bg-lv2 rounded-lg py-2.5 px-1">
                  <div className="font-semibold text-main text-sm">{value}</div>
                  <div className="text-sub2 mt-0.5">{label}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
