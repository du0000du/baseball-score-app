// U-11: 「試合一覧」へ戻るリンク。どの画面でも同じ見た目・押せる高さ44pxにそろえる
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'

export default function BackLink({ href = '/games', children = '試合一覧' }: { href?: string; children?: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 min-h-11 -ml-1 pr-2 text-sm text-sub1 hover:text-main transition-colors">
      <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden />
      {children}
    </Link>
  )
}
