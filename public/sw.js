/**
 * PWA 用 Service Worker
 * - ページ: ネットワーク優先（オフライン時のみキャッシュ）
 * - /_next/static: キャッシュ優先
 * S-7: 未使用だったオフライン送信キュー（IndexedDB に保存したリクエストを後で再送する仕組み）は削除した
 */

// FIX-DASH-STALE: v2 はページHTML/RSCをキャッシュファーストで返していたため、
// 試合・打席を更新してもダッシュボード等が古いまま表示されていた。
// v3 でキャッシュ名を変更し（activate 時に v2 を削除）、ページはネットワーク優先にする。
const CACHE_NAME = 'baseball-v3'
const STATIC_ASSETS = ['/manifest.json']

// ====== Install ======
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  )
  self.skipWaiting()
})

// ====== Activate ======
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  )
  self.clients.claim()
})

// ====== Fetch ======
// - Supabase / API / GET 以外: SW は介入しない（常にネットワーク）
// - /_next/static/*（ハッシュ付きでファイル名が変わる）: キャッシュファースト
// - それ以外（ページHTML・RSCペイロード等）: ネットワークファースト、オフライン時のみキャッシュ
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached
        return fetch(req).then((res) => {
          if (res.ok) {
            const clone = res.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone))
          }
          return res
        })
      })
    )
    return
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === 'basic') {
          const clone = res.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone))
        }
        return res
      })
      .catch(() =>
        caches.match(req).then((cached) => cached ?? new Response('Offline', { status: 503 }))
      )
  )
})
