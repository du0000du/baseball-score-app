'use client'

import { useState, useEffect, Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight, Lock, TriangleAlert } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

function GoogleSvg() {
  return (
    <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}

// LINE などのアプリの中で開いた画面では、Google がログインを断る。Safari / Chrome で開くよう案内する
function useInAppBrowser(): 'line' | 'other' | null {
  const [kind, setKind] = useState<'line' | 'other' | null>(null)
  useEffect(() => {
    const ua = navigator.userAgent
    if (/\bLine\//i.test(ua)) setKind('line')
    else if (/FBAN|FBAV|Instagram/.test(ua)) setKind('other')
  }, [])
  return kind
}

function LoginForm() {
  const [loading, setLoading] = useState(false)
  const [authError, setAuthError] = useState<'cancelled' | 'failed' | null>(null)
  const searchParams = useSearchParams()
  const supabase = createClient()
  const inApp = useInAppBrowser()

  useEffect(() => {
    const error = searchParams.get('error')
    // URL の文字はそのまま出さず、決まった文言だけを出す
    if (error) setAuthError(error === 'cancelled' ? 'cancelled' : 'failed')
  }, [searchParams])

  const handleGoogleLogin = async () => {
    setLoading(true)
    setAuthError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) {
      console.error('[login]', error.message)
      setAuthError('failed')
      setLoading(false)
    }
    // On success the browser navigates away — no need to reset loading
  }

  return (
    <div className="space-y-3">
      {inApp && (
        <div role="alert" className="rounded-xl bg-neu text-neu-t p-3 text-sm">
          <p className="flex items-start gap-2">
            <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
            <span>この画面のままでは、Google のログインが止められることがあります。{inApp === 'line' ? '' : 'メニューから Safari か Chrome で開いてください。'}</span>
          </p>
          {inApp === 'line' && (
            <a href="/login?openExternalBrowser=1" className="btn mt-2 min-h-11 flex items-center justify-center rounded-lg border border-neu-t/40 font-semibold">
              Safari・Chrome で開く
            </a>
          )}
        </div>
      )}
      {authError && (
        <div role="alert" className="rounded-xl bg-neg text-neg-t p-3 text-sm">
          {authError === 'cancelled' ? 'ログインを取りやめました。もう一度お試しください。' : 'ログインできませんでした。もう一度お試しください。'}
        </div>
      )}
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className="btn w-full min-h-12 flex items-center justify-center gap-3 rounded-xl border border-s1 bg-lv1 text-main text-base font-semibold disabled:opacity-50"
      >
        <GoogleSvg />
        {loading ? 'Google へ移動中...' : 'Google でログイン'}
      </button>
      <p className="text-xs text-sub2 text-center">はじめての方も、このボタンから始められます</p>
    </div>
  )
}

// U-12: アプリの中と同じ配色にそろえ、記録がだれに見えるかを書く
export default function LoginPage() {
  return (
    <main className="min-h-screen bg-lv2 flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <Image src="/icons/icon-192.png" alt="" width={88} height={88} unoptimized priority className="mx-auto rounded-3xl shadow-sm" />
          <h1 className="mt-5 text-3xl font-bold text-main">草野球記録</h1>
          <p className="mt-2 text-sm text-sub1">打席を記録すると、打率や OPS が自動で出ます</p>
        </div>
        <Suspense fallback={<div className="h-12" />}>
          <LoginForm />
        </Suspense>
        <div className="rounded-xl border border-s2 bg-lv1 px-4 pt-3">
          <p className="flex items-start gap-2 text-sm text-main">
            <Lock className="w-4 h-4 mt-0.5 shrink-0 text-sub1" aria-hidden />
            <span>記録は、ほかの利用者には見えません。Google のパスワードがこのアプリに渡ることもありません。</span>
          </p>
          <Link href="/privacy" className="mt-1 min-h-11 flex items-center justify-end gap-1 text-sm font-medium text-theme">
            データの扱い<ChevronRight className="w-4 h-4" aria-hidden />
          </Link>
        </div>
      </div>
    </main>
  )
}
