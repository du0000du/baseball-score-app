# 改修プロンプト第六弾 — ABEMAテーマ追加

> **対象**: Next.js 14 App Router / Tailwind CSS / CSS カスタムプロパティ（デザイントークン）  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **参照必須**: `001_docs/CLAUDE_HANDBOOK.md`（ファイルマップ・デザイントークン・デプロイ手順）  
> **デプロイ**: `002_deploy/` に `push-step6a.sh` + `run-step6a.bat` を作成。実行はユーザーが手動で行う。

---

## 概要

設定ページの「表示テーマ」に **ABEMAテーマ（`'abema'`）** を新規追加する。  
ABEMAのデザインシステム（純黒背景・ABEMA グリーン/ピンクアクセント・ゴシック体フォント）を踏襲した、  
没入感の高いダーク系テーマを実装する。既存の `light` / `dark` / `system` テーマは変更しない。

---

## デザイントークン対応表（ABEMA → このアプリ）

ABEMA DESIGN.md の仕様を、このアプリの CSS カスタムプロパティ体系に変換した値。

| トークン変数 | 現 light | 現 dark | **ABEMA テーマ値** | 参照元（DESIGN.md） |
|---|---|---|---|---|
| `--bg_lv2`（ページ背景） | `#EEF1F5` | `#141920` | **`#000000`** | Background（純黒） |
| `--bg_lv1`（カード/モーダル） | `#FFFFFF` | `#1E2530` | **`#1a1a1a`** | Surface |
| `--theme`（CTA/active） | `#3474CE` | `#7AABDE` | **`#00b900`** | ABEMA Green |
| `--accent`（タイトル/KPI） | `#FF6B6A` | `#FF9796` | **`#ff0077`** | ABEMA Pink |
| `--main_text`（本文テキスト） | `#333333` | `#E2E8F0` | **`#ffffff`** | Text Primary |
| `--sub_text_lv1`（補助テキスト） | `#666666` | `#A0AABA` | **`rgba(255,255,255,0.7)`** | Text Secondary |
| `--sub_text_lv2`（キャプション） | `#999999` | `#6E7888` | **`rgba(255,255,255,0.38)`** | Text Disabled |
| `--stroke_lv1`（強調罫線） | `#BBBBBB` | `#4B5563` | **`rgba(255,255,255,0.2)`** | Border (prominent) |
| `--stroke_lv2`（カード枠線） | `#DCDCDC` | `#2D3748` | **`rgba(255,255,255,0.12)`** | Border（ABEMA標準）|
| `--pos_bg`（正状態背景） | `#D1FAE5` | `rgba(5,150,105,0.18)` | **`rgba(0,185,0,0.18)`** | Success = ABEMA Green |
| `--pos_text`（正状態テキスト） | `#065F46` | `#6EE7B7` | **`#4dff4d`** | ABEMA Green 派生 |
| `--neg_bg`（負状態背景） | `#FEE2E2` | `rgba(185,28,28,0.18)` | **`rgba(229,57,53,0.18)`** | Danger |
| `--neg_text`（負状態テキスト） | `#991B1B` | `#FCA5A5` | **`#ff6b6b`** | Danger 派生 |
| `--neu_bg`（中立状態背景） | `#FEF9C3` | `rgba(146,64,14,0.18)` | **`rgba(255,152,0,0.18)`** | Warning |
| `--neu_text`（中立状態テキスト） | `#92400E` | `#FDE68A` | **`#ffb74d`** | Warning 派生 |

---

## タスク一覧

| ID | 内容 | 優先度 | ステータス | ファイル |
|---|---|---|---|---|
| TH-1 | `globals.css` に `.abema` クラスのトークン定義追加 | 🔴 高 | ✅ 完了（`c4ac341`） | `app/globals.css` |
| TH-2 | `globals.css` に `.abema` のフォントファミリー・フォームオーバーライド追加 | 🔴 高 | ✅ 完了（`c4ac341`） | `app/globals.css` |
| TH-3 | `tailwind.config.ts` の darkMode を `.abema` でも `dark:` ユーティリティが有効になるよう更新 | 🔴 高 | ✅ 完了（`c4ac341`） | `tailwind.config.ts` |
| TH-4 | `ThemeProvider.tsx` の `Theme` 型・`applyTheme` 関数・localStorage バリデーションを `'abema'` 対応に更新 | 🔴 高 | ✅ 完了（`c4ac341`） | `app/(protected)/_components/ThemeProvider.tsx` |
| TH-5 | `settings/page.tsx` の `THEME_OPTIONS` に `abema` エントリ追加・ボタンUI確認 | 🔴 高 | ✅ 完了（`c4ac341`） | `app/(protected)/settings/page.tsx` |
| CH-1 | 打率推移グラフを試合別タブ→分析タブ（安打種別の直下）へ移動・PC表示は全幅1ブロック | 🔴 高 | ✅ 完了（`aa8525d`） | `app/(protected)/stats/page.tsx` |
| CH-2 | OPS推移グラフ（分析タブ）をPC表示で全幅1ブロックに変更 | 🔴 高 | ✅ 完了（`aa8525d`） | `app/(protected)/stats/page.tsx` |
| FX-1 | ABEMAテーマ: ダッシュボード「チーム戦績」「シーズン打撃成績」グリッドがスマホで横幅オーバー（...切れ）→ フォントサイズ縮小で修正 | 🔴 高 | ✅ 完了（`33a3581`） | `app/(protected)/dashboard/page.tsx` |
| FX-2 | ABEMAテーマ: ダッシュボード「直近5試合」が他テーマで1行のテキストが2行になる → フォントサイズ縮小で修正 | 🔴 高 | ✅ 完了（`33a3581`） | `app/(protected)/dashboard/page.tsx` |
| FX-3 | テーマ追加時スマホ横幅チェックルールをプロジェクト鉄則として追加（`CLAUDE_HANDBOOK.md` Section 0 / 鉄則） | 🔴 高 | ✅ 完了（`33a3581`） | `001_docs/CLAUDE_HANDBOOK.md` |

---

## TH-1: globals.css — `.abema` トークンクラス追加

対象ファイル: `app/globals.css`

`.dark { ... }` ブロックの**直後**に以下を追加する。

```css
/* ── ABEMA theme ──────────────────────────────────────────────────── */
/* デザイン参照: ABEMA DESIGN.md                                       */
/* 純黒背景・ABEMAグリーン(#00b900)/ピンク(#ff0077)・ゴシック体         */
.abema {
  /* Surface */
  --bg_lv1:       #1a1a1a;               /* カード / モーダル (ABEMA Surface)  */
  --bg_lv2:       #000000;               /* ページ背景 (純黒)                  */

  /* Brand */
  --theme:        #00b900;               /* CTA / active (ABEMA Green)         */
  --accent:       #ff0077;               /* タイトル / KPI (ABEMA Pink)        */

  /* Text */
  --main_text:    #ffffff;               /* 本文テキスト (Text Primary)        */
  --sub_text_lv1: rgba(255,255,255,0.7); /* 補足テキスト (Text Secondary)      */
  --sub_text_lv2: rgba(255,255,255,0.38);/* キャプション (Text Disabled)       */

  /* Border */
  --stroke_lv1:   rgba(255,255,255,0.2); /* 強調罫線                           */
  --stroke_lv2:   rgba(255,255,255,0.12);/* カード枠線 (ABEMA Border)          */

  /* State — positive (ABEMA Green 系) */
  --pos_bg:       rgba(0,185,0,0.18);
  --pos_text:     #4dff4d;

  /* State — negative (ABEMA Danger 系) */
  --neg_bg:       rgba(229,57,53,0.18);
  --neg_text:     #ff6b6b;

  /* State — neutral (ABEMA Warning 系) */
  --neu_bg:       rgba(255,152,0,0.18);
  --neu_text:     #ffb74d;
}
```

---

## TH-2: globals.css — フォントファミリー & フォームオーバーライド

同じく `app/globals.css` の `@layer base { ... }` 内、`.dark select, ...` ブロックの**直後**に追加する。

### フォントファミリー

ABEMAは `CopyRight`（独自フォント）+ `Hiragino Sans` + `BIZ UDGothic` + `Meiryo` を使用。  
`CopyRight` は非公開フォントのため除外し、以下のフォールバックスタックを適用する。

```css
/* ABEMA テーマ: フォントファミリー */
.abema {
  font-family: "Hiragino Sans", "BIZ UDGothic", Meiryo, sans-serif;
}
```

### フォームオーバーライド（`.dark` と同様の処理）

```css
/* ABEMA テーマ: フォーム要素のカラースキーム強制 */
.abema select,
.abema input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="submit"]):not([type="button"]):not([type="reset"]),
.abema textarea {
  background-color: var(--bg_lv1);
  color: var(--main_text);
  color-scheme: dark;
}

.abema select option {
  background-color: var(--bg_lv1);
  color: var(--main_text);
}
```

---

## TH-3: tailwind.config.ts — darkMode 更新

対象ファイル: `tailwind.config.ts`

現在の `darkMode: 'class'` は `.dark` クラスのみを `dark:` ユーティリティの起動条件とする。  
`.abema` もダーク系テーマなので、`.abema` クラス時も `dark:` ユーティリティが有効になるよう変更する。

```ts
// 変更前
darkMode: 'class',

// 変更後
darkMode: ['selector', ':is(.dark, .abema) &'],
```

**注意事項**:
- この変更で既存の `dark:` ユーティリティは変更なし（`.dark` クラス時に引き続き有効）
- `.abema` クラスが `<html>` に付くと、すべての `dark:bg-*` / `dark:text-*` も有効になる
- Tailwind CSS v3.3+ の selector strategy を使用（本プロジェクトは v3 系）

---

## TH-4: ThemeProvider.tsx — `'abema'` 型対応

対象ファイル: `app/(protected)/_components/ThemeProvider.tsx`

### 変更点 1: `Theme` 型に `'abema'` 追加

```tsx
// 変更前
export type Theme = 'light' | 'dark' | 'system'

// 変更後
export type Theme = 'light' | 'dark' | 'system' | 'abema'
```

### 変更点 2: `applyTheme` 関数を `'abema'` 対応に更新

```tsx
// 変更前
function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else if (theme === 'light') {
    root.classList.remove('dark')
  } else {
    // system
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    if (prefersDark) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }
}

// 変更後
function applyTheme(theme: Theme) {
  const root = document.documentElement
  // 先に両クラスをリセット
  root.classList.remove('dark', 'abema')

  if (theme === 'dark') {
    root.classList.add('dark')
  } else if (theme === 'abema') {
    root.classList.add('abema')
  } else if (theme === 'light') {
    // 何も付けない
  } else {
    // system: OS設定に従う
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    if (prefersDark) {
      root.classList.add('dark')
    }
  }
}
```

### 変更点 3: localStorage バリデーションに `'abema'` を追加

```tsx
// 変更前
if (stored === 'light' || stored === 'dark' || stored === 'system') {
  setThemeState(stored)
}

// 変更後
if (stored === 'light' || stored === 'dark' || stored === 'system' || stored === 'abema') {
  setThemeState(stored)
}
```

---

## TH-5: settings/page.tsx — テーマ選択肢 UI 追加

対象ファイル: `app/(protected)/settings/page.tsx`

### 変更点: `THEME_OPTIONS` 配列に `abema` エントリを追加

```tsx
// 変更前
const THEME_OPTIONS: { value: Theme; label: string; icon: string }[] = [
  { value: 'light',  label: 'ライト',       icon: '☀️' },
  { value: 'dark',   label: 'ダーク',       icon: '🌙' },
  { value: 'system', label: 'システム設定', icon: '💻' },
]

// 変更後
const THEME_OPTIONS: { value: Theme; label: string; icon: string }[] = [
  { value: 'light',  label: 'ライト',       icon: '☀️' },
  { value: 'dark',   label: 'ダーク',       icon: '🌙' },
  { value: 'system', label: 'システム設定', icon: '💻' },
  { value: 'abema',  label: 'ABEMA',        icon: '📺' },
]
```

### ボタングリッド変更（3列→4列）

`grid-cols-3` → `grid-cols-4` に変更する（4つのテーマボタンを横一列に並べる）。

```tsx
// 変更前
<div className="grid grid-cols-3 gap-3">

// 変更後
<div className="grid grid-cols-4 gap-2">
```

---

## デプロイ計画（step6a）

### コピー対象ファイル

```
app/globals.css                                        （TH-1 + TH-2）
tailwind.config.ts                                     （TH-3）
app/(protected)/_components/ThemeProvider.tsx          （TH-4）
app/(protected)/settings/page.tsx                      （TH-5）
app/(protected)/layout.tsx                             （必須3点セット）
```

### コミットメッセージ

```
feat: ABEMAテーマ追加（純黒/グリーン/ピンク/ゴシック体）
```

---

## 実装ポイント・注意事項

### デザイントークン体系との整合性

- `.abema` クラスは `.dark` と同じ CSS カスタムプロパティを上書きするため、  
  `bg-lv1` / `text-main` / `border-s2` などのデザイントークンは自動的にABEMAカラーになる
- `bg-theme` → `#00b900`（ABEMAグリーン）が CTA・選択状態・フォーカスリングに適用される
- `text-accent` → `#ff0077`（ABEMAピンク）が見出し・成績数値に適用される

### `dark:` ユーティリティの挙動

TH-3 の tailwind.config.ts 変更により、`.abema` クラス時も `dark:bg-green-900/20` 等が有効になる。  
これはABEMAテーマが完全にダーク系であるため意図した挙動。

### フォントについて

`CopyRight`（ABEMA独自フォント）は非公開のため採用しない。  
`"Hiragino Sans"` → `"BIZ UDGothic"` → `Meiryo` のフォールバックスタックを使用。  
macOS では Hiragino Sans、Windows では BIZ UDGothic / Meiryo が適用される。

### 状態カラー（pos/neg/neu）の調整

ABEMAのカラーシステムでは Success = ABEMA Green（`#00b900`）のため、  
`--pos_bg` / `--pos_text` もグリーン系で統一する（安打・勝利の視覚的表現と相性が良い）。

---

## 実装完了後のチェックリスト

- [ ] 設定ページに「📺 ABEMA」ボタンが表示される
- [ ] ABEMA選択後、ページ背景が純黒（`#000000`）になる
- [ ] カード・フォームが `#1a1a1a` になる
- [ ] CTA ボタン（打席記録ボタン等）が ABEMAグリーン（`#00b900`）になる
- [ ] 見出し・成績数値が ABEMAピンク（`#ff0077`）になる
- [ ] ページリロード後もテーマが保持される（localStorage）
- [ ] light / dark / system テーマが引き続き正常動作する
- [ ] フォント（ゴシック体）が適用されている（macOS: Hiragino Sans）
- [ ] `CLAUDE_HANDBOOK.md` Section 10 に実装ログを追記する

---

## 優先度中（🟡）の改修ポイント

> **マクロ分析**（システム全体の機能構成・成長余地）と  
> **ミクロ分析**（個別コンポーネント・UX の細部）の両視点から抽出。

### タスク一覧（中優先度）

| ID | 内容 | 優先度 | ステータス | ファイル |
|---|---|---|---|---|
| M6-1 | テーマ切替アニメーション（クラス変更時にフェードトランジション） | 🟡 中 | ✅ 完了（`cd01566`） | `app/globals.css` |
| M6-2 | ゲーム一覧: 対戦相手・日付の検索/フィルター | 🟡 中 | ✅ 完了（実装済み） | `app/(protected)/games/page.tsx` |
| M6-3 | ダッシュボード: 安打内訳（単打/二塁打/三塁打/HR）の内訳行を追加 | 🟡 中 | ✅ 完了（`cd01566`） | `app/(protected)/dashboard/page.tsx` |
| M6-4 | 打席一覧: 打順の並び替え（↑↓ボタン） | 🟡 中 | ✅ 完了（`cd01566`） | `app/(protected)/games/[id]/at-bats/page.tsx` |
| M6-5 | エラーバウンダリ: Supabase フェッチ失敗時の全画面エラー UI | 🟡 中 | ✅ 完了（`cd01566`） | `app/(protected)/error.tsx`（新規） |
| M6-6 | 設定ページ: ログアウトボタン追加 | 🟡 中 | ✅ 完了（`cd01566`） | `app/(protected)/settings/page.tsx` |
| M6-7 | ABEMAテーマ: アクセシビリティ（ARIA補完） | 🟡 中 | ✅ 完了（`cd01566`） | `at-bats/page.tsx` / `DirectionChart.tsx` |

---

### M6-1: テーマ切替アニメーション

**概要**: `html` ルートのクラスが変わる際に背景色・文字色をフェードさせ、テーマ切替をスムーズに見せる。

**実装方針**:

```css
/* app/globals.css の :root に追加 */
html {
  transition: background-color 0.2s ease, color 0.2s ease;
}
/* テーマ内のカード・ボーダーにも伝播させる場合 */
*, *::before, *::after {
  transition: background-color 0.2s ease, border-color 0.2s ease;
}
```

**注意**: アニメーション設定後、ページ初期ロード時に `.dark`/`.abema` クラスが付くタイミングで一瞬フラッシュが起きないか確認する。`ThemeProvider` の `useEffect` で `applyTheme` を呼ぶ前に `html` に `data-theme-loaded` 属性を付与する回避策も検討。

---

### M6-2: ゲーム一覧フィルター

**概要**: `games/page.tsx` に対戦相手名（`opponent`）・年月フィルターを追加する。

**実装方針**:
- 既存の `games` state をフィルタリングする `filteredGames` useMemo を追加
- UI: 検索 input（opponent 部分一致）+ 月セレクト（`date` から年月抽出）
- ローカルフィルタリングのみ（追加 Supabase クエリ不要）

```tsx
const [searchOpponent, setSearchOpponent] = useState('')
const [filterMonth, setFilterMonth] = useState<string>('all')

const filteredGames = useMemo(() => {
  return games
    .filter(g => !searchOpponent || g.opponent?.includes(searchOpponent))
    .filter(g => filterMonth === 'all' || g.date.startsWith(filterMonth))
}, [games, searchOpponent, filterMonth])
```

---

### M6-3: ダッシュボード安打内訳

**概要**: ダッシュボードの打撃成績グリッドに `1B / 2B / 3B / HR` の内訳行を追加する。

**実装方針**: `calcBattingStats` は既存の `hit/double/triple/hr` カウントを返している。ダッシュボードの server component でそれを受け取り、既存の 7 列グリッドの下に 4 列グリッドを追加する。

```tsx
<div className="grid grid-cols-4 gap-2 pt-3 border-t border-s2 text-center text-xs">
  <div><div className="font-bold text-main">{singles}</div><div className="text-sub2">単打</div></div>
  <div><div className="font-bold text-main">{doubles}</div><div className="text-sub2">二塁打</div></div>
  <div><div className="font-bold text-main">{triples}</div><div className="text-sub2">三塁打</div></div>
  <div><div className="font-bold text-accent">{hrs}</div><div className="text-sub2">本塁打</div></div>
</div>
```

---

### M6-4: 打席並び替え

**概要**: `at-bats/page.tsx` の打席リストで、打順（`order` 列）を手動で変更できるようにする。

**実装方針**:
- 現状 `order` は INSERT 時に `Math.max(...orders) + 1` で自動付与
- ↑/↓ ボタンを各打席行に追加し、クリック時に隣接打席と `order` を swap → Supabase UPDATE ×2
- ドラッグ&ドロップ（`@dnd-kit`）は過剰実装になるため採用しない。シンプルな矢印ボタン方式を推奨。

```tsx
const handleMoveUp = async (atBatId: string, currentOrder: number) => {
  const prev = atBats.find(a => a.order === currentOrder - 1)
  if (!prev) return
  await Promise.all([
    supabase.from('at_bats').update({ order: currentOrder - 1 }).eq('id', atBatId),
    supabase.from('at_bats').update({ order: currentOrder }).eq('id', prev.id),
  ])
  fetchAtBats()
}
```

---

### M6-5: エラーバウンダリ

**概要**: Supabase クエリ失敗・認証切れ時に、ブランク画面ではなく適切なエラーメッセージを表示する。

**実装方針**:
- `app/(protected)/error.tsx`（Next.js の規約ファイル）を新規作成
- Client Component として `'use client'` 宣言 + `error` / `reset` props を受け取る標準パターンを使用

```tsx
// app/(protected)/error.tsx
'use client'
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center">
      <p className="text-neg-t font-medium">データの取得に失敗しました</p>
      <p className="text-sm text-sub2">{error.message}</p>
      <button onClick={reset} className="btn px-4 py-2 bg-theme text-white rounded-lg text-sm">
        再試行
      </button>
    </div>
  )
}
```

---

### M6-6: 設定ページ ログアウトボタン

**概要**: `settings/page.tsx` にログアウトボタンを追加する。現状ログアウト手段が UI 上に存在しない。

**実装方針**:

```tsx
const handleLogout = async () => {
  await supabase.auth.signOut()
  router.push('/login')
}
```

- プロフィールセクションの下に「アカウント」セクションを追加し、ログアウトボタン（`bg-neg text-neg-t` スタイル）を配置する。
- 誤タップ防止のため確認ダイアログ（`window.confirm`）を挟む。

---

### M6-7: ABEMAテーマ アクセシビリティ対応

**概要**: ABEMAテーマは純黒背景（`#000000`）に白テキスト（`#ffffff`）の高コントラスト構成だが、  
`--sub_text_lv2: rgba(255,255,255,0.38)` はコントラスト比 2.2:1 程度（WCAG AA 未達）。

**確認事項**:
- `rgba(255,255,255,0.38)` 用途（キャプション・disabled状態）はインタラクティブ要素でない前提で許容範囲内と判断する（装飾テキスト扱い）
- アイコンのみのボタン（close ×、↑↓ など）に `aria-label` が付与されているか確認する
- `<button>` に `type="button"` が明示されているか確認する（フォーム内での意図しない submit 防止）

**対応範囲**:
- `at-bats/page.tsx`: 各アイコンボタンに `aria-label` 追加
- `stats/page.tsx`: DirectionChart SVG に `role="img" aria-label="打球方向チャート"` 追加

---

## 優先度低（🟢）の改修ポイント

> **複合分析**（ユーザー体験・データ活用・拡張性）から抽出した将来的な改善候補。

### タスク一覧（低優先度）

| ID | 内容 | 優先度 | ファイル |
|---|---|---|---|
| L6-1 | シーズン管理: シーズン年度の追加・切替 UI | 🟢 低 | `app/(protected)/settings/page.tsx` + DB |
| L6-2 | データエクスポート: 全打席データの CSV ダウンロード | 🟢 低 | `app/(protected)/stats/page.tsx` |
| L6-3 | マルチシーズン比較: 年度間の打率/OPS 推移グラフ | 🟢 低 | `app/(protected)/dashboard/page.tsx` |
| L6-4 | PWA フェーズ2: IndexedDB オフラインキュー + バックグラウンド同期 | 🟢 低 | `app/service-worker.ts`（新規） |
| L6-5 | Supabase クエリ最適化: `React.cache()` による重複フェッチ排除 | 🟢 低 | `lib/supabase/` 各 query ファイル |
| L6-6 | 統計テキストコピー: 現在のシーズン名・テーマ名を含むコピー文生成 | 🟢 低 | `app/(protected)/stats/page.tsx` |

---

### L6-1: シーズン管理

**概要**: 現状は全打席・全試合が単一シーズン扱い。年度（season_year）カラムを `games` テーブルに追加し、設定画面でシーズン切替を可能にする。

**実装方針（概略）**:
1. DB: `games` テーブルに `season_year smallint DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)` を追加
2. `settings/page.tsx`: シーズン年度セレクト（現シーズン: 2025 など）と「新シーズン開始」ボタン
3. 各ページ: グローバルな `seasonYear` state を `ThemeContext` と同様の Context で管理し、Supabase クエリに `.eq('season_year', seasonYear)` を追加

**注意**: 既存レコードへのデフォルト値付与 migration が必要。`UPDATE games SET season_year = 2025 WHERE season_year IS NULL;`

---

### L6-2: CSVエクスポート

**概要**: `stats/page.tsx` の分析タブにダウンロードボタンを追加し、全打席データを CSV で出力する。

**実装方針**:

```tsx
const handleExportCSV = () => {
  const headers = ['日付', '対戦相手', '打順', '結果', 'RBI', '方向', '最終カウント']
  const rows = allAtBats.map(ab => [
    ab.game_date, ab.opponent, ab.order, ab.result_type,
    ab.rbi_count ?? 0, ab.direction ?? '',
    ab.count_balls !== null ? `${ab.count_balls}B-${ab.count_strikes}S` : ''
  ])
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = 'batting_stats.csv'; a.click()
}
```

BOM (`﻿`) を先頭に付けて Excel での文字化けを防ぐ。

---

### L6-3: マルチシーズン比較

**概要**: L6-1（シーズン管理）実装後に有効になる機能。ダッシュボード or 統計ページに年度別打率/OPS の折れ線グラフを追加する。

**実装方針**: `games` の `season_year` でグループして集計し、`recharts` の `LineChart` でシーズン数だけ `<Line>` を重ねる。L6-1 が前提条件。

---

### L6-4: PWA フェーズ2（オフラインキュー）

**概要**: 既存 PWA（フェーズ1: キャッシュ・インストール）の拡張。オフライン時の打席入力を IndexedDB に一時保存し、オンライン復帰時に自動同期する。

**実装方針**:
- Service Worker で `fetch` イベントをインターセプト
- Supabase INSERT が失敗した場合 → IndexedDB（`idb-keyval` 等）にキューイング
- `online` イベント発火時にキューを flush → Supabase INSERT
- UI: 「オフライン記録 N 件が保留中」バナーを `layout.tsx` に追加

**依存**: `idb-keyval` パッケージ追加が必要（`npm install idb-keyval`）

---

### L6-5: Supabase クエリ最適化

**概要**: ダッシュボード・stats ページ・games ページがそれぞれ独立して Supabase クエリを発行しており、同一データへの重複フェッチが発生している可能性がある。

**実装方針**:
- Next.js 14 の `React.cache()` を使用してサーバーサイドで同一リクエストをメモ化
- ただし現状の `(protected)` 配下は Client Components が中心のため、サーバーコンポーネント化が前提条件となる
- 短期: 各 page の `useEffect` 内クエリを `React Query` (`@tanstack/react-query`) で管理してキャッシュ統一を図る方が現実的

---

### L6-6: 統計コピーテキスト

**概要**: `stats/page.tsx` に「テキストでコピー」ボタンを追加し、SNS 投稿用の打撃成績文字列を生成する。

**実装方針**:

```tsx
const copyText = `【2025年シーズン成績】
打率 ${fmtAvg(batting.avg)} / OPS ${fmtDec(batting.ops)}
${batting.hits}安打 ${batting.hr}本塁打 ${batting.rbi}打点
#草野球 #baseball`

navigator.clipboard.writeText(copyText)
```

テーマが ABEMA の場合は絵文字 `📺` をプレフィックスに付けるなどの遊び心も可。

---

---

## CH-1: 打率推移グラフ — 試合別タブから分析タブへ移動・PC全幅表示

対象ファイル: `app/(protected)/stats/page.tsx`

### 変更概要

- **移動元**: タブ2（試合別）の `{tab === 'per-game' && ...}` 内の「打率推移グラフ」ブロック（現 lines 441–500 付近）
- **移動先**: タブ6（分析）の「安打種別ドーナツ」の**直後**
- **試合別タブの変更**: 打率推移グラフブロックを削除し、試合別テーブルのみを残す

### 現在の分析タブ コンテナ構造

```tsx
// 現状: 2カラムグリッド
<div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
  {/* 1. 安打種別ドーナツ — lg:col-span-1 */}
  {/* OPS推移 — lg:col-span-1（CH-2で全幅化） */}
  {/* 試合別 RBI/HR */}
  {/* 勝敗別打率 */}
  {/* ERA トレンド */}
  {/* 月別打率 */}
  {/* 球場別成績 */}
</div>
```

### 変更後の配置順（分析タブ）

```
1. 安打種別ドーナツ（lg:col-span-1 — 変更なし）
2. [新] 打率推移グラフ（lg:col-span-2 — 全幅）← ここに挿入
3. OPS推移（lg:col-span-2 — CH-2で全幅化）
4. 試合別 RBI/HR
5. 勝敗別打率
6. ERA トレンド
7. 月別打率
8. 球場別成績
```

### 打率推移グラフのチャートデータ計算

分析タブ内の `sortedGames` は既に存在するため、以下を追加定義してから JSX に埋め込む:

```tsx
// 分析タブの (() => { ... }) 内、既存の sortedGames 定義の直後に追加
const avgChartData = sortedGames.reduce((acc, game) => {
  const prev = acc[acc.length - 1]
  const gStats = calcBattingStats(game.at_bats)
  const cumAB = (prev?.cumAB ?? 0) + gStats.ab
  const cumHits = (prev?.cumHits ?? 0) + gStats.hits
  return [...acc, {
    date: `${parseInt(game.game_date.split('-')[1])}/${parseInt(game.game_date.split('-')[2])}`,
    cumAvg: cumAB > 0 ? cumHits / cumAB : null,
    gameAvg: gStats.ab > 0 ? gStats.hits / gStats.ab : null,
    cumAB, cumHits,
    ab: gStats.ab, hits: gStats.hits,
  }]
}, [] as any[])
```

### 打率推移グラフ JSX（分析タブ内・安打種別の直後に挿入）

```tsx
{/* 打率推移 — PC全幅 */}
{sortedGames.length >= 3 && (
  <div className={`${card} p-5 lg:col-span-2`}>
    <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide mb-3">打率推移</h2>
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={avgChartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border_lv2)" />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }} />
        <YAxis
          tickFormatter={(v) => fmtAvg(v)}
          tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }}
          domain={[0, 1]}
        />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null
            const cum = payload.find(p => p.dataKey === 'cumAvg')
            const game = payload.find(p => p.dataKey === 'gameAvg')
            const gameEntry = avgChartData.find((d: any) => d.date === label)
            return (
              <div className="bg-lv1 border border-s2 rounded-lg px-3 py-2 text-xs shadow-sm">
                <div className="font-semibold text-main mb-1">{label}</div>
                {cum?.value != null && <div className="text-sub1">累積 {fmtAvg(cum.value as number)}</div>}
                {game?.value != null && gameEntry && (
                  <div className="text-sub2">単試合 {fmtAvg(game.value as number)}（{gameEntry.ab}打数{gameEntry.hits}安打）</div>
                )}
              </div>
            )
          }}
        />
        <Line type="monotone" dataKey="cumAvg" stroke="var(--theme)" strokeWidth={2}
          dot={{ r: 3, fill: 'var(--theme)' }} connectNulls />
        <Line type="monotone" dataKey="gameAvg" stroke="var(--sub_text_lv2)" strokeWidth={1.5}
          strokeDasharray="4 2" dot={{ r: 2, fill: 'var(--sub_text_lv2)' }} connectNulls />
      </LineChart>
    </ResponsiveContainer>
    <p className="text-xs text-sub2 text-right mt-1">実線: 累積打率　破線: 単試合打率</p>
  </div>
)}
```

### 試合別タブの変更（打率推移ブロック削除）

`{tab === 'per-game' && ...}` 内の以下ブロックを**削除**する（テーブルは残す）:

```tsx
// 削除対象: lines 441–500 付近
{/* 打率推移グラフ */}
{games.length < 3 ? (
  <div ...>試合数が増えると推移グラフが表示されます</div>
) : (
  <div className="bg-lv1 ...">
    <h2>打率推移</h2>
    <ResponsiveContainer ...>
      <LineChart ...>...</LineChart>
    </ResponsiveContainer>
  </div>
)}
```

---

## CH-2: OPS推移グラフ — 分析タブでPC全幅表示

対象ファイル: `app/(protected)/stats/page.tsx`

### 変更概要

分析タブ内の「OPS 推移」ブロックに `lg:col-span-2` を追加し、PC表示で全幅1ブロックに変更する。  
高さを `160` → `200` に拡大し、PC表示での可読性を向上させる。

### 変更前

```tsx
{sortedGames.length >= 2 && (
  <div className={`${card} p-5`}>
    <h2 ...>OPS 推移</h2>
    <ResponsiveContainer width="100%" height={160}>
```

### 変更後

```tsx
{sortedGames.length >= 2 && (
  <div className={`${card} p-5 lg:col-span-2`}>
    <h2 ...>OPS 推移</h2>
    <ResponsiveContainer width="100%" height={200}>
```

**変更点のみ**: `p-5` → `p-5 lg:col-span-2`、height `160` → `200`

---

## CH-1・CH-2 デプロイ計画（step6b）

### コピー対象ファイル

```
app/(protected)/stats/page.tsx    （CH-1 + CH-2）
app/(protected)/layout.tsx        （必須3点セット）
app/globals.css                   （必須3点セット）
tailwind.config.ts                （必須3点セット）
```

### コミットメッセージ

```
refactor: 打率推移を分析タブへ移動・OPS推移PC全幅化
```

---

## FX-1: ABEMAテーマ ダッシュボード グリッド横幅オーバー修正

対象ファイル: `app/(protected)/dashboard/page.tsx`

### 問題

ABEMAテーマ（Hiragino Sans / BIZ UDGothic）はデフォルトフォントより字幅が広い。  
ダッシュボードの「チーム戦績」グリッド（7列）および「シーズン打撃成績」グリッドが、  
スマホ幅（375px 基準）で横幅オーバーし、右端の列が `...` 表示になって見えない。

### 調査箇所

```
dashboard/page.tsx の以下クラスを確認する:
- 7列グリッド（打率/打数/安打/本塁打/打点/得点/盗塁）の `text-sm` / `font-bold` クラス
- シーズン打撃成績カードの数値・ラベルのフォントサイズ
```

### 実装方針

- `.abema` テーマ時のみフォントサイズを縮小する Tailwind クラスを当てる。  
  `abema:` セレクターは Tailwind v3 の selector strategy 上 `dark:` と同様に使えるため、  
  `dark:text-xs` の代わりに `dark:text-xs` の `.abema` 版 (`abema:text-xs`) を利用可能。
- ただし現状の tailwind.config.ts は `':is(.dark, .abema) &'` で両クラスを同一視しているため、  
  **abema 単独でのユーティリティ分岐は現状不可**。  
  → 代替案: グリッドの数値テキストを `text-sm` → `text-xs`、ラベルを `text-[10px]` に縮小する。  
    light / dark / system テーマでも視認性は保たれる（グリッドが密なため xs でも十分）。

### 変更対象クラス例

```tsx
// 変更前（数値）
<div className="text-sm font-bold text-accent">...</div>
// 変更後
<div className="text-xs font-bold text-accent">...</div>

// 変更前（ラベル）
<div className="text-xs text-sub2">...</div>
// 変更後
<div className="text-[10px] text-sub2">...</div>
```

**注意**: 安打内訳行（M6-3 追加分）も同様に縮小対象。

---

## FX-2: ABEMAテーマ ダッシュボード「直近5試合」2行化修正

対象ファイル: `app/(protected)/dashboard/page.tsx`

### 問題

直近5試合の各行テキスト（日付・対戦相手・スコア・勝敗バッジ）が ABEMAテーマ時に  
フォント幅増大により折り返し2行になる。他テーマでは1行に収まっている。

### 実装方針

- 直近5試合リスト行の `text-sm` を `text-xs` に縮小する。
- 日付テキストを `text-xs` → `text-[11px]` 等でより小さくする。
- または `truncate` / `min-w-0` の追加で折り返しを抑制する。
- スコア表示部は固定幅（`w-*` / `shrink-0`）に変更し、flex-wrap を防ぐ。

### 変更対象クラス例

```tsx
// 直近5試合 各行コンテナ
// 変更前
<div className="flex items-center justify-between text-sm">
// 変更後
<div className="flex items-center justify-between text-xs gap-1">

// 日付・対戦相手テキスト
// 変更前
<span className="text-sub2">4/5</span>
// 変更後
<span className="text-sub2 text-[11px] shrink-0">4/5</span>

// スコア部分
// 変更前
<span className="font-bold">3-2</span>
// 変更後
<span className="font-bold shrink-0">3-2</span>
```

---

## FX-3: テーマ追加時スマホ横幅チェックルール（プロジェクト鉄則追加）

対象ファイル: `001_docs/CLAUDE_HANDBOOK.md`

### 問題の背景

ABEMAテーマ追加時に、フォントファミリー変更（ゴシック体）によって字幅が広くなり、  
スマホ（375px）で横幅オーバーや折り返しが発生した。  
今後も新テーマ追加時に同様の問題が起きる可能性があるため、**プロジェクトの鉄則**として  
「テーマ追加時はスマホ横幅チェックを必須とする」ルールを明文化する。

### CLAUDE_HANDBOOK.md への追記内容

「## 鉄則（必ず守ること）」セクション（または Section 0 に相当する冒頭ルール群）に以下を追加:

```markdown
- **テーマ追加時 スマホ横幅チェック必須**: 新テーマを追加したら、以下のダッシュボード要素がスマホ幅（375px 基準）で
  横幅オーバーしていないか必ず確認する。フォントファミリー変更は字幅増大につながるため特に注意。
  確認対象: チーム戦績グリッド / シーズン打撃成績グリッド / 直近5試合 / 安打内訳行
  対処: 問題があれば `text-xs` / `text-[10px]` へのサイズダウン・`shrink-0` の付与で対応する。
```

---

## 全タスク優先度サマリー

| ID | 内容 | 優先度 | ステータス |
|---|---|---|---|
| TH-1 | `.abema` CSSトークン追加 | 🔴 高 | ✅ 完了（`c4ac341`） |
| TH-2 | `.abema` フォント・フォームオーバーライド | 🔴 高 | ✅ 完了（`c4ac341`） |
| TH-3 | tailwind.config darkMode セレクター更新 | 🔴 高 | ✅ 完了（`c4ac341`） |
| TH-4 | ThemeProvider `abema` 対応 | 🔴 高 | ✅ 完了（`c4ac341`） |
| TH-5 | 設定UI `abema` オプション追加 | 🔴 高 | ✅ 完了（`c4ac341`） |
| CH-1 | 打率推移を分析タブへ移動・PC全幅 | 🔴 高 | ✅ 完了（`aa8525d`） |
| CH-2 | OPS推移 PC全幅化 | 🔴 高 | ✅ 完了（`aa8525d`） |
| FX-1 | ABEMAテーマ ダッシュボードグリッド横幅オーバー修正 | 🔴 高 | ✅ 完了（`33a3581`） |
| FX-2 | ABEMAテーマ 直近5試合 2行化修正 | 🔴 高 | ✅ 完了（`33a3581`） |
| FX-3 | テーマ追加時スマホ横幅チェックルール（CLAUDE_HANDBOOK.md 鉄則追加） | 🔴 高 | ✅ 完了（`33a3581`） |
| M6-1 | テーマ切替アニメーション | 🟡 中 | ✅ 完了（`cd01566`） |
| M6-2 | ゲーム一覧フィルター | 🟡 中 | ✅ 完了（実装済み） |
| M6-3 | ダッシュボード安打内訳 | 🟡 中 | ✅ 完了（`cd01566`） |
| M6-4 | 打席並び替え ↑↓ボタン | 🟡 中 | ✅ 完了（`cd01566`） |
| M6-5 | エラーバウンダリ | 🟡 中 | ✅ 完了（`cd01566`） |
| M6-6 | 設定ページ ログアウトボタン | 🟡 中 | ✅ 完了（`cd01566`） |
| M6-7 | ABEMAテーマ アクセシビリティ ARIA | 🟡 中 | ✅ 完了（`cd01566`） |
| L6-1 | シーズン管理 | 🟢 低 | ✅ 完了（`b7e2573`） |
| L6-2 | CSVエクスポート | 🟢 低 | ✅ 完了（`b7e2573`） |
| L6-3 | マルチシーズン比較 | 🟢 低 | ✅ 完了（`b7e2573`） |
| L6-4 | PWAフェーズ2 | 🟢 低 | ✅ 完了（`b7e2573`） |
| L6-5 | Supabaseクエリ最適化 | 🟢 低 | ✅ 完了（`b7e2573`） |
| L6-6 | 統計コピーテキスト | 🟢 低 | ✅ 完了（`b7e2573`） |
