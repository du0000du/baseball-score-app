'use client'

// U-8: 保存・読み込みに失敗したときのお知らせと、下書きを戻したときのお知らせ
import Link from 'next/link'
import { History, RotateCw, TriangleAlert } from 'lucide-react'
import type { SaveFailure } from '@/lib/safe-write'

const HEAD: Record<SaveFailure, string> = {
  network: '電波が届かず、',
  auth: 'ログインの期限が切れていて、',
  server: '',
}

/** action は「保存」「削除」など。hasDraft は、画面を離れても入力が端末に残る画面だけ true にする */
export function SaveError({
  reason, action = '保存', onRetry, retrying = false, keepsInput = true, hasDraft = false,
}: {
  reason: SaveFailure
  action?: string
  onRetry?: () => void
  retrying?: boolean
  keepsInput?: boolean
  hasDraft?: boolean
}) {
  const note =
    reason === 'auth'
      ? hasDraft
        ? '入力は端末に残しました。ログイン後にこの画面を開くと続けられます。'
        : 'ログインし直してから、もう一度お試しください。'
      : keepsInput ? '入力は残っています。' : ''
  return (
    <div role="alert" className="flex items-center gap-3 rounded-xl bg-neg text-neg-t p-3">
      <TriangleAlert className="w-5 h-5 shrink-0" aria-hidden />
      <p className="flex-1 min-w-0 text-sm">
        <span className="font-semibold">{HEAD[reason]}{action}できませんでした。</span>{note}
      </p>
      {reason === 'auth' ? (
        <Link href="/login" className="btn shrink-0 inline-flex items-center min-h-11 px-4 rounded-lg bg-neg-t text-lv1 text-sm font-semibold">
          ログイン
        </Link>
      ) : onRetry && (
        <button type="button" onClick={onRetry} disabled={retrying}
          className="btn shrink-0 inline-flex items-center gap-1.5 min-h-11 px-4 rounded-lg bg-neg-t text-lv1 text-sm font-semibold disabled:opacity-50">
          <RotateCw className="w-4 h-4" aria-hidden />{retrying ? '送信中' : '再送'}
        </button>
      )}
    </div>
  )
}

/** 読み込みの失敗。空の画面や「見つかりません」と区別する */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="min-h-[320px] flex flex-col items-center justify-center gap-4 text-center">
      <p className="text-sm text-sub1">読み込めませんでした。電波の良い場所でもう一度お試しください。</p>
      <button type="button" onClick={onRetry}
        className="btn inline-flex items-center gap-2 min-h-11 px-5 rounded-xl bg-theme text-on-theme text-sm font-semibold">
        <RotateCw className="w-4 h-4" aria-hidden />もう一度読み込む
      </button>
    </div>
  )
}

export function DraftRestored({ onDiscard }: { onDiscard: () => void }) {
  return (
    <div role="status" className="flex items-center gap-3 rounded-xl bg-neu text-neu-t pl-3 pr-1 py-1">
      <History className="w-4 h-4 shrink-0" aria-hidden />
      <p className="flex-1 text-sm">入力の続きを戻しました</p>
      <button type="button" onClick={onDiscard} className="btn shrink-0 min-h-11 px-3 text-sm font-semibold underline">
        破棄
      </button>
    </div>
  )
}
