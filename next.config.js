/** @type {import('next').NextConfig} */

// S-3: セキュリティヘッダ（Next.js 15 移行時に消えていたものを復活・追加）
const securityHeaders = [
  // クリックジャッキング防止
  { key: 'X-Frame-Options', value: 'DENY' },
  // MIME スニッフィング防止
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // リファラー漏洩を制限
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // HTTPS を強制（1年）
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  // 使わないブラウザ機能を無効化
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  // CSP: 接続先を自サイトと Supabase に限定
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "worker-src 'self'",
      "manifest-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; '),
  },
]

const nextConfig = {
  // S-8: 型エラー・lint エラーがあるとビルドを失敗させる（以前は無視していた）
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }]
  },
  // U-6d: 旧「年度別成績」ページは削除し、成績画面の 打撃 › 年度別 へ転送する（ブックマーク対策）
  async redirects() {
    return [
      { source: '/stats/yearly', destination: '/stats?view=yearly', permanent: false },
      // 球場別の成績は、成績画面の 深掘り タブへ移した
      { source: '/stats/stadium', destination: '/stats?view=stadium', permanent: false },
    ]
  },
}

module.exports = nextConfig
