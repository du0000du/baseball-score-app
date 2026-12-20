/** @type {import('next').NextConfig} */
const nextConfig = {
  // FIX-DASH-STALE: クライアント側 Router Cache を無効化し、試合・打席更新後に
  // ダッシュボード等へ戻った際も必ず最新データで再描画する（Next.js 14.2 の既定は30秒保持）
  experimental: {
    staleTimes: {
      dynamic: 0,
      static: 30,
    },
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // クリックジャッキング防止
          { key: 'X-Frame-Options', value: 'DENY' },
          // MIMEスニッフィング防止
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // リファラー漏洩を制限
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // CSP: 接続先をSupabaseに限定、Flashプラグイン禁止
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
              "frame-ancestors 'none'",
              "object-src 'none'",
            ].join('; '),
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
