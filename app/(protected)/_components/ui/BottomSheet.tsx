'use client'

// U-1: 下から出るシート
// 絞り込み・並び替え・まとめて操作など、常に見せなくてよいものを入れる。
// 背景タップ・Esc で閉じる。開いている間は背景のスクロールを止める。
import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** シート下部に固定する操作（「結果を見る」など） */
  footer?: ReactNode
}

export default function BottomSheet({ open, onClose, title, children, footer }: Props) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="閉じる" onClick={onClose} className="absolute inset-0 bg-black/40 animate-fade-in" />
      <div className="relative w-full max-w-lg max-h-[85vh] flex flex-col rounded-t-2xl bg-lv1 border-t border-s2 shadow-xl animate-fade-up pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center gap-2 px-4 min-h-14 border-b border-s2">
          <h2 className="flex-1 text-base font-semibold text-main truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="btn w-11 h-11 -mr-2 inline-flex items-center justify-center rounded-xl text-sub1 hover:text-main"
          >
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && <div className="px-4 py-3 border-t border-s2">{footer}</div>}
      </div>
    </div>
  )
}
