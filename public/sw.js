/**
 * L6-4: PWA フェーズ2 — オフラインキュー付き Service Worker
 * IndexedDB に打席データをキューイングし、オンライン復帰時に自動同期する。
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

// ====== IndexedDB ヘルパー ======
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('baseball-offline-queue', 1)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains('queue')) {
        db.createObjectStore('queue', { keyPath: 'id', autoIncrement: true })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function getQueuedItems(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('queue', 'readonly')
    const req = tx.objectStore('queue').getAll()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function deleteQueuedItem(db, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('queue', 'readwrite')
    const req = tx.objectStore('queue').delete(id)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

// ====== オンライン復帰時: キュー フラッシュ ======
self.addEventListener('message', async (event) => {
  if (event.data?.type === 'FLUSH_QUEUE') {
    try {
      const db = await openDB()
      const items = await getQueuedItems(db)
      let flushed = 0
      for (const item of items) {
        try {
          const res = await fetch(item.url, {
            method: item.method,
            headers: item.headers,
            body: item.body,
          })
          if (res.ok) {
            await deleteQueuedItem(db, item.id)
            flushed++
          }
        } catch {
          // ネットワーク依然不可 → スキップ
        }
      }
      // クライアントに通知
      const clients = await self.clients.matchAll()
      clients.forEach((c) => c.postMessage({ type: 'QUEUE_FLUSHED', count: flushed }))
    } catch (err) {
      console.error('[SW] flush error:', err)
    }
  }
})
