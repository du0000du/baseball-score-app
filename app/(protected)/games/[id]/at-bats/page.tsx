'use client'

// 打席入力の画面。状態と保存は _useAtBatEntry、入力欄は _AtBatForm、一覧は _AtBatList
import { useParams } from 'next/navigation'
import Link from 'next/link'
import EntrySteps from '@/app/(protected)/_components/ui/EntrySteps'
import { SaveError, LoadError } from '@/app/(protected)/_components/ui/SaveNotice'
import GameNavBar from '@/app/(protected)/_components/GameNavBar'
import { useAtBatEntry } from './_useAtBatEntry'
import GameSummary from './_GameSummary'
import AtBatForm from './_AtBatForm'
import AtBatList from './_AtBatList'

export default function AtBatsPage() {
  const params = useParams()
  const gameId = params.id as string
  const entry = useAtBatEntry(gameId)
  const {
    game, atBats, loading, setLoading, prevGame, nextGame, savedFlash, deletingId, movingId,
    loadFailed, listFailure, undoAtBat, fetchData, handleUndoDelete,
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

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* ヘッダー */}
      <div className="space-y-2">
        <Link href="/games" className="text-sub2 hover:text-main transition-colors text-sm flex items-center gap-1">
          ← 試合一覧
        </Link>
        <GameNavBar prevGame={prevGame} nextGame={nextGame} />
        {/* U-5: 手順表示（① 試合情報 → ② 打席 → ③ 投手）。各手順を押すとその画面へ */}
        <EntrySteps current={2} gameId={gameId} />
      </div>

      <GameSummary game={game} atBats={atBats} />

      {/* 打席入力フォーム */}
      <AtBatForm entry={entry} />

      {/* U-8: 削除・並び替えの失敗 */}
      {listFailure && (
        <SaveError reason={listFailure.reason} action={listFailure.action} onRetry={listFailure.retry}
          retrying={!!deletingId || !!movingId} keepsInput={false} />
      )}

      {/* 打席一覧 */}
      {atBats.length > 0 && (
        <AtBatList entry={entry} />
      )}

      {/* U-5: 次の手順へ。投げた試合は ③ 投手、投げていなければ完了 */}
      <div className="bg-lv1 rounded-xl border border-s2 p-4 space-y-3">
        <p className="text-sm text-sub1">
          {atBats.length > 0 ? `${atBats.length}打席を記録しました。` : 'この試合で打席がなければ、そのまま次へ進めます。'}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Link href={`/games/${gameId}/pitching`} className="btn min-h-12 inline-flex items-center justify-center rounded-xl border border-s2 text-main text-sm font-semibold">
            ③ 投手成績へ
          </Link>
          <Link href={`/games/${gameId}`} className="btn min-h-12 inline-flex items-center justify-center rounded-xl bg-theme text-on-theme text-sm font-semibold">
            完了して試合を見る
          </Link>
        </div>
      </div>

      {/* U-8: 削除の取り消し（5秒間） */}
      {undoAtBat && (
        <div role="status" className="fixed bottom-[calc(9rem+env(safe-area-inset-bottom))] lg:bottom-28 left-1/2 -translate-x-1/2 bg-main text-lv1 text-sm pl-4 pr-1 rounded-xl shadow-lg z-50 whitespace-nowrap flex items-center gap-2">
          打席を削除しました
          <button type="button" onClick={() => handleUndoDelete(undoAtBat)} className="btn min-h-11 px-3 font-semibold underline">
            取り消す
          </button>
        </div>
      )}

      {/* 保存トースト */}
      {savedFlash && (
        <div className="fixed bottom-[calc(9rem+env(safe-area-inset-bottom))] lg:bottom-28 left-1/2 -translate-x-1/2 bg-pos text-pos-t text-sm font-semibold px-4 py-2 rounded-full shadow-lg animate-fade-in-out z-50 whitespace-nowrap">
          ✓ 保存しました
        </div>
      )}
    </div>
  )
}
