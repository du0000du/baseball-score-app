# 改修プロンプト第十一弾 — 試合一覧「表ビュー」追加

> **対象**: Next.js 14 App Router / Supabase / Tailwind  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **DB変更**: なし（既存テーブルのみ使用・スキーマ変更不要）  
> **デプロイ**: `DEPLOY.md` のテンプレートに従いスクリプトを作成してデプロイまで完了させること。  
> **✅ 実装完了**: commit `8986644`

---

## ⚠️ 全体方針・注意事項（必ず守ること）

- **DB 変更禁止**: 既存のテーブル構造・カラムには一切手を加えない
- **疎結合設計**: 新コンポーネント `GamesTableView.tsx` は props のみで動作させ、`page.tsx` への依存を最小化する
- **既存リストビュー保持**: 既存の一覧（リスト）表示は変更せず残す
- **デプロイは必須3点セット**: `layout.tsx` / `globals.css` / `tailwind.config.ts` を必ずスクリプトに含める
- **ハードコードカラー禁止**: デザイントークンのみ使用する
- **デプロイは PC 操作で自動実行**: スクリプト作成後、`run-*.bat` をダブルクリックして自動デプロイまで完結させる

---

## 課題と目的

試合一覧は従来カード形式（リスト）のみで、複数試合を横断的にスキャンするのが難しかった。
表（テーブル）形式を追加することで：

- 日付・対戦相手・スコア・勝敗・主要打撃指標を1行で並べて比較できる
- PC 画面での視認性が大幅に向上する
- リスト・表の2ビューをタブ切り替えで使い分けられる

---

## 実装仕様

### S-1: `GamesTableView.tsx` 新規作成

**ファイル:** `app/(protected)/games/_components/GamesTableView.tsx`

**Props:**
```ts
interface Props {
  games: GameWithPitching[]
  onDeleteRequest: (id: string) => void
  confirmDeleteId: string | null
  deletingId: string | null
  onConfirmDelete: (id: string) => void
}
```

**テーブル列構成:**

| 列 | 内容 |
|----|------|
| 日付 | `MM/DD` 形式 |
| 相手 | 対戦相手名 |
| 勝敗 | 勝/負/分バッジ |
| スコア | `自チーム - 相手` |
| 打席 | 打席数 |
| 安打 | 安打数 |
| 打率 | `.xxx` 形式 |
| 打点 | 打点数 |
| 操作 | 打席入力 / 投球入力 / 編集 / 削除ボタン |

**スタイル:**
- テーブルヘッダー: `bg-lv2 text-sub2 text-xs`
- 行ホバー: `hover:bg-lv2`
- `overflow-x-auto` でスマホ対応
- 行クリックで試合詳細へ遷移（`Link` コンポーネント）

### S-2: `games/page.tsx` 改修

- `viewMode` state 追加: `'list' | 'table'`
- ビュー切り替えボタン追加（一覧 / 表）
- `viewMode === 'table'` 時に `<GamesTableView />` をレンダリング
- 削除確認ロジックは既存のものをそのまま流用

### S-3: デプロイスクリプト作成・実行

- `002_deploy/push-step11.sh` 作成
- `002_deploy/run-step11.bat` 作成
- PC 操作で自動デプロイ完了

---

## Definition of Done

- [x] 試合一覧に「一覧」「表」のビュー切り替えボタンが表示される
- [x] 「表」ビューで試合を横断的に比較できるテーブルが表示される
- [x] 「一覧」ビューは従来通り動作する
- [x] テーブル内から打席入力・編集・削除が実行できる
- [x] スマホで水平スクロールが機能する
- [x] Vercel 本番デプロイ完了

---

*実装完了: 2026-05-15 / commit `8986644`*
