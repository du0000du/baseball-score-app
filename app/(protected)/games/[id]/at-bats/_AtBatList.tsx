'use client'

// 記録済みの打席の一覧（U-9a: page.tsx から分離）
import { DIRECTION_LABELS, getAtBatLabel } from '@/lib/supabase/types'
import type { Direction, ResultType } from '@/lib/supabase/types'
import type { AtBatEntry } from './_useAtBatEntry'

export default function AtBatList({ entry }: { entry: AtBatEntry }) {
  const {
    atBats, deletingId, movingId, editingAtBatId, direction, handleEditAtBat, handleDeleteAtBat,
    handleMove,
  } = entry

  return (
    <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-5">
      <h2 className="font-semibold text-main mb-4">打席記録</h2>
      <div className="space-y-2">
        {atBats.map((ab, index) => {
          const label = getAtBatLabel(ab.result_type as ResultType, ab.direction as Direction | null)
          const isPositionInLabel = ab.result_type === 'groundout' ||
                                    ab.result_type === 'outfield_groundout' ||
                                    ab.result_type === 'infield_flyout' ||
                                    ab.result_type === 'foul_flyout' ||
                                    ab.result_type === 'error' ||
                                    (ab.result_type === 'hit' && !!ab.direction) ||
                                    (ab.result_type === 'fc' && !!ab.direction)
          const isEditing = editingAtBatId === ab.id
          const isMoving = movingId === ab.id
          const rbiVal = ab.rbi_count ?? (ab.is_rbi ? 1 : 0)
          const sbVal = ab.stolen_base_count ?? (ab.is_stolen_base ? 1 : 0)
          return (
            <div
              key={ab.id}
              className={`flex items-center justify-between py-2 px-3 rounded-lg transition-colors ${
                isEditing ? 'bg-theme/10 ring-2 ring-theme/30' : 'bg-lv2'
              }`}
            >
              {/* M6-4: ↑/↓ 並び替えボタン */}
              <div className="flex flex-col gap-0.5 shrink-0 mr-1.5">
                <button
                  onClick={() => handleMove(index, -1)}
                  disabled={index === 0 || !!movingId || !!deletingId}
                  aria-label={`打席 #${index + 1} を上へ移動`}
                  className="w-5 h-5 flex items-center justify-center text-sub2 hover:text-main disabled:opacity-20 transition-colors leading-none"
                >
                  ▲
                </button>
                <button
                  onClick={() => handleMove(index, 1)}
                  disabled={index === atBats.length - 1 || !!movingId || !!deletingId}
                  aria-label={`打席 #${index + 1} を下へ移動`}
                  className="w-5 h-5 flex items-center justify-center text-sub2 hover:text-main disabled:opacity-20 transition-colors leading-none"
                >
                  ▼
                </button>
              </div>
              <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
                <span className="text-xs text-sub2 w-7 shrink-0">#{index + 1}</span>
                <span className="text-xs bg-theme/15 text-accent px-1.5 py-0.5 rounded font-medium shrink-0">
                  {ab.batting_order}番
                </span>
                <span className={`text-sm font-medium text-main ${isMoving ? 'opacity-50' : ''}`}>
                  {label}
                </span>
                {ab.direction && !isPositionInLabel && (
                  <span className="text-xs text-sub1">
                    → {DIRECTION_LABELS[ab.direction as Direction]}
                  </span>
                )}
                <div className="flex gap-1 flex-wrap">
                  {rbiVal > 0 && (
                    <span className="text-xs bg-neu text-neu-t px-1.5 py-0.5 rounded font-medium">
                      打点{rbiVal > 1 ? rbiVal : ''}
                    </span>
                  )}
                  {ab.is_run && (
                    <span className="text-xs bg-theme/10 text-theme px-1.5 py-0.5 rounded font-medium">得点</span>
                  )}
                  {sbVal > 0 && (
                    <span className="text-xs bg-pos text-pos-t px-1.5 py-0.5 rounded font-medium">
                      盗塁{sbVal > 1 ? sbVal : ''}
                    </span>
                  )}
                  {(ab.count_balls !== null || ab.count_strikes !== null) && (
                    <span className="text-xs bg-lv2 text-sub2 px-1.5 py-0.5 rounded font-mono">
                      {ab.count_balls ?? '?'}B-{ab.count_strikes ?? '?'}S
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <button
                  onClick={() => handleEditAtBat(ab)}
                  disabled={!!deletingId || !!movingId}
                  aria-label={`打席 #${index + 1} を編集`}
                  className="text-theme/60 hover:text-theme transition-colors text-xs disabled:opacity-50"
                >
                  編集
                </button>
                <span className="text-s2">|</span>
                <button
                  onClick={() => handleDeleteAtBat(ab)}
                  disabled={deletingId === ab.id || !!movingId}
                  aria-label={`打席 #${index + 1} を削除`}
                  className="text-neg-t hover:opacity-80 transition-opacity text-xs disabled:opacity-50"
                >
                  {deletingId === ab.id ? '削除中' : '削除'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
