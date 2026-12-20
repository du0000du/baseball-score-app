'use client'

// U-1: セクションカード
// 見出し＋中身＋（任意）「もっと見る」リンク。collapsible で折りたたみ、開閉状態は localStorage に覚える。
import { useEffect, useId, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight } from 'lucide-react'

interface Props {
  title: string
  children: ReactNode
  /** 見出し右側の補足（件数など） */
  aside?: ReactNode
  more?: { href: string; label?: string }
  collapsible?: boolean
  defaultOpen?: boolean
  /** collapsible のとき開閉状態を覚えるキー */
  storageKey?: string
}

export default function SectionCard({
  title, children, aside, more, collapsible = false, defaultOpen = true, storageKey,
}: Props) {
  const [open, setOpen] = useState(defaultOpen)
  const bodyId = useId()

  useEffect(() => {
    if (!collapsible || !storageKey) return
    try {
      const v = localStorage.getItem(`section:${storageKey}`)
      if (v === '1' || v === '0') setOpen(v === '1')
    } catch { /* 使えない環境では既定値のまま */ }
  }, [collapsible, storageKey])

  const toggle = () => {
    setOpen(o => {
      const next = !o
      if (storageKey) {
        try { localStorage.setItem(`section:${storageKey}`, next ? '1' : '0') } catch { /* noop */ }
      }
      return next
    })
  }

  const heading = (
    <h2 className="text-sm font-semibold text-sub1 truncate">{title}</h2>
  )

  return (
    <section className="rounded-xl border border-s2 bg-lv1 overflow-hidden">
      {collapsible ? (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={bodyId}
          className="w-full min-h-11 px-4 flex items-center gap-2 text-left"
        >
          {open ? <ChevronDown className="w-4 h-4 text-sub2 shrink-0" aria-hidden /> : <ChevronRight className="w-4 h-4 text-sub2 shrink-0" aria-hidden />}
          <span className="flex-1 min-w-0">{heading}</span>
          {aside && <span className="text-xs text-sub2 shrink-0">{aside}</span>}
        </button>
      ) : (
        <div className="min-h-11 px-4 flex items-center gap-2">
          <span className="flex-1 min-w-0">{heading}</span>
          {aside && <span className="text-xs text-sub2 shrink-0">{aside}</span>}
        </div>
      )}
      {open && (
        <div id={bodyId} className="px-4 pb-4">
          {children}
          {more && (
            <Link href={more.href} className="mt-3 flex items-center justify-end gap-1 min-h-11 text-sm text-theme font-medium">
              {more.label ?? 'もっと見る'}
              <ChevronRight className="w-4 h-4" aria-hidden />
            </Link>
          )}
        </div>
      )}
    </section>
  )
}
