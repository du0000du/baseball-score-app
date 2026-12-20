# 改修プロンプト第三弾（BI成績画面 + ナビ色修正 + UIUX追加改善）

> **対象**: Next.js 14 App Router / Supabase / Tailwind  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **DB変更**: なし（全改修フロントエンドのみ）  
> **デプロイ**: `DEPLOY.md` のテンプレートに従い `push-step3.sh` + `run-step3.bat` を作成してデプロイまで完了させてください。

---

## 優先度まとめ

| ID | 内容 | 優先度 |
|---|---|---|
| N-1 | ライトモード PC サイドバーの文字色が見えない修正 | 🔴 高 |
| G-1 | 試合詳細ページのアクションボタン UI 刷新 | 🔴 高 |
| A-1 | 成績タブに「分析」タブを追加（BIダッシュボード） | 🔴 高 |
| U-4 | 打率・OPS の閾値カラーリング | 🟡 中 |
| U-5 | 打席ログにシンプルな打席結果タイムライン表示 | 🟡 中 |
| U-6 | ダッシュボードの「直近の試合」カードに打席詳細リンクを追加 | 🟢 低 |

---

## バグ修正・見た目修正

━━━━━━━━━━━━━━━━
【N-1】🔴 優先度：高
ライトモード PC表示でサイドバーのナビ項目が見えない
対象ファイル: `app/(protected)/_components/Nav.tsx`
━━━━━━━━━━━━━━━━

**現象**
ライトモードでPC表示をした際に「ダッシュボード」「試合」「成績」「設定」などのサイドバー項目のテキストが背景色に溶け込んで見えにくい。スマホナビと比べて文字が暗すぎる。

**根本原因（コードレビュー済み）**
デスクトップサイドバーの背景は `bg-theme`（ブランドカラー）だが、`sidebarLinkClass` は以下になっている:
```ts
// 現在（問題あり）
const sidebarLinkClass = (href: string) =>
  isActive(href)
    ? 'bg-theme text-white'       // アクティブ: bg-theme と同色 → 区別不可
    : 'text-sub1 hover:bg-lv2 hover:text-main'  // 非アクティブ: 暗いテキスト on カラー背景 → 見えない
```

スマホナビはすでに正しく実装されており `text-white/70`（白系）を使っているため見やすい。

**修正内容**
デスクトップの `sidebarLinkClass` をスマホの `mobileLinkClass` と同じパターンに揃える:
```ts
// 修正後
const sidebarLinkClass = (href: string) =>
  isActive(href)
    ? 'bg-white/20 text-white dark:bg-theme/20 dark:text-theme'
    : 'text-white/70 hover:bg-white/10 hover:text-white dark:text-sub1 dark:hover:bg-lv2 dark:hover:text-main'
```

サイドバー下部のログアウトボタンも同様に確認し、必要に応じて `text-white/70 dark:text-sub1` に統一すること。

---

━━━━━━━━━━━━━━━━
【G-1】🔴 優先度：高
試合詳細ページのアクションボタン UI 刷新
対象ファイル: `app/(protected)/games/[id]/page.tsx`
━━━━━━━━━━━━━━━━

**現状の問題点（コードレビュー済み: 108〜128行目）**

1. **名称の誤り**: 「投手成績」ボタンのラベルが「投手成績」になっているが、入力画面への導線なので「投球入力」に統一すべき（「打席入力」に対応させる）
2. **アイコンの不一致**:
   - 打席入力: 現在 ⚾（ボール）→ 🏏（バット）に変更すべき
   - 投球入力: 現在 ⚡（雷）→ ⚾（ボール）に変更すべき
3. **デザイントークン違反**:
   - 打席入力ボタンに `bg-field-500 hover:bg-field-600` が使われているが、このトークンは `tailwind.config.ts` に定義されておらず未定義クラスのため実際には背景色が当たっていない（ボタンが透明になる）
   - 投球入力ボタンに `bg-blue-500 hover:bg-blue-600` というハードコードカラーが使われており、ダークモード対応不可
4. **UI の質感が低い**: ボタンが横並びの単純なテキストリンクで、視認性・タップしやすさ・デザインの質感に改善余地がある

**修正内容**

アクションボタンエリア（現在 `grid grid-cols-3 gap-2` の3列）を以下に刷新する:

```jsx
{/* アクションボタン */}
<div className="grid grid-cols-3 gap-3">
  {/* 打席入力 */}
  <Link
    href={`/games/${game.id}/at-bats`}
    className="flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl font-semibold text-sm bg-pos text-pos-t border border-pos/40 hover:opacity-90 transition-opacity shadow-sm"
  >
    <span className="text-2xl leading-none">🏏</span>
    <span>打席入力</span>
  </Link>

  {/* 投球入力（旧「投手成績」から名称変更） */}
  <Link
    href={`/games/${game.id}/pitching`}
    className="flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl font-semibold text-sm bg-theme text-white hover:opacity-90 transition-opacity shadow-sm"
  >
    <span className="text-2xl leading-none">⚾</span>
    <span>投球入力</span>
  </Link>

  {/* 編集 */}
  <Link
    href={`/games/${game.id}/edit`}
    className="flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl font-semibold text-sm bg-lv2 text-main border border-s2 hover:bg-s2 transition-colors shadow-sm"
  >
    <span className="text-2xl leading-none">✏️</span>
    <span>編集</span>
  </Link>
</div>
```

**変更のポイント**
- アイコンを上・ラベルを下の縦2段レイアウトでタップ領域を拡大
- 打席入力は `bg-pos text-pos-t`（緑系デザイントークン）で「安打・ポジティブ」を想起させる色に
- 投球入力は `bg-theme text-white`（ブランドカラー）で統一感を出す
- 編集ボタンは `bg-lv2 border-s2`（既存デザイントークン）で控えめに
- `bg-field-500`（未定義トークン）と `bg-blue-500`（ハードコード）を完全に排除

---

## 新機能

━━━━━━━━━━━━━━━━
【A-1】🔴 優先度：高
成績ページに「分析」タブを追加（BIダッシュボード形式）
対象ファイル: `app/(protected)/stats/page.tsx`
━━━━━━━━━━━━━━━━

**概要**
現在の成績ページに「分析」タブを新規追加し、打撃・投手成績をBIダッシュボード形式で可視化する。
ライブラリは既存の `recharts` を使用。DB変更不要。

**タブ定義の変更**
```ts
// TAB_LIST に追加
{ key: 'analytics', label: '分析' }

// Tabユニオン型に追加
type Tab = 'season' | 'per-game' | 'log' | 'pitching' | 'direction' | 'analytics'

// sessionStorage の有効タブリストにも追加
const validTabs: Tab[] = ['season', 'per-game', 'log', 'pitching', 'direction', 'analytics']
```

**「分析」タブに表示するコンテンツ（recharts を使用）**

### 1. 安打種別ドーナツチャート（打撃データがあるとき表示）
- 単打 / 二塁打 / 三塁打 / 本塁打 の割合を PieChart（`innerRadius` あり＝ドーナツ型）で表示
- 色: 単打=`var(--theme)`, 二塁打=`#60a5fa`, 三塁打=`#f97316`, 本塁打=`var(--pos_text)`
- 中央に「{hits}安打」を大きく表示（SVG の `text` 要素か、絶対配置で重ねる）
- ツールチップ: 種別名＋件数＋割合

### 2. 試合別 RBI / HR バーチャート
- X軸: 試合日（M/D形式）、古い順
- Y軸: 件数（整数）
- 2本の棒: RBI（青系 `var(--theme)`）と HR（橙系 `#f97316`）を並べて表示（BarChart の `layout="horizontal"` + `Bar` × 2）
- 高さ: 160px
- データがない試合（0件）も表示する
- データが3試合未満のときはグラフ非表示

### 3. 勝敗別打率比較カード
- 勝ち試合の打率 vs 負け試合の打率を並べて表示
- 計算: `games` を result でグループ化し、それぞれの at_bats から calcBattingStats を呼ぶ
- 表示: 2列カード（勝: `text-pos-t` / 負: `text-neg-t`）
- 勝ちまたは負けが0試合の場合は「データなし」と表示

### 4. OPS パフォーマンスゲージ
- 現シーズンの OPS をビジュアルゲージ（横バー）で表示
- 範囲 0.000〜1.200、以下のゾーンで色分け:
  - 〜.599: `bg-neg`（低調）
  - .600〜.699: `var(--neu_bg)`（平均以下）
  - .700〜.799: `var(--theme)/30`（平均）
  - .800〜.899: `var(--pos_bg)`（高水準）
  - .900〜: `bg-pos`（エリート）
- 現在値をバー上に縦線マーカーで示す
- 現在値と「.800 が高水準目安」のラベルを表示

### 5. 投手成績（pitchingStats がある場合のみ表示）
- ERA トレンド折れ線グラフ（横軸: 登板日順の累積ERA）
- 高さ 140px
- 3登板未満はグラフ非表示（「登板数が増えると表示されます」メッセージ）

**レイアウト**
- モバイル: 縦1列
- デスクトップ: `lg:grid lg:grid-cols-2 lg:gap-6` で2列に並べる
- 各セクションは `bg-lv1 rounded-xl shadow-sm border border-s2 p-5` のカードスタイル（既存の `card` クラス変数を使用）

---

## UI改善（優先度：中）

━━━━━━━━━━━━━━━━
【U-4】🟡 優先度：中
打率・OPS に閾値カラーリングを追加
対象ファイル: `app/(protected)/stats/page.tsx`, `app/(protected)/dashboard/page.tsx`
━━━━━━━━━━━━━━━━

**実装内容**
打率・OPS の数値表示に閾値ベースの色を適用する（シーズン累計タブ・ダッシュボードの両方）。

打率の閾値:
- 〜.249: `text-neg-t`（低調）
- .250〜.299: `text-neu-t`（平均）
- .300〜: `text-pos-t`（好調）
- `null`（打席なし）: `text-accent`（現行維持）

OPS の閾値:
- 〜.699: `text-neg-t`
- .700〜.799: `text-neu-t`
- .800〜: `text-pos-t`

ヘルパー関数を用意して両ページで共通利用する:
```ts
function avgColor(avg: number | null): string {
  if (avg === null) return 'text-accent'
  if (avg >= 0.300) return 'text-pos-t'
  if (avg >= 0.250) return 'text-neu-t'
  return 'text-neg-t'
}
```

---

━━━━━━━━━━━━━━━━
【U-5】🟡 優先度：中
打席ログタブにシンプルなゲーム内タイムライン表示を追加
対象ファイル: `app/(protected)/stats/page.tsx`
━━━━━━━━━━━━━━━━

**現状**
打席ログタブは打席一覧をテーブル形式で表示しているが、どの試合のどの打席かの「流れ」が視覚的にわかりにくい。

**実装内容**
試合ごとにグループ化したセクション表示に変更する:
- 試合の見出し（日付・対戦相手・勝敗バッジ）→ その試合の打席を横並びバッジで表示
- 打席バッジ: 結果に応じて `bg-pos/neg/neu` で色分け（安打=pos、三振=neg、その他=neu）
- 打席順: 打順番号を小さく表示
- 試合は降順（最新が上）

---

## UI改善（優先度：低）

━━━━━━━━━━━━━━━━
【U-6】🟢 優先度：低
ダッシュボードの「直近の試合」カードに打席詳細アクセスを追加
対象ファイル: `app/(protected)/dashboard/page.tsx`
━━━━━━━━━━━━━━━━

**実装内容**
「直近の試合」リスト内の各試合行に「試合詳細」リンク（`/games/{id}`）を追加する。
現在は「打席入力」リンクしかないため、記録済みの試合詳細を直接参照できない。

---

## デプロイ手順

**N-1 と A-1 をまず1回のコミットでデプロイ（優先度高のため）:**
コミットメッセージ: `feat: sidebar light-mode colors (N-1), analytics tab BI dashboard (A-1)`

**U-4〜U-6 は別コミットで:**
コミットメッセージ: `feat: avg color coding (U-4), at-bat timeline log (U-5), dashboard game links (U-6)`

各デプロイに必ず以下を含める:
- `app/(protected)/layout.tsx`
- `app/globals.css`
- `tailwind.config.ts`
