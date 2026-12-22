'use client'

// U-2: 「＋ 試合を登録」の浮動ボタン（FAB）
// ホームと試合一覧で、右下に固定する。
// スマホでは下部メニューの上、デスクトップでは右下に置く。
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus } from 'lucide-react'

// U-11: 試合を探す・始める画面だけに出す。試合詳細や成績では、読みたい数字に重なっていた
const SHOWN = ['/dashboard', '/games']

export default function AddGameFab() {
  const pathname = usePathname() ?? ''
  if (!SHOWN.includes(pathname)) return null

  return (
    <>
    {/* 最後の行がボタンに隠れないための余白 */}
    <div className="h-16 lg:h-20" aria-hidden />
    <Link
      href="/games/new"
      aria-label="試合を登録"
      className="btn fixed z-30 right-4 lg:right-8 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-8 h-14 pl-4 pr-5 inline-flex items-center gap-2 rounded-2xl bg-theme text-on-theme shadow-lg hover:opacity-95"
    >
      <Plus className="w-6 h-6" aria-hidden />
      <span className="text-sm font-semibold">試合を登録</span>
    </Link>
    </>
  )
}
