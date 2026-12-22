'use client'

// U-12: はじめての人への案内。①名前とチーム → ②最初の試合 → ③打席
// どこまで進んだかは、登録済みのチーム・試合から決まる（途中でやめても続きから出る）。
// 成績が1件でも入ったら出ない。「あとで」を押したら、この端末では出さない。
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { newId, safeWrite, type SaveFailure } from '@/lib/safe-write'
import { SaveError } from './ui/SaveNotice'

interface Props {
  userId: string
  initialName: string
  hasTeam: boolean
  /** 打席を入れる試合。まだ1試合もなければ null */
  game: { id: string; opponent: string } | null
  /** 案内を閉じた人に、代わりに出すもの */
  children: ReactNode
}

export default function WelcomeGuide({ userId, initialName, hasTeam, game, children }: Props) {
  const router = useRouter()
  const [supabase] = useState(createClient)
  const hideKey = `welcome-hidden:${userId}`
  // null = 閉じたかどうかをまだ読んでいない
  const [shown, setShown] = useState<boolean | null>(null)
  const [skipTeam, setSkipTeam] = useState(false)
  const [name, setName] = useState(initialName)
  const [team, setTeam] = useState('')
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<SaveFailure | null>(null)
  // 送り直しても同じチームになるよう、ID を先に決めておく
  const teamId = useRef<string | null>(null)

  useEffect(() => {
    let hidden = false
    try { hidden = localStorage.getItem(hideKey) === '1' } catch { /* 使えない環境では毎回出す */ }
    setShown(!hidden)
  }, [hideKey])

  if (shown === null) return null
  if (!shown) return <>{children}</>

  const hide = () => {
    try { localStorage.setItem(hideKey, '1') } catch { /* noop */ }
    setShown(false)
  }

  const saveProfile = async () => {
    const teamName = team.trim()
    if (!teamName || saving) return
    setSaving(true)
    setFailure(null)
    const id = (teamId.current ??= newId())
    // 名前は空なら書かない（すでにある名前を消さないため）
    const first = await safeWrite(supabase, (uid, signal) => supabase.from('users')
      .upsert({ id: uid, team_name: teamName, ...(name.trim() ? { name: name.trim() } : {}) }).abortSignal(signal))
    const res = first.ok
      ? await safeWrite(supabase, (uid, signal) => supabase.from('teams')
          .upsert({ id, user_id: uid, name: teamName, is_default: true, sort_order: 0 }).abortSignal(signal))
      : first
    setSaving(false)
    if (!res.ok) { setFailure(res.reason); return }
    router.refresh()
  }

  const current = game ? 3 : hasTeam || skipTeam ? 2 : 1
  const input = 'w-full min-h-11 border border-s2 rounded-lg px-3 text-base bg-lv1 text-main placeholder:text-sub2 focus:outline-none focus:ring-2 focus:ring-theme'
  const main = 'btn w-full min-h-12 inline-flex items-center justify-center rounded-xl bg-theme text-on-theme text-sm font-semibold disabled:opacity-40'

  return (
    <section aria-label="はじめかた" className="rounded-xl border border-s2 bg-lv1 p-4">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-main">はじめかた</h2>
          <p className="text-sm text-sub1">3つ進めると、成績が表示されます</p>
        </div>
        <button type="button" onClick={hide} aria-label="案内を閉じる" className="btn -mt-2 -mr-2 w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-xl text-sub2">
          <X className="w-5 h-5" aria-hidden />
        </button>
      </div>

      <ol className="mt-3 space-y-3">
        <Step n={1} current={current} title="名前とチームを決める">
          <form className="space-y-3" onSubmit={e => { e.preventDefault(); saveProfile() }}>
            <label className="block">
              <span className="block text-xs text-sub1 mb-1">名前（なくても進めます）</span>
              <input type="text" value={name} onChange={e => setName(e.target.value)} maxLength={50} autoComplete="name" placeholder="例：山田 太郎" className={input} />
            </label>
            <label className="block">
              <span className="block text-xs text-sub1 mb-1">チーム名</span>
              <input type="text" value={team} onChange={e => setTeam(e.target.value)} maxLength={40} autoComplete="off" enterKeyHint="done" placeholder="例：○○ファイターズ" className={input} />
            </label>
            {failure && <SaveError reason={failure} onRetry={saveProfile} retrying={saving} />}
            <button type="submit" disabled={saving || !team.trim()} className={main}>{saving ? '保存中...' : '決めて次へ'}</button>
            <button type="button" onClick={() => setSkipTeam(true)} className="btn w-full min-h-11 text-sm text-sub1">あとで決める</button>
          </form>
        </Step>
        <Step n={2} current={current} title="最初の試合を登録する">
          <p className="text-sm text-sub1 mb-3">日付・相手・スコアだけで登録できます。{!hasTeam && 'チーム名はあとから設定で変えられます。'}</p>
          <Link href="/games/new" className={main}>試合を登録する</Link>
        </Step>
        <Step n={3} current={current} title="打席を入れる">
          <p className="text-sm text-sub1 mb-3">{game ? `vs ${game.opponent} の打席を、結果を選んで記録します。` : ''}</p>
          {game && <Link href={`/games/${game.id}/at-bats`} className={main}>打席を入力する</Link>}
        </Step>
      </ol>
    </section>
  )
}

function Step({ n, current, title, children }: { n: number; current: number; title: string; children: ReactNode }) {
  const done = n < current
  const active = n === current
  return (
    <li aria-current={active ? 'step' : undefined} className={active ? 'rounded-xl bg-lv2 p-3' : 'px-3'}>
      <div className="flex items-center gap-2 min-h-8">
        <span className={`w-6 h-6 shrink-0 inline-flex items-center justify-center rounded-full text-xs font-bold ${
          active ? 'bg-theme text-on-theme' : done ? 'bg-pos text-pos-t' : 'bg-lv2 text-sub2 border border-s2'
        }`}>
          {done ? <Check className="w-3.5 h-3.5" aria-label="済み" /> : n}
        </span>
        <span className={`text-sm ${active ? 'font-semibold text-main' : 'text-sub1'}`}>{title}</span>
      </div>
      {active && <div className="mt-2">{children}</div>}
    </li>
  )
}
