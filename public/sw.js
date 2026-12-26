/**
 * PWA 用 Service Worker
 * - ページ: ネットワーク優先（オフライン時のみキャッシュ）
 * - /_next/static: キャッシュ優先
 * S-7: 未使用だったオフライン送信キュー（IndexedDB に保存したリクエストを後で再送する仕組み）は削除した
 */

// FIX-DASH-STALE: v2 はページHTML/RSCをキャッシュファーストで返していたため、
// 試合・打席を更新してもダッシュボード等が古いまま表示されていた。
// v3 でキャッシュ名を変更し（activate 時に v2 を削除）、ページはネットワーク優先にする。
// v4: 公開のたびに古いファイルが端末にたまり続けていたので、部品とページを分け、それぞれ件数の上限を付ける。
const STATIC_CACHE = 'baseball-v4-static'
const PAGE_CACHE = 'baseball-v4-pages'
const MAX_ENTRIES = { [STATIC_CACHE]: 150, [PAGE_CACHE]: 60 }
const STATIC_ASSETS = ['/manifest.json']

// 保存し、上限を超えたら古いものから消す（keys() は保存した順に返る）
async function save(cacheName, req, res) {
  const cache = await caches.open(cacheName)
  // 開き直したページを「新しい」と数えるため、いちど消してから入れる
  if (cacheName === PAGE_CACHE) await cache.delete(req)
  await cache.put(req, res)
  const keys = await cache.keys()
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES[cacheName])).map((k) => cache.delete(k)))
}

// ====== Install ======
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PAGE_CACHE).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  )
  self.skipWaiting()
})

// ====== Activate ======
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !(k in MAX_ENTRIES)).map((k) => caches.delete(k)))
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
            event.waitUntil(save(STATIC_CACHE, req, res.clone()).catch(() => {}))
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
          event.waitUntil(save(PAGE_CACHE, req, res.clone()).catch(() => {}))
        }
        return res
      })
      .catch(() =>
        caches.match(req).then((cached) => cached ?? new Response('Offline', { status: 503 }))
      )
  )
})
