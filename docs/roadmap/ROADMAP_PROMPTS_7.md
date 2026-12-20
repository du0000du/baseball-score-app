# 改修プロンプト第七弾 — UI/UX 品質向上・テーマ拡張

> **対象**: Next.js 14 App Router / Tailwind CSS / CSS カスタムプロパティ（デザイントークン）  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **参照必須**: `001_docs/CLAUDE_HANDBOOK.md`（ファイルマップ・デザイントークン・デプロイ手順）  
> **デプロイ**: `002_deploy/` に `push-step7*.sh` + `run-step7*.bat` を作成し、PC 自動操作で実行まで完結させる。

---

## 概要

第七弾では以下の 3 カテゴリに取り組む。

1. **🔴 高優先度バグ修正・UI 統一 (H7-1〜6)**: ユーザー指摘のバグ・見切れ・表記ゆれを解消する。  
2. **🟡 中優先度 UX 改善 (M7-1〜5)**: 入力・閲覧体験をさらに磨く小〜中規模の機能改善。  
3. **🟢 低優先度 機能拡張 (L7-1〜5)**: 将来の分析・運用を豊かにする新機能。

---

## タスク一覧

| ID | 内容 | 優先度 | ステータス | ファイル |
|---|---|---|---|---|
| H7-1 | ABEMAテーマ ダッシュボード OPS 見切れ修正 | 🔴 高 | ✅ 完了（`bd85bbd`） | `app/(protected)/dashboard/page.tsx` |
| H7-2 | 成績 打球方向タブ スクロールバグ修正 | 🔴 高 | ✅ 完了（`bd85bbd`） | `app/(protected)/_components/DirectionChart.tsx` |
| H7-3 | 分析 防御率グラフ「推移」化（累積実線＋単試合破線の二重グラフ） | 🔴 高 | ✅ 完了（`bd85bbd`） | `app/(protected)/stats/page.tsx` |
| H7-4 | 設定ページ 全文日本語化 | 🔴 高 | ✅ 完了（`bd85bbd`） | `app/(protected)/settings/page.tsx` |
| H7-5 | テーマ名「ABEMA」→「ABM」に短縮 | 🔴 高 | ✅ 完了（`bd85bbd`） | `app/(protected)/settings/page.tsx` |
| H7-6 | NTDテーマ新規追加（任天堂デザインシステム準拠） | 🔴 高 | ✅ 完了（`bd85bbd`） | `app/globals.css` / `tailwind.config.ts` / `ThemeProvider.tsx` / `settings/page.tsx` |
| H7-7 | NTDテーマ カラー再設計（任天堂ストア実測値に基づく視認性改善） | 🔴 高 | ✅ 完了（`e908b0c`） | `app/globals.css` |
| H7-8 | HNFテーマ新規追加（日本ハムファイターズ公式サイト実測値） | 🔴 高 | ✅ 完了（`7ff9ca5`） | `app/globals.css` / `ThemeProvider.tsx` / `settings/page.tsx` |
| H7-9 | HTGテーマ新規追加（阪神タイガース公式サイト実測値） | 🔴 高 | ✅ 完了（`7ff9ca5`） | `app/globals.css` / `ThemeProvider.tsx` / `settings/page.tsx` |
| H7-10 | TYSテーマ新規追加（東京ヤクルトスワローズ公式サイト実測値） | 🔴 高 | ✅ 完了（`7ff9ca5`） | `app/globals.css` / `ThemeProvider.tsx` / `settings/page.tsx` |
| H7-11 | TRGテーマ新規追加（東北楽天ゴールデンイーグルス公式サイト実測値） | 🔴 高 | ✅ 完了（`7ff9ca5`） | `app/globals.css` / `ThemeProvider.tsx` / `settings/page.tsx` |
| H7-12 | NTDテーマ スコア文字色修正（白文字→`text-main`） | 🔴 高 | ✅ 完了 | `app/(protected)/dashboard/page.tsx` |
| H7-13 | HTGテーマ 再設計（黒ベース×黄アクセント、公式HP再実測） | 🔴 高 | ✅ 完了 | `app/globals.css` |
| M7-1 | ダッシュボードにシーズンセレクター追加 | 🟡 中 | ✅ 完了（`4ef9665`） | `app/(protected)/dashboard/page.tsx` / `DashboardSeasonSelector.tsx` |
| M7-2 | 試合ログタブに対戦相手検索フィルター追加 | 🟡 中 | ✅ 完了（`4ef9665`） | `app/(protected)/stats/page.tsx` |
| M7-3 | 統計タブ スクロール位置をタブ切り替え後もリセットしない | 🟡 中 | ✅ 完了（`4ef9665`） | `app/(protected)/stats/page.tsx` |
| M7-4 | 打席入力画面のキーボード最適化（inputMode/enterkeyhint） | 🟡 中 | ✅ 完了（`4ef9665`） | `games/new/page.tsx` / `games/[id]/pitching/page.tsx` |
| M7-5 | `<title>` / `<meta name="description">` をページ・タブ別に最適化 | 🟡 中 | ✅ 完了（`4ef9665`） | `app/layout.tsx` / `dashboard/page.tsx` / `stats/page.tsx` |
| L7-1 | 対戦相手チーム別成績の集計表示（分析タブに追加） | 🟢 低 | ✅ 完了（`cd46756`） | `app/(protected)/stats/page.tsx` |
| L7-2 | 試合にひとことメモ機能追加 | 🟢 低 | ✅ 完了（`cd46756`） | `app/(protected)/games/[id]/page.tsx` / DB |
| L7-3 | 目標打率の設定と達成率メーターをダッシュボードに表示 | 🟢 低 | ✅ 完了（`cd46756`） | `app/(protected)/dashboard/page.tsx` / `settings/page.tsx` |
| L7-4 | 通算成績のマイルストーンバッジ通知（1000打席・通算打率.300超等） | 🟢 低 | ✅ 完了（`cd46756`） | `app/(protected)/dashboard/page.tsx` |
| L7-5 | シーズン成績の年次推移サマリーカード（全シーズン比較の要約） | 🟢 低 | ✅ 完了（`cd46756`） | `app/(protected)/stats/page.tsx` |

---

## H7-1: ABEMAテーマ ダッシュボード OPS 見切れ修正

**対象ファイル**: `app/(protected)/dashboard/page.tsx`

### 問題

ABEMAテーマでは `font-family` がゴシック体（`"Noto Sans JP"` 系）に変更されるため字幅が広くなる。  
「シーズン打撃成績」の4列グリッド（打率 / 出塁率 / 長打率 / OPS）で、  
**OPS の値（例: `.850`）の末尾が見切れる** 問題が発生している。  
他テーマでは `text-2xl` + `truncate` で収まるが、ABEMA テーマでは幅が足りない。

### 起票理由

ダッシュボードのファーストビューで最も目に入るKPI部分が正しく表示されないのは  
ユーザー体験として致命的。スマホで記録確認するシーンが多いため最優先で修正が必要。

### 実装方針

- `bigStat` クラス（`text-2xl font-bold text-accent truncate`）に加え、  
  OPS 専用で `text-xl` に落とすか、ABEMAテーマ時のみ適用できる小さいクラスを使う。
- 最もシンプルな対処は `text-2xl` → `text-xl` + `tabular-nums` をOPS列のみに適用。
- ABEMAテーマ判定は `useContext(ThemeContext)` で `theme === 'abema'` で可能。

### 変更箇所（dashboard/page.tsx L175 付近）

```tsx
// 変更前
<div className="text-center min-w-0">
  <div className={`text-2xl font-bold truncate ${opsColor(stats.ops)}`}>
    {fmtDec(stats.ops, 3).replace(/^0/, '')}
  </div>
  <div className={subLabel}>OPS</div>
</div>

// 変更後（theme を useContext で取得済みの前提）
<div className="text-center min-w-0">
  <div className={`${theme === 'abema' || theme === 'ntd' ? 'text-xl' : 'text-2xl'} font-bold tabular-nums truncate ${opsColor(stats.ops)}`}>
    {fmtDec(stats.ops, 3).replace(/^0/, '')}
  </div>
  <div className={subLabel}>OPS</div>
</div>
```

**注意**: `useContext(ThemeContext)` をダッシュボードに追加するか、テーマに依存しない汎用解決策として  
`text-xl` に統一して出塁率・長打率も合わせるか選ぶ。統一案の方がテーマ追加ごとに修正不要で保守しやすい。

---

## H7-2: 成績 打球方向タブ スクロールバグ修正

**対象ファイル**: `app/(protected)/_components/DirectionChart.tsx`

### 問題

「成績」→「打球方向」タブで「全打球」から「安打のみ」にトグルボタンを押すと、  
**ページ全体が意図しない位置へスクロールする**バグが発生している。

### 起票理由

打球方向の分析はピッチャー攻略や打撃フォーム改善の重要な手がかり。  
タブ切り替えごとにスクロールが飛ぶとグラフを見直せず、分析に支障をきたす。

### 原因と実装方針

**原因候補**:
1. モード切り替えで外野チャートの SVG 高さまたは内野テーブルの行数が変わる → レイアウトシフト → スクロール位置ズレ
2. `<button>` 要素がフォーカスを受け取った際にブラウザが自動スクロール

**対処**:
- 外野 `<div>` と内野 `<div>` に固定の `min-h` を設定してレイアウトシフトを防ぐ。
- ボタンに `type="button"` を明示して submit 動作を防ぐ（Next.js の親要素に `<form>` があった場合の保険）。
- スクロール防止のため `onClick` ハンドラで `e.currentTarget.blur()` を呼んでフォーカスを外す。

### 変更箇所（DirectionChart.tsx）

```tsx
// モード切り替えボタン — type="button" を追加し、フォーカスを外す
<button
  key={value}
  type="button"
  onClick={() => { setMode(value) }}
  className={...}
>

// 外野セクション — 固定最小高さで layout shift を防ぐ
<div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-5 min-h-[260px]">

// 内野セクション — 固定最小高さ
<div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-5 min-h-[320px]">
```

---

## H7-3: 分析 防御率グラフ「推移」化（累積実線＋単試合破線の二重グラフ）

**対象ファイル**: `app/(protected)/stats/page.tsx`（分析タブ Section 5）

### 問題

現状は「防御率トレンド（累積）」という名称で累積 ERA の折れ線グラフ1本のみ表示。  
単試合の防御率の変動が見えないため、「最近の調子」が把握できない。

### 起票理由

累積 ERA は長期傾向を示すが直近の登板状況を反映しない。  
単試合 ERA を破線で重ねることで「調子の波」が一目で分かり、登板管理に活かせる。  
チャートを一本追加するだけの低コストで分析価値が大きく向上する。

### 実装方針

1. **項目名変更**: `防御率トレンド（累積）` → `防御率推移`
2. **データ追加**: `eraData` に単試合 ERA (`gameEra`) を追加
3. **LineChart に2本の Line**: 
   - 累積ERA: `strokeWidth={2}` / 実線（`strokeDasharray` なし）
   - 単試合ERA: `strokeWidth={1.5}` / 破線（`strokeDasharray="4 2"`）

### 変更箇所（stats/page.tsx）

```tsx
// eraData の生成に gameEra を追加
const eraData = sortedPitching.reduce((acc, ps) => {
  const prev = acc[acc.length - 1]
  const totalER = (prev?.totalER ?? 0) + ps.earned_runs
  const totalIP = (prev?.totalIP ?? 0) + ps.innings_pitched
  const era = totalIP > 0 ? parseFloat(((totalER * 21) / totalIP).toFixed(2)) : 0
  // 単試合ERA
  const gameEra = ps.innings_pitched > 0
    ? parseFloat(((ps.earned_runs * 21) / ps.innings_pitched).toFixed(2))
    : null
  const g = games.find(gm => gm.id === ps.game_id)
  return [...acc, { date: g ? formatDate(g.game_date) : '', era, gameEra, totalER, totalIP }]
}, [] as { date: string; era: number; gameEra: number | null; totalER: number; totalIP: number }[])

// --- JSX 側 ---
<h2 className="...">防御率推移</h2>
<ResponsiveContainer width="100%" height={160}>
  <LineChart data={eraData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
    <CartesianGrid strokeDasharray="3 3" stroke="var(--border_lv2)" />
    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }} />
    <YAxis tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }} />
    <Tooltip
      formatter={(v: number, name: string) => [
        fmtERA(v),
        name === 'era' ? '累積防御率' : '単試合防御率',
      ]}
    />
    <Legend
      formatter={(value) => value === 'era' ? '累積（実線）' : '単試合（破線）'}
      wrapperStyle={{ fontSize: 11 }}
    />
    {/* 累積ERA — 実線 */}
    <Line
      type="monotone"
      dataKey="era"
      stroke="var(--theme)"
      strokeWidth={2}
      dot={{ r: 3, fill: 'var(--theme)' }}
      connectNulls
    />
    {/* 単試合ERA — 破線 */}
    <Line
      type="monotone"
      dataKey="gameEra"
      stroke="var(--accent)"
      strokeWidth={1.5}
      strokeDasharray="4 2"
      dot={{ r: 2, fill: 'var(--accent)' }}
      connectNulls
    />
  </LineChart>
</ResponsiveContainer>
```

---

## H7-4: 設定ページ 全文日本語化

**対象ファイル**: `app/(protected)/settings/page.tsx`

### 問題

設定ページ（`/settings`）の UI テキストが英語表記になっている。  
（例: `Profile Settings`, `Display Theme`, `Team Name`, `Name`, `Position`, `Season Management` 等）  
他の全ページ（ダッシュボード・成績・ゲーム記録等）は日本語で統一されているのに、  
設定ページのみ英語のままになっている。

### 起票理由

前回の実装（step6e）では Write ツールの日本語文字列書き込みバグの回避策として  
一時的に英語表記にした経緯がある。今回はその制限が解消されたため日本語に戻す。  
アプリ全体の言語統一はユーザーの安心感・信頼感に直結する。

### 変更対象テキスト一覧

| 現在（英語） | 変更後（日本語） |
|---|---|
| `Profile Settings` | `プロフィール設定` |
| `Display Theme` | `表示テーマ` |
| `Profile` | `プロフィール` |
| `Team Name` | `チーム名` |
| `Name` | `名前` |
| `Position` | `ポジション` |
| `e.g. Tigers` | `例: タイガース` |
| `e.g. Taro Yamada` | `例: 山田 太郎` |
| `e.g. Outfielder` | `例: 外野手` |
| `Saving...` / `Save` | `保存中...` / `保存` |
| `Season Management` | `シーズン管理` |
| `Default Season` | `デフォルトシーズン` |
| `Season shown when opening the stats page` | `成績ページを開いたときに表示されるシーズン` |
| `Season setting saved` | `シーズン設定を保存しました` |
| `Save Season` | `シーズンを保存` |
| `Start {year} Season` | `{year}年シーズンを開始` |
| `Account` | `アカウント` |
| `Logging out...` / `Logout` | `ログアウト中...` / `ログアウト` |
| `Saved` | `保存しました` |
| `Failed to save:` | `保存に失敗しました:` |

### 注意事項

bash の heredoc で書き直すか、Python `open().write()` で書き込むことで  
日本語文字のエスケープ問題を回避すること（Write/Edit ツールの直接利用は文字化けリスクあり）。

---

## H7-5: テーマ名「ABEMA」→「ABM」に短縮

**対象ファイル**: `app/(protected)/settings/page.tsx`

### 問題

設定ページの「表示テーマ」グリッドは `grid-cols-4` で4テーマを横並び表示しており、  
1ボタンあたりの横幅がスマホ（375px）で約 80px 程度に制限される。  
「ABEMA」は5文字と幅広く、他テーマのラベル（`light` / `dark` / `system`）より長いため  
ボタン内で折り返しが発生する可能性がある。H7-6 でさらに `NTD` テーマが追加されると  
5テーマになりグリッド幅がさらに狭くなる。

### 起票理由

視覚的統一感のため全テーマラベルを短く揃えたい。  
`ABM` は ABEMA の略として十分認識でき、アイコン（📺）と組み合わせで視認性は維持できる。

### 変更箇所（settings/page.tsx）

```tsx
// 変更前
{ value: 'abema', label: 'ABEMA', icon: '📺' },

// 変更後
{ value: 'abema', label: 'ABM', icon: '📺' },
```

---

## H7-6: NTDテーマ新規追加（任天堂デザインシステム準拠）

**対象ファイル**:
- `app/globals.css`
- `tailwind.config.ts`
- `app/(protected)/_components/ThemeProvider.tsx`
- `app/(protected)/settings/page.tsx`

### 概要

Nintendo 公式サイト（nintendo.com/jp）のデザインシステムを参考にした新テーマ「NTD」を追加する。  
参照ドキュメント: `https://github.com/kzhrknt/awesome-design-md-jp/blob/main/design-md/nintendo/DESIGN.md`

**テーマの特徴**:
- **白基調 × 任天堂レッド（`#e60012`）アクセント**で親しみやすさと信頼感を両立
- ゆったり目の line-height、クリーンなサンセリフ体
- ゲームっぽい「楽しさ」ではなく「安心感・使いやすさ」を追求するコンシューマーファースト設計
- 草野球アプリで「スポーツ感・クリーンさ」を出したいユーザーに最適

### 起票理由

現在は `light`（青系）/ `dark`（暗め）/ `system`（OS追従）/ `ABM`（ABEMA黒）の4テーマのみ。  
NTD の追加により「明るいスポーツ感テーマ」の選択肢が生まれ、  
特にデイゲーム記録時や明るい環境での視認性が向上する。  
Nintendo デザインは日本人ユーザーへの親和性も高い。

### デザイントークン対応表（Nintendo DESIGN.md → このアプリ）

| トークン変数 | **NTD テーマ値** | 参照元（Nintendo DESIGN.md） |
|---|---|---|
| `--bg_lv2`（ページ背景） | **`#ffffff`** | Page Bg（純白） |
| `--bg_lv1`（カード/モーダル） | **`#f8f7f6`** | Surface 100（薄いベージュ白） |
| `--theme`（CTA/active） | **`#e60012`** | Brand Red |
| `--accent`（タイトル/KPI） | **`#1b1b1b`** | Heading（濃いめの黒） |
| `--main_text`（本文テキスト） | **`#3c3c3c`** | Text Primary |
| `--sub_text_lv1`（補助テキスト） | **`#8c8c8c`** | Text Sub |
| `--sub_text_lv2`（キャプション） | **`#c8c8c8`** | Gray（`--ncom-color-gray`） |
| `--stroke_lv1`（強調罫線） | **`#c8c8c8`** | Gray |
| `--stroke_lv2`（カード枠線） | **`#e6e6e6`** | Gray 300 |
| `--pos_bg`（正状態背景） | **`#dcfce7`** | 汎用成功色（緑系） |
| `--pos_text`（正状態テキスト） | **`#166534`** | 汎用成功色 |
| `--neg_bg`（負状態背景） | **`rgba(230,0,18,0.10)`** | Brand Red 薄め |
| `--neg_text`（負状態テキスト） | **`#cf0001`** | Deep Red |
| `--neu_bg`（中立状態背景） | **`#fef9c3`** | 汎用注意色（黄系） |
| `--neu_text`（中立状態テキスト） | **`#92400e`** | 汎用注意色 |

### フォントファミリー

Nintendo DESIGN.md の推奨スタックを踏襲する:

```css
.nintendo {
  --font-family-base:
    "YakuHanJPs", "Roboto", "Hiragino Kaku Gothic ProN",
    "ヒラギノ角ゴ ProN W3", Arial, sans-serif;
}
```

**YakuHanJPs の CDN 読み込み**（`app/layout.tsx` または `globals.css` の先頭に追記）:

```css
@import url("https://cdn.jsdelivr.net/npm/yakuhanjp@3.4.1/dist/css/yakuhanjp.min.css");
```

### globals.css への追記内容

`.abema { ... }` ブロックの直後に以下を追加:

```css
/* ── Nintendo-inspired (NTD) theme ──────────────────────────── */
/* 参照: Nintendo DESIGN.md (nintendo.com/jp) */
/* 白基調 × 任天堂レッド × 約物最適化フォント */
.nintendo {
  /* Surface */
  --bg_lv1:       #f8f7f6;               /* カード（Surface 100）             */
  --bg_lv2:       #ffffff;               /* ページ背景（純白）                 */

  /* Brand */
  --theme:        #e60012;               /* CTA / active（任天堂レッド）       */
  --accent:       #1b1b1b;               /* タイトル / KPI                     */

  /* Text */
  --main_text:    #3c3c3c;               /* 本文テキスト                       */
  --sub_text_lv1: #8c8c8c;               /* 補足テキスト                       */
  --sub_text_lv2: #c8c8c8;               /* キャプション                       */

  /* Border */
  --stroke_lv1:   #c8c8c8;               /* 強調罫線                           */
  --stroke_lv2:   #e6e6e6;               /* カード枠線                         */

  /* State — positive */
  --pos_bg:       #dcfce7;
  --pos_text:     #166534;

  /* State — negative（Brand Red 薄め） */
  --neg_bg:       rgba(230,0,18,0.10);
  --neg_text:     #cf0001;

  /* State — neutral */
  --neu_bg:       #fef9c3;
  --neu_text:     #92400e;

  /* Font — Nintendo推奨スタック */
  font-family: "YakuHanJPs", "Roboto", "Hiragino Kaku Gothic ProN",
               "ヒラギノ角ゴ ProN W3", Arial, sans-serif;
  letter-spacing: 0.01em; /* 見出し向けわずかなプラストラッキング */
}
```

### tailwind.config.ts への追記

`darkMode` セレクターに `.nintendo` を追加:

```ts
// 変更前
darkMode: ['.dark', '.abema'],
// 変更後
darkMode: ['.dark', '.abema', '.nintendo'],
```

（NTD は light 系だが dark: ユーティリティを有効化しておく）

### ThemeProvider.tsx への追記

```ts
// 型定義
export type Theme = 'light' | 'dark' | 'system' | 'abema' | 'nintendo'

// applyTheme 関数
function applyTheme(theme: Theme) {
  document.documentElement.classList.remove('dark', 'abema', 'nintendo')
  if (theme === 'dark') document.documentElement.classList.add('dark')
  else if (theme === 'abema') document.documentElement.classList.add('abema')
  else if (theme === 'nintendo') document.documentElement.classList.add('nintendo')
  else if (theme === 'system') {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches)
      document.documentElement.classList.add('dark')
  }
}
```

### settings/page.tsx への追記

```tsx
const THEME_OPTIONS: { value: Theme; label: string; icon: string }[] = [
  { value: 'light',    label: 'ライト',  icon: '☀️' },
  { value: 'dark',     label: 'ダーク',  icon: '🌙' },
  { value: 'system',   label: 'システム', icon: '💻' },
  { value: 'abema',    label: 'ABM',    icon: '📺' },
  { value: 'nintendo', label: 'NTD',    icon: '🎮' },
]
```

NTD テーマが追加されると5テーマになるため、グリッドを `grid-cols-5` に変更する。  
スマホ幅（375px）で各ボタンが約 64px になることを確認すること（**スマホ横幅チェック必須**）。

### スマホ横幅チェック必須項目

NTD テーマ追加後は以下を必ず確認する（CLAUDE.md 鉄則）:
- チーム戦績グリッド（5列）
- シーズン打撃成績グリッド（4列）
- 7列グリッド（試合/打席/打数/安打/本塁打/打点/盗塁）
- 安打内訳行（4列）
- 設定ページのテーマ選択ボタン（5列）

---

## H7-7: NTDテーマ カラー再設計（任天堂ストア実測値に基づく視認性改善）

**対象ファイル**: `app/globals.css`

### 問題

H7-6 で追加した NTD テーマのグレー系テキストが「薄くて見にくい」とフィードバックがあった。  
現状の `--sub_text_lv1: #8c8c8c` / `--sub_text_lv2: #c8c8c8` は **冷たい中立グレー** で、  
白ベースの背景と組み合わせると視認性が低く、スポーツアプリとして迫力が出ない。

### 起票理由

任天堂公式ストア（`store-jp.nintendo.com/software`）の実測カラーを取得し、  
**温かみのある赤みグレー**（store-black / store-gray1）への置き換えで視認性と世界観の統一を図る。

### 任天堂ストア実測カラー

| 役割 | クラス名 | 実測 RGB | HEX |
|---|---|---|---|
| ページ背景 | white | `rgb(255,255,255)` | `#ffffff` |
| カード面 | `bg-store-lightgray` | `rgb(240,240,240)` | `#f0f0f0` |
| 本文テキスト | `text-store-black` | `rgb(35,30,30)` | `#231e1e` |
| ラベルテキスト | `text-store-gray1` | `rgb(145,135,135)` | `#918787` |
| 罫線 | `border-store-lightgray` | `rgb(240,240,240)` | `#f0f0f0` |
| 無効テキスト | `bg-store-gray2` | `rgb(220,210,210)` | `#dcd2d2` |
| ブランドレッド | `bg-nintendo-red` | `rgb(230,0,18)` | `#e60012` |
| セールバッジ | red bg + white text | — | `#e60012` / `#ffffff` |
| ランキングバッジ | gold bg + white text | `rgb(220,206,33)` | `#dcce21` / `#ffffff` |
| フォント | — | — | `YakuHanJP`（sなし）, Roboto, hiragino kaku gothic pron |

### 実装方針

`globals.css` の `.nintendo { }` ブロックを以下に差し替える。

```css
.nintendo {
  /* Surface */
  --bg_lv2:       #ffffff;               /* ページ背景（純白）← ストア同様 */
  --bg_lv1:       #f0f0f0;               /* カード (store-lightgray) ← f8f7f6 から変更 */

  /* Brand */
  --theme:        #e60012;               /* CTA / active（任天堂レッド）← 変更なし */
  --accent:       #e60012;               /* タイトル / KPI ← 1b1b1b から赤に変更 */

  /* Text — store実測値に基づく温かみのあるグレー */
  --main_text:    #231e1e;               /* 本文 (store-black) ← 3c3c3c から変更 */
  --sub_text_lv1: #918787;               /* ラベル (store-gray1) ← 8c8c8c から変更 */
  --sub_text_lv2: #b8b0b0;               /* キャプション (gray1とgray2の中間) ← c8c8c8 から変更 */

  /* Border — 温かみグレー */
  --stroke_lv1:   #d0c8c8;               /* 強調罫線（温かみ）← c8c8c8 から変更 */
  --stroke_lv2:   #f0f0f0;               /* カード枠線 (store-lightgray) ← e6e6e6 から変更 */

  /* State — positive */
  --pos_bg:       #dcfce7;               /* 変更なし */
  --pos_text:     #166534;               /* 変更なし */

  /* State — negative（Nintendo Red 系） */
  --neg_bg:       rgba(230, 0, 18, 0.10);
  --neg_text:     #e60012;               /* store実測レッド ← cf0001 から変更 */

  /* State — neutral */
  --neu_bg:       #fef9c3;               /* 変更なし */
  --neu_text:     #92400e;               /* 変更なし */
}
```

`@layer base` の `.nintendo` フォントスタックも修正:

```css
.nintendo {
  font-family: "YakuHanJP", "Roboto", "Hiragino Kaku Gothic ProN",
               "ヒラギノ角ゴ ProN W3", Arial, sans-serif;
  /* YakuHanJPs → YakuHanJP（sなし）に変更。ストアと同じフォントスタック */
  letter-spacing: 0.01em;
}
```

### 変更前後の差分サマリー

| トークン | 変更前 | 変更後 | 理由 |
|---|---|---|---|
| `--bg_lv1` | `#f8f7f6` | `#f0f0f0` | ストアのカード色に合わせる |
| `--accent` | `#1b1b1b` | `#e60012` | KPI数字をレッドで強調（ストアのバッジ手法） |
| `--main_text` | `#3c3c3c` | `#231e1e` | store-black（温かみのある深い黒） |
| `--sub_text_lv1` | `#8c8c8c` | `#918787` | store-gray1（赤みグレーで世界観統一） |
| `--sub_text_lv2` | `#c8c8c8` | `#b8b0b0` | 中間値（gray1とgray2の間、見やすい） |
| `--stroke_lv1` | `#c8c8c8` | `#d0c8c8` | 温かみグレーに統一 |
| `--stroke_lv2` | `#e6e6e6` | `#f0f0f0` | store-lightgray に統一 |
| `--neg_text` | `#cf0001` | `#e60012` | 正確なストアレッドに統一 |
| font-family | `YakuHanJPs` | `YakuHanJP` | ストア実測フォント名に合わせる |

---

## H7-8: HNFテーマ新規追加（北海道日本ハムファイターズ公式サイト実測値）

**対象ファイル**: `app/globals.css` / `app/(protected)/_components/ThemeProvider.tsx` / `app/(protected)/settings/page.tsx`

### サイト分析（fighters.co.jp 実測 2026-05-10）

| 役割 | 実測 RGB | HEX | 使用箇所 |
|---|---|---|---|
| ヘッダー背景 / nav | `rgb(0, 98, 152)` | `#006298` | `.header` bg |
| プライマリリンク | `rgb(0, 109, 162)` | `#006da2` | `a` color |
| 本文テキスト | `rgb(33, 33, 33)` | `#212121` | body text |
| セカンダリテキスト | `rgb(51, 51, 51)` | `#333333` | muted text |
| スコアボードヘッダー | `rgb(76, 76, 76)` | `#4c4c4c` | score-board bg |
| NEWバッジ | `rgb(255, 204, 0)` | `#ffcc00` | `.c-tag--new` |
| ページ背景 | white / `#f5f7fa` | — | body bg |

**チームカラー**: ファイターズブルー `#006298`（HBC帯・球団ロゴと同一）

### 実装CSS

```css
.hnf {
  /* Surface */
  --bg_lv2:       #f5f7fa;               /* ページ背景（薄いブルー系オフホワイト） */
  --bg_lv1:       #ffffff;               /* カード / モーダル */

  /* Brand */
  --theme:        #006298;               /* ファイターズブルー（ヘッダー/CTA） */
  --accent:       #006da2;               /* 明るめブルー（KPI/リンク） */

  /* Text */
  --main_text:    #212121;               /* 本文（実測 body text） */
  --sub_text_lv1: #4c4c4c;               /* ラベル（スコアボードヘッダー色） */
  --sub_text_lv2: #888888;               /* キャプション */

  /* Border */
  --stroke_lv1:   #006298;               /* 強調罫線（ブランドカラー） */
  --stroke_lv2:   #d4e6f0;               /* カード枠線（淡ブルー） */

  /* State — positive */
  --pos_bg:       #d1fae5;
  --pos_text:     #065f46;

  /* State — negative */
  --neg_bg:       rgba(0, 98, 152, 0.10);/* ブランドブルー薄め */
  --neg_text:     #cc2200;

  /* State — neutral */
  --neu_bg:       rgba(255, 204, 0, 0.18);/* NEWバッジ色（#ffcc00）薄め */
  --neu_text:     #7a5c00;
}
```

`@layer base`:
```css
.hnf {
  font-family: "Hiragino Kaku Gothic ProN", "ヒラギノ角ゴ ProN W3",
               "BIZ UDGothic", Meiryo, sans-serif;
}
```

### ThemeProvider.tsx への追記

```ts
export type Theme = 'light' | 'dark' | 'system' | 'abema' | 'nintendo' | 'hnf' | 'htg' | 'tys' | 'trg'

// applyTheme 内:
root.classList.remove('dark', 'abema', 'nintendo', 'hnf', 'htg', 'tys', 'trg')
if (theme === 'hnf') root.classList.add('hnf')
```

### settings/page.tsx への追記

```tsx
{ value: 'hnf', label: 'HNF', icon: '🔵' },
```

グリッドが増えるため **`grid-cols-5` → 最大行数 / `grid-cols-4` に折り返し** または `grid-cols-3 sm:grid-cols-5` 等で対応。  
スマホ幅（375px）で横幅オーバーしないか確認すること（**CLAUDE.md 鉄則**）。

---

## H7-9: HTGテーマ新規追加（阪神タイガース公式サイト実測値）

**対象ファイル**: `app/globals.css` / `ThemeProvider.tsx` / `settings/page.tsx`

### サイト分析（m.hanshintigers.jp 実測 2026-05-10）

| 役割 | 実測 RGB | HEX | 使用箇所 |
|---|---|---|---|
| プライマリテキスト/ボーダー | `rgb(215, 21, 24)` | `#d71518` | リンク color / border |
| アクティブタブ / 強調 | `rgb(255, 225, 0)` | `#ffe100` | `.current` bg |
| 通常強調黄 | `rgb(255, 240, 110)` | `#fff06e` | `.top` bg |
| ページ背景 | `rgb(250, 249, 245)` | `#faf9f5` | body相当 |
| カード背景 | `rgb(240, 240, 240)` | `#f0f0f0` | schedule row |
| メニュー背景 | `rgb(51, 51, 51)` | `#333333` | nav bg |
| 本文テキスト | `rgb(0, 0, 0)` ≒ `#1a1a1a` | `#1a1a1a` | body text |

**チームカラー**: 阪神カラー = **黄色 `#ffe100` + 黒**。赤 `#d71518` は公式サイトのブランドアクセント。

### 実装CSS

```css
.htg {
  /* Surface */
  --bg_lv2:       #faf9f5;               /* ページ背景（実測 body equivalent） */
  --bg_lv1:       #ffffff;               /* カード */

  /* Brand */
  --theme:        #d71518;               /* タイガースレッド（CTA/active） */
  --accent:       #f5c400;               /* タイガースイエロー（KPI/強調） */

  /* Text */
  --main_text:    #1a1a1a;               /* 本文（実測 near-black） */
  --sub_text_lv1: #555555;               /* ラベル */
  --sub_text_lv2: #888888;               /* キャプション */

  /* Border */
  --stroke_lv1:   #d71518;               /* 強調罫線（タイガースレッド） */
  --stroke_lv2:   #eeeeee;               /* カード枠線 */

  /* State — positive（黄でスポーツ感を演出） */
  --pos_bg:       rgba(245, 196, 0, 0.18);
  --pos_text:     #7a5000;               /* gold-dark */

  /* State — negative */
  --neg_bg:       rgba(215, 21, 24, 0.10);
  --neg_text:     #d71518;

  /* State — neutral */
  --neu_bg:       #f5f5f5;
  --neu_text:     #555555;
}
```

`@layer base`:
```css
.htg {
  font-family: "Hiragino Kaku Gothic ProN", "ヒラギノ角ゴ ProN W3",
               "BIZ UDGothic", Meiryo, sans-serif;
}
```

---

## H7-10: TYSテーマ新規追加（東京ヤクルトスワローズ公式サイト実測値）

**対象ファイル**: `app/globals.css` / `ThemeProvider.tsx` / `settings/page.tsx`

### サイト分析（yakult-swallows.co.jp 実測 2026-05-10）

| 役割 | 実測 RGB | HEX | 使用箇所 |
|---|---|---|---|
| プライマリ（ナビ/リンク） | `rgb(4, 7, 48)` | `#040730` | `p-half-dialog__panel` bg / リンク color |
| カード/ヘッダー背景 | `rgb(242, 242, 242)` | `#f2f2f2` | `p-header__contents` |
| カレンダーヘッダー | `rgb(242, 243, 244)` | `#f2f3f4` | table thead |
| 負けラベル | `rgb(115, 122, 140)` | `#737a8c` | `.c-match__player-lose` |
| ライブアラート（赤） | `rgb(189, 0, 0)` | `#bd0000` | `.c-red-blink` |
| ページ背景 | `rgb(250, 249, 245)` | `#faf9f5` | |
| モーダルオーバーレイ | `rgba(0, 0, 0, 0.9)` | — | |

**チームカラー**: スワローズネイビー `#040730`（非常に深い紺）+ レッド `#c8102e`（ユニフォーム赤）

### 実装CSS

```css
.tys {
  /* Surface */
  --bg_lv2:       #f2f3f4;               /* ページ背景（カレンダーヘッダー色） */
  --bg_lv1:       #ffffff;               /* カード */

  /* Brand */
  --theme:        #040730;               /* スワローズネイビー（CTA/active） */
  --accent:       #c8102e;               /* スワローズレッド（KPI/強調） */

  /* Text */
  --main_text:    #040730;               /* 本文（実測 link color = brand色） */
  --sub_text_lv1: #737a8c;               /* ラベル（実測 lose-label color） */
  --sub_text_lv2: #a0a8b8;               /* キャプション（上記の薄め） */

  /* Border */
  --stroke_lv1:   #040730;               /* 強調罫線（ネイビー） */
  --stroke_lv2:   #dde0e8;               /* カード枠線（淡ネイビー） */

  /* State — positive */
  --pos_bg:       #d1fae5;
  --pos_text:     #065f46;

  /* State — negative */
  --neg_bg:       rgba(200, 16, 46, 0.10);
  --neg_text:     #c8102e;               /* スワローズレッド */

  /* State — neutral */
  --neu_bg:       rgba(4, 7, 48, 0.08); /* ネイビー薄め */
  --neu_text:     #040730;
}
```

`@layer base`:
```css
.tys {
  font-family: "Hiragino Kaku Gothic ProN", "ヒラギノ角ゴ ProN W3",
               "BIZ UDGothic", Meiryo, sans-serif;
}
```

---

## H7-11: TRGテーマ新規追加（東北楽天ゴールデンイーグルス公式サイト実測値）

**対象ファイル**: `app/globals.css` / `ThemeProvider.tsx` / `settings/page.tsx`

### サイト分析（rakuteneagles.jp 実測 2026-05-10）

| 役割 | 実測 RGB | HEX | 使用箇所 |
|---|---|---|---|
| ヘッダー背景 | `rgb(135, 0, 17)` | `#870011` | `cky-consent-bar` / `.header` bg |
| ダークナビ | `rgb(38, 38, 38)` | `#262626` | `gnav__control` bg |
| ゴールドアクセント | `rgb(246, 171, 0)` | `#f6ab00` | `elementor-widget-wrap` bg |
| スコアボードヘッダー | `rgb(76, 76, 76)` | `#4c4c4c` | `.c-score-board-table-score-header-cell` |
| ダークレッド | `rgb(102, 0, 0)` | `#660000` | `c-label--small` (チケット) |
| カード背景 | `rgb(244, 244, 244)` | `#f4f4f4` | |
| 本文テキスト | `rgb(122, 122, 122)` | `#7a7a7a` | body color (グレー) |

**チームカラー**: クリムゾンレッド `#870011` + ゴールド `#f6ab00`（イーグルスの象徴的2色）

### 実装CSS

```css
.trg {
  /* Surface */
  --bg_lv2:       #f4f4f4;               /* ページ背景（実測 card bg color） */
  --bg_lv1:       #ffffff;               /* カード */

  /* Brand */
  --theme:        #870011;               /* イーグルスクリムゾン（CTA/active） */
  --accent:       #f6ab00;               /* イーグルスゴールド（KPI/強調） */

  /* Text */
  --main_text:    #262626;               /* 本文（ナビダーク = 実態の本文色） */
  --sub_text_lv1: #4c4c4c;               /* ラベル（スコアボードヘッダー色） */
  --sub_text_lv2: #888888;               /* キャプション */

  /* Border */
  --stroke_lv1:   #870011;               /* 強調罫線（クリムゾン） */
  --stroke_lv2:   #e0e0e0;               /* カード枠線 */

  /* State — positive */
  --pos_bg:       rgba(246, 171, 0, 0.18);/* ゴールド薄め */
  --pos_text:     #7a5000;               /* gold-dark */

  /* State — negative */
  --neg_bg:       rgba(135, 0, 17, 0.10);/* クリムゾン薄め */
  --neg_text:     #870011;               /* クリムゾン */

  /* State — neutral */
  --neu_bg:       #f4f4f4;
  --neu_text:     #4c4c4c;
}
```

`@layer base`:
```css
.trg {
  font-family: "Hiragino Kaku Gothic ProN", "ヒラギノ角ゴ ProN W3",
               "BIZ UDGothic", Meiryo, sans-serif;
}
```

### 4テーマ共通実装手順（H7-8〜11 まとめて実施推奨）

1. `globals.css` に `.hnf { }` / `.htg { }` / `.tys { }` / `.trg { }` を追記
2. `@layer base` に各テーマのフォントスタックを追記
3. `ThemeProvider.tsx` の `Theme` 型を拡張し、`applyTheme` の `classList` 操作に4テーマ追加
4. `settings/page.tsx` の `THEME_OPTIONS` に4エントリ追加
5. テーマ数が増えるので `grid-cols-5` から `grid-cols-3 sm:grid-cols-5` など折り返し対応
6. **スマホ幅（375px）チェック必須**（CLAUDE.md 鉄則）
7. `tailwind.config.ts` のコメントに新テーマ追記
8. デプロイ後 `001_docs/CLAUDE_HANDBOOK.md` Section 10 に1行追記

---

## M7-1: ダッシュボードにシーズンセレクター追加

**対象ファイル**: `app/(protected)/dashboard/page.tsx`

### 概要

現在ダッシュボードは常に「全シーズン合算」または「最新シーズン」のみを表示しているが、  
「2024年の成績だけダッシュボードで確認したい」ニーズに応えられていない。  
設定ページで保存した `baseball_stats_season` を反映させるか、  
ダッシュボード上部に小さいセレクターを設置してシーズンを切り替えられるようにする。

### 実装方針

- `localStorage.getItem('baseball_stats_season')` を読み、そのシーズンで DB クエリをフィルタリング
- ダッシュボード右上（または成績セクション冒頭）に `<select>` を配置してもよい
- 「全シーズン」オプションも維持する

---

## M7-2: 試合ログタブに対戦相手検索フィルター追加

**対象ファイル**: `app/(protected)/stats/page.tsx`（試合ログタブ）

### 概要

試合が増えるにつれてログ一覧が長くなり、特定の対戦相手の成績を探すのが困難になる。  
試合ログタブの上部に対戦相手名の検索フィールドを追加し、インクリメンタルサーチで絞り込む。

### 実装方針

- `useState<string>('')` で検索クエリを管理
- `games.filter(g => g.opponent?.includes(searchQuery))` で絞り込み
- 入力フィールドは `bg-lv2 border-s2 rounded-lg px-3 py-1.5 text-sm` で統一感を出す

---

## M7-3: 統計タブ スクロール位置をタブ切り替え後もリセットしない

**対象ファイル**: `app/(protected)/stats/page.tsx`

### 概要

「分析」タブで下部のグラフまでスクロールしてから「試合別」タブに切り替えると、  
スクロール位置がトップにリセットされてしまう。  
各タブのスクロール位置を `useRef` で保存し、タブ復帰時にそこへ戻ることで  
スクロールロスを防ぐ。

### 実装方針

```ts
const scrollPositions = useRef<Record<string, number>>({})

// タブ変更前にスクロール位置を保存
const handleTabChange = (newTab: Tab) => {
  scrollPositions.current[tab] = window.scrollY
  setTab(newTab)
  // タブ変更後のレンダリング完了後に前のスクロール位置へ復元
  requestAnimationFrame(() => {
    window.scrollTo({ top: scrollPositions.current[newTab] ?? 0, behavior: 'instant' })
  })
}
```

---

## M7-4: 打席入力画面のキーボード最適化

**対象ファイル**: 打席入力関連の `page.tsx`

### 概要

打席記録入力時に数値フィールド（打順、RBIなど）で数値キーボードが表示されるよう  
`inputMode="numeric"` / `inputMode="decimal"` を設定する。  
最終フィールドで「次へ」ボタンが表示されるよう `enterKeyHint="done"` を設定する。

### 実装方針

```tsx
// 打順入力
<input inputMode="numeric" enterKeyHint="next" ... />
// RBI 入力
<input inputMode="numeric" enterKeyHint="done" ... />
```

---

## M7-5: ページ・タブ別に `<title>` / `<meta description>` を最適化

**対象ファイル**: 各 `page.tsx` の `metadata` export

### 概要

現在全ページのタイトルが共通（`baseball-score-app` 等）のため、  
ブラウザタブで複数ページを開いたときに区別できない。  
ページ・タブ別の title を設定することでナビゲーション性が向上する。

### 実装方針

```ts
// dashboard/page.tsx
export const metadata = {
  title: 'ダッシュボード | 草野球記録',
  description: 'シーズン打撃成績・チーム戦績・最近の活躍を確認',
}

// stats/page.tsx（Client Component のため generateMetadata は使えない。layout.tsx で設定）
```

---

## L7-1: 対戦相手チーム別成績の集計（分析タブ）

**対象ファイル**: `app/(protected)/stats/page.tsx`

### 概要

分析タブに「対戦相手別成績」カードを追加する。  
各対戦相手に対する打率・打席数・安打数・HR・RBI を集計してテーブル表示する。  
「どのチームが苦手か」を可視化することで打撃改善に活かせる。

---

## L7-2: 試合にひとことメモ機能追加

**対象ファイル**: `app/(protected)/games/[id]/page.tsx` + DB（`games` テーブル）

### 概要

試合ごとに短いメモ（コンディション・天気・反省点等）を残せる `memo` フィールドを追加する。  
DB 側は `games.memo TEXT` カラムを `ALTER TABLE` で追加（Supabase マイグレーション）。  
UI は試合詳細ページの冒頭に `<textarea>` を設け、入力後に upsert する。

---

## L7-3: 目標打率の設定と達成率メーターをダッシュボードに表示

**対象ファイル**: `app/(protected)/dashboard/page.tsx` / `settings/page.tsx`

### 概要

設定ページで「目標打率」を入力できるようにし、  
ダッシュボードで現在打率との差分を進捗バーで表示する。  
`localStorage` に保存し DB への追加は不要（軽量実装）。

---

## L7-4: 通算成績のマイルストーンバッジ通知

**対象ファイル**: `app/(protected)/dashboard/page.tsx`

### 概要

通算打席数・安打数・打率・OPS が節目に達したとき（例: 通算100安打・打率.300超過等）に  
ダッシュボードに祝福バナーを表示する。  
達成済みかどうかは `localStorage` に保存して表示を制御する。

---

## L7-5: シーズン成績の年次推移サマリーカード

**対象ファイル**: `app/(protected)/stats/page.tsx`

### 概要

全シーズン表示時（`season === 'all'`）に、既存のマルチシーズン比較グラフ（L6-3）に加え、  
「前シーズン比」をコンパクトに示すサマリーカードを追加する。  
例: 「2024年 → 2025年: 打率 +.023 / OPS +.045 / 安打 +12本」という差分表示。

---

## 全タスク優先度サマリー

| ID | 内容 | 優先度 | ステータス |
|---|---|---|---|
| H7-1 | ABEMAテーマ ダッシュボード OPS 見切れ修正 | 🔴 高 | ✅ 完了（`bd85bbd`） |
| H7-2 | 打球方向タブ スクロールバグ修正 | 🔴 高 | ✅ 完了（`bd85bbd`） |
| H7-3 | 防御率グラフ「推移」化（累積実線＋単試合破線） | 🔴 高 | ✅ 完了（`bd85bbd`） |
| H7-4 | 設定ページ 全文日本語化 | 🔴 高 | ✅ 完了（`bd85bbd`） |
| H7-5 | テーマ名「ABEMA」→「ABM」 | 🔴 高 | ✅ 完了（`bd85bbd`） |
| H7-6 | NTDテーマ新規追加（Nintendo デザインシステム） | 🔴 高 | ✅ 完了（`bd85bbd`） |
| H7-12 | NTDテーマ スコア文字色修正 | 🔴 高 | ✅ 完了 |
| H7-13 | HTGテーマ 再設計（黒×黄） | 🔴 高 | ✅ 完了 |
| M7-1 | ダッシュボード シーズンセレクター | 🟡 中 | ✅ 完了（`4ef9665`） |
| M7-2 | 試合ログ 対戦相手検索フィルター | 🟡 中 | ✅ 完了（`4ef9665`） |
| M7-3 | 統計タブ スクロール位置保存 | 🟡 中 | ✅ 完了（`4ef9665`） |
| M7-4 | 打席入力 キーボード最適化 | 🟡 中 | ✅ 完了（`4ef9665`） |
| M7-5 | ページ title / meta description 最適化 | 🟡 中 | ✅ 完了（`4ef9665`） |
| L7-1 | 対戦相手別成績集計（分析タブ） | 🟢 低 | ✅ 完了（`cd46756`） |
| L7-2 | 試合メモ機能 | 🟢 低 | ✅ 完了（`cd46756`） |
| L7-3 | 目標打率設定と達成率メーター | 🟢 低 | ✅ 完了（`cd46756`） |
| L7-4 | マイルストーンバッジ通知 | 🟢 低 | ✅ 完了（`cd46756`） |
| L7-5 | シーズン成績 年次推移サマリーカード | 🟢 低 | ✅ 完了（`cd46756`） |
