'use client'

// U-2: 「＋ 試合を登録」の浮動ボタン（FAB）
// 全画面共通で右下に固定。入力中の画面（登録・編集・打席・投手・まとめて操作）と設定では出さない。
// スマホでは下部メニューの上、デスクトップでは右下に置く。
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus } from 'lucide-react'

const HIDDEN = [
  /^\/games\/new/,
  /^\/games\/bulk-/,
  /^\/games\/[^/]+\/(edit|at-bats|pitching)/,
  /^\/settings/,
]

export default function AddGameFab() {
  const pathname = usePathname() ?? ''
  if (HIDDEN.some(re => re.test(pathname))) return null

  return (
    <Link
      href="/games/new"
      aria-label="試合を登録"
      className="btn fixed z-30 right-4 lg:right-8 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-8 h-14 pl-4 pr-5 inline-flex items-center gap-2 rounded-2xl bg-theme text-on-theme shadow-lg hover:opacity-95"
    >
      <Plus className="w-6 h-6" aria-hidden />
      <span className="text-sm font-semibold">試合を登録</span>
    </Link>
  )
}
