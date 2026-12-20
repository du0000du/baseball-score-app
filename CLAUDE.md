# CLAUDE.md — 草野球記録アプリ

このリポジトリが**唯一の正本**です。PC の手元フォルダやローカルのデプロイスクリプト（`.bat` / `push-*.sh`）は使いません。
スマホの Claude・PC の Claude のどちらから作業しても、以下のルールで動いてください。

## プロジェクト概要

- **本番 URL**: https://baseball-score-app-seven.vercel.app
- **リポジトリ**: https://github.com/du0000du/baseball-score-app
- **スタック**: Next.js 15 App Router (React 19) / Supabase（PostgreSQL + Google OAuth）/ Tailwind CSS / recharts / Vercel
- **Supabase プロジェクト**: `baseball-score`（同じ DB に別アプリ「てくてくlog」の `tekuteku_*` テーブル・関数が同居している。**絶対に触らない**）

## 改修の流れ（必ずこの順で行う）

1. `main` の最新から作業ブランチを切る（`feat/…` `fix/…` `chore/…`）
2. 変更したら手元で `npx tsc --noEmit` / `npx next lint` / `npx next build` を通す
3. ブランチを push し、プルリクエストを作る（本文はテンプレートに沿って書く）
4. GitHub Actions（CI）が通ること、Vercel のプレビュー URL が発行されることを確認する
5. プレビューをスマホ幅（375px）で開いて確認し、URL とスクリーンショットをユーザーに渡す
6. **ユーザーがチャットで「OK」と言うまで `main` にマージしない**（本番反映は毎回承認制）
7. マージ後、本番デプロイが READY になったことを確認し、`docs/CHANGELOG.md` に1行追記する
8. 本番で問題が出たら、Vercel で直前のデプロイへロールバックする

詳細は [`DEPLOY.md`](DEPLOY.md)。

## 修正ログ（本番反映のたびに3か所へ残す）

1. **プルリクエスト本文**: 依頼内容（ユーザーの指示文）・変更点・確認したプレビュー URL とスクリーンショット・承認日時
2. **`docs/CHANGELOG.md`**: `| 日付 | 内容 | PR | コミット |` を1行追記（新しい順）
3. **マージのコミットメッセージ**: PR 番号と「承認: チャットで OK（日時）」

## DB 変更

- 変更は `supabase/migrations/NNN_説明.sql`（連番）で残し、同じファイルに元に戻す SQL をコメントで書く
- 適用前に SQL をユーザーに提示して承認をもらう。適用後は Supabase の診断（advisors）を再実行して確認する
- RLS は必ず有効のまま。ポリシーでは `auth.uid()` ではなく `(select auth.uid())` を使う

## 鉄則

- **ハードコードカラー禁止**: `bg-blue-500` 等は使わず、デザイントークン（`bg-theme`, `text-pos-t` 等）のみ使う（`docs/handbook/CLAUDE_HANDBOOK.md` Section 5）
- **スマホ横幅チェック**: UI 変更・テーマ追加時は 375px 幅で横幅オーバーがないか確認する。特に: チーム戦績グリッド / シーズン打撃成績 7列グリッド / 直近N試合 flex 行 / 安打内訳行。はみ出す場合は `text-xs` / `text-[10px]`・`gap-1` / `shrink-0` で対応
- **秘密情報を置かない**: service role key 等はリポジトリにもチャットにも書かない。環境変数は Vercel に保管済み
- **関係ないファイルを変えない**: 1つの PR は1つの目的に絞る。差分に想定外のファイルが入っていたら止めてユーザーに確認する

## 資料

- `docs/handbook/CLAUDE_HANDBOOK.md` — 実装パターン・デザイントークン・stats 関数・エラー対処集（※ Section 7「デプロイ手順」と Section 8「PC・Chrome 自動操作」は旧方式。現在は上の「改修の流れ」に従う）
- `docs/roadmap/` — 過去の改修仕様（ROADMAP_PROMPTS_*.md）と進捗メモ
- `docs/CHANGELOG.md` — 本番反映の記録
- 改修方針設計（2026-12 脆弱性解消・パフォーマンス改善）: https://claude.ai/artifact/V1ywadDJy2vhJHFvYQCTgv
