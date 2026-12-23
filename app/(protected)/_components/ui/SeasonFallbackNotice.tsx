// 今年の試合がまだなく、前のシーズンを代わりに表示しているときのお知らせ（ホーム・成績で共用）
import Link from 'next/link'
import { CalendarDays } from 'lucide-react'

export default function SeasonFallbackNotice({ currentYear, shownYear }: { currentYear: number; shownYear: number }) {
  return (
    <div role="status" className="flex items-center gap-2 rounded-xl border border-s2 bg-lv1 pl-4 pr-1 py-1">
      <CalendarDays className="w-4 h-4 shrink-0 text-sub1" aria-hidden />
      <p className="flex-1 min-w-0 py-1.5 text-sm text-sub1">
        <span className="block">{currentYear}年の試合はまだありません</span>
        <span className="block">{shownYear}年の成績を表示しています</span>
      </p>
      <Link href="/games/new" className="btn shrink-0 inline-flex items-center min-h-11 px-3 text-sm font-medium text-theme">
        試合を登録
      </Link>
    </div>
  )
}
