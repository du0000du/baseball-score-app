'use client'

import { Copy } from 'lucide-react'
import BackLink from '@/app/(protected)/_components/ui/BackLink'
import { useState, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import EntrySteps, { STICKY_ACTIONS } from '@/app/(protected)/_components/ui/EntrySteps'
import { createClient } from '@/lib/supabase/client'
import { SaveError, DraftRestored } from '@/app/(protected)/_components/ui/SaveNotice'
import { getLocalUserId, newId, safeWrite, type SaveFailure } from '@/lib/safe-write'
import { writeWithTeam } from '@/lib/ensure-team'
import { clearDraft, loadDraft, saveDraft } from '@/lib/draft'
import { todayJst } from '@/lib/date'
import SuggestInput from '@/app/(protected)/_components/SuggestInput'
import { DateScrollPicker } from '../_components/DateScrollPicker'
import TeamSelect, { useTeams } from '@/app/(protected)/_components/TeamSelect'

const INPUT  = 'w-full border border-s2 rounded-lg px-3 py-2 min-h-11 text-base bg-lv1 text-main placeholder-sub2 focus:outline-none focus:ring-2 focus:ring-theme'
const LABEL  = 'block text-sm font-medium text-main mb-1'
const LABEL2 = 'block text-sm font-medium text-main mb-2'

// R-5: 直前に登録した試合日を覚えるための localStorage キー。同じ日に続けて登録するときだけ使う
const LAST_DATE_STORAGE_KEY = 'games_last_registered_date'
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function loadInitialGameDate(): string {
  const today = todayJst()
  if (typeof window === 'undefined') return today
  try {
    const saved = JSON.parse(window.localStorage.getItem(LAST_DATE_STORAGE_KEY) ?? 'null') as { date?: string; savedOn?: string } | null
    if (saved?.savedOn === today && DATE_PATTERN.test(saved.date ?? '')) return saved.date!
  } catch {
    // localStorage が使えない・以前の形式（日付だけ）のときは今日にする
  }
  return today
}

const emptyForm = () => ({
  game_date: loadInitialGameDate(),
  opponent: '',
  result: 'win' as 'win' | 'loss' | 'draw',
  score_us: '0',
  score_them: '0',
  stadium: '',
  notes: '',
})
type GameDraft = { id: string; form: ReturnType<typeof emptyForm>; teamId: string }

export default function NewGamePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const copyFromId = searchParams.get('copy')  // R-3: 複製元の game ID
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saveFailure, setSaveFailure] = useState<SaveFailure | null>(null)
  const [copyBanner, setCopyBanner] = useState('')  // R-3: 複製元試合名の表示

  const [pastOpponents, setPastOpponents] = useState<string[]>([])
  // B-3: 所属チーム（初期値は既定チーム。?copy= のときはコピー元の試合のチーム）
  const { teams, defaultId } = useTeams(supabase)
  const [teamId, setTeamId] = useState('')
  useEffect(() => { if (!teamId && defaultId) setTeamId(defaultId) }, [defaultId, teamId])
  const [pastStadiums, setPastStadiums] = useState<string[]>([])

  // R-5: 初期の試合日は今日。同じ日に続けて登録するときは、直前に登録した試合日
  const [form, setForm] = useState(emptyForm)

  // U-8: 入力中の下書き。id は端末で決めた試合の ID（再送しても同じ試合になる）。複製は別の下書きにする
  const draftKey = copyFromId ? `game-copy:${copyFromId}` : 'game-new'
  const gameIdRef = useRef<string | null>(null)
  const busyRef = useRef(false)
  const editedRef = useRef(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [draftRestored, setDraftRestored] = useState(false)
  useEffect(() => {
    let alive = true
    getLocalUserId(supabase).then(who => {
      if (!alive || !who.userId) return
      const d = loadDraft<GameDraft>(draftKey, who.userId)
      if (d && !editedRef.current) {
        gameIdRef.current = d.id
        editedRef.current = true
        setForm(d.form)
        if (d.teamId) setTeamId(d.teamId)
        setDraftRestored(true)
      }
      setUserId(who.userId)
    })
    return () => { alive = false }
  }, [supabase, draftKey])
  useEffect(() => {
    // 本人が入力したものだけ残す（初期値や複製元の値だけなら残さない）
    if (!userId || !editedRef.current) return
    gameIdRef.current ??= newId()
    saveDraft<GameDraft>(draftKey, userId, { id: gameIdRef.current, form, teamId })
  }, [userId, draftKey, form, teamId])

  const discardDraft = () => {
    clearDraft(draftKey)
    gameIdRef.current = null
    editedRef.current = false
    setForm(emptyForm())
    if (defaultId) setTeamId(defaultId)
    setCopyBanner('')
    setDraftRestored(false)
    setSaveFailure(null)
  }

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
        // U-8: 下書きを戻した・もう入力を始めたときは、複製元の値で上書きしない
        if (data && !editedRef.current) {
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

  const set = (key: keyof typeof form, value: string) => {
    editedRef.current = true
    setForm((prev) => ({ ...prev, [key]: value }))
  }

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
    if (busyRef.current) return
    busyRef.current = true
    setLoading(true)
    setError('')
    setSaveFailure(null)

    const season = parseInt(form.game_date.slice(0, 4), 10)
    const id = (gameIdRef.current ??= newId())
    // U-8: 同じ ID で送り直すと上書きになる。1回目が実は届いていても2試合にならない
    // チームが1つもない人には、先にチームを作ってから保存する
    const res = await safeWrite(supabase, (uid, signal) => writeWithTeam(supabase, uid, signal, teamId, team => supabase.from('games').upsert({
      id,
      user_id: uid,
      game_date: form.game_date,
      opponent: form.opponent.trim(),
      result: form.result,
      score_us: scoreUs,
      score_them: scoreThem,
      stadium: form.stadium.trim() || null,
      notes: form.notes.trim() || null,
      season,
      team_id: team,
    }).abortSignal(signal)))
    busyRef.current = false

    // U-8: 圏外をログイン切れと取り違えてログイン画面へ移ると入力が消えるため、画面は移さない
    if (!res.ok) { setSaveFailure(res.reason); setLoading(false); return }
    clearDraft(draftKey)
    // R-5: 登録できたときだけ、試合日と登録した日を残す（同じ日に続けて登録するときの初期値）
    try {
      window.localStorage.setItem(LAST_DATE_STORAGE_KEY, JSON.stringify({ date: form.game_date, savedOn: todayJst() }))
    } catch {
      // localStorage が使えない環境（プライベートモード等）は無視
    }
    router.push(`/games/${id}/at-bats`)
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
          <BackLink />
        </div>
        <h1 className="text-2xl font-bold text-accent">試合を登録</h1>
        {/* U-5: 手順表示。登録すると ② 打席 へ進む */}
        <EntrySteps current={1} />
      </div>

      {/* R-3: 複製元バナー */}
      {copyBanner && (
        <div className="mb-4 flex items-center gap-2 bg-theme/10 border border-theme/30 rounded-xl px-4 py-2.5 text-sm text-main">
          <Copy className="w-4 h-4 shrink-0 text-theme" aria-hidden />
          <span>
            <strong>{copyBanner}</strong> の対戦相手・球場を引き継いでいます。
            日付・スコア・勝敗を入力してください。
          </span>
        </div>
      )}

      {draftRestored && <div className="mb-4"><DraftRestored onDiscard={discardDraft} /></div>}

      <form onSubmit={handleSubmit} className="bg-lv1 rounded-xl shadow-sm border border-s2 p-6 space-y-5">
        {error && (
          <div className="bg-neg text-neg-t text-sm p-3 rounded-lg">{error}</div>
        )}

        <div>
          <label className={LABEL}>試合日 *</label>
          <DateScrollPicker value={form.game_date} onChange={(v) => set('game_date', v)} />
        </div>

        <TeamSelect teams={teams} value={teamId} onChange={(v) => { editedRef.current = true; setTeamId(v) }} labelClassName={LABEL} selectClassName={INPUT} />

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
              <input type="number" min="0" inputMode="numeric" enterKeyHint="next" aria-label="自チームのスコア" value={form.score_us} onChange={(e) => set('score_us', e.target.value)}
                className={`${INPUT} text-center text-lg font-bold`} />
            </div>
            <span className="text-sub2 font-bold mt-5">-</span>
            <div className="flex-1">
              <label className="text-xs text-sub2 mb-1 block">相手チーム</label>
              <input type="number" min="0" inputMode="numeric" enterKeyHint="done" aria-label="相手チームのスコア" value={form.score_them} onChange={(e) => set('score_them', e.target.value)}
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
        <div className={`space-y-2 ${STICKY_ACTIONS}`}>
          {saveFailure && (
            <SaveError reason={saveFailure} action="登録" onRetry={() => handleSubmit()} retrying={loading} hasDraft />
          )}
          <button type="submit" disabled={loading}
            className="btn w-full min-h-12 bg-theme hover:opacity-90 text-on-theme rounded-xl font-semibold transition-colors disabled:opacity-50">
            {loading ? '登録中...' : '登録して打席の入力へ'}
          </button>
        </div>
      </form>
    </div>
  )
}
