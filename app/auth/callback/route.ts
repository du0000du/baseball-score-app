import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { displayNameOf, ensureUserRow } from '@/lib/ensure-user'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  // S-2: 戻り先は同一オリジン内のパスのみ許可（オープンリダイレクト対策）
  const next = safeNextPath(searchParams.get('next'))
  const errorParam = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  if (errorParam) {
    console.error('[auth/callback] OAuth error:', errorParam, errorDescription)
    const redirectUrl = getBaseUrl(request)
    return NextResponse.redirect(
      `${redirectUrl}/login?error=${encodeURIComponent(errorDescription ?? errorParam)}`
    )
  }

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // はじめての人の users の行を用意する。失敗してもログインは続け、ホームを開いたときにもう一度試す
      if (data.user) await ensureUserRow(supabase, data.user.id, displayNameOf(data.user.user_metadata))
      const redirectUrl = getBaseUrl(request)
      return NextResponse.redirect(`${redirectUrl}${next}`)
    } else {
      console.error('[auth/callback] exchangeCodeForSession error:', error.message)
      const redirectUrl = getBaseUrl(request)
      return NextResponse.redirect(
        `${redirectUrl}/login?error=${encodeURIComponent(error.message)}`
      )
    }
  }

  const redirectUrl = getBaseUrl(request)
  return NextResponse.redirect(`${redirectUrl}/login?error=auth_callback_error`)
}

// S-2: リダイレクト先のホストはリクエスト自身の origin に固定する（x-forwarded-host は信用しない）
function getBaseUrl(request: Request): string {
  return new URL(request.url).origin
}

// "/" で始まる同一サイト内のパスだけを許可する。
// "//evil.com"（プロトコル相対）、"/\\evil.com"、"@evil.com"、制御文字などは既定値に置き換える。
function safeNextPath(raw: string | null): string {
  const fallback = '/dashboard'
  if (!raw) return fallback
  if (!raw.startsWith('/')) return fallback
  if (raw.startsWith('//') || raw.startsWith('/\\')) return fallback
  if (/[\u0000-\u001f\\]/.test(raw)) return fallback
  try {
    const u = new URL(raw, 'https://placeholder.invalid')
    if (u.origin !== 'https://placeholder.invalid') return fallback
    return u.pathname + u.search + u.hash
  } catch {
    return fallback
  }
}
