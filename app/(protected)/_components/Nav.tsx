'use client'

// U-2: ナビゲーション
// スマホは下部メニュー4つ（ホーム・試合・成績・設定）。ログアウトは設定の中へ移した。
// デスクトップは左サイドバー。アイコンは線画（lucide-react）に統一。
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { clearListPlace } from '@/app/(protected)/games/_listPlace'
import { BarChart3, CalendarDays, House, Settings, type LucideIcon } from 'lucide-react'

const NAV_LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/dashboard', label: 'ホーム', icon: House },
  { href: '/games',     label: '試合',   icon: CalendarDays },
  { href: '/stats',     label: '成績',   icon: BarChart3 },
  { href: '/settings',  label: '設定',   icon: Settings },
]

export default function Nav() {
  const pathname = usePathname() ?? ''

  // U-9b: 打席の入力中は下部メニューを隠して、入力欄と記録ボタンに場所を使う（「完了」で試合に戻ると出る）
  const entering = /\/games\/[^/]+\/at-bats$/.test(pathname)

  const isActive = (path: string) =>
    pathname === path || (path !== '/dashboard' && pathname.startsWith(path))

  return (
    <>
      {/* スマホ: 下部固定メニュー（4列均等）
          R-7: PWA standalone で iOS の safe-area-inset を尊重。左右は最低 4px のバッファ */}
      <nav
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-lv1 border-t border-s2 grid-cols-4 ${entering ? 'hidden' : 'grid'}`}
        aria-label="メインメニュー"
        style={{
          paddingLeft: 'max(env(safe-area-inset-left), 0.25rem)',
          paddingRight: 'max(env(safe-area-inset-right), 0.25rem)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {NAV_LINKS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <Link
              key={href}
              href={href}
              // メニューから移るときは区切りとみなし、試合一覧は先頭から見せる
              onClick={clearListPlace}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-14 transition-colors ${
                active ? 'text-theme' : 'text-sub2 hover:text-main'
              }`}
            >
              <span className={`inline-flex items-center justify-center w-14 h-7 rounded-full ${active ? 'bg-lv2' : ''}`}>
                <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
              </span>
              <span className={`text-xs leading-none ${active ? 'font-semibold' : ''}`}>{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* デスクトップ: 左サイドバー（テーマのカード色で、どのテーマでも読みやすく） */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 bg-lv1 border-r border-s2 z-10">
        <div className="px-6 py-5 border-b border-s2">
          <span className="text-accent font-bold text-xl tracking-tight">草野球記録</span>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="メインメニュー">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={href}
                href={href}
                onClick={clearListPlace}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 min-h-11 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-lv2 text-theme' : 'text-sub1 hover:bg-lv2 hover:text-main'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden />
                {label}
              </Link>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
