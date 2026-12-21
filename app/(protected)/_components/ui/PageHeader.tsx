'use client'

// U-1: 共通ページヘッダー
// 見出し・右側の操作（チーム切り替えや主ボタン）・「…」メニューを1行に収める。
// スマホ幅（375px）でも折り返さないよう、見出しは省略表示し、右側は縮めない。
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { MoreHorizontal, type LucideIcon } from 'lucide-react'

export interface PageMenuItem {
  label: string
  /** 移動先。onSelect と片方を指定する */
  href?: string
  /** U-6a: 移動ではなく操作（CSV 出力・コピーなど）のとき */
  onSelect?: () => void
  icon?: LucideIcon
}

interface Props {
  title: string
  /** 見出しの右に置く操作（TeamSwitcher、主ボタンなど） */
  children?: ReactNode
  /** 「…」メニューに入れる、頻度の低い操作 */
  menu?: PageMenuItem[]
}

export default function PageHeader({ title, children, menu }: Props) {
  return (
    <div className="flex items-center gap-2 min-h-11">
      <h1 className="text-2xl font-bold text-accent truncate min-w-0 flex-1">{title}</h1>
      {children && <div className="flex items-center gap-2 shrink-0">{children}</div>}
      {menu && menu.length > 0 && <OverflowMenu items={menu} />}
    </div>
  )
}

function OverflowMenu({ items }: { items: PageMenuItem[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-label="その他の操作"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className="btn w-11 h-11 inline-flex items-center justify-center rounded-xl border border-s2 bg-lv1 text-sub1 hover:text-main"
      >
        <MoreHorizontal className="w-5 h-5" aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 z-40 min-w-[13rem] py-1 rounded-xl border border-s2 bg-lv1 shadow-lg animate-fade-in"
        >
          {items.map(({ label, href, onSelect, icon: Icon }) => {
            const cls = 'flex w-full items-center gap-3 px-4 min-h-11 text-sm text-main hover:bg-lv2 whitespace-nowrap text-left'
            const inner = <>{Icon && <Icon className="w-4 h-4 text-sub1 shrink-0" aria-hidden />}{label}</>
            return href ? (
              <Link key={label} href={href} role="menuitem" onClick={() => setOpen(false)} className={cls}>{inner}</Link>
            ) : (
              <button key={label} type="button" role="menuitem" onClick={() => { setOpen(false); onSelect?.() }} className={cls}>{inner}</button>
            )
          })}
        </div>
      )}
    </div>
  )
}
