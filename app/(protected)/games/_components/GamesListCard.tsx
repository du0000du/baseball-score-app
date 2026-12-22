'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CircleDot, ListChecks, MoreVertical, NotebookPen, Pencil, Trash2, UserX } from 'lucide-react'
import { FIELDING_POSITIONS, type AtBat, type FieldingPosition, type PitchingStat } from '@/lib/supabase/types'
import { formatIP } from '@/lib/stats'
import { gameStatus } from '@/lib/game-status'
import { RESULT_TAG } from './gameConstants'

// page.tsx の GameWithPitching のうち GamesListCard が必要とする最小サブセット
interface GameForList {
  id: string
  game_date: string
  opponent: string
  result: 'win' | 'loss' | 'draw'
  score_us: number
  score_them: number
  stadium?: string | null
  notes?: string | null
  did_not_play: boolean
  at_bats: AtBat[]
  pitching_stats: PitchingStat[]
}

interface Props {
  game: GameForList
  confirmId: string | null
  deletingId: string | null
  onConfirm: (id: string | null) => void
  onDelete: (id: string) => void
  /** U-10: 「出場なし」の切り替え */
  onSetAbsent: (id: string, value: boolean) => void
  /** B-4c: 複数チーム所属のときだけ渡す（試合のチーム名を表示） */
  teamName?: string | null
}

// ── ヘルパー関数 ──

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${y}年${parseInt(m)}月${parseInt(d)}日`
}

function memoPreview(notes: string | null | undefined): string | null {
  if (!notes) return null
  const first = notes.replace(/\r\n/g, '\n').split('\n')[0].trim()
  if (!first) return null
  return first.length > 10 ? first.slice(0, 10) + '…' : first
}

function topBattingOrder(atBats: AtBat[]): number | null {
  if (atBats.length === 0) return null
  const counts = new Map<number, number>()
  for (const a of atBats) counts.set(a.batting_order, (counts.get(a.batting_order) ?? 0) + 1)
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0])
  return sorted[0][0]
}

function topFieldingPosition(atBats: AtBat[]): FieldingPosition | null {
  const counts = new Map<FieldingPosition, number>()
  for (const a of atBats) {
    if (a.fielding_position) counts.set(a.fielding_position, (counts.get(a.fielding_position) ?? 0) + 1)
  }
  if (counts.size === 0) return null
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0][0]
}

function pitchingSummaryStr(ps: PitchingStat | undefined): string | null {
  if (!ps) return null
  return `投手 ${formatIP(ps.innings_pitched)}回 ${ps.strikeouts}K ${ps.earned_runs}自責`
}

function sortedAtBats(atBats: AtBat[]): AtBat[] {
  return [...atBats].sort((a, b) => a.at_bat_number - b.at_bat_number)
}

// U-3: カードごとの「…」メニュー（打席入力・投球入力・編集・削除）
function CardMenu({ gameId, hasAtBats, hasPitching, absent, onSetAbsent, onDelete }: { gameId: string; hasAtBats: boolean; hasPitching: boolean; absent: boolean; onSetAbsent: (value: boolean) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const item = 'flex items-center gap-3 px-4 min-h-11 text-sm whitespace-nowrap hover:bg-lv2'
  return (
    <div ref={ref} className="relative shrink-0 p-1">
      <button
        type="button"
        aria-label="この試合の操作"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className="btn w-11 h-11 inline-flex items-center justify-center rounded-xl text-sub2 hover:text-main"
      >
        <MoreVertical className="w-5 h-5" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-1 top-12 z-[35] min-w-[12rem] py-1 rounded-xl border border-s2 bg-lv1 shadow-lg animate-fade-in">
          <Link role="menuitem" href={`/games/${gameId}/at-bats`} className={`${item} text-main`}>
            <ListChecks className="w-4 h-4 text-sub1" aria-hidden />{hasAtBats ? '打席を編集' : '打席を入力'}
          </Link>
          <Link role="menuitem" href={`/games/${gameId}/pitching`} className={`${item} text-main`}>
            <CircleDot className="w-4 h-4 text-sub1" aria-hidden />{hasPitching ? '投球を編集' : '投球を入力'}
          </Link>
          {!hasAtBats && !hasPitching && (
            <button role="menuitem" type="button" onClick={() => { setOpen(false); onSetAbsent(!absent) }} className={`${item} w-full text-main`}>
              <UserX className="w-4 h-4 text-sub1" aria-hidden />{absent ? '出場なしを取り消す' : '出場なしにする'}
            </button>
          )}
          <Link role="menuitem" href={`/games/${gameId}/edit`} className={`${item} text-main`}>
            <Pencil className="w-4 h-4 text-sub1" aria-hidden />試合情報を編集
          </Link>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); onDelete() }} className={`${item} w-full text-neg-t border-t border-s2`}>
            <Trash2 className="w-4 h-4" aria-hidden />削除
          </button>
        </div>
      )}
    </div>
  )
}

// ── コンポーネント ──

export default function GamesListCard({ game, confirmId, deletingId, onConfirm, onDelete, onSetAbsent, teamName }: Props) {
  const card = "bg-lv1 rounded-xl shadow-sm border border-s2"
  const memo     = memoPreview(game.notes)
  const order    = topBattingOrder(game.at_bats ?? [])
  const pos      = topFieldingPosition(game.at_bats ?? [])
  const posLabel = pos ? FIELDING_POSITIONS.find(p => p.value === pos)?.label ?? null : null
  const pitch    = pitchingSummaryStr(game.pitching_stats?.[0])

  // 打席タグ（打順順）
  const atBatTags = sortedAtBats(game.at_bats ?? [])
  const hasAtBats = atBatTags.length > 0
  const status = gameStatus(game.did_not_play, atBatTags.length, game.pitching_stats?.length ?? 0)

  // 勝敗マーク
  const resultMark =
    game.result === 'win'  ? <span className="text-pos-t text-lg font-bold">○</span> :
    game.result === 'loss' ? <span className="text-sub2 text-lg font-bold">●</span> :
                             <span className="text-neu-t text-lg font-bold">△</span>

  return (
    <div className={`${card} overflow-visible relative`}>
      {/* ── メイン行 → 詳細ページへ（U-3: 右上に「…」メニュー。操作ボタン行は廃止して1件を低く） ── */}
      <div className="flex items-start">
      <Link
        href={`/games/${game.id}`}
        className="flex-1 min-w-0 flex items-start justify-between pl-4 pr-1 py-3 hover:bg-lv2 transition-colors rounded-l-xl"
      >
        {/* 左: スコア + 試合情報 */}
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {/* スコアブロック */}
          <div className="flex items-center gap-1 shrink-0 pt-0.5">
            {resultMark}
            <span className="text-lg font-bold tabular-nums text-main">
              {game.score_us}
              <span className="text-sub2 font-normal mx-0.5 text-base">-</span>
              {game.score_them}
            </span>
          </div>
          {/* 試合情報 */}
          <div className="min-w-0 flex-1">
            {/* 対戦相手（メイン） */}
            <div className="text-base font-semibold text-main truncate">vs {game.opponent}</div>
            {/* 日付・球場（サブ） */}
            <div className="text-xs text-sub2 mt-0.5 line-clamp-2">
              {/* U-11: 年は見出しにあるので月日だけ。短く大事なものを先に、長くなりやすい球場を最後に */}
              {formatDate(game.game_date).replace(/^\d+年/, '')}
              {(order || posLabel) && <span>・{order ? `${order}番` : ''}{posLabel ? ` ${posLabel}` : ''}</span>}
              {teamName && <span>・{teamName}</span>}
              {game.stadium && <span>・{game.stadium}</span>}
            </div>
            {/* メタ情報（投手サマリ・メモ）。打順・守備は日付の行へ（U-3） */}
            {(pitch || memo) && (
              <div className="flex items-center gap-2 text-xs text-sub2 mt-1 min-w-0">
                {pitch && <span className="shrink-0">{pitch}</span>}
                {memo && (
                  <span className="flex items-center gap-1 min-w-0"><NotebookPen className="w-3.5 h-3.5 shrink-0" aria-hidden /><span className="truncate">{memo}</span></span>
                )}
              </div>
            )}
            {/* S-1: 打席タグ列 */}
            <div className="flex items-center gap-1 flex-wrap mt-1.5">
              {!hasAtBats ? (
                status === 'unrecorded'
                  ? <span className="text-xs text-neu-t bg-neu rounded px-1.5 py-0.5 font-medium">未入力</span>
                  : status === 'absent' && <span className="text-xs text-sub2 bg-lv2 rounded px-1.5 py-0.5 font-medium">出場なし</span>
              ) : (
                atBatTags.map(ab => {
                  const style = RESULT_TAG[ab.result_type]
                  return (
                    <span
                      key={ab.id}
                      className={`text-xs rounded px-1.5 py-0.5 font-medium ${style.bg} ${style.text}`}
                    >
                      {style.label}
                    </span>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </Link>

        <CardMenu
          gameId={game.id}
          hasAtBats={hasAtBats}
          hasPitching={(game.pitching_stats?.length ?? 0) > 0}
          absent={status === 'absent'}
          onSetAbsent={v => onSetAbsent(game.id, v)}
          onDelete={() => onConfirm(game.id)}
        />
      </div>

      {/* 削除の確認 */}
      {confirmId === game.id && (
        <div className="border-t border-s2 px-4 py-3">
          <p className="text-xs text-neg-t font-medium mb-2">この試合と全打席記録を削除しますか？</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onConfirm(null)}
              className="btn min-h-11 text-sm text-main border border-s2 rounded-xl font-medium"
            >
              やめる
            </button>
            <button
              type="button"
              onClick={() => onDelete(game.id)}
              disabled={deletingId === game.id}
              className="btn min-h-11 text-sm bg-neg text-neg-t rounded-xl font-semibold disabled:opacity-50"
            >
              {deletingId === game.id ? '削除中...' : '削除する'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
