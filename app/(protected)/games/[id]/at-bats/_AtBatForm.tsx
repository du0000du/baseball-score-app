'use client'

// 打席入力フォーム（U-9a: page.tsx から分離）
import { STICKY_ACTIONS } from '@/app/(protected)/_components/ui/EntrySteps'
import { SaveError, DraftRestored } from '@/app/(protected)/_components/ui/SaveNotice'
import { FIELDING_POSITIONS } from '@/lib/supabase/types'
import type { Direction, ResultType } from '@/lib/supabase/types'
import { SHOW_OUTFIELD_DIRECTION, SHOW_INFIELD_POSITION, SHOW_LINER_POSITION, LINER_POSITIONS, RESULT_GROUPS, RESULT_SHORT, OUTFIELD_DIRECTIONS, GROUNDOUT_POSITIONS, INFIELD_FLY_POSITIONS, OUTFIELD_GROUNDOUT_POSITIONS, FOUL_FLY_POSITIONS, ERROR_POSITIONS, FC_POSITIONS, INFIELD_HIT_POSITIONS } from './_constants'
import type { AtBatEntry } from './_useAtBatEntry'

// 数量選択ボタン（打点・盗塁用）
function CountSelector({
  label,
  value,
  onChange,
  max,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  max: number
}) {
  const options = Array.from({ length: max + 1 }, (_, i) => i)
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-sub1 w-8 shrink-0">{label}</span>
      <div className="flex gap-1">
        {options.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`w-9 h-9 rounded-lg border text-sm font-medium transition-all ${
              value === n
                ? 'bg-theme border-theme text-on-theme'
                : 'border-s2 text-sub1 hover:border-theme/50 hover:bg-theme/10'
            }`}
          >
            {n === 0 ? 'なし' : n}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function AtBatForm({ entry }: { entry: AtBatEntry }) {
  const {
    formRef, atBats, submitting, saved, countBalls, setCountBalls, countStrikes, setCountStrikes,
    submitError, saveFailure, draftRestored, discardDraft, editingAtBatId, battingOrder,
    setBattingOrder, resultType, setResultType, direction, setDirection, fieldingPosition,
    setFieldingPosition, rbiCount, setRbiCount, isRun, setIsRun, stolenBaseCount,
    setStolenBaseCount, resetForm, handleResultTypeChange, handleSubmit,
  } = entry

  const showOutfieldDirection = resultType ? SHOW_OUTFIELD_DIRECTION.includes(resultType) : false
  const showInfieldPosition = resultType ? SHOW_INFIELD_POSITION.includes(resultType) : false
  const showErrorPosition = resultType === 'error'
  const showFCPosition = resultType === 'fc'
  const showLinerPosition = resultType ? SHOW_LINER_POSITION.includes(resultType) : false
  const showOutfieldGroundoutPosition = resultType === 'outfield_groundout'
  const showFoulFlyPosition = resultType === 'foul_flyout'

  return (
    <div ref={formRef} className="bg-lv1 rounded-xl shadow-sm border border-s2 p-5 space-y-5">
      {/* 編集モードバナー */}
      {editingAtBatId ? (
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-accent flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            打席 #{atBats.findIndex(ab => ab.id === editingAtBatId) + 1} を編集中
          </h2>
          <button
            type="button"
            onClick={resetForm}
            className="text-sm text-sub2 hover:text-main transition-colors"
          >
            キャンセル
          </button>
        </div>
      ) : (
        // P-4: 前打席コピーボタン
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-main">打席を追加</h2>
          {atBats.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const last = atBats[atBats.length - 1]
                setResultType(last.result_type as ResultType)
                setDirection(last.direction as Direction | null)
              }}
              className="text-xs text-theme border border-theme/40 rounded-lg px-2.5 py-1 hover:bg-theme/10 transition-colors"
            >
              前打席をコピー（{RESULT_SHORT[atBats[atBats.length - 1].result_type as ResultType]}）
            </button>
          )}
        </div>
      )}

      {draftRestored && (
        <DraftRestored onDiscard={discardDraft} />
      )}

      {submitError && (
        <div className="bg-neg text-neg-t text-sm p-3 rounded-lg">{submitError}</div>
      )}

      {/* 打順 */}
      <div>
        <label className="block text-sm font-medium text-sub1 mb-2">
          打順 <span className="text-neg-t">*</span>
        </label>
        <div className="grid grid-cols-6 gap-1">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
              setBattingOrder(n)
              if (typeof window !== 'undefined') {
                localStorage.setItem('baseball_preferred_order', String(n))
              }
            }}
              className={`py-3 rounded-lg text-sm font-bold border-2 transition-all ${
                battingOrder === n
                  ? 'bg-theme border-theme dark:border-theme/30 text-on-theme'
                  : 'border-s2 text-sub1 hover:border-theme/50 hover:bg-theme/10'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* 守備ポジション（任意） */}
      <div>
        <label className="block text-sm font-medium text-sub1 mb-2">
          守備ポジション
          <span className="ml-1.5 text-[10px] bg-lv2 text-sub2 border border-s2 rounded px-1.5 py-0.5 font-normal">任意</span>
        </label>
        <div className="grid grid-cols-5 gap-1.5">
          {FIELDING_POSITIONS.map(({ value, label, full }) => (
            <button
              key={value}
              type="button"
              onClick={() => setFieldingPosition(fp => fp === value ? null : value)}
              title={full}
              className={`py-2.5 rounded-lg border text-sm font-bold transition-colors ${
                fieldingPosition === value
                  ? 'bg-theme border-theme text-on-theme'
                  : 'bg-lv2 border-s2 text-main hover:bg-lv1'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {fieldingPosition && (
          <p className="text-xs text-theme mt-1.5 flex items-center gap-1">
            {FIELDING_POSITIONS.find(p => p.value === fieldingPosition)?.full} を選択中
            <button
              type="button"
              onClick={() => setFieldingPosition(null)}
              className="text-sub2 hover:text-neg-t ml-1 transition-colors"
            >
              ✕ 解除
            </button>
          </p>
        )}
      </div>

      {/* N-3: 最終カウント（任意） */}
      <div>
        <label className="block text-sm font-medium text-sub1 mb-2">
          最終カウント
          <span className="ml-1.5 text-[10px] bg-lv2 text-sub2 border border-s2 rounded px-1.5 py-0.5 font-normal">任意</span>
        </label>
        <div className="space-y-2">
          {/* ボール */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-sub1 w-12 shrink-0">ボール</span>
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCountBalls(countBalls === n ? null : n)}
                  className={`w-10 h-9 rounded-lg border text-sm font-medium transition-all ${
                    countBalls === n
                      ? 'bg-pos-t border-pos-t text-lv1'
                      : 'border-s2 text-sub1 hover:border-pos-t'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          {/* ストライク */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-sub1 w-12 shrink-0">ストライク</span>
            <div className="flex gap-1">
              {[0, 1, 2].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCountStrikes(countStrikes === n ? null : n)}
                  className={`w-10 h-9 rounded-lg border text-sm font-medium transition-all ${
                    countStrikes === n
                      ? 'bg-neg-t border-neg-t text-lv1'
                      : 'border-s2 text-sub1 hover:border-neg-t'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
        {(countBalls !== null || countStrikes !== null) && (
          <p className="text-xs text-theme mt-1.5 flex items-center gap-1">
            {countBalls !== null ? `${countBalls}B` : '?B'} - {countStrikes !== null ? `${countStrikes}S` : '?S'} で記録
            <button
              type="button"
              onClick={() => { setCountBalls(null); setCountStrikes(null) }}
              className="text-sub2 hover:text-neg-t ml-1 transition-colors"
            >
              ✕ 解除
            </button>
          </p>
        )}
      </div>

      {/* 結果 */}
      <div>
        <label className="block text-sm font-medium text-sub1 mb-2">
          結果 <span className="text-neg-t">*</span>
        </label>
        <div className="space-y-2">
          {RESULT_GROUPS.map((group) => (
            <div key={group.label} className={`grid ${group.cols} gap-1.5`}>
              {group.items.map((rt) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => handleResultTypeChange(rt)}
                  className={`py-3 rounded-lg border text-sm font-medium transition-all ${
                    resultType === rt ? group.activeColor : group.color
                  }`}
                >
                  {RESULT_SHORT[rt]}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 内野ゴロ守備位置 */}
      {showInfieldPosition && resultType === 'groundout' && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            守備位置
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {GROUNDOUT_POSITIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                onClick={() => setDirection(direction === pos.value ? null : pos.value)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  direction === pos.value
                    ? 'bg-main border-main text-lv1'
                    : 'bg-lv2 border-s2 text-main hover:bg-lv2'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 外野ゴロ打球方向 */}
      {showOutfieldGroundoutPosition && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            打球方向
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {OUTFIELD_GROUNDOUT_POSITIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                onClick={() => setDirection(direction === pos.value ? null : pos.value)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  direction === pos.value
                    ? 'bg-main border-main text-lv1'
                    : 'bg-lv2 border-s2 text-main hover:bg-lv2'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 内野フライ守備位置 */}
      {showInfieldPosition && resultType === 'infield_flyout' && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            守備位置
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {INFIELD_FLY_POSITIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                onClick={() => setDirection(direction === pos.value ? null : pos.value)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  direction === pos.value
                    ? 'bg-main border-main text-lv1'
                    : 'bg-lv2 border-s2 text-main hover:bg-lv2'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ファールフライ守備位置（全9ポジション） */}
      {showFoulFlyPosition && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            守備位置
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {FOUL_FLY_POSITIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                onClick={() => setDirection(direction === pos.value ? null : pos.value)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  direction === pos.value
                    ? 'bg-main border-main text-lv1'
                    : 'bg-lv2 border-s2 text-main hover:bg-lv2'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* エラー守備位置（全9ポジション） */}
      {showErrorPosition && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            守備位置
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {ERROR_POSITIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                onClick={() => setDirection(direction === pos.value ? null : pos.value)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  direction === pos.value
                    ? 'bg-theme border-theme text-on-theme'
                    : 'bg-lv2 border-s2 text-sub1 hover:text-main'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* FC守備位置（内野6ポジション） */}
      {showFCPosition && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            守備位置
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {FC_POSITIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                onClick={() => setDirection(direction === pos.value ? null : pos.value)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  direction === pos.value
                    ? 'bg-theme border-theme text-on-theme'
                    : 'bg-lv2 border-s2 text-sub1 hover:text-main'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ライナー守備位置（内野5種・外野3種） */}
      {showLinerPosition && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            ライナー先
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {LINER_POSITIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                onClick={() => setDirection(direction === pos.value ? null : pos.value)}
                className={`py-2.5 rounded-lg border text-xs font-medium transition-all ${
                  direction === pos.value
                    ? 'bg-main border-main text-lv1'
                    : 'bg-lv2 border-s2 text-main hover:bg-lv2'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 内野安打守備位置（単打のみ） */}
      {resultType === 'hit' && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            内野安打方向
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {INFIELD_HIT_POSITIONS.map((pos) => (
              <button
                key={pos.value}
                type="button"
                onClick={() => setDirection(direction === pos.value ? null : pos.value)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                  direction === pos.value
                    ? 'bg-pos-t border-pos-t text-lv1'
                    : 'bg-pos border-pos text-pos-t hover:opacity-90'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 外野打球方向（安打・外野フライなど） */}
      {showOutfieldDirection && (
        <div>
          <label className="block text-sm font-medium text-sub1 mb-2">
            {resultType === 'hit' ? '外野安打方向' : '打球方向'}
            <span className="text-sub2 font-normal ml-1">（任意）</span>
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {OUTFIELD_DIRECTIONS.map((dir) => (
              <button
                key={dir.value}
                type="button"
                onClick={() => setDirection(direction === dir.value ? null : dir.value)}
                className={`py-3 rounded-lg border text-xs font-medium transition-all ${
                  direction === dir.value
                    ? 'bg-pos-t border-pos-t text-lv1'
                    : 'bg-pos border-pos text-pos-t hover:opacity-90'
                }`}
              >
                {dir.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 付加情報 */}
      <div>
        <label className="block text-sm font-medium text-sub1 mb-3">付加情報</label>
        <div className="space-y-3">
          {/* 打点（1〜4選択） */}
          <CountSelector
            label="打点"
            value={rbiCount}
            onChange={setRbiCount}
            max={4}
          />

          {/* 得点（チェックボックス） */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-sub1 w-8 shrink-0">得点</span>
            <div
              onClick={() => setIsRun(!isRun)}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-all ${
                isRun
                  ? 'bg-theme border-theme dark:border-theme/30 text-on-theme'
                  : 'border-s2 text-sub2 hover:border-theme/50 hover:bg-theme/10'
              }`}
            >
              {isRun ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <span className="text-xs font-medium">あり</span>
              )}
            </div>
          </div>

          {/* 盗塁（1〜3選択） */}
          <CountSelector
            label="盗塁"
            value={stolenBaseCount}
            onChange={setStolenBaseCount}
            max={3}
          />
        </div>
      </div>

      {/* U-5: 記録ボタンは画面下に固定（長いフォームでも手元で押せる） */}
      <div className={`space-y-2 ${STICKY_ACTIONS}`}>
        {saveFailure && (
          <SaveError reason={saveFailure} onRetry={handleSubmit} retrying={submitting} hasDraft />
        )}
        <div className="flex gap-3">
        {editingAtBatId && (
          <button
            type="button"
            onClick={resetForm}
            className="flex-none px-5 min-h-12 rounded-xl border-2 border-s2 text-sub1 font-bold text-base transition-colors hover:bg-lv2"
          >
            キャンセル
          </button>
        )}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || !battingOrder || !resultType}
          className={`flex-1 text-on-theme min-h-12 rounded-xl font-bold text-lg transition-colors disabled:opacity-40 ${
            editingAtBatId
              ? 'bg-theme hover:opacity-90'
              : 'bg-theme hover:opacity-90'
          }`}
        >
          {submitting
            ? (editingAtBatId ? '更新中...' : '登録中...')
            : saved
            ? '打席入力完了 ✓'
            : (editingAtBatId ? '打席を更新する' : '打席を記録する')}
        </button>
        </div>
      </div>
    </div>
  )
}
