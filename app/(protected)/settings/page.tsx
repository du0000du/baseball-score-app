'use client'

import { useEffect, useState, useRef, useContext } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { signOutAndClear } from '@/lib/sign-out'
import type { User } from '@/lib/supabase/types'
import { ThemeContext } from '@/app/(protected)/_components/ThemeProvider'
import type { Theme } from '@/app/(protected)/_components/ThemeProvider'
import TeamManager from './_TeamManager'
import { LogOut } from 'lucide-react'

// 2026-12 リニューアル: 野球の情景から作った4テーマ。見本の色は各テーマの実際の値（背景・カード・ボタン・強調）
const THEME_OPTIONS: { value: Theme; label: string; concept: string; swatch: [string, string, string, string] }[] = [
  { value: 'day',    label: 'デーゲーム',   concept: '晴れた日の球場。屋外でも読みやすい', swatch: ['#F2F4F7', '#FFFFFF', '#1D5FC2', '#C2410C'] },
  { value: 'night',  label: 'ナイター',     concept: '照明に照らされた夜の球場',           swatch: ['#0B1220', '#151E2D', '#5AA2FF', '#FFC547'] },
  { value: 'board',  label: 'スコアボード', concept: '深緑の板とチョーク、電球の琥珀',     swatch: ['#0F2A1F', '#173B2C', '#F3A53C', '#FFE08A'] },
  { value: 'field',  label: 'グラウンド',   concept: '内野の黒土と外野の芝',               swatch: ['#F3ECE1', '#FFFDF8', '#2E6B39', '#A3441C'] },
]

export default function SettingsPage() {
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current
  const { theme, setTheme } = useContext(ThemeContext)
  const router = useRouter()

  const currentYear = new Date().getFullYear()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [position, setPosition] = useState('')
  const [availableSeasons, setAvailableSeasons] = useState<number[]>([])
  const [defaultSeason, setDefaultSeason] = useState<number>(currentYear)
  const [seasonSaved, setSeasonSaved] = useState(false)
  const [targetAvg, setTargetAvg] = useState('')
  const [targetSaved, setTargetSaved] = useState(false)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)
      // PERF-7: プロフィールとシーズン一覧は依存関係がないので並列化
      const [{ data }, { data: gamesData }] = await Promise.all([
        supabase.from('users').select('*').eq('id', user.id).single(),
        supabase.from('games').select('season').eq('user_id', user.id),
      ])
      if (data) {
        const profile = data as User
        setName(profile.name ?? '')
        setPosition(profile.position ?? '')
      }
      if (gamesData) {
        const seasons = Array.from(new Set((gamesData as { season: number }[]).map(g => g.season)))
          .filter(Boolean)
          .sort((a, b) => b - a)
        if (!seasons.includes(currentYear)) seasons.unshift(currentYear)
        setAvailableSeasons(seasons)
      }
      const savedSeason = localStorage.getItem('baseball_stats_season')
      if (savedSeason && savedSeason !== 'all') {
        const parsed = parseInt(savedSeason)
        if (!isNaN(parsed)) setDefaultSeason(parsed)
      }
      const storedTarget = localStorage.getItem('baseball_target_avg')
      if (storedTarget) setTargetAvg(storedTarget)
      setLoading(false)
    }
    load()
  }, [supabase, currentYear])

  const handleLogout = async () => {
    setLoggingOut(true)
    await signOutAndClear(supabase)
    router.push('/login')
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    setSaved(false)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error: err } = await supabase.from('users').upsert({
      id: user.id,
      name: name.trim() || null,
      position: position.trim() || null,
    })
    if (err) {
      setError('保存に失敗しました: ' + err.message)
    } else {
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="min-h-[520px] flex items-center justify-center text-sub2">
        読み込み中...
      </div>
    )
  }

  const inputClass = "w-full border border-s2 rounded-lg px-3 py-2 text-sm bg-lv1 text-main placeholder-sub2 focus:outline-none focus:ring-2 focus:ring-theme"
  const labelClass = "block text-sm font-medium text-main mb-1.5"

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-bold text-accent">設定</h1>

      {/* テーマ */}
      <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-6">
        <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide mb-4">
          表示テーマ
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {THEME_OPTIONS.map(({ value, label, concept, swatch }) => (
            <button
              key={value}
              type="button"
              onClick={() => setTheme(value)}
              aria-pressed={theme === value}
              className={`btn flex flex-col gap-2 p-3 rounded-xl border-2 text-left transition-colors ${
                theme === value ? 'border-theme' : 'border-s2 hover:border-s1'
              }`}
            >
              {/* 見本（テーマ自体の色を見せるため、ここだけ実際の色を直接使う） */}
              <span className="flex h-10 w-full overflow-hidden rounded-lg border border-s2" aria-hidden>
                {swatch.map((c, i) => <span key={i} className="flex-1" style={{ backgroundColor: c }} />)}
              </span>
              <span className="text-sm font-semibold text-main">{label}</span>
              <span className="text-xs leading-snug text-sub2">{concept}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setTheme('system')}
            aria-pressed={theme === 'system'}
            className={`btn col-span-2 sm:col-span-4 flex items-center justify-between gap-2 min-h-11 px-3 rounded-xl border-2 text-left transition-colors ${
              theme === 'system' ? 'border-theme' : 'border-s2 hover:border-s1'
            }`}
          >
            <span className="text-sm font-semibold text-main">自動</span>
            <span className="text-xs text-sub2">端末の設定に合わせてデーゲーム／ナイター</span>
          </button>
        </div>
      </div>

      {/* プロフィール */}
      <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-6 space-y-5">
        <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide">
          プロフィール
        </h2>
        <div>
          <label className={labelClass}>名前</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="例: 山田 太郎" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>ポジション</label>
          <input type="text" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="例: 外野手" className={inputClass} />
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}
        {saved && <p className="text-sm text-green-500 font-medium">保存しました</p>}

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-theme hover:opacity-90 disabled:opacity-50 text-on-theme font-medium py-2.5 rounded-lg transition-colors text-sm btn"
        >
          {saving ? '保存中...' : '保存'}
        </button>
      </div>

      {/* B-2: 所属チーム（以前のプロフィール「チーム名」はここに統合） */}
      {userId && <TeamManager supabase={supabase} userId={userId} />}

      {/* シーズン管理 */}
      <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide">
          シーズン管理
        </h2>
        <div>
          <label className={labelClass}>デフォルトシーズン</label>
          <select
            value={defaultSeason}
            onChange={(e) => setDefaultSeason(parseInt(e.target.value))}
            className={inputClass}
          >
            {availableSeasons.map(y => (
              <option key={y} value={y}>{y}年</option>
            ))}
          </select>
          <p className="text-xs text-sub2 mt-1">成績ページを開いたときに表示されるシーズン</p>
        </div>
        {seasonSaved && <p className="text-sm text-green-500 font-medium">シーズン設定を保存しました</p>}
        <div className="flex gap-2">
          <button
            onClick={() => {
              localStorage.setItem('baseball_stats_season', String(defaultSeason))
              setSeasonSaved(true)
              setTimeout(() => setSeasonSaved(false), 3000)
            }}
            className="flex-1 border border-s2 hover:border-theme text-main font-medium py-2 rounded-lg transition-colors text-sm btn"
          >
            保存
          </button>
          <button
            onClick={() => {
              localStorage.setItem('baseball_stats_season', String(currentYear))
              setDefaultSeason(currentYear)
              setSeasonSaved(true)
              setTimeout(() => setSeasonSaved(false), 3000)
            }}
            className="flex-1 bg-theme hover:opacity-90 text-on-theme font-medium py-2 rounded-lg transition-colors text-sm btn"
          >
            {currentYear}年シーズン開始
          </button>
        </div>
      </div>

      {/* 目標打率 */}
      <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide">
          目標打率
        </h2>
        <div>
          <label className={labelClass}>目標打率（例: .300）</label>
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="decimal"
              step="0.001"
              min="0"
              max="1"
              value={targetAvg}
              onChange={(e) => setTargetAvg(e.target.value)}
              placeholder="例: 0.300"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => {
                const val = parseFloat(targetAvg)
                if (!isNaN(val) && val > 0 && val <= 1) {
                  localStorage.setItem('baseball_target_avg', String(val))
                  setTargetSaved(true)
                  setTimeout(() => setTargetSaved(false), 2000)
                }
              }}
              className="shrink-0 bg-theme hover:opacity-90 text-on-theme font-medium px-4 py-2 rounded-lg transition-colors text-sm btn"
            >
              設定
            </button>
          </div>
          {targetSaved && <p className="text-xs text-pos-t mt-1 font-medium">✓ 目標打率を設定しました</p>}
          <p className="text-xs text-sub2 mt-1">ダッシュボードに達成度メーターが表示されます</p>
        </div>
      </div>

      {/* アカウント */}
      <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-6">
        <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide mb-4">
          アカウント
        </h2>
        {/* U-2: 下部メニューから移したログアウト。誤タップを防ぐため確認を挟む */}
        {!confirmLogout ? (
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="w-full min-h-11 border border-s2 text-neg-t hover:bg-neg font-medium rounded-xl transition-colors text-sm btn inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" aria-hidden />
            ログアウト
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-main">ログアウトしますか？この端末に保存した画面のデータも消えます。</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                disabled={loggingOut}
                className="min-h-11 rounded-xl border border-s2 text-main text-sm font-medium btn"
              >
                やめる
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="min-h-11 rounded-xl bg-neg text-neg-t text-sm font-semibold btn"
              >
                {loggingOut ? 'ログアウト中...' : 'ログアウトする'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}