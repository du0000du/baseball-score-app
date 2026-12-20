'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import EntrySteps, { STICKY_ACTIONS } from '@/app/(protected)/_components/ui/EntrySteps'
import { createClient } from '@/lib/supabase/client'
import SuggestInput from '@/app/(protected)/_components/SuggestInput'
import { DateScrollPicker } from '../_components/DateScrollPicker'
import TeamSelect, { useTeams } from '@/app/(protected)/_components/TeamSelect'

const INPUT  = 'w-full border border-s2 rounded-lg px-3 py-2 text-base bg-lv1 text-main placeholder-sub2 focus:outline-none focus:ring-2 focus:ring-theme'
const LABEL  = 'block text-sm font-medium text-main mb-1'
const LABEL2 = 'block text-sm font-medium text-main mb-2'

// R-5: 直前に登録した試合日を覚えるための localStorage キー
const LAST_DATE_STORAGE_KEY = 'games_last_registered_date'
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function loadInitialGameDate(): string {
  const today = new Date().toISOString().split('T')[0]
  if (typeof window === 'undefined') return today
  try {
    const saved = window.localStorage.getItem(LAST_DATE_STORAGE_KEY)
    if (saved && DATE_PATTERN.test(saved)) return saved
  } catch {
    // localStorage が利用不可（プライベートモード等）の場合はフォールバック
  }
  return today
}

export default function NewGamePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const copyFromId = searchParams.get('copy')  // R-3: 複製元の game ID
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copyBanner, setCopyBanner] = useState('')  // R-3: 複製元試合名の表示

  const [pastOpponents, setPastOpponents] = useState<string[]>([])
  // B-3: 所属チーム（初期値は既定チーム。?copy= のときはコピー元の試合のチーム）
  const { teams, defaultId } = useTeams(supabase)
  const [teamId, setTeamId] = useState('')
  useEffect(() => { if (!teamId && defaultId) setTeamId(defaultId) }, [defaultId, teamId])
  const [pastStadiums, setPastStadiums] = useState<string[]>([])

  // R-5: 初期試合日は localStorage の前回登録日を復元（無ければ今日）
  const [form, setForm] = useState({
    game_date: loadInitialGameDate(),
    opponent: '',
    result: 'win' as 'win' | 'loss' | 'draw',
    score_us: '0',
    score_them: '0',
    stadium: '',
    notes: '',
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

  // R-3: ?copy=<id> がある場合、その試合の対戦相手・球場を初期値として取得
  useEffect(() => {
    if (!copyFromId) return
    supabase
      .from('games')
      .select('opponent, stadium, game_date, team_id')
      .eq('id', copyFromId)
      .single()
      .then(({ data }) => {
        if (data) {
          setForm(prev => ({
            ...prev,
            opponent: data.opponent ?? '',
            stadium:  data.stadium  ?? '',
          }))
          const label = data.game_date
            ? `${data.game_date.slice(0, 10)} vs ${data.opponent}`
            : data.opponent
          setCopyBanner(label)
          if (data.team_id) setTeamId(data.team_id)
        }
      })
  }, [copyFromId, supabase])

  const set = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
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

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const season = new Date(form.game_date).getFullYear()
    const { data: newGame, error: dbError } = await supabase.from('games').insert({
      user_id: user.id,
      game_date: form.game_date,
      opponent: form.opponent.trim(),
      result: form.result,
      score_us: scoreUs,
      score_them: scoreThem,
      stadium: form.stadium.trim() || null,
      notes: form.notes.trim() || null,
      season,
      ...(teamId ? { team_id: teamId } : {}),
    }).select().single()

    if (dbError) { setError('登録に失敗しました。もう一度お試しください。'); setLoading(false); return }
    // R-5: 登録成功時のみ試合日を localStorage に保存（次回登録のデフォルト値に使用）
    try {
      window.localStorage.setItem(LAST_DATE_STORAGE_KEY, form.game_date)
    } catch {
      // localStorage が使えない環境（プライベートモード等）は無視
    }
    router.push(`/games/${newGame.id}/at-bats`)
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
      <div className="space-y-3 mb-4">
        <div className="flex items-center gap-3">
          <Link href="/games" className="text-sub2 hover:text-main transition-colors text-sm">
            ← 試合一覧
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-accent">試合を登録</h1>
        {/* U-5: 手順表示。登録すると ② 打席 へ進む */}
        <EntrySteps current={1} />
      </div>

      {/* R-3: 複製元バナー */}
      {copyBanner && (
        <div className="mb-4 flex items-center gap-2 bg-theme/10 border border-theme/30 rounded-xl px-4 py-2.5 text-sm text-main">
          <span className="text-theme">📋</span>
          <span>
            <strong>{copyBanner}</strong> の対戦相手・球場を引き継いでいます。
            日付・スコア・勝敗を入力してください。
          </span>
        </div>
      )}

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
            placeholder="例：○○ファイターズ"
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
              <input type="number" min="0" inputMode="numeric" enterKeyHint="next" value={form.score_us} onChange={(e) => set('score_us', e.target.value)}
                className={`${INPUT} text-center text-lg font-bold`} />
            </div>
            <span className="text-sub2 font-bold mt-5">-</span>
            <div className="flex-1">
              <label className="text-xs text-sub2 mb-1 block">相手チーム</label>
              <input type="number" min="0" inputMode="numeric" enterKeyHint="done" value={form.score_them} onChange={(e) => set('score_them', e.target.value)}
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
            placeholder="例：○○公園野球場"
            title="球場の選択"
            className={INPUT}
          />
        </div>

        <div>
          <label className={LABEL}>メモ</label>
          <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2}
            placeholder="試合の感想など"
            className={`${INPUT} resize-none`} />
        </div>

        {/* U-5: 保存ボタンは画面下に固定 */}
        <div className={STICKY_ACTIONS}>
          <button type="submit" disabled={loading}
            className="btn w-full min-h-12 bg-theme hover:opacity-90 text-on-theme rounded-xl font-semibold transition-colors disabled:opacity-50">
            {loading ? '登録中...' : '登録して打席の入力へ'}
          </button>
        </div>
      </form>
    </div>
  )
}
