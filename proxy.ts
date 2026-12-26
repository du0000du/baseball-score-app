import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/** 移動させるときも、更新した（または消した）ログイン情報の cookie を渡す。渡さないと古いログイン情報が端末に残る */
function redirectWithCookies(url: URL, from: NextResponse): NextResponse {
  const res = NextResponse.redirect(url)
  from.cookies.getAll().forEach(c => res.cookies.set(c))
  return res
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // P-2: getUser() は毎回 Supabase Auth サーバーへ問い合わせる（往復が発生する）。
  // getClaims() は JWT の署名を公開鍵（ES256 / JWKS、キャッシュされる）でローカル検証するので往復しない。
  // 期限切れのセッションはここで更新され、cookie に書き戻される。
  const { data } = await supabase.auth.getClaims()
  const user = data?.claims ?? null

  const { pathname } = request.nextUrl

  // /privacy（データの扱い）はログイン前でも読める
  if (!user && pathname !== '/privacy' && !pathname.startsWith('/login') && !pathname.startsWith('/auth') && pathname !== '/api/keepalive') {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return redirectWithCookies(url, supabaseResponse)
  }

  if (user && pathname === '/login') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return redirectWithCookies(url, supabaseResponse)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    // S-6: Service Worker・マニフェスト・静的画像はログイン不要で取得できるよう除外
    '/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
