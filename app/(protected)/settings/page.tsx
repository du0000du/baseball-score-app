'use client'

import { useEffect, useState, useRef, useContext } from 'react'
import { createClient } from '@/lib/supabase/client'
import { openLoginAfterSignOut, signOutAndClear } from '@/lib/sign-out'
import { SaveError, LoadError } from '@/app/(protected)/_components/ui/SaveNotice'
import { getLocalUserId, safeLoad, safeWrite, type SaveFailure } from '@/lib/safe-write'
import type { User } from '@/lib/supabase/types'
import { ThemeContext } from '@/app/(protected)/_components/ThemeProvider'
import type { Theme } from '@/app/(protected)/_components/ThemeProvider'
import TeamManager from './_TeamManager'
import Link from 'next/link'
import { Check, ChevronRight, LogOut } from 'lucide-react'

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

  const currentYear = new Date().getFullYear()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  // 通信できず、この端末からだけログアウトした
  const [signedOutHere, setSignedOutHere] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [saved, setSaved] = useState(false)
  const [name, setName] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [position, setPosition] = useState('')
  const [availableSeasons, setAvailableSeasons] = useState<number[]>([])
  const [defaultSeason, setDefaultSeason] = useState<number>(currentYear)
  const [seasonSaved, setSeasonSaved] = useState(false)
  const [saveFailure, setSaveFailure] = useState<SaveFailure | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [targetError, setTargetError] = useState(false)
  const [targetAvg, setTargetAvg] = useState('')
  const [targetSaved, setTargetSaved] = useState(false)

  useEffect(() => {
    const load = async () => {
      // U-8: 読み込めなかったときに空のプロフィールを出さない（そのまま保存すると名前が消えるため）
      const who = await getLocalUserId(supabase)
      if (!who.userId) { setLoadFailed(true); setLoading(false); return }
      const uid = who.userId
      // PERF-7: プロフィールとシーズン一覧は依存関係がないので並列化
      const loaded = await safeLoad(Promise.all([
        supabase.from('users').select('*').eq('id', uid).single(),
        supabase.from('games').select('season').eq('user_id', uid),
      ])).catch(() => null)
      setLoadFailed(!loaded)
      if (!loaded) { setLoading(false); return }
      setUserId(uid)
      const [{ data }, { data: gamesData }] = loaded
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
  }, [supabase, currentYear, reloadKey])

  const handleLogout = async () => {
    setLoggingOut(true)
    const { everywhere } = await signOutAndClear(supabase)
    if (everywhere) openLoginAfterSignOut()
    else setSignedOutHere(true)
  }

  // 圏外ではログイン画面を開けないので、電波が戻ったら移る
  useEffect(() => {
    if (!signedOutHere) return
    window.addEventListener('online', openLoginAfterSignOut)
    return () => window.removeEventListener('online', openLoginAfterSignOut)
  }, [signedOutHere])

  const handleSave = async () => {
    setSaving(true)
    setSaveFailure(null)
    setSaved(false)
    const res = await safeWrite(supabase, (uid, signal) => supabase.from('users').upsert({
      id: uid,
      name: name.trim() || null,
      position: position.trim() || null,
    }).abortSignal(signal))
    if (!res.ok) {
      setSaveFailure(res.reason)
    } else {
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    }
    setSaving(false)
  }

  // メニューや前の画面に触れないよう、全体を覆う
  if (signedOutHere) {
    return (
      <div role="alert" className="fixed inset-0 z-[90] bg-lv2 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-lg font-bold text-main">この端末からログアウトしました</p>
        <p className="max-w-xs text-sm text-sub1">電波が届かなかったため、ほかの端末はログインしたままです。電波が戻ると、ログイン画面に移ります。</p>
        <button type="button" onClick={openLoginAfterSignOut} className="btn min-h-11 px-5 rounded-xl bg-theme text-on-theme text-sm font-semibold">
          ログイン画面へ
        </button>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-[520px] flex items-center justify-center text-sub2">
        読み込み中...
      </div>
    )
  }

  if (loadFailed) {
    return <LoadError onRetry={() => { setLoading(true); setReloadKey(k => k + 1) }} />
  }

  const inputClass = "w-full min-h-11 border border-s2 rounded-lg px-3 py-2 text-sm bg-lv1 text-main placeholder-sub2 focus:outline-none focus:ring-2 focus:ring-theme"
  const labelClass = "block text-sm font-medium text-main mb-1.5"
  const card = 'bg-lv1 rounded-xl shadow-sm border border-s2 p-4'
  const cardTitle = 'text-sm font-semibold text-sub1 tracking-wide'
  const savedNote = (text: string) => (
    <p role="status" className="inline-flex items-center gap-1 text-xs text-pos-t font-medium mt-1.5">
      <Check className="w-3.5 h-3.5" aria-hidden />{text}
    </p>
  )

  // U-7b: シーズンは選んだ時点で保存（以前の「保存」「◯年シーズン開始」の2ボタンをやめた）
  const saveSeason = (y: number) => {
    setDefaultSeason(y)
    localStorage.setItem('baseball_stats_season', String(y))
    setSeasonSaved(true)
    setTimeout(() => setSeasonSaved(false), 2000)
  }

  const saveTarget = () => {
    const val = parseFloat(targetAvg)
    if (!isNaN(val) && val > 0 && val <= 1) {
      localStorage.setItem('baseball_target_avg', String(val))
      setTargetError(false)
      setTargetSaved(true)
      setTimeout(() => setTargetSaved(false), 2000)
    } else {
      setTargetError(true)
    }
  }

  return (
    // U-7b: 設定を「見た目」「選手とチーム」「成績の表示」「アカウント」の4グループに整理
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-bold text-accent">設定</h1>

      <SettingsGroup title="見た目">
        <div className={card}>
          <h3 className={`${cardTitle} mb-3`}>表示テーマ</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {THEME_OPTIONS.map(({ value, label, concept, swatch }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                aria-pressed={theme === value}
                className={`btn relative flex flex-col gap-2 p-3 rounded-xl border-2 text-left transition-colors ${
                  theme === value ? 'border-theme' : 'border-s2 hover:border-s1'
                }`}
              >
                {theme === value && (
                  <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-theme text-on-theme inline-flex items-center justify-center" aria-hidden>
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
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
              <span className="text-sm font-semibold text-main shrink-0 whitespace-nowrap inline-flex items-center gap-1.5">
                {theme === 'system' && <Check className="w-4 h-4 text-theme" aria-hidden />}自動
              </span>
              <span className="text-xs text-sub2">端末の設定に合わせてデーゲーム／ナイター</span>
            </button>
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup title="選手とチーム">
        <div className={`${card} space-y-4`}>
          <h3 className={cardTitle}>プロフィール</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="profile-name" className={labelClass}>名前</label>
              <input id="profile-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="例: 山田 太郎" className={inputClass} />
            </div>
            <div>
              <label htmlFor="profile-position" className={labelClass}>ポジション</label>
              <input id="profile-position" type="text" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="例: 外野手" className={inputClass} />
            </div>
          </div>
          {saveFailure && <SaveError reason={saveFailure} onRetry={handleSave} retrying={saving} />}
          <div className="flex items-center justify-end gap-3">
            {saved && savedNote('保存しました')}
            <button
              onClick={handleSave}
              disabled={saving}
              className="min-h-11 px-6 bg-theme hover:opacity-90 disabled:opacity-50 text-on-theme font-medium rounded-lg transition-colors text-sm btn"
            >
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </div>

        {/* B-2: 所属チーム（以前のプロフィール「チーム名」はここに統合） */}
        {userId && <TeamManager supabase={supabase} userId={userId} />}
      </SettingsGroup>

      <SettingsGroup title="成績の表示">
        <div className={`${card} divide-y divide-s2`}>
          <div className="pb-4">
            <label htmlFor="default-season" className={labelClass}>最初に表示するシーズン</label>
            <select
              id="default-season"
              value={defaultSeason}
              onChange={(e) => saveSeason(parseInt(e.target.value))}
              className={inputClass}
            >
              {availableSeasons.map(y => (
                <option key={y} value={y}>{y}年{y === currentYear ? '（今年）' : ''}</option>
              ))}
            </select>
            {seasonSaved
              ? savedNote('保存しました')
              : <p className="text-xs text-sub2 mt-1.5">成績の画面を開いたときに表示されるシーズン。選ぶとすぐ保存されます</p>}
          </div>
          <div className="pt-4">
            <label htmlFor="target-avg" className={labelClass}>目標打率</label>
            <div className="flex gap-2">
              <input
                id="target-avg"
                type="number"
                inputMode="decimal"
                step="0.001"
                min="0"
                max="1"
                value={targetAvg}
                onChange={(e) => { setTargetAvg(e.target.value); setTargetError(false) }}
                onKeyDown={(e) => { if (e.key === 'Enter') saveTarget() }}
                placeholder="例: 0.300"
                className={inputClass}
              />
              <button
                type="button"
                onClick={saveTarget}
                className="shrink-0 min-h-11 bg-theme hover:opacity-90 text-on-theme font-medium px-5 rounded-lg transition-colors text-sm btn"
              >
                設定
              </button>
            </div>
            {targetError
              ? <p className="text-xs text-neg-t mt-1.5">0 より大きく 1 以下の数で入れてください（例: 0.300）</p>
              : targetSaved
              ? savedNote('目標打率を設定しました')
              : <p className="text-xs text-sub2 mt-1.5">ホームの「目標と記録」に達成度が表示されます</p>}
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup title="アカウント">
        <div className={card}>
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
          <Link href="/privacy" className="mt-2 min-h-11 flex items-center justify-between px-1 text-sm text-main">
            データの扱い<ChevronRight className="w-4 h-4 text-sub2" aria-hidden />
          </Link>
        </div>
      </SettingsGroup>
    </div>
  )
}

// U-7b: 設定のグループ見出し（カードの外に小さく置き、項目のまとまりを示す）
function SettingsGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="space-y-2">
      <h2 className="px-1 text-xs font-semibold text-sub2">{title}</h2>
      {children}
    </section>
  )
}
