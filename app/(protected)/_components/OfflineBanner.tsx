'use client'
/**
 * オフライン状態バナー
 * ネットワーク断絶時にトップに固定バナーを表示する。Service Worker の登録もここで行う。
 * S-7: 未使用だったオフライン送信キュー連携は削除した。
 */

import { WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    setIsOffline(!navigator.onLine)

    const handleOffline = () => setIsOffline(true)
    const handleOnline = () => setIsOffline(false)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  if (!isOffline) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-neu text-neu-t text-xs font-semibold text-center py-1.5 px-4">
      <WifiOff className="inline w-3.5 h-3.5 mr-1 -mt-0.5" aria-hidden />オフライン中
    </div>
  )
}
