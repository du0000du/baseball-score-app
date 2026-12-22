'use client'

// ログイン画面からも設定からも開くので、来た画面へ戻す。直接開いたときはログイン画面へ（ログイン中ならホームへ転送される）
import { useRouter } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'

export default function BackButton() {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push('/login'))}
      className="inline-flex items-center gap-1 min-h-11 -ml-1 pr-2 text-sm text-sub1"
    >
      <ChevronLeft className="w-4 h-4" aria-hidden />戻る
    </button>
  )
}
