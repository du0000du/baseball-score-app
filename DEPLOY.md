# デプロイ手順書

草野球記録アプリ（`baseball-score-app`）の改修・デプロイ手順です。**PC は不要**で、スマホの Claude からでも同じ手順で本番まで反映できます。

## 全体像

```
作業ブランチ（feat/… など）
  ↓ push → プルリクエスト作成
GitHub Actions（型チェック・lint・ビルド）  ＋  Vercel プレビュー URL を自動発行
  ↓ プレビューで確認 → ユーザーがチャットで「OK」
main へマージ
  ↓ 自動
Vercel 本番デプロイ → https://baseball-score-app-seven.vercel.app
```

## 手順

### 1. ブランチを切る

```bash
git fetch origin main
git switch -c feat/xxxx origin/main
```

### 2. 変更して手元で確認する

```bash
npm ci
npx tsc --noEmit
npx next lint
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy npx next build
```

### 3. push してプルリクエストを作る

```bash
git push -u origin feat/xxxx
gh pr create --fill   # 本文は .github/pull_request_template.md に沿って埋める
```

### 4. CI とプレビューを確認する

- GitHub Actions の `CI` が緑になること
- Vercel がプルリクエストにプレビュー URL をコメントすること
- プレビューを 375px 幅で開き、変更箇所を確認。URL とスクリーンショットをユーザーに渡す
- プレビューは**本番と同じ DB** を使う。テストで入れたデータは確認後に削除する

### 5. 承認を受けてマージする

- ユーザーがチャットで「OK」と言ったらマージする（言われるまではマージしない）
- マージのコミットメッセージに PR 番号と「承認: チャットで OK（日時）」を書く

```bash
gh pr merge <番号> --squash --subject "<タイトル> (#<番号>)" --body "承認: チャットで OK（YYYY-MM-DD HH:MM JST）"
```

### 6. 本番を確認して記録する

- Vercel の本番デプロイが READY になったことを確認
- `docs/CHANGELOG.md` に1行追記（次の PR に含めてよい）

## ロールバック

本番で問題が出たら、Vercel で直前の正常なデプロイに戻す（Vercel ダッシュボードの Deployments → 対象 → "Promote to Production"、または Claude の Vercel 連携から実行）。そのあと原因を修正する PR を作る。

## DB 変更（マイグレーション）

1. `supabase/migrations/NNN_説明.sql` を作る（戻す SQL をコメントで同梱）
2. プルリクエストに含め、SQL をユーザーに提示して承認をもらう
3. 承認後に Supabase に適用し、advisors（security / performance）を再実行して確認
4. 本番の画面で表示・登録を確認

## 環境変数

| 変数 | 置き場所 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel（Production / Preview）。CI はダミー値でビルドする |

## 旧方式について

以前は PC の手元フォルダから `002_deploy/run-*.bat` で一時フォルダにコピーして push していましたが、手元が古いと本番が巻き戻る事故（2026-12-20, `ef330e7`）が起きたため廃止しました。
