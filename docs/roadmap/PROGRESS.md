# 野球スコアアプリ — OAuth修正プロジェクト 進捗ドキュメント
**作成日**: 2026-04-28  
**担当**: Daiki Uematsu + Claude

---

## 1. 目的（Why）

### 解決したい問題
本番環境（Vercel）でGoogleログインが**一切動作しない**。  
ログインボタンを押すと `/login` に無限ループして戻ってくる。

### 根本原因（特定済み）
`@supabase/ssr@0.3.0` のバグ：

```
middleware（v0.4.0+ API）    サーバークライアント（v0.3.0）
  cookies.getAll()    →→→    .getItem() が cookies.get() のみ参照
                              ↓
                         常に null を返す
                              ↓
                         getUser() が毎回 null
                              ↓
                         middleware が毎回 /login にリダイレクト
                              ↓
                         ∞ ログインループ
```

**これが「初日から一度も動いていなかった」唯一の原因。**

---

## 2. 最終成果物イメージ（What）

### ユーザー体験（完成後）
1. `https://baseball-score-app-seven.vercel.app/login` を開く
2. 「Googleでログイン」をクリック
3. Google認証画面 → アカウント選択
4. 自動的に `/dashboard` にリダイレクト ✅
5. iOSでも同じ動作 ✅

### 技術的な完成条件（MECE）

| カテゴリ | 条件 | 現在地 |
|---------|------|-------|
| **依存関係** | `@supabase/ssr: ^0.9.0` | ✅ 修正済（package.json） |
| **依存関係** | `@supabase/supabase-js: ^2.45.0` | ✅ 修正済（package.json） |
| **認証フロー** | `flowType: 'implicit'` 削除 | ✅ 修正済（client.ts） |
| **コールバック** | PKCE code exchange 実装 | ✅ 修正済（callback/page.tsx） |
| **デプロイ** | GitHub mainブランチにプッシュ | ⏳ 認証待ち |
| **デプロイ** | Vercel が自動デプロイ完了 | ⏳ 未着手 |
| **検証** | 本番URLでGoogleログイン成功 | ⏳ 未着手 |
| **検証** | iOSでGoogleログイン成功 | ⏳ 未着手 |

---

## 3. 変更内容（MECE）

### 変更ファイル一覧

#### (1) `package.json` — 依存バージョン修正
```diff
- "@supabase/supabase-js": "^2.39.7",
- "@supabase/ssr": "^0.3.0",
+ "@supabase/supabase-js": "^2.45.0",
+ "@supabase/ssr": "^0.9.0",
```

#### (2) `lib/supabase/client.ts` — 不正なフロー設定を削除
```diff
  export function createClient() {
    return createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
-     process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
-     { auth: { flowType: 'implicit' } }
+     process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }
```

#### (3) `app/auth/callback/page.tsx` — implicit流 → PKCE流
```diff
- // ハッシュフラグメントからtokenを取得してsetSession()
+ // クエリパラメータ ?code= からexchangeCodeForSession() で交換
```

### 変更しなかったもの（正しかったもの）
- `middleware.ts` — すでに `getAll/setAll` API（v0.9.0対応）✅  
- `lib/supabase/server.ts` — すでに `getAll/setAll` API（v0.9.0対応）✅
- Supabase Dashboard の設定 ✅
- Google Cloud Console の設定 ✅

---

## 4. 現在地（現時点のステータス）

```
[DONE] 根本原因特定
[DONE] コード修正（3ファイル）
[DONE] git commit 作成
       コミットハッシュ: 10d5c78
       メッセージ: "fix: upgrade @supabase/ssr to v0.9.0, fix OAuth callback for PKCE"
       変更: 3 files changed, 21 insertions(+), 33 deletions(-)
[WAIT] git push → GitHub認証待ち
       → Chromeに "Authorize git-ecosystem" ダイアログが表示中
[TODO] Vercel自動デプロイ確認
[TODO] 本番動作テスト
```

---

## 5. 残タスク（Next Actions）

### 優先度：HIGH（今すぐ）
- [ ] Chromeの **「Authorize git-ecosystem」** ボタンをクリックして git push 完了
  - → Vercelが自動的にデプロイを開始する

### 優先度：MEDIUM（デプロイ後）
- [ ] Vercel Dashboard でデプロイ完了を確認
  - URL: https://vercel.com/du0000du/baseball-score-app
- [ ] `https://baseball-score-app-seven.vercel.app/login` でGoogleログインをテスト

### 優先度：LOW（動作確認後）
- [ ] iOS SafariでGoogleログインをテスト
- [ ] 作業用ファイル削除 (`fix_git_push.bat`, `click2.ps1` など)
- [ ] `C:\Users\daiki\Desktop\temp-baseball-fix` フォルダ削除

---

## 6. アーキテクチャメモ（参考）

### 認証フロー（修正後）

```
Browser                  Supabase               Google
  │                         │                     │
  │── ログインボタンクリック ──▶│                     │
  │                         │── redirect ─────────▶│
  │                         │                     │認証
  │◀── ?code=xxx ───────────│◀── callback ─────────│
  │                         │
  │── exchangeCodeForSession(code) ──▶│
  │◀── session (cookie) ────│
  │
  │── /dashboard ──▶ middleware
                      │── getUser() ──▶ Supabase（cookieあり）
                      │◀── user ✅
                      │── 通過
```

### スタック
- **Frontend**: Next.js 14 App Router + TypeScript + Tailwind CSS
- **Auth**: Supabase Auth + Google OAuth (PKCE flow)
- **Hosting**: Vercel（GitHub連携で自動デプロイ）
- **Repository**: `du0000du/baseball-score-app` (GitHub)

---

*このドキュメントは自動生成されました。変更が完了したら検証結果を追記してください。*
