'use client'

import { TriangleAlert } from 'lucide-react'
import { startTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const router = useRouter()
  // reset() だけではサーバー側の読み込みをやり直さないので、refresh() も呼ぶ
  const retry = () => startTransition(() => { router.refresh(); reset() })

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 px-4 text-center">
      <TriangleAlert className="w-12 h-12 text-neu-t" aria-hidden />
      <div className="space-y-2">
        <h2 className="text-xl font-bold text-main">エラーが発生しました</h2>
        <p className="text-sm text-sub1">
          画面を表示できませんでした。電波の良い場所でもう一度お試しください。
        </p>
        {error.digest && (
          <p className="text-xs text-sub2 font-mono">ID: {error.digest}</p>
        )}
      </div>
      <button
        onClick={retry}
        className="px-6 min-h-11 bg-theme text-on-theme font-medium rounded-lg hover:opacity-90 transition-opacity text-sm btn"
      >
        再試行する
      </button>
    </div>
  )
}
