'use client'

// 打席入力の画面（U-9b）。状態と保存は _useAtBatEntry
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, CircleDot } from 'lucide-react'
import { SaveError, LoadError, DraftRestored } from '@/app/(protected)/_components/ui/SaveNotice'
import GameNavBar from '@/app/(protected)/_components/GameNavBar'
import { useAtBatEntry } from './_useAtBatEntry'
import { DIRECTION_SHORT, RULES } from './_constants'
import LineupRow from './_LineupRow'
import AtBatChips from './_AtBatChips'
import AtBatForm from './_AtBatForm'

export default function AtBatsPage() {
  const params = useParams()
  const gameId = params.id as string
  const router = useRouter()
  const entry = useAtBatEntry(gameId)
  const {
    game, atBats, loading, setLoading, loadFailed, fetchData, prevGame, nextGame,
    editingAtBatId, resultType, direction, submitting, saveFailure, handleSubmit,
    draftRestored, discardDraft, savedFlash, listFailure, deletingId, movingId, undoAtBat, handleUndoDelete,
    markingAbsent, markDidNotPlay,
  } = entry

  if (loading) {
    return <div className="min-h-[520px] flex items-center justify-center text-sub2">読み込み中...</div>
  }

  // すでに表示できているときの再読み込みの失敗では、入力中の画面を消さない
  if (loadFailed && !game) {
    return <LoadError onRetry={() => { setLoading(true); fetchData() }} />
  }

  if (!game) {
    return (
      <div className="text-center py-12">
        <p className="text-sub2">試合が見つかりません</p>
        <Link href="/games" className="text-accent hover:underline mt-2 block">試合一覧へ</Link>
      </div>
    )
  }

  const [, m, d] = game.game_date.split('-')
  const what = resultType && [
    RULES[resultType].name,
    direction && RULES[resultType].directions.length > 0 ? DIRECTION_SHORT[direction] : null,
  ].filter(Boolean).join('・')
  const toast = 'fixed bottom-[calc(6.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 whitespace-nowrap shadow-lg'

  return (
    <div className="max-w-2xl mx-auto space-y-3 -mt-2">
      <header className="flex items-center gap-2">
        <Link href="/games" aria-label="試合一覧へ戻る" className="btn shrink-0 w-11 h-11 -ml-3 inline-flex items-center justify-center text-sub1">
          <ChevronLeft className="w-6 h-6" aria-hidden />
        </Link>
        <h1 className="flex-1 min-w-0">
          <span className="block text-base font-bold text-main truncate">vs {game.opponent}</span>
          <span className="block text-xs text-sub1">{parseInt(m)}月{parseInt(d)}日 ・ {game.score_us}-{game.score_them} {game.result === 'win' ? '勝' : game.result === 'loss' ? '負' : '分'}</span>
        </h1>
        <Link href={`/games/${gameId}`} className="btn shrink-0 min-h-11 px-3 -mr-3 inline-flex items-center text-base font-semibold text-theme">完了</Link>
      </header>

      <LineupRow entry={entry} />
      <AtBatChips entry={entry} />

      {/* U-8: 削除・並び替えの失敗 */}
      {listFailure && (
        <SaveError reason={listFailure.reason} action={listFailure.action} onRetry={listFailure.retry}
          retrying={!!deletingId || !!movingId} keepsInput={false} />
      )}
      {draftRestored && <DraftRestored onDiscard={discardDraft} />}
      {editingAtBatId && (
        <p className="text-sm font-semibold text-theme">{atBats.findIndex(ab => ab.id === editingAtBatId) + 1}打席目を編集中</p>
      )}

      <AtBatForm entry={entry} />

      {/* 入力していないときだけ、次の手順と前後の試合への移動を出す */}
      {!resultType && (
        <div className="pt-4 space-y-3">
          <Link href={`/games/${gameId}/pitching`} className="btn w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-s2 text-sm font-semibold text-main">
            <CircleDot className="w-4 h-4 text-sub1" aria-hidden />投手成績を入力する
          </Link>
          {/* U-10: 出場していない試合は、ここから「出場なし」にして終われる */}
          {atBats.length === 0 && !game.did_not_play && (
            <button type="button" disabled={markingAbsent}
              onClick={async () => { if (await markDidNotPlay()) router.push(`/games/${gameId}`) }}
              className="btn w-full min-h-11 rounded-xl text-sm font-semibold text-sub1 disabled:opacity-40">
              {markingAbsent ? '記録中...' : 'この試合には出場していない'}
            </button>
          )}
          <GameNavBar prevGame={prevGame} nextGame={nextGame} />
        </div>
      )}

      {/* 記録ボタン。下部メニューの場所に固定（入力中はメニューを隠している） */}
      <div className="fixed bottom-0 left-0 right-0 lg:left-60 z-30 bg-lv1 border-t border-s2 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="max-w-2xl mx-auto space-y-2">
          {saveFailure && <SaveError reason={saveFailure} onRetry={handleSubmit} retrying={submitting} hasDraft />}
          <div className="flex gap-2">
            {(editingAtBatId || resultType) && (
              <button type="button" onClick={discardDraft} disabled={submitting}
                className="btn shrink-0 px-4 min-h-12 rounded-xl border border-s2 text-sub1 text-sm font-semibold disabled:opacity-40">
                やめる
              </button>
            )}
            <button type="button" onClick={handleSubmit} disabled={submitting || !resultType}
              className="btn flex-1 min-w-0 min-h-12 px-2 rounded-xl bg-theme text-on-theme text-base font-bold truncate disabled:opacity-40">
              {submitting ? '保存中...' : !what ? '結果を選んでください' : editingAtBatId ? `${what} に更新する` : `${what} を記録する`}
            </button>
          </div>
        </div>
      </div>

      {/* U-8: 削除の取り消し（5秒間） */}
      {undoAtBat && (
        <div role="status" className={`${toast} bg-main text-lv1 text-sm pl-4 pr-1 rounded-xl flex items-center gap-2`}>
          打席を削除しました
          <button type="button" onClick={() => handleUndoDelete(undoAtBat)} className="btn min-h-11 px-3 font-semibold underline">
            取り消す
          </button>
        </div>
      )}
      {savedFlash && !undoAtBat && (
        <div role="status" className={`${toast} bg-pos text-pos-t text-sm font-semibold px-4 py-2 rounded-full`}>記録しました</div>
      )}
    </div>
  )
}
