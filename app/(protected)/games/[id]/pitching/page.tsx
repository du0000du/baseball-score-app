'use client'

import BackLink from '@/app/(protected)/_components/ui/BackLink'
import { useCallback, useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import EntrySteps, { STICKY_ACTIONS } from '@/app/(protected)/_components/ui/EntrySteps'
import { createClient } from '@/lib/supabase/client'
import { fetchAdjacentGames } from '@/lib/adjacent-games'
import { DraftRestored, SaveError, LoadError } from '@/app/(protected)/_components/ui/SaveNotice'
import { getLocalUserId, safeLoad, safeWrite, type SaveFailure } from '@/lib/safe-write'
import { clearDraft, loadDraft, saveDraft } from '@/lib/draft'
import type { Game, PitchingStat, PitchingResult } from '@/lib/supabase/types'
import { formatIP } from '@/lib/stats'
import GameNavBar from '@/app/(protected)/_components/GameNavBar'
import type { NavGame } from '@/app/(protected)/_components/GameNavBar'

const SELECT = 'border border-s2 rounded-lg px-3 min-h-11 text-base bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme'

const RESULT_OPTIONS: { value: PitchingResult; label: string }[] = [
  { value: 'none', label: 'なし' },
  { value: 'win', label: '勝利' },
  { value: 'loss', label: '敗戦' },
  { value: 'save', label: 'セーブ' },
  { value: 'hold', label: 'ホールド' },
]

// 入力欄の値
interface PitchingForm {
  innings: number
  result: PitchingResult
  hits: number
  homeRuns: number
  strikeouts: number
  walks: number
  hitBatsmen: number
  runs: number
  earnedRuns: number
  completeGame: boolean
  pitchCount: string
}
const EMPTY: PitchingForm = {
  innings: 0, result: 'none', hits: 0, homeRuns: 0, strikeouts: 0, walks: 0, hitBatsmen: 0,
  runs: 0, earnedRuns: 0, completeGame: false, pitchCount: '',
}
// 未保存の入力の下書き。base は入力を始めたときに保存されていた値（別の端末で変わったら戻さない）
type PitchingDraft = { base: string; form: PitchingForm }

export default function PitchingPage() {
  const params = useParams()
  const router = useRouter()
  const gameId = params.id as string
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current

  const [game, setGame] = useState<Game | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveFailure, setSaveFailure] = useState<SaveFailure | null>(null)
  // U-8: 読み込みに失敗したまま 0 の入力欄を出すと、保存で元の成績を消してしまうため、入力欄を出さない
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [prevGame, setPrevGame] = useState<NavGame | null>(null)
  const [nextGame, setNextGame] = useState<NavGame | null>(null)

  // Form state
  const [inningsWhole, setInningsWhole] = useState(0)
  const [inningsThirds, setInningsThirds] = useState(0)
  const [result, setResult] = useState<PitchingResult>('none')
  const [hitsAllowed, setHitsAllowed] = useState(0)
  const [homeRunsAllowed, setHomeRunsAllowed] = useState(0)
  const [strikeouts, setStrikeouts] = useState(0)
  const [walksGiven, setWalksGiven] = useState(0)
  const [hitBatsmen, setHitBatsmen] = useState(0)
  const [runsAllowed, setRunsAllowed] = useState(0)
  const [earnedRuns, setEarnedRuns] = useState(0)
  const [completeGame, setCompleteGame] = useState(false)
  const [pitchCount, setPitchCount] = useState('')

  // 保存されている値。null = この試合の投手成績はまだない
  const [stored, setStored] = useState<PitchingForm | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [draftRestored, setDraftRestored] = useState(false)
  const draftKey = `pitching:${gameId}`

  const applyForm = useCallback((f: PitchingForm) => {
    setInningsWhole(Math.floor(f.innings / 3))
    setInningsThirds(f.innings % 3)
    setResult(f.result)
    setHitsAllowed(f.hits)
    setHomeRunsAllowed(f.homeRuns)
    setStrikeouts(f.strikeouts)
    setWalksGiven(f.walks)
    setHitBatsmen(f.hitBatsmen)
    setRunsAllowed(f.runs)
    setEarnedRuns(f.earnedRuns)
    setCompleteGame(f.completeGame)
    setPitchCount(f.pitchCount)
  }, [])

  useEffect(() => {
    const load = async () => {
      // PERF-7: 依存関係がないので並列化（従来は2往復を逐次実行）
      let g: unknown, ps: unknown
      try {
        const [gr, pr] = await safeLoad(Promise.all([
          supabase.from('games').select('*').eq('id', gameId).single(),
          supabase.from('pitching_stats').select('*').eq('game_id', gameId).maybeSingle(),
        ]))
        g = gr.data
        ps = pr.data
        setLoadFailed(false)
      } catch {
        setLoadFailed(true)
        setLoading(false)
        return
      }
      if (g) setGame(g as Game)

      const p = ps as PitchingStat | null
      const current: PitchingForm | null = p && {
        innings: p.innings_pitched, result: p.result, hits: p.hits_allowed, homeRuns: p.home_runs_allowed,
        strikeouts: p.strikeouts, walks: p.walks, hitBatsmen: p.hit_batsmen, runs: p.runs_allowed,
        earnedRuns: p.earned_runs, completeGame: p.complete_game,
        pitchCount: p.pitch_count !== null ? String(p.pitch_count) : '',
      }
      setStored(current)
      const who = await getLocalUserId(supabase)
      const draft = who.userId ? loadDraft<PitchingDraft>(draftKey, who.userId) : null
      const usable = !!draft && draft.base === JSON.stringify(current ?? EMPTY)
      applyForm(usable ? draft.form : current ?? EMPTY)
      setDraftRestored(usable)
      setUserId(who.userId)
      setLoading(false)
    }
    load()
  }, [supabase, gameId, reloadKey, draftKey, applyForm])

  // 前後ゲームナビ取得
  useEffect(() => {
    if (!game) return
    fetchAdjacentGames(supabase, game).then(({ prev, next }) => { setPrevGame(prev); setNextGame(next) })
  }, [game?.id, supabase]) // eslint-disable-line react-hooks/exhaustive-deps

  const innings_pitched = inningsWhole * 3 + inningsThirds
  const formJson = JSON.stringify({
    innings: innings_pitched, result, hits: hitsAllowed, homeRuns: homeRunsAllowed, strikeouts, walks: walksGiven,
    hitBatsmen, runs: runsAllowed, earnedRuns, completeGame, pitchCount,
  } satisfies PitchingForm)
  const storedJson = JSON.stringify(stored ?? EMPTY)
  const dirty = formJson !== storedJson

  // 保存する前に画面を離れても、入力の続きから始められるようにする
  useEffect(() => {
    if (loading || !userId) return
    if (dirty) saveDraft<PitchingDraft>(draftKey, userId, { base: storedJson, form: JSON.parse(formJson) })
    else clearDraft(draftKey)
  }, [loading, userId, dirty, draftKey, formJson, storedJson])

  const discardDraft = () => {
    applyForm(stored ?? EMPTY)
    setDraftRestored(false)
    setSaveFailure(null)
  }

  const handleSave = async () => {
    setSaving(true)
    setSaveFailure(null)
    setSaved(false)

    const payload = {
      game_id: gameId,
      innings_pitched,
      result,
      hits_allowed: hitsAllowed,
      home_runs_allowed: homeRunsAllowed,
      strikeouts,
      walks: walksGiven,
      hit_batsmen: hitBatsmen,
      runs_allowed: runsAllowed,
      earned_runs: earnedRuns,
      complete_game: completeGame,
      pitch_count: pitchCount !== '' ? parseInt(pitchCount) : null,
    }

    const res = await safeWrite(supabase, (userId, signal) => supabase
      .from('pitching_stats')
      .upsert({ ...payload, user_id: userId }, { onConflict: 'game_id,user_id' })
      .abortSignal(signal))

    if (!res.ok) {
      setSaveFailure(res.reason)
    } else {
      setStored(JSON.parse(formJson))
      setDraftRestored(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
    setSaving(false)
  }

  if (loading) {
    return <div className="min-h-[520px] flex items-center justify-center text-sub2">読み込み中...</div>
  }

  if (loadFailed) {
    return <LoadError onRetry={() => { setLoading(true); setReloadKey(k => k + 1) }} />
  }

  const formatDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-')
    return `${y}年${parseInt(m)}月${parseInt(d)}日`
  }

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <div className="mb-2">
          <BackLink />
          <GameNavBar prevGame={prevGame} nextGame={nextGame} />
          <div className="h-2" />
          {/* U-5: 手順表示（① 試合情報 → ② 打席 → ③ 投手） */}
          <EntrySteps current={3} gameId={gameId} />
        </div>
        <h1 className="text-2xl font-bold text-accent">投球入力</h1>
        {game && (
          <p className="text-sm text-sub1 mt-1">
            {formatDate(game.game_date)} vs {game.opponent}
          </p>
        )}
      </div>

      {draftRestored && <DraftRestored onDiscard={discardDraft} />}

      <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-4 sm:p-6 space-y-5">

        {/* 投球回 */}
        <div>
          <label className="block text-sm font-medium text-main mb-2">投球回</label>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <select
                aria-label="投球回"
                value={inningsWhole}
                onChange={(e) => setInningsWhole(parseInt(e.target.value))}
                className={SELECT}
              >
                {Array.from({ length: 13 }, (_, i) => (
                  <option key={i} value={i}>{i}</option>
                ))}
              </select>
              <span className="text-sm text-sub1">回</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="投球回の端数"
                value={inningsThirds}
                onChange={(e) => setInningsThirds(parseInt(e.target.value))}
                className={SELECT}
              >
                <option value={0}>0/3</option>
                <option value={1}>1/3</option>
                <option value={2}>2/3</option>
              </select>
            </div>
            <span className="text-sm text-sub2">= {formatIP(innings_pitched)}回</span>
          </div>
        </div>

        {/* 勝敗セーブ */}
        <div>
          <label className="block text-sm font-medium text-main mb-2">登板結果</label>
          <div className="grid grid-cols-5 gap-1.5">
            {RESULT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={result === opt.value}
                onClick={() => setResult(opt.value)}
                className={`min-h-11 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  result === opt.value
                    ? 'bg-theme text-on-theme'
                    : 'bg-lv2 text-sub1 hover:bg-s2 dark:hover:bg-lv1'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 数値入力グリッド */}
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: '被安打', value: hitsAllowed, setter: setHitsAllowed },
            { label: '被本塁打', value: homeRunsAllowed, setter: setHomeRunsAllowed },
            { label: '奪三振', value: strikeouts, setter: setStrikeouts },
            { label: '与四球', value: walksGiven, setter: setWalksGiven },
            { label: '与死球', value: hitBatsmen, setter: setHitBatsmen },
            { label: '失点', value: runsAllowed, setter: setRunsAllowed },
            { label: '自責点', value: earnedRuns, setter: setEarnedRuns },
          ].map(({ label, value, setter }) => (
            <div key={label}>
              <label className="block text-xs font-medium text-sub1 mb-1">{label}</label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`${label}を1減らす`}
                  onClick={() => setter(Math.max(0, value - 1))}
                  className="btn w-11 h-11 rounded-xl bg-lv2 hover:bg-s2 dark:hover:bg-lv1 text-sub1 font-bold text-lg flex items-center justify-center transition-colors border border-transparent dark:border-s2"
                >
                  −
                </button>
                <span className="w-8 text-center font-semibold text-main">{value}</span>
                <button
                  type="button"
                  aria-label={`${label}を1増やす`}
                  onClick={() => setter(value + 1)}
                  className="btn w-11 h-11 rounded-xl bg-lv2 hover:bg-s2 dark:hover:bg-lv1 text-sub1 font-bold text-lg flex items-center justify-center transition-colors border border-transparent dark:border-s2"
                >
                  ＋
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* 完投 */}
        <div>
          <label className="flex items-center gap-3 min-h-11 cursor-pointer">
            <input
              type="checkbox"
              checked={completeGame}
              onChange={(e) => setCompleteGame(e.target.checked)}
              className="w-5 h-5 rounded accent-theme"
            />
            <span className="text-sm font-medium text-main">完投</span>
          </label>
        </div>

        {/* 投球数（任意） */}
        <div>
          <label className="block text-sm font-medium text-main mb-1.5">
            投球数 <span className="text-sub2 font-normal text-xs">（任意）</span>
          </label>
          <input
            type="number"
            aria-label="投球数"
            inputMode="numeric"
            enterKeyHint="done"
            value={pitchCount}
            onChange={(e) => setPitchCount(e.target.value)}
            placeholder="例: 85"
            min={0}
            className="w-32 min-h-11 border border-s2 rounded-lg px-3 text-base bg-lv1 text-main placeholder-sub2 focus:outline-none focus:ring-2 focus:ring-theme"
          />
        </div>

        {saved  && <p className="text-sm text-pos-t font-medium">✓ 保存しました</p>}

        {/* U-5: 保存は画面下に固定。投げていない試合はそのまま完了できる */}
        <div className={`grid grid-cols-2 gap-2 ${STICKY_ACTIONS}`}>
          {saveFailure && (
            <div className="col-span-2">
              <SaveError reason={saveFailure} onRetry={handleSave} retrying={saving} />
            </div>
          )}
          <Link
            href={`/games/${gameId}`}
            className="btn min-h-12 inline-flex items-center justify-center rounded-xl border border-s2 text-main text-sm font-semibold"
          >
            {dirty ? '保存せずに試合へ' : stored ? '完了して試合を見る' : '投げていない・完了'}
          </Link>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn min-h-12 bg-theme hover:opacity-90 disabled:opacity-50 text-on-theme font-semibold rounded-xl transition-colors text-sm"
          >
            {saving ? '保存中...' : '保存する'}
          </button>
        </div>
      </div>
    </div>
  )
}
 