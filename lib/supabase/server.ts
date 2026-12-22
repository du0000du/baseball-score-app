import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { displayNameOf } from '@/lib/ensure-user'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}

/**
 * PERF-8: layout と page で同一リクエスト内の認証確認を1回に集約する（React の cache()）。
 * P-2: getUser()（Auth サーバーへの HTTP 往復）ではなく getClaims()（JWT 署名のローカル検証）を使う。
 * 呼び出し側は user.id しか使わないため、検証済みクレームの sub を id として返す。
 */
export const getCachedUser = cache(async (): Promise<{ id: string; displayName: string | null } | null> => {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims?.sub) return null
  return { id: data.claims.sub, displayName: displayNameOf(data.claims.user_metadata) }
})
