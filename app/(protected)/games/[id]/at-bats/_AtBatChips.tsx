'use client'

// 記録済みの打席（U-9b）。上に並べ、押すと編集・並び替え・削除のシートを開く
import { useState } from 'react'
import { ArrowLeft, ArrowRight, Pencil, Trash2 } from 'lucide-react'
import BottomSheet from '@/app/(protected)/_components/ui/BottomSheet'
import { SaveError } from '@/app/(protected)/_components/ui/SaveNotice'
import { DIRECTION_LABELS, FIELDING_POSITIONS, getAtBatLabel } from '@/lib/supabase/types'
import type { AtBat, Direction, ResultType } from '@/lib/supabase/types'
import { resultTone, shortLabel } from './_constants'
import type { AtBatEntry } from './_useAtBatEntry'

const TONE = { pos: 'bg-pos border-pos text-pos-t', neu: 'bg-neu border-neu text-neu-t', plain: 'bg-lv1 border-s2 text-main' }

function details(ab: AtBat): string {
  const rt = ab.result_type as ResultType
  const dir = ab.direction as Direction | null
  const name = getAtBatLabel(rt, dir)
  const rbi = ab.rbi_count ?? (ab.is_rbi ? 1 : 0)
  const sb = ab.stolen_base_count ?? (ab.is_stolen_base ? 1 : 0)
  const pos = FIELDING_POSITIONS.find(p => p.value === ab.fielding_position)?.full
  return [
    // 二塁打・外野フライなどは名前に方向が入らないので足す
    dir && !name.includes(DIRECTION_LABELS[dir]) ? DIRECTION_LABELS[dir] : '',
    `${ab.batting_order}番`, pos,
    rbi > 0 && `打点${rbi}`, ab.is_run && '得点', sb > 0 && `盗塁${sb}`, ab.is_caught_stealing && '盗塁死',
    (ab.count_balls !== null || ab.count_strikes !== null) && `カウント ${ab.count_balls ?? '?'}-${ab.count_strikes ?? '?'}`,
  ].filter(Boolean).join(' ・ ')
}

export default function AtBatChips({ entry }: { entry: AtBatEntry }) {
  const { atBats, editingAtBatId, handleEditAtBat, handleDeleteAtBat, handleMove, deletingId, movingId, listFailure } = entry
  const [openId, setOpenId] = useState<string | null>(null)
  const index = atBats.findIndex(ab => ab.id === openId)
  const ab = atBats[index]
  const busy = !!deletingId || !!movingId
  const item = 'btn w-full min-h-12 px-2 flex items-center gap-3 text-sm font-medium rounded-lg disabled:opacity-40'

  return (
    // 親の余白（space-y）がシートの背景に付かないよう div で包む
    <div>
      <ol className="flex flex-wrap gap-2" aria-label="記録済みの打席">
        {atBats.map((x, i) => (
          <li key={x.id}>
            <button type="button" onClick={() => setOpenId(x.id)} aria-label={`${i + 1}打席目 ${getAtBatLabel(x.result_type as ResultType, x.direction as Direction | null)}`}
              className={`btn min-h-11 px-3 rounded-xl border text-sm font-semibold whitespace-nowrap ${TONE[resultTone(x.result_type as ResultType)]} ${editingAtBatId === x.id ? 'ring-2 ring-theme' : ''}`}>
              <span className="font-normal opacity-80 mr-1">{i + 1}</span>{shortLabel(x)}
            </button>
          </li>
        ))}
        {!editingAtBatId && (
          <li aria-current="step" className="min-h-11 px-3 inline-flex items-center rounded-xl border-2 border-dashed border-theme text-sm font-semibold text-theme whitespace-nowrap">
            {atBats.length + 1}打席目
          </li>
        )}
      </ol>

      <BottomSheet open={!!ab} onClose={() => setOpenId(null)} title={ab ? `${index + 1}打席目 ${getAtBatLabel(ab.result_type as ResultType, ab.direction as Direction | null)}` : ''}>
        {ab && (
          <div className="space-y-1">
            <p className="text-sm text-sub1 pb-2">{details(ab)}</p>
            {listFailure && (
              <SaveError reason={listFailure.reason} action={listFailure.action} onRetry={listFailure.retry} retrying={busy} keepsInput={false} />
            )}
            <button type="button" className={`${item} text-main`} disabled={busy} onClick={() => { setOpenId(null); handleEditAtBat(ab) }}>
              <Pencil className="w-5 h-5 text-sub1" aria-hidden />編集する
            </button>
            <button type="button" className={`${item} text-main`} disabled={busy || index === 0} onClick={() => handleMove(index, -1)}>
              <ArrowLeft className="w-5 h-5 text-sub1" aria-hidden />1つ前の打席と入れ替える
            </button>
            <button type="button" className={`${item} text-main`} disabled={busy || index === atBats.length - 1} onClick={() => handleMove(index, 1)}>
              <ArrowRight className="w-5 h-5 text-sub1" aria-hidden />1つ後の打席と入れ替える
            </button>
            <button type="button" className={`${item} text-neg-t`} disabled={busy} onClick={() => { setOpenId(null); handleDeleteAtBat(ab) }}>
              <Trash2 className="w-5 h-5" aria-hidden />削除する
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
