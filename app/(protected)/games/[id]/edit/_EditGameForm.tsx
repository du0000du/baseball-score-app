'use client'

import BackLink from '@/app/(protected)/_components/ui/BackLink'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { SaveError } from '@/app/(protected)/_components/ui/SaveNotice'
import { safeWrite, type SaveFailure } from '@/lib/safe-write'
import type { Game } from '@/lib/supabase/types'
import SuggestInput from '@/app/(protected)/_components/SuggestInput'
import TeamSelect, { useTeams } from '@/app/(protected)/_components/TeamSelect'
import GameNavBar from '@/app/(protected)/_components/GameNavBar'
import type { NavGame } from '@/app/(protected)/_components/GameNavBar'
import { DateScrollPicker } from '../../_components/DateScrollPicker'

const INPUT  = 'w-full border border-s2 rounded-lg px-3 py-2 min-h-11 text-base bg-lv1 text-main placeholder-sub2 focus:outline-none focus:ring-2 focus:ring-theme'
const LABEL  = 'block text-sm font-medium text-main mb-1'
const LABEL2 = 'block text-sm font-medium text-main mb-2'

export default function EditGameForm({
  game,
  prevGame,
  nextGame,
}: {
  game: Game
  prevGame: NavGame | null
  nextGame: NavGame | null
}) {
  const router = useRouter()
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saveFailure, setSaveFailure] = useState<SaveFailure | null>(null)

  const [pastOpponents, setPastOpponents] = useState<string[]>([])
  // B-3: 所属チーム
  const { teams } = useTeams(supabase)
  const [teamId, setTeamId] = useState<string>(game.team_id ?? '')
  const [pastStadiums, setPastStadiums] = useState<string[]>([])

  const [form, setForm] = useState({
    game_date: game.game_date,
    opponent: game.opponent,
    result: game.result,
    score_us: String(game.score_us),
    score_them: String(game.score_them),
    stadium: game.stadium ?? '',
    notes: game.notes ?? '',
  })

  // 過去の対戦相手・球場を候補として取得
  useEffect(() => {
    const fetchSuggestions = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('games')
        .select('opponent, stadium')
        .eq('user_id', user.id)
      if (data) {
        const opponents = Array.from(new Set(data.map((g) => g.opponent).filter(Boolean))) as string[]
        const stadiums  = Array.from(new Set(data.map((g) => g.stadium).filter(Boolean))) as string[]
        setPastOpponents(opponents.sort())
        setPastStadiums(stadiums.sort())
      }
    }
    fetchSuggestions()
  }, [supabase])

  const set = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!form.opponent.trim()) { setError('対戦相手を入力してください'); return }
    if (form.opponent.trim().length > 100) { setError('対戦相手は100字以内で入力してください'); return }
    if (form.stadium.trim().length > 100) { setError('球場名は100字以内で入力してください'); return }
    if (form.notes.length > 2000) { setError('メモは2000字以内で入力してください'); return }
    const scoreUs = parseInt(form.score_us, 10)
    const scoreThem = parseInt(form.score_them, 10)
    if (isNaN(scoreUs) || scoreUs < 0 || scoreUs > 99) { setError('自チームのスコアは0〜99で入力してください'); return }
    if (isNaN(scoreThem) || scoreThem < 0 || scoreThem > 99) { setError('相手チームのスコアは0〜99で入力してください'); return }
    setLoading(true)
    setError('')
    setSaveFailure(null)

    const season = parseInt(form.game_date.slice(0, 4), 10)
    const res = await safeWrite(supabase, (_uid, signal) => supabase
      .from('games')
      .update({
        game_date: form.game_date,
        opponent: form.opponent.trim(),
        result: form.result,
        score_us: scoreUs,
        score_them: scoreThem,
        stadium: form.stadium.trim() || null,
        notes: form.notes.trim() || null,
        season,
        ...(teamId ? { team_id: teamId } : {}),
      })
      .eq('id', game.id)
      .abortSignal(signal))

    if (!res.ok) { setSaveFailure(res.reason); setLoading(false); return }
    router.push(`/games/${game.id}/at-bats`)
    router.refresh()
  }

  const resultOptions = [
    { value: 'win',  label: '勝利 ○',
      active: 'bg-pos border-pos-t text-pos-t',
    },
    { value: 'loss', label: '敗北 ●',
      active: 'bg-neg border-neg-t text-neg-t',
    },
    { value: 'draw', label: '引分 △',
      active: 'bg-neu border-neu-t text-neu-t',
    },
  ] as const

  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-6">
        <BackLink />
        <GameNavBar prevGame={prevGame} nextGame={nextGame} />
        <h1 className="mt-3 text-2xl font-bold text-accent">試合を編集</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-lv1 rounded-xl shadow-sm border border-s2 p-6 space-y-5">
        {error && (
          <div className="bg-neg text-neg-t text-sm p-3 rounded-lg">{error}</div>
        )}

        <div>
          <label className={LABEL}>試合日 *</label>
          <DateScrollPicker value={form.game_date} onChange={(v) => set('game_date', v)} />
        </div>

        <TeamSelect teams={teams} value={teamId} onChange={setTeamId} labelClassName={LABEL} selectClassName={INPUT} />

        <div>
          <label className={LABEL}>対戦相手 *</label>
          <SuggestInput
            value={form.opponent}
            onChange={(v) => set('opponent', v)}
            suggestions={pastOpponents}
            title="対戦相手の選択"
            required
            className={INPUT}
          />
        </div>

        <div>
          <label className={LABEL2}>試合結果 *</label>
          <div className="grid grid-cols-3 gap-2">
            {resultOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => set('result', opt.value)}
                className={`min-h-11 rounded-xl border-2 text-sm font-medium transition-all ${
                  form.result === opt.value
                    ? opt.active
                    : 'border-s2 text-sub2 hover:border-s1'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={LABEL2}>スコア</label>
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="text-xs text-sub2 mb-1 block">自チーム</label>
              <input type="number" min="0" inputMode="numeric" aria-label="自チームのスコア" value={form.score_us} onChange={(e) => set('score_us', e.target.value)}
                className={`${INPUT} text-center text-lg font-bold`} />
            </div>
            <span className="text-sub2 font-bold mt-5">-</span>
            <div className="flex-1">
              <label className="text-xs text-sub2 mb-1 block">相手チーム</label>
              <input type="number" min="0" inputMode="numeric" aria-label="相手チームのスコア" value={form.score_them} onChange={(e) => set('score_them', e.target.value)}
                className={`${INPUT} text-center text-lg font-bold`} />
            </div>
          </div>
        </div>

        <div>
          <label className={LABEL}>球場・グラウンド</label>
          <SuggestInput
            value={form.stadium}
            onChange={(v) => set('stadium', v)}
            suggestions={pastStadiums}
            title="球場の選択"
            className={INPUT}
          />
        </div>

        <div>
          <label className={LABEL}>メモ</label>
          <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2}
            className={`${INPUT} resize-none`} />
        </div>

        {saveFailure && (
          <SaveError reason={saveFailure} action="更新" onRetry={() => handleSubmit()} retrying={loading} />
        )}
        <button type="submit" disabled={loading}
          className="w-full bg-theme hover:opacity-90 text-on-theme min-h-12 rounded-xl font-semibold transition-colors disabled:opacity-50">
          {loading ? '更新中...' : '試合を更新する'}
        </button>
      </form>
    </div>
  )
}
