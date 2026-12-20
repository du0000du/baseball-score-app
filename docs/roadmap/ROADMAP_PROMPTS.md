# 改修ロードマップ プロンプト集

草野球記録アプリの3段階改修計画。  
各ステップのプロンプトをそのまま新しい会話に貼り付けて改修を開始できる。

---

## 前提知識（全ステップ共通）

- **リポジトリ**: `https://github.com/du0000du/baseball-score-app`
- **本番URL**: `https://baseball-score-app-seven.vercel.app`
- **ローカル作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`
- **デプロイ手順**: ローカルでファイル編集 → `push-*.sh` + `run-*.bat` を実行 → GitHubへpush → Vercel自動デプロイ（詳細は `DEPLOY.md` 参照）
- **技術スタック**: Next.js 14 App Router、Supabase、Tailwind CSS（`darkMode: 'class'`）
- **デザイントークン**: `bg-lv1/lv2`, `text-main/sub1/sub2/accent/theme`, `bg-pos/neg/neu`, `text-pos-t/neg-t/neu-t`（`globals.css` + `tailwind.config.ts` 定義）
- **ハードコードカラー禁止**: `bg-gray-*`, `dark:bg-night-*` など未定義カラーは使わない（ダークモード崩れの過去バグ原因）

---

---

## STEP 1 — 高インパクト改修

> **狙い**: 最もよく使う機能「打席入力」の操作ストレスを減らし、ダッシュボードで「今の調子」が一目でわかるようにする。

---

### 改修プロンプト（Step 1）

```
草野球記録アプリ（Next.js 14 / Supabase / Tailwind）に以下3つの改修を実装してください。
ローカル作業ディレクトリは C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\ です。
デプロイ手順は DEPLOY.md を参照してください。

━━━━━━━━━━━━━━━━
【改修 1-A】打席入力の連続入力フロー改善
対象ファイル: app/(protected)/games/[id]/at-bats/page.tsx
━━━━━━━━━━━━━━━━

現状の課題:
- 打順が毎回デフォルト（1番）にリセットされるため、自分が常に3番なら毎回選び直しが必要
- 打席を保存した後、フォームがリセットされてまた一から入力しなければならない

実装内容:
1. 「打順の記憶」: 打席を保存したとき、その打順番号を localStorage に `baseball_preferred_order` キーで保存する。次回ページを開いた際・フォームリセット時にこの値をデフォルトとして使う。
2. 「保存後の連続入力UI」: 打席を保存したとき、現在の「フォームリセット（全クリア）」動作の代わりに、打順は直前と同じ値を維持したまま結果・方向だけをリセットする。フォームのすぐ上に「✓ 保存しました。続けて次の打席を入力できます」という薄いバナーを 3 秒表示する。
3. 「キャンセルボタンでクリア」: 既存の「キャンセル」ボタンを押したときだけ打順もすべてリセットする（完全クリア）。

━━━━━━━━━━━━━━━━
【改修 1-B】ダッシュボードに「直近5試合の成績サマリー」を追加
対象ファイル: app/(protected)/dashboard/page.tsx
━━━━━━━━━━━━━━━━

現状の課題:
- ダッシュボードはシーズン全体累計の成績しか表示されない
- 「最近調子いいのか悪いのか」がわからない

実装内容:
既存の「打撃成績カード」の下（「直近の試合」の上）に新しいカードを追加する。

カード仕様:
- タイトル: 「直近5試合」
- 直近5試合（`recentGames`）の打席記録を集計し以下を表示:
  - 打率（`fmtAvg`）、安打/打数、本塁打、打点、盗塁
- シーズン全体の打率と直近5試合の打率を比較し、差分を表示する
  - 例: 直近打率 .450（シーズン全体 .407 より +.043 ↑）
  - 上昇なら `text-pos-t`、下降なら `text-neg-t`、ほぼ同じ（±.010 以内）なら `text-sub2`
- 試合がまだ5試合未満の場合は「直近{n}試合」と表記し、打席記録が0の場合はカード非表示

スタイル: 既存の `card`, `sectionTitle`, `bigStat`, `subLabel` CSS変数クラスを再利用する。

━━━━━━━━━━━━━━━━
【改修 1-C】成績ページに「試合別打率推移グラフ」を追加
対象ファイル: app/(protected)/stats/page.tsx
━━━━━━━━━━━━━━━━

現状の課題:
- 試合別タブに打撃成績テーブルはあるが、推移がテキストのみで視覚的な変化がわからない

実装内容:
`tab === 'per-game'` セクションの既存テーブルの「上」に折れ線グラフを追加する。

グラフ仕様:
- ライブラリ: recharts（既に package.json に含まれている）
- X軸: 試合日（`M/D` 形式）、古い順に左から右
- Y軸: 打率（0 〜 1.000）、目盛りは `.000 / .200 / .400 / .600 / .800 / 1.000`
- ライン: 「累積打率」と「当該試合単独打率」の2本を描画
  - 累積打率: シーズン開始からその試合まで積み上げた打率（青系 `var(--theme)`）
  - 単試合打率: その試合だけの打数/安打（グレー系 `var(--sub_text_lv2)`、破線）
- ツールチップ: ホバーで「累積 .407 / 単試合 .333（3打数1安打）」と表示
- 高さ: 200px
- 試合数が3未満の場合はグラフ非表示（「試合数が増えると推移グラフが表示されます」メッセージのみ）
- ダークモード対応: 軸ラベル・グリッド線は `var(--sub_text_lv2)` を使う

実装後は push-*.sh と run-*.bat を作成してデプロイまで完了させてください。
コミットメッセージ: "feat: step1 — at-bat UX, recent-5 stats, batting average chart"
```

---

---

## STEP 2 — 中インパクト改修

> **狙い**: データの探しやすさと「気づき」の密度を上げる。数字に意味を持たせ、入力の流れをより自然にする。

---

### 改修プロンプト（Step 2）

```
草野球記録アプリ（Next.js 14 / Supabase / Tailwind）に以下4つの改修を実装してください。
ローカル作業ディレクトリは C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\ です。
デプロイ手順は DEPLOY.md を参照してください。

━━━━━━━━━━━━━━━━
【改修 2-A】試合一覧の検索・絞り込み
対象ファイル: app/(protected)/games/page.tsx
━━━━━━━━━━━━━━━━

実装内容:
- 「試合一覧」タイトルの下、試合リストの上に検索バーを追加する
  - テキスト入力: 対戦相手名でフロントエンドフィルタリング（大文字/小文字・全角半角を区別しない）
  - 結果フィルター: 「すべて」「勝」「負」「分」のトグルボタン
  - 球場フィルター: 試合データから球場名を動的に取得し、セレクトボックスで絞り込み
- フィルター適用中は「○件表示中（全▲件）」を検索バーの右に小さく表示
- 絞り込み結果が0件の場合は「条件に一致する試合がありません」を表示
- スタイルは既存のデザイントークン（`bg-lv1`, `border-s2`, `text-main` 等）を使用

━━━━━━━━━━━━━━━━
【改修 2-B】試合登録後の打席入力への誘導
対象ファイル: app/(protected)/games/new/page.tsx
━━━━━━━━━━━━━━━━

現状の課題:
- 試合を登録すると `/games` に遷移する。「次は打席を入力したい」という自然な流れが切れる

実装内容:
試合登録が成功したとき（`supabase.from('games').insert` の直後）、`router.push('/games')` の代わりに `/games/{新しいgame_id}/at-bats` へ遷移する。
→ これにより「試合を登録したらそのまま打席入力画面に入る」自然な流れになる。

Supabaseの `.insert()` はデフォルトで挿入データを返さないため、`.insert({...}).select().single()` に変更して `id` を取得すること。

━━━━━━━━━━━━━━━━
【改修 2-C】打球方向チャートの安打/アウト色分け
対象ファイル: app/(protected)/_components/DirectionChart.tsx
━━━━━━━━━━━━━━━━

現状の課題:
- 打球方向チャートはすべての打球をヒートマップで表示しているが、安打になった方向とアウトになった方向が区別できない

実装内容:
1. チャート上部に「全打球 / 安打のみ / アウトのみ」の3択トグルを追加する
   - 安打: `result_type` が `hit`, `double`, `triple`, `hr` の打席
   - アウト: `strikeout`, `groundout`, `flyout`, `infield_flyout`, `infield_flyout` の打席
   - 全打球: 既存の動作（変更なし）
2. 安打モードのときは各セグメントに `fill` を緑系（`var(--pos_bg)` / `var(--pos_text)`）で表示
3. アウトモードのときは各セグメントに `fill` を赤系（`var(--neg_bg)` / `var(--neg_text)`）で表示
4. トグルのスタイルは既存のタブUIと揃える（`bg-lv2 border-s2` → 選択時 `bg-theme text-white`）

━━━━━━━━━━━━━━━━
【改修 2-D】セイバーメトリクス指標へのツールチップ説明追加
対象ファイル: app/(protected)/stats/page.tsx
━━━━━━━━━━━━━━━━

現状の課題:
- `RC27`, `IsoD`, `IsoP` などの指標が表示されているが、説明がなく初心者にはわからない

実装内容:
1. `ℹ` アイコン（SVGか Unicode「ⓘ」）をラベルの横に配置する
2. ホバー（PCの場合）またはタップ（スマホの場合）で説明ツールチップが表示される
   - RC27: 「得点創出能力。その打者が9人打線に並んだと仮定した場合の1試合あたり得点数。高いほど攻撃に貢献している。」
   - IsoD: 「出塁率 − 打率。四球や死球を引き出す選球眼の指標。高いほど四球が多い。」
   - IsoP: 「長打率 − 打率。長打力の純粋な指標。高いほど長打が多い。」
   - OPS: 「出塁率 + 長打率。打撃の総合力を示す最も一般的な指標。.800以上は高水準。」
3. ツールチップの実装: Tailwind の `group/tooltip` パターンか、React `useState` による表示切り替えで実装する
4. ツールチップのスタイル: `bg-lv1 border border-s2 text-sub1 text-xs rounded-lg shadow-lg p-2.5 w-64`

実装後は push-*.sh と run-*.bat を作成してデプロイまで完了させてください。
コミットメッセージ: "feat: step2 — game search/filter, post-register flow, direction chart modes, stat tooltips"
```

---

---

## STEP 3 — 大型機能追加

> **狙い**: チーム全体での利用・記録のAI支援・外部シェアという3軸で、個人記録ツールからチームプラットフォームへ進化させる。

---

### 改修プロンプト（Step 3）

```
草野球記録アプリ（Next.js 14 / Supabase / Tailwind）に以下3つの大型機能を実装してください。
ローカル作業ディレクトリは C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\ です。
デプロイ手順は DEPLOY.md を参照してください。

━━━━━━━━━━━━━━━━
【機能 3-A】チームメンバー管理
━━━━━━━━━━━━━━━━

概要:
現在は「自分一人」の成績しか記録できない。チームの全メンバーの打席・投球を一括管理できるようにする。

DB変更（Supabase migration 006_team_members.sql）:
```sql
-- チームメンバーテーブル
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,   -- オーナー（チームを管理するユーザー）
  name TEXT NOT NULL,
  position TEXT,
  batting_order_default INTEGER CHECK (batting_order_default BETWEEN 1 AND 12),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner only" ON team_members USING (auth.uid() = user_id);

-- at_bats と pitching_stats に member_id 列を追加（NULL許容・後付け）
ALTER TABLE at_bats ADD COLUMN member_id UUID REFERENCES team_members(id);
ALTER TABLE pitching_stats ADD COLUMN member_id UUID REFERENCES team_members(id);
```

フロントエンド実装:
1. **メンバー管理ページ** (`app/(protected)/settings/members/page.tsx` を新規作成)
   - メンバーの追加・編集・削除（論理削除: `is_active = false`）
   - 各メンバー: 名前・ポジション・デフォルト打順を設定
   - 設定ページ（`/settings`）のナビゲーションにタブ「メンバー」を追加

2. **打席入力フォームの拡張** (`app/(protected)/games/[id]/at-bats/page.tsx`)
   - フォーム上部に「記録するメンバー」セレクタを追加（デフォルト: 「自分」= member_id null）
   - メンバーを選ぶとそのメンバーのデフォルト打順が自動セットされる
   - 記録済み打席リストに「誰の打席か」を薄く表示

3. **成績ページのメンバー切り替え** (`app/(protected)/stats/page.tsx`)
   - シーズン選択の横に「メンバー」セレクタを追加（「全員」「自分」「メンバーA」...）
   - 選択したメンバーでフィルタリングして成績を表示

4. **ダッシュボードのメンバー別成績** (`app/(protected)/dashboard/page.tsx`)
   - 現在の「打撃成績」カードをメンバー別の成績サマリーリストに拡張（折りたたみ可能）

━━━━━━━━━━━━━━━━
【機能 3-B】NLP打席入力（自然言語で打席を記録）
━━━━━━━━━━━━━━━━

概要:
「3番 ショートゴロ」「5番 レフト二塁打 打点2 得点」のようなテキスト入力で打席を自動入力するモードを追加する。
types.ts に `input_method: 'manual' | 'nlp'` がすでに定義されている。

実装方針:
Anthropic API（Claude）を Supabase Edge Function 経由で呼び出し、サーバーサイドで自然言語をパースする。

1. **Supabase Edge Function** (`supabase/functions/parse-at-bat/index.ts`)
   - リクエスト: `{ text: string }`
   - プロンプト: 打席の自然言語テキストを以下のJSONに変換するよう指示する:
     ```json
     {
       "batting_order": 3,
       "result_type": "groundout",
       "direction": "shortstop",
       "is_rbi": false,
       "rbi_count": 0,
       "is_run": false,
       "is_stolen_base": false,
       "stolen_base_count": 0
     }
     ```
   - `result_type` の有効値: `hit / double / triple / hr / strikeout / groundout / flyout / infield_flyout / walk / hbp / sac_bunt / sac_fly / error / fc`
   - `direction` の有効値（外野）: `left / left_center / center / right_center / right`
   - `direction` の有効値（内野）: `pitcher / catcher / first_base / second_base / third_base / shortstop`
   - パースできない場合は `{ error: "解析できませんでした" }` を返す

2. **フロントエンド** (`app/(protected)/games/[id]/at-bats/page.tsx`)
   - フォーム上部に「✍ テキストで入力」トグルを追加
   - テキストモードに切り替えると単一の `<textarea>` が表示される
     - プレースホルダー: 「例: 3番 ショートゴロ」「5番 レフト二塁打 打点2 得点」
   - 「解析する」ボタンを押すとEdge Functionを呼び出し、返却されたJSONでフォームの各フィールドを自動入力する
   - 自動入力後は手動フォームモードに切り替わり、内容を確認・修正してから保存できる
   - `input_method: 'nlp'` をDBに保存する

3. **環境変数**: `ANTHROPIC_API_KEY` を Supabase の Edge Function シークレットに設定（設定方法を README に記載）

━━━━━━━━━━━━━━━━
【機能 3-C】成績シェアカード生成
━━━━━━━━━━━━━━━━

概要:
「今シーズンの成績」を画像カードとして生成し、SNSやLINEで共有できるようにする。

実装方針:
`html2canvas`（または `@vercel/og`）を使い、ブラウザ上でカードをCanvasに変換してPNG保存/シェアする。

1. **シェアカードコンポーネント** (`app/(protected)/stats/_components/ShareCard.tsx`)
   - カードのサイズ: 1200×630px（OGP画像標準サイズ）
   - デザイン:
     - 背景: `var(--theme)` グラデーション
     - 上部: チーム名・名前・シーズン年度
     - 中央大: 打率（`.407` 等、大きく表示）
     - 中央下: 試合数 / 打点 / 本塁打 / OPS を横並び
     - 右下: アプリロゴ「⚾ 草野球記録」
   - ダーク/ライトモードによらず常にダークテーマのカードを生成する

2. **成績ページへの追加** (`app/(protected)/stats/page.tsx`)
   - シーズン累計タブの右上に「📤 シェア」ボタンを追加
   - ボタンを押すとカードのプレビューモーダルを表示
   - モーダル内に「画像を保存」（PNG download）と「コピー」（Web Share API対応端末ではネイティブシェア）ボタン

3. **ライブラリ追加**: `html2canvas` を `package.json` に追加 (`npm install html2canvas`)

実装後は push-*.sh と run-*.bat を作成してデプロイまで完了させてください。
コミットメッセージ: "feat: step3 — team members, NLP at-bat input, stats share card"
```

---

## 実行メモ

| ステップ | 推定工数 | 依存関係 |
|---|---|---|
| Step 1 | 小〜中（UIのみ、DB変更なし） | なし |
| Step 2 | 中（UIのみ、DB変更なし） | Step 1 完了後推奨 |
| Step 3-A | 大（DBマイグレーションあり） | Step 1・2 完了後 |
| Step 3-B | 大（Edge Function + 外部API） | Step 3-A 後推奨 |
| Step 3-C | 中（UIのみ、外部ライブラリあり） | Step 1 完了後でも可 |
