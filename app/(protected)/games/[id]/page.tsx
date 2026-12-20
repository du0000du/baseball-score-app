'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { calcBattingStats, calcPitchingStats, fmtAvg, fmtERA, formatIP } from '@/lib/stats'
import { getAtBatLabel, DIRECTION_LABELS, FIELDING_POSITIONS } from '@/lib/supabase/types'
import type { AtBat, Game, PitchingStat, Direction, ResultType } from '@/lib/supabase/types'
import GameNavBar from '@/app/(protected)/_components/GameNavBar'
import type { NavGame } from '@/app/(protected)/_components/GameNavBar'

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${y}年${parseInt(m)}月${parseInt(d)}日`
}

const PITCHING_RESULT_LABELS: Record<string, string> = {
  win: '勝利', loss: '敗戦', save: 'セーブ', hold: 'ホールド', none: '-',
}

export default function GameDetailPage() {
  const params = useParams()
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

  useEffect(() => {
    const load = async () => {
      const [{ data: g }, { data: ab }, { data: ps }] = await Promise.all([
        supabase.from('games').select('*').eq('id', gameId).single(),
        supabase.from('at_bats').select('*').eq('game_id', gameId).order('at_bat_number'),
        supabase.from('pitching_stats').select('*').eq('game_id', gameId).maybeSingle(),
      ])
      setGame(g)
      setAtBats(ab ?? [])
      setPitching(ps)
      setMemo((g as Game)?.notes ?? '')
      setLoading(false)
      // 前後ナビ用
      if (g) {
        const [{ data: prev }, { data: next }] = await Promise.all([
          supabase.from('games').select('id, game_date, opponent')
            .lt('game_date', (g as Game).game_date)
            .order('game_date', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase.from('games').select('id, game_date, opponent')
            .gt('game_date', (g as Game).game_date)
            .order('game_date', { ascending: true })
            .limit(1)
            .maybeSingle(),
        ])
        setPrevGame(prev as NavGame ?? null)
        setNextGame(next as NavGame ?? null)
      }
    }
    load()
  }, [gameId, supabase])

  if (loading) {
    return <div className="min-h-[520px] flex items-center justify-center text-sub2">読み込み中...</div>
  }

  if (!game) {
    return (
      <div className="text-center py-12">
        <p className="text-sub2">試合が見つかりません</p>
        <Link href="/games" className="text-accent hover:underline mt-2 block">試合一覧へ</Link>
      </div>
    )
  }

  const batting = calcBattingStats(atBats)
  const pStats = pitching ? calcPitchingStats([pitching]) : null

  const resultMark = game.result === 'win' ? '○' : game.result === 'loss' ? '●' : '△'
  const resultLabel = game.result === 'win' ? '勝利' : game.result === 'loss' ? '敗戦' : '引き分け'
  const resultTextClass = game.result === 'win'
    ? 'text-green-300 dark:text-green-500'
    : game.result === 'loss'
    ? 'text-white/60 dark:text-sub2'
    : 'text-yellow-300 dark:text-yellow-500'

  const card = 'bg-lv1 rounded-xl shadow-sm border border-s2'
  const sectionTitle = 'text-sm font-semibold text-sub1 uppercase tracking-wide'

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* 戻るリンク + 試合登録ショートカット + 前後ナビ */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Link href="/games" className="text-sub2 hover:text-main transition-colors text-sm flex items-center gap-1">
            ← 試合一覧
          </Link>
          <div className="flex items-center gap-2">
            {/* R-3: 複製して新規登録（対戦相手・球場を引き継ぐ） */}
            <Link
              href={`/games/new?copy=${game.id}`}
              className="text-xs bg-lv2 text-main border border-s2 rounded-lg px-3 py-1.5 font-medium hover:bg-lv1 transition-colors"
            >
              複製して登録
            </Link>
            <Link
              href="/games/new"
              className="text-xs bg-theme text-on-theme rounded-lg px-3 py-1.5 font-medium hover:opacity-90 transition-opacity"
            >
              ＋ 新しい試合を登録
            </Link>
          </div>
        </div>
        <GameNavBar prevGame={prevGame} nextGame={nextGame} />
      </div>

      {/* 試合ヘッダー */}
      <div className="bg-theme dark:bg-lv1 border border-theme/30 dark:border-s2 rounded-xl p-4 text-on-theme dark:text-main">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-white/80 dark:text-sub1">{formatDate(game.game_date)}</div>
            {game.stadium && (
              <div className="text-xs text-white/70 dark:text-sub2 mt-0.5">📍 {game.stadium}</div>
            )}
            <div className="text-xl font-bold mt-1 truncate">vs {game.opponent}</div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-3xl font-bold tabular-nums">
              {game.score_us}
              <span className="text-white/40 dark:text-sub2 mx-1 text-xl font-normal">-</span>
              {game.score_them}
            </div>
            <div className={`text-base font-bold mt-0.5 ${resultTextClass}`}>
              {resultMark} {resultLabel}
            </div>
          </div>
        </div>
        {game.notes && (
          <div className="mt-3 text-sm text-white/70 dark:text-sub2 border-t border-white/20 dark:border-s2 pt-2">
            {game.notes}
          </div>
        )}
      </div>

      {/* P-6: メモ — クリックで編集 */}
      <div className={`${card} p-4`}>
        <div className="flex items-center justify-between mb-2">
          <h2 className={sectionTitle}>ひとことメモ</h2>
          {!isEditingNote && (
            <button
              type="button"
              onClick={() => setIsEditingNote(true)}
              className="text-xs text-theme hover:opacity-70 transition-opacity"
            >
              ✏️ 編集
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
            <div className="flex items-center justify-between mt-2">
              {savedMemo && <span className="text-xs text-pos-t font-medium">✓ 保存しました</span>}
              {!savedMemo && <span className="text-xs text-sub2">{memo.length}/2000</span>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setMemo(game.notes ?? ''); setIsEditingNote(false) }}
                  className="text-xs bg-lv2 text-main border border-s2 px-3 py-1.5 rounded-lg hover:bg-s2 transition-colors"
                >
                  キャンセル
                </button>
                <button
                  type="button"
                  disabled={savingMemo}
                  onClick={async () => {
                    setSavingMemo(true)
                    const { data: { user } } = await supabase.auth.getUser()
                    if (user) {
                      await supabase.from('games').update({ notes: memo || null }).eq('id', gameId).eq('user_id', user.id)
                    }
                    setSavingMemo(false)
                    setSavedMemo(true)
                    setIsEditingNote(false)
                    setTimeout(() => setSavedMemo(false), 2000)
                  }}
                  className="text-xs bg-theme text-on-theme px-3 py-1.5 rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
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
            className="w-full text-left text-sm rounded-lg px-2 py-1.5 hover:bg-lv2 transition-colors group"
          >
            {savedMemo
              ? <span className="text-xs text-pos-t font-medium">✓ 保存しました</span>
              : memo
              ? <span className="text-main whitespace-pre-wrap">{memo}</span>
              : <span className="text-sub2">タップしてメモを追加…</span>
            }
          </button>
        )}
      </div>

      {/* アクションボタン（M8-2: 入力済みで文言・色を出し分け） */}
      <div className="grid grid-cols-3 gap-3">
        <Link
          href={`/games/${game.id}/at-bats`}
          className={`flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-sm ${
            atBats.length > 0
              ? 'bg-lv2 text-main border border-s2'
              : 'bg-pos text-pos-t border border-pos/40'
          }`}
        >
          <span className="text-2xl leading-none">🏏</span>
          <span>{atBats.length > 0 ? '打席を編集' : '打席入力'}</span>
        </Link>
        <Link
          href={`/games/${game.id}/pitching`}
          className={`flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-sm ${
            pitching
              ? 'bg-lv2 text-main border border-s2'
              : 'bg-theme text-on-theme'
          }`}
        >
          <span className="text-2xl leading-none">⚾</span>
          <span>{pitching ? '投球を編集' : '投球入力'}</span>
        </Link>
        <Link
          href={`/games/${game.id}/edit`}
          className="flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl font-semibold text-sm bg-lv2 text-main border border-s2 hover:bg-s2 transition-colors shadow-sm"
        >
          <span className="text-2xl leading-none">✏️</span>
          <span>編集</span>
        </Link>
      </div>

      {/* 打撃成績 */}
      <div className={`${card} p-4`}>
        <h2 className={`${sectionTitle} mb-3`}>打撃成績</h2>

        {atBats.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-sub2 text-sm mb-2">打席記録がありません</p>
            <Link href={`/games/${game.id}/at-bats`} className="text-accent text-sm hover:underline">
              打席を入力する →
            </Link>
          </div>
        ) : (
          <>
            {/* 集計 */}
            <div className="grid grid-cols-8 gap-1 text-center text-xs bg-lv2 rounded-lg p-3 mb-3">
              <div>
                <div className="font-bold text-sm text-accent">{fmtAvg(batting.avg)}</div>
                <div className="text-sub2 mt-0.5">打率</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{batting.ab}</div>
                <div className="text-sub2 mt-0.5">打数</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{batting.hits}</div>
                <div className="text-sub2 mt-0.5">安打</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{batting.hrs}</div>
                <div className="text-sub2 mt-0.5">HR</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{batting.rbi}</div>
                <div className="text-sub2 mt-0.5">打点</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{batting.sb}</div>
                <div className="text-sub2 mt-0.5">盗塁</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{batting.strikeouts}</div>
                <div className="text-sub2 mt-0.5">三振</div>
              </div>
              <div>
                <div className="font-semibold text-main text-sm">{batting.walks + batting.hbp}</div>
                <div className="text-sub2 mt-0.5">四死球</div>
              </div>
            </div>

            {/* 打席リスト */}
            <div className="space-y-1.5">
              {atBats.map((ab) => {
                const label = getAtBatLabel(ab.result_type as ResultType, ab.direction as Direction | null)
                const isHit = ['hit', 'double', 'triple', 'hr'].includes(ab.result_type)
                const rbiVal = ab.rbi_count ?? (ab.is_rbi ? 1 : 0)
                const sbVal = ab.stolen_base_count ?? (ab.is_stolen_base ? 1 : 0)
                // H8-1: 守備位置バッジ用ラベル
                const posDef = ab.fielding_position
                  ? FIELDING_POSITIONS.find(p => p.value === ab.fielding_position) ?? null
                  : null
                return (
                  <div key={ab.id} className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-lv2">
                    <span className="text-xs text-sub2 w-5 shrink-0 text-right">{ab.at_bat_number}</span>
                    <span className="text-xs bg-theme/15 text-accent px-1.5 py-0.5 rounded font-medium shrink-0 w-9 text-center">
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
                    <span className={`text-sm font-medium flex-1 min-w-0 truncate ${isHit ? 'text-green-600 dark:text-green-400' : 'text-main'}`}>
                      {label}
                    </span>
                    {/* M8-3: 最終カウント・打球方向バッジ */}
                    {(ab.count_balls !== null && ab.count_strikes !== null) && (
                      <span className="text-[10px] text-sub2 shrink-0 tabular-nums">
                        {ab.count_balls}-{ab.count_strikes}
                      </span>
                    )}
                    {ab.direction && (
                      <span className="text-[10px] text-sub2 shrink-0">
                        {DIRECTION_LABELS[ab.direction as Direction] ?? ab.direction}
                      </span>
                    )}
                    <div className="flex gap-1 shrink-0 flex-wrap justify-end">
                      {rbiVal > 0 && (
                        <span className="text-xs bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 px-1.5 py-0.5 rounded">
                          打点{rbiVal > 1 ? rbiVal : ''}
                        </span>
                      )}
                      {ab.is_run && (
                        <span className="text-xs bg-theme/10 text-theme px-1.5 py-0.5 rounded">得点</span>
                      )}
                      {sbVal > 0 && (
                        <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded">
                          盗塁{sbVal > 1 ? sbVal : ''}
                        </span>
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
            <Link href={`/games/${game.id}/pitching`} className="text-accent text-sm hover:underline">
              投手成績を入力する →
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
