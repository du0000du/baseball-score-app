# 改修プロンプト第九弾 — 試合一覧 期間フィルター & UIUX改善

> **対象**: Next.js 14 App Router / Supabase / Tailwind  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **DB変更**: なし（全改修フロントエンドのみ）  
> **デプロイ**: `DEPLOY.md` のテンプレートに従いスクリプトを作成してデプロイまで完了させること。

---

## ⚠️ 全体方針・注意事項（必ず守ること）

1. **DB・スキーマ無変更原則**: Supabase のテーブル構造・カラム・RLS ポリシーに一切手を加えない。フロントエンドのみで完結させること。
2. **機能まとめリリース**: 関連する改修は同一コミット・同一デプロイにまとめ、後から「どのコミットで何が変わったか」を追跡しやすくする。1コミット1機能群を原則とする。
3. **疎結合設計**: 新コンポーネントは props のみで親と通信し、グローバル state・Context・サードパーティ状態管理は新たに導入しない。既存の `useState` + `sessionStorage` パターンを踏襲する。
4. **デザイントークン厳守**: ハードコードカラー（`bg-blue-500` 等）は一切使わない。`CLAUDE_HANDBOOK.md` Section 5 のトークン表に従う。
5. **スマホ横幅チェック**: フォントサイズ変更・新コンポーネント追加後は必ず 375px 基準でダッシュボード要素のはみ出しを確認する。

---

## 優先度まとめ

| ID | 内容 | 優先度 | 状態 |
|---|---|---|---|
| P-1 | 試合一覧に期間フィルター追加（年別・上期/下期） | 🔴 高 | ✅ 完了 `a3c6c62` |
| P-2 | 試合一覧：フィルター状態の視認性改善（アクティブ件数バッジ・一括リセット） | 🔴 高 | ✅ 完了 `a3c6c62` |
| P-3 | ダッシュボード：打席未入力試合の警告バッジ表示 | 🟡 中 | ✅ 完了 `a3c6c62` |
| P-4 | 打席入力：「前打席をコピー」ボタン追加 | 🟡 中 | ✅ 完了 `a3c6c62` |
| P-5 | 試合一覧：打席入力済み/未入力の視覚的ステータス表示 | 🟡 中 | ✅ 完了 `a3c6c62` |
| P-6 | 試合詳細：メモ欄の直接インライン編集（ページ遷移なし） | 🟡 中 | ✅ 完了 `a3c6c62` |
| P-7 | 試合一覧：スクロール位置の復元（詳細ページから戻った時） | 🟢 低 | 未着手 |
| P-8 | 試合一覧：カレンダービュー切り替えボタン | 🟢 低 | ✅ 完了 `676da39` |
| Q-1 | 試合詳細ページから試合登録ボタンを追加 | 🔴 高 | ✅ 完了 `7474e70` |
| Q-2 | スマホビューでタブバーを画面下部固定 | 🔴 高 | ✅ 完了 `7474e70` |
| Q-3 | 打席未入力バナーをメモあり試合は除外 | 🔴 高 | ✅ 完了 `676da39` |
| Q-4 | フィルター状態を sessionStorage で永続化 | 🔴 高 | ✅ 完了 `676da39` |
| Q-5 | 全体フォントサイズをやや大きく | 🔴 高 | ✅ 完了 `676da39` |
| Q-6 | 試合登録の日付をスクロールピッカーに変更 | 🔴 高 | ✅ 完了 `96a781d` |
| Q-7 | 試合登録の日付フィールド幅はみ出し修正 | 🔴 高 | ✅ 完了 `96a781d` |
| Q-8 | スコア入力で iOS ズーム防止（font-size ≥ 16px） | 🔴 高 | ✅ 完了 `676da39` `96a781d` |
| R-1 | グローバルナビ（ダッシュボード/試合/成績/設定/ログアウト）をスマホ画面下部に固定 | 🔴 高 | ✅ 完了 `b757fd2` |
| R-2 | 試合登録の年セレクタを「現在 -20 年 〜 現在 +5 年」に拡大 | 🔴 高 | ✅ 完了 `b757fd2` |
| R-3 | 試合一覧の各カードに「ひとことメモ」1 行目の先頭 10 文字程度を引用表示 | 🔴 高 | ✅ 完了 `b757fd2` |
| R-4 | 試合一覧の各カードに「打順・守備位置」と「投手成績サマリ」を追記 | 🔴 高 | ✅ 完了 `b757fd2` |
| R-5 | 試合登録の試合日デフォルトを「直前に登録した試合日」にする（localStorage 記憶） | 🔴 高 | ✅ 完了 `b757fd2` |
| R-6 | /stats 内タブ（シーズン累計/試合別/打席ログ/投手成績/打球方向/分析）が R-1 下部ナビと衝突し非表示になっている問題を解消 | 🔴 高 | ✅ 完了 `c654f2c` |
| R-7 | PWA standalone モード（ホーム画面追加後の Web アプリ化）で R-1 下部ナビの左端（ダッシュボード）と右端（ログアウト）が画面端で見切れる問題を、safe-area-inset で解消 | 🔴 高 | ✅ 完了 `8b60432` |

---

## 🔴 優先度：高

---

━━━━━━━━━━━━━━━━
【P-1】🔴 優先度：高
試合一覧に期間フィルター追加（年別・上期/下期）
対象ファイル: `app/(protected)/games/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

試合数が増えるにつれ、「先週どこまで入力したか」を確認するためのスクロール量が増大している。年単位・上期（1〜6月）・下期（7〜12月）で絞り込めるようにすることで、入力作業の再開地点を素早く特定できるようにする。

### 実装内容

実装前に必ずファイルを Read して現在の JSX・state 構造を確認すること。

#### ① 型定義と state 追加

```tsx
// 'all' | 'YYYY' | 'YYYY-H1' | 'YYYY-H2'
type PeriodFilter = string

// useState 追加（既存 state の下に追記）
const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all')
```

#### ② 期間オプションを動的生成（useMemo）

```tsx
const periodOptions = useMemo(() => {
  const years = new Set<number>()
  for (const g of games) {
    years.add(parseInt(g.game_date.slice(0, 4)))
  }
  const opts: { value: string; label: string }[] = []
  const sortedYears = Array.from(years).sort((a, b) => b - a)
  for (const y of sortedYears) {
    opts.push({ value: `${y}`,     label: `${y}年` })
    opts.push({ value: `${y}-H1`, label: `${y}年 上期（1〜6月）` })
    opts.push({ value: `${y}-H2`, label: `${y}年 下期（7〜12月）` })
  }
  return opts
}, [games])
```

#### ③ フィルター関数（matchPeriod）

```tsx
function matchPeriod(gameDate: string, filter: PeriodFilter): boolean {
  if (filter === 'all') return true
  const y = parseInt(gameDate.slice(0, 4))
  const m = parseInt(gameDate.slice(5, 7))  // 1〜12
  if (filter.endsWith('-H1')) {
    return y === parseInt(filter.split('-')[0]) && m >= 1 && m <= 6
  }
  if (filter.endsWith('-H2')) {
    return y === parseInt(filter.split('-')[0]) && m >= 7 && m <= 12
  }
  return y === parseInt(filter)
}
```

#### ④ filteredGames の絞り込みに追加

```tsx
// 既存の filteredGames useMemo に追記
const filteredGames = useMemo(() => {
  return games.filter(g => {
    const needle = searchText.trim().normalize('NFKC').toLowerCase()
    const hay = g.opponent.normalize('NFKC').toLowerCase()
    const matchText    = needle === '' || hay.includes(needle)
    const matchResult  = resultFilter === 'all' || g.result === resultFilter
    const matchStadium = stadiumFilter === '' || g.stadium === stadiumFilter
    const matchPd      = matchPeriod(g.game_date, periodFilter)   // ← 追加
    return matchText && matchResult && matchStadium && matchPd
  })
}, [games, searchText, resultFilter, stadiumFilter, periodFilter])
```

#### ⑤ isFiltered 判定に追加

```tsx
const isFiltered = searchText.trim() !== '' || resultFilter !== 'all' || stadiumFilter !== '' || periodFilter !== 'all'
```

#### ⑥ フィルターバー UI に期間セレクト追加

球場フィルターの直前（`{stadiums.length > 0 && ...}` の前）に追記：

```tsx
{periodOptions.length > 0 && (
  <select
    value={periodFilter}
    onChange={e => setPeriodFilter(e.target.value)}
    className="text-xs border border-s2 rounded-lg px-2 py-1 bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme"
  >
    <option value="all">期間: すべて</option>
    {periodOptions.map(opt => (
      <option key={opt.value} value={opt.value}>{opt.label}</option>
    ))}
  </select>
)}
```

#### ⑦ スタイル補足

- 既存の球場セレクトと同じ `text-xs border border-s2 rounded-lg px-2 py-1 bg-lv1 text-main` クラスで統一する
- セレクトの横並びが崩れる場合は外側の `div` に `flex-wrap` が付いていることを確認する（現行コードの `flex items-center gap-2 flex-wrap` で対応済みのはず）

---

━━━━━━━━━━━━━━━━
【P-2】🔴 優先度：高
試合一覧：フィルター一括リセットボタン追加
対象ファイル: `app/(protected)/games/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

現状、複数のフィルターをかけた後に全解除するには各フィルターを個別に操作する必要がある。1タップで全リセットできるボタンを追加する。

### 実装内容

```tsx
// リセット関数
const resetFilters = () => {
  setSearchText('')
  setResultFilter('all')
  setStadiumFilter('')
  setPeriodFilter('all')   // P-1 と同時実装
}
```

検索件数表示（`{isFiltered && <span>...件 / 全...件</span>}`）の右隣に追加：

```tsx
{isFiltered && (
  <>
    <span className="text-xs text-sub2 whitespace-nowrap shrink-0">
      {filteredGames.length}件 / 全{games.length}件
    </span>
    <button
      onClick={resetFilters}
      className="text-xs text-theme underline underline-offset-2 whitespace-nowrap shrink-0 hover:opacity-70"
    >
      リセット
    </button>
  </>
)}
```

### デプロイ

P-1 と P-2 は同一ファイルのため1コミットにまとめる。

コミットメッセージ: `feat: games list period filter + reset button (P-1, P-2)`

含めるファイル:
- `app/(protected)/games/page.tsx`
- `app/(protected)/layout.tsx`
- `app/globals.css`
- `tailwind.config.ts`

スクリプト名: `push-step9a.sh` / `run-step9a.bat`

---

## 🟡 優先度：中

---

━━━━━━━━━━━━━━━━
【P-3】🟡 優先度：中
ダッシュボード：打席未入力試合の警告バッジ表示
対象ファイル: `app/(protected)/dashboard/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

「あの試合の打席をまだ入力してない」という見落としが発生しやすい。ダッシュボードに「打席未入力の試合が X件あります」というバナーを表示することで、データの抜け漏れを防ぐ。

### 実装内容

- Supabase から `games` を `select('id, game_date, opponent, at_bats(id)')` で取得（ダッシュボード側の既存クエリを拡張）
- `at_bats` が空配列の試合を「未入力試合」とカウント
- 未入力が1件以上ある場合、ページ上部にバナーを表示

```tsx
// 未入力試合の件数を算出
const unrecordedCount = games.filter(g => (g.at_bats ?? []).length === 0).length

// バナー表示（ダッシュボード上部 h1 の下に追加）
{unrecordedCount > 0 && (
  <div className="flex items-center justify-between gap-3 bg-neu/30 border border-neu/50 rounded-xl px-4 py-3">
    <div className="flex items-center gap-2">
      <span className="text-neu-t text-lg">⚠️</span>
      <span className="text-sm text-neu-t font-medium">
        打席未入力の試合が {unrecordedCount} 件あります
      </span>
    </div>
    <Link href="/games" className="text-xs text-theme font-medium underline underline-offset-2 whitespace-nowrap shrink-0">
      試合一覧へ
    </Link>
  </div>
)}
```

---

━━━━━━━━━━━━━━━━
【P-4】🟡 優先度：中
打席入力：「前打席をコピー」ボタン追加
対象ファイル: `app/(protected)/games/[id]/at-bats/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

連続してゴロアウトや三振が続くとき、同じ結果を何度も入力するのが手間。直前に入力した打席の result_type / direction だけを次の打席フォームに初期値として流し込む「前打席をコピー」ボタンを追加する。

### 実装内容

- 既存の打席一覧（`atBats` 配列）の最後のアイテムから `result_type` と `direction` を取得
- フォームの `selectedResult` / `selectedDirection` state をそれぞれセットする
- ボタンは `atBats.length > 0` のときのみ表示する

```tsx
{atBats.length > 0 && (
  <button
    type="button"
    onClick={() => {
      const last = atBats[atBats.length - 1]
      setSelectedResult(last.result_type)
      setSelectedDirection(last.direction ?? null)
    }}
    className="text-xs text-theme border border-theme/40 rounded-lg px-3 py-1.5 hover:bg-theme/10 transition-colors"
  >
    前打席をコピー（{RESULT_TYPE_SHORT[atBats[atBats.length - 1].result_type]}）
  </button>
)}
```

フォームの「リセット」ボタンや打席番号表示の横に並べて配置する。

---

━━━━━━━━━━━━━━━━
【P-5】🟡 優先度：中
試合一覧：打席入力済み/未入力の視覚ステータス表示
対象ファイル: `app/(protected)/games/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

試合一覧で「どの試合の打席を入力したか / まだか」が一目で判断できない。現在は `at_bats(*)` を取得済み（U-3 実装済み）なので、追加のクエリなしに実現できる。

### 実装内容

現在の `AtBatStats` コンポーネントを拡張し、`atBats.length === 0` のとき `記録なし` を `text-sub2` で表示しているのを、以下のように変更する：

```tsx
// 現行
if (atBats.length === 0) {
  return <span className="text-sm text-sub2">記録なし</span>
}

// 変更後：未入力ステータスを警告色で表示
if (atBats.length === 0) {
  return (
    <span className="text-xs text-neu-t bg-neu/20 rounded-md px-1.5 py-0.5 font-medium shrink-0">
      未入力
    </span>
  )
}
```

これにより「未入力」試合が黄色バッジで一覧上ですぐ識別できる。

---

━━━━━━━━━━━━━━━━
【P-6】🟡 優先度：中
試合詳細：メモ欄のインライン編集
対象ファイル: `app/(protected)/games/[id]/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

試合のメモを更新するためには「編集」ページに遷移する必要があり、メモ1行のためにページ移動が発生している。試合詳細ページ内でインライン編集できるようにすることでタップ数を削減する。

### 実装内容

- `isEditingNote` という boolean state を追加
- メモ表示エリアをクリック/タップすると `<textarea>` に切り替わる
- 保存ボタンで Supabase を `update` してインプレースで反映する
- キャンセルで元の値に戻す

```tsx
const [isEditingNote, setIsEditingNote] = useState(false)
const [noteText, setNoteText] = useState(game?.notes ?? '')

// 表示部分
{isEditingNote ? (
  <div className="space-y-2">
    <textarea
      value={noteText}
      onChange={e => setNoteText(e.target.value)}
      rows={3}
      className="w-full text-sm border border-s2 rounded-lg px-3 py-2 bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme resize-none"
    />
    <div className="flex gap-2">
      <button
        onClick={async () => {
          await supabase.from('games').update({ notes: noteText }).eq('id', game.id)
          setIsEditingNote(false)
        }}
        className="text-xs bg-theme text-white rounded-lg px-3 py-1.5 hover:opacity-90"
      >保存</button>
      <button
        onClick={() => { setNoteText(game.notes ?? ''); setIsEditingNote(false) }}
        className="text-xs bg-lv2 text-main border border-s2 rounded-lg px-3 py-1.5"
      >キャンセル</button>
    </div>
  </div>
) : (
  <button
    onClick={() => setIsEditingNote(true)}
    className="w-full text-left text-sm text-main hover:bg-lv2 rounded-lg px-2 py-1 transition-colors group"
  >
    {game.notes
      ? <span>{game.notes}</span>
      : <span className="text-sub2">メモを追加（タップして編集）</span>
    }
    <span className="ml-2 text-xs text-theme opacity-0 group-hover:opacity-100 transition-opacity">✏️ 編集</span>
  </button>
)}
```

---

## 🟢 優先度：低

---

━━━━━━━━━━━━━━━━
【P-7】🟢 優先度：低
試合一覧：詳細ページから戻った時のスクロール位置復元
対象ファイル: `app/(protected)/games/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

試合一覧の下の方にある試合の詳細を開いて戻ると、一覧が先頭に戻ってしまう。元の位置に戻ることで「どこまで確認したか」を維持できる。

### 実装内容

`sessionStorage` にスクロール位置を保存し、ページ復元時にスクロールを復元する。

```tsx
// ページ離脱時にスクロール位置を保存
useEffect(() => {
  const save = () => sessionStorage.setItem('games_scroll', String(window.scrollY))
  window.addEventListener('beforeunload', save)
  // router.push 前にも保存するため Link の onClick でも呼ぶ
  return () => window.removeEventListener('beforeunload', save)
}, [])

// ページ復元時にスクロール位置を復元
useEffect(() => {
  if (!loading) {
    const y = sessionStorage.getItem('games_scroll')
    if (y) {
      window.scrollTo({ top: parseInt(y), behavior: 'instant' })
      sessionStorage.removeItem('games_scroll')
    }
  }
}, [loading])
```

試合行の `<Link>` に `onClick` を追加して離脱前に位置を保存する：

```tsx
<Link
  href={`/games/${game.id}`}
  onClick={() => sessionStorage.setItem('games_scroll', String(window.scrollY))}
  ...
>
```

---

━━━━━━━━━━━━━━━━
【P-8】🟢 優先度：低
試合一覧：カレンダービュー切り替え
対象ファイル: `app/(protected)/games/page.tsx`（新コンポーネント `GamesCalendar.tsx` 追加）
━━━━━━━━━━━━━━━━

### 背景

リスト形式は時系列の確認に適しているが、「この月に何試合あったか」「空白期間はどこか」といった俯瞰視点での確認ができない。リスト/カレンダーを切り替えるトグルボタンを追加する。

### 実装内容

- `viewMode: 'list' | 'calendar'` state を追加
- ページタイトル横にトグルボタン（`☰ リスト` / `📅 カレンダー`）を配置
- カレンダービューは月ごとに試合をグリッド表示（weekday ヘッダー + 日付セル）
- 試合がある日はセルに勝敗マーカー（○●△）を表示し、タップで詳細ページへ遷移

```tsx
const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list')

// タイトル行のボタン
<div className="flex items-center gap-2">
  <button
    onClick={() => setViewMode('list')}
    className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
      viewMode === 'list'
        ? 'bg-theme text-white border-theme'
        : 'bg-lv2 border-s2 text-sub2 hover:text-main'
    }`}
  >☰ リスト</button>
  <button
    onClick={() => setViewMode('calendar')}
    className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
      viewMode === 'calendar'
        ? 'bg-theme text-white border-theme'
        : 'bg-lv2 border-s2 text-sub2 hover:text-main'
    }`}
  >📅 月別</button>
</div>
```

カレンダーコンポーネントは別ファイル `_components/GamesCalendar.tsx` に切り出し、`GamesPage` から `games` を props で渡す形にする。

---

## 🔴 優先度：高（Q バッチ）

---

━━━━━━━━━━━━━━━━
【Q-1】🔴 優先度：高
試合詳細ページから試合登録ボタンを追加
対象ファイル: `app/(protected)/games/[id]/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

試合詳細（サマリー）ページを確認しながら「次の試合を登録したい」と思っても、一旦一覧に戻る必要がある。詳細ページのヘッダー付近に「新しい試合を登録」ボタンを追加することで、連続登録のフローを短縮する。

### 実装内容

実装前に必ずファイルを Read して現在の構造を確認すること。

- ページ上部（試合タイトル行または戻るリンクの横）に `Link` ボタンを追加する
- リンク先は `/games/new`（既存の試合登録ページ）

```tsx
import Link from 'next/link'

// ページ上部ヘッダー行に追加
<div className="flex items-center justify-between">
  <Link href="/games" className="text-sm text-theme flex items-center gap-1">
    ← 一覧へ
  </Link>
  <Link
    href="/games/new"
    className="text-xs bg-theme text-white rounded-lg px-3 py-1.5 font-medium hover:opacity-90 transition-opacity"
  >
    ＋ 新しい試合を登録
  </Link>
</div>
```

### 注意

- デザイントークンのみ使用（`bg-theme text-white`）
- DB変更なし・新コンポーネント不要

---

━━━━━━━━━━━━━━━━
【Q-2】🔴 優先度：高
スマホビューでタブバーを画面下部固定
対象ファイル: `app/(protected)/stats/page.tsx`（または既存タブコンポーネント）
━━━━━━━━━━━━━━━━

### 背景

成績ページのタブ（打撃成績・投球成績 等）が画面上部にあり、スクロール後はタブ切り替えのために上まで戻る必要がある。スマホでは画面下部固定にすることで片手操作が快適になる。

### 実装内容

実装前に必ずファイルを Read して現在のタブ実装を確認すること。

- タブバーのコンテナに `fixed bottom-0 left-0 right-0 z-30 bg-lv1 border-t border-s2` を付与
- コンテンツエリアの下部に `pb-16`（タブバー高さ分）のパディングを追加して重なりを防ぐ
- `sm:` ブレークポイントでデスクトップ時は通常配置に戻す（`sm:static sm:border-t-0`）

```tsx
// タブバー
<div className="fixed bottom-0 left-0 right-0 z-30 bg-lv1 border-t border-s2 sm:static sm:border-t-0 sm:bg-transparent">
  <div className="flex items-center justify-around px-4 py-2 max-w-xl mx-auto">
    {tabs.map(tab => (
      <button key={tab.id} onClick={() => setActiveTab(tab.id)}
        className={`flex-1 text-sm font-medium py-2 transition-colors ${
          activeTab === tab.id ? 'text-theme border-b-2 border-theme' : 'text-sub2'
        }`}
      >
        {tab.label}
      </button>
    ))}
  </div>
</div>

// コンテンツラッパー
<div className="pb-16 sm:pb-0">
  {/* タブコンテンツ */}
</div>
```

### 注意

- `z-30` で既存の modal / drawer より下に設定（modal がある場合は調整）
- スマホ横幅チェック必須（375px でタブラベルが収まること）

---

━━━━━━━━━━━━━━━━
【Q-3】🔴 優先度：高
打席未入力バナーをメモあり試合は除外
対象ファイル: `app/(protected)/dashboard/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

欠場・見学など「打席はないがメモを記録した試合」がバナーの未入力カウントに含まれてしまう。`notes` が存在する試合は意図的な状態とみなし、バナー集計から除外する。

### 実装内容

実装前に必ずファイルを Read して現在の `unrecordedCount` 計算を確認すること。

```tsx
// 変更前
const unrecordedCount = games.filter(g => (g.at_bats ?? []).length === 0).length

// 変更後：メモがある試合はカウントしない
const unrecordedCount = games.filter(
  g => (g.at_bats ?? []).length === 0 && !(g.notes && g.notes.trim() !== '')
).length
```

あわせて Supabase の select クエリに `notes` カラムが含まれていることを確認し、なければ追加する：

```tsx
// select にnotesを追加（既に含まれている場合はスキップ）
const { data } = await supabase
  .from('games')
  .select('id, game_date, opponent, notes, at_bats(id)')
```

---

━━━━━━━━━━━━━━━━
【Q-4】🔴 優先度：高
試合一覧フィルター状態を sessionStorage で永続化
対象ファイル: `app/(protected)/games/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

試合詳細から一覧へ戻ると、設定していたフィルター（期間・球場・勝敗）がリセットされる。`sessionStorage` にフィルター状態を保存することで、ブラウザタブを閉じるまで状態を保持する。

### 実装内容

実装前に必ずファイルを Read して現在の state 定義を確認すること。

#### ① 初期値を sessionStorage から読み込む

```tsx
const [periodFilter, setPeriodFilter] = useState<PeriodFilter>(
  () => sessionStorage.getItem('games_period') ?? 'all'
)
const [resultFilter, setResultFilter] = useState<string>(
  () => sessionStorage.getItem('games_result') ?? 'all'
)
const [stadiumFilter, setStadiumFilter] = useState<string>(
  () => sessionStorage.getItem('games_stadium') ?? ''
)
```

#### ② 変更時に sessionStorage に書き込む

```tsx
const handlePeriodChange = (v: string) => {
  setPeriodFilter(v)
  sessionStorage.setItem('games_period', v)
}
const handleResultChange = (v: string) => {
  setResultFilter(v)
  sessionStorage.setItem('games_result', v)
}
const handleStadiumChange = (v: string) => {
  setStadiumFilter(v)
  sessionStorage.setItem('games_stadium', v)
}
```

#### ③ リセット時に sessionStorage もクリア

```tsx
const resetFilters = () => {
  setSearchText('')
  setResultFilter('all')
  setStadiumFilter('')
  setPeriodFilter('all')
  sessionStorage.removeItem('games_period')
  sessionStorage.removeItem('games_result')
  sessionStorage.removeItem('games_stadium')
}
```

---

━━━━━━━━━━━━━━━━
【Q-5】🔴 優先度：高
全体フォントサイズをやや大きく
対象ファイル: `app/globals.css`（必要に応じて各ページの `text-xs` を `text-sm` に変更）
━━━━━━━━━━━━━━━━

### 背景

スマホで見たとき、特に試合一覧・打席詳細のテキストが小さく読みにくい。全体のベースフォントサイズを少し上げることで可読性を向上させる。

### 実装内容

実装前に必ず `globals.css` と対象ページを Read して現状を確認すること。

#### ① globals.css のベースフォントサイズ調整

```css
/* 変更前（デフォルト 16px） */
body {
  font-size: 1rem;
}

/* 変更後：スマホでの読みやすさを考慮して 17px 相当に */
body {
  font-size: 1.0625rem; /* 17px */
}
```

または Tailwind の設定でデフォルト変更する方法も可（`tailwind.config.ts` の `theme.fontSize.base` を調整）。

#### ② 影響チェック必須

変更後に以下の要素が 375px 幅でオーバーしていないか確認する：
- ダッシュボードのチーム戦績グリッド
- シーズン打撃成績 7列グリッド
- 直近N試合 flex 行
- 安打内訳行

オーバーが発生した箇所は `text-xs` または `text-[10px]` に個別対応する。

### 注意

フォントサイズ変更はアプリ全体に影響するため、慎重に確認すること。変更は最小限にとどめ、まずページ単位での確認を推奨する。

---

━━━━━━━━━━━━━━━━
【Q-6】🔴 優先度：高
試合登録の日付入力をスクロールピッカーに変更
対象ファイル: `app/(protected)/games/new/page.tsx` および `app/(protected)/games/[id]/edit/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

`<input type="date">` はスマホでの操作性が低く（特に年を変更する際にスクロールが多い）、UX が劣る。ネイティブアプリ風のスクロールピッカーに変更することで直感的に操作できるようにする。

### 実装内容

実装前に必ずファイルを Read して現在の date input 実装を確認すること。

#### ① スクロールピッカーコンポーネントを新規作成

`app/(protected)/games/_components/DateScrollPicker.tsx` として作成する（DB変更なし・props のみ）。

```tsx
'use client'

type Props = {
  value: string // 'YYYY-MM-DD'
  onChange: (value: string) => void
}

export function DateScrollPicker({ value, onChange }: Props) {
  const [year, month, day] = value ? value.split('-').map(Number) : [
    new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()
  ]

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i)
  const months = Array.from({ length: 12 }, (_, i) => i + 1)
  const days = Array.from({ length: new Date(year, month, 0).getDate() }, (_, i) => i + 1)

  const handleChange = (y: number, m: number, d: number) => {
    const maxDay = new Date(y, m, 0).getDate()
    const clampedDay = Math.min(d, maxDay)
    onChange(`${y}-${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`)
  }

  const pickerClass = "text-base text-center bg-lv1 text-main border border-s2 rounded-lg py-2 focus:outline-none focus:ring-2 focus:ring-theme"

  return (
    <div className="flex gap-2 items-center">
      <select value={year} onChange={e => handleChange(Number(e.target.value), month, day)} className={`${pickerClass} w-24`}>
        {years.map(y => <option key={y} value={y}>{y}年</option>)}
      </select>
      <select value={month} onChange={e => handleChange(year, Number(e.target.value), day)} className={`${pickerClass} w-16`}>
        {months.map(m => <option key={m} value={m}>{m}月</option>)}
      </select>
      <select value={day} onChange={e => handleChange(year, month, Number(e.target.value))} className={`${pickerClass} w-16`}>
        {days.map(d => <option key={d} value={d}>{d}日</option>)}
      </select>
    </div>
  )
}
```

#### ② フォーム側の変更

```tsx
// 変更前
<input type="date" value={gameDate} onChange={e => setGameDate(e.target.value)} ... />

// 変更後
import { DateScrollPicker } from '../_components/DateScrollPicker'
<DateScrollPicker value={gameDate} onChange={setGameDate} />
```

### 注意

- `text-base`（= 16px）を使用することで iOS ズームを同時に防止（Q-8 と同効果）
- `select` の `font-size` が 16px 未満だと iOS Safari でフォーカス時にズームが発生するため必ず確認する

---

━━━━━━━━━━━━━━━━
【Q-7】🔴 優先度：高
試合登録の日付フィールド幅はみ出し修正
対象ファイル: `app/(protected)/games/new/page.tsx` および `app/(protected)/games/[id]/edit/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

スマホ幅（375px）で試合登録フォームを開くと、`<input type="date">` が横幅をはみ出し、他のフィールドと幅が揃わない。

### 実装内容

実装前に必ずファイルを Read して現在のスタイルを確認すること。

- `<input type="date">` に `w-full max-w-full` を付与し、親コンテナに `overflow-hidden` または `min-w-0` を確認する
- Q-6（スクロールピッカー化）と同時実装する場合は不要（ピッカーで置き換えるため）

```tsx
// Q-6 未実装の場合のみ適用
<input
  type="date"
  value={gameDate}
  onChange={e => setGameDate(e.target.value)}
  className="w-full max-w-full text-base border border-s2 rounded-lg px-3 py-2 bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme"
/>
```

### 注意

Q-6 と同時に実装することを強く推奨する（1コミットにまとめる）。

---

━━━━━━━━━━━━━━━━
【Q-8】🔴 優先度：高
スコア入力で iOS ズーム防止（font-size ≥ 16px）
対象ファイル: `app/(protected)/games/new/page.tsx`、`app/(protected)/games/[id]/edit/page.tsx`、`app/(protected)/games/[id]/at-bats/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

iOS Safari では `<input>` や `<select>` の `font-size` が 16px 未満の場合、フォーカス時にページ全体がズームする。スコア入力・打席入力フォームの数値フィールドが `text-sm`（14px）のままになっているため修正が必要。

### 実装内容

実装前に必ずファイルを Read して該当する `<input type="number">` と `<select>` を確認すること。

#### 対象要素

- `<input type="number">` — 点数・イニング等の数値入力
- `<select>` — 球場選択・結果選択等
- `<input type="text">` — 対戦相手名等（既に `text-base` 以上ならスキップ）

#### 修正方法

```tsx
// 変更前
<input type="number" className="... text-sm ..." />

// 変更後：text-base（= 16px）に変更
<input type="number" className="... text-base ..." />
```

```tsx
// select も同様
<select className="... text-base ...">
```

#### globals.css での一括対応（推奨）

個別対応が多い場合は `globals.css` に以下を追加することで一括対応できる：

```css
/* iOS Safari のズーム防止: input/select のフォントサイズを 16px 以上に強制 */
@media screen and (max-width: 768px) {
  input[type="number"],
  input[type="text"],
  input[type="date"],
  select {
    font-size: 16px !important;
  }
}
```

### 注意

- `!important` を使う場合は他のスタイルへの影響を確認すること
- Q-6（スクロールピッカー）と同時実装推奨（`text-base` 指定で自動的に対応される）

---

## 🔴 優先度：高（R バッチ）

> ⚠️ **R バッチ共通注意事項（必ず守ること）**
> 1. **既存 DB 構成・データの持ち方を一切変更しない** — Supabase の migration / RLS / 既存カラム定義に手を加えず、フロントエンドの参照のみで完結させる。新カラム・新テーブル追加は禁止。
> 2. **R-1〜R-4 は 1 つの大コミットにまとめて 1 デプロイで投入する** — グローバルナビ位置と試合一覧の表示密度を同時に変えるため、機能粒度で分割せず R バッチ全体を「どの commit でどの見え方になったか」が一目で追えるようにまとめてリリースする。
> 3. **疎結合設計** — 新規コンポーネントを切る場合は props のみで親と通信する。Context・Zustand・Redux など global state は一切導入しない。`useState` + `sessionStorage` の既存パターンを踏襲する。
> 4. **回帰チェック必須** — 375px 幅の Devtools で「グローバルナビ下部固定 × タブ下部固定（Q-2 既実装分）× 試合一覧カード」が縦に積み重なって overflow / overlap しないか確認する。

---

━━━━━━━━━━━━━━━━
【R-1】🔴 優先度：高
グローバルナビをスマホ画面下部固定に統一（ダッシュボード/試合/成績/設定/ログアウト）
対象ファイル: `app/(protected)/_components/Nav.tsx` / `app/(protected)/layout.tsx`
━━━━━━━━━━━━━━━━

### 背景

Q-2 で /stats/page.tsx 内のタブ（シーズン累計／試合別／…）を下部固定にしたが、その上位にあるグローバルナビ（ダッシュボード／試合／成績／設定／ログアウト）はスマホ画面上部のままになっている。スマホでは画面上部のボタンは親指が届きにくいため、片手操作で UX が大きく劣化する。Q-2 と整合させ、グローバルナビもスマホ時は下部固定の 5 列タブバーに揃える。

### 現状

`Nav.tsx`（L42-71 mobile nav、L74-108 desktop sidebar）はスマホ時 `<nav>` を画面上部に水平表示しているが、`fixed bottom` のスタイルが付いていない。`mobileLinkClass` は横並びレイアウト前提で `flex` のみ。

### 実装方針

実装前に必ず `Nav.tsx` と `layout.tsx` を Read して現在の構造を確認すること。

#### ① モバイル `<nav>` を画面下部固定に変更

```tsx
// 変更前（イメージ）
<nav className="flex items-center gap-3 px-4 py-2 bg-lv1 border-b border-s2 sm:hidden">
  ...
</nav>

// 変更後
<nav className="fixed bottom-0 left-0 right-0 z-40 bg-lv1 border-t border-s2 grid grid-cols-5 sm:hidden">
  {/* ダッシュボード / 試合 / 成績 / 設定 / ログアウト の 5 項目を均等配置 */}
</nav>
```

#### ② `mobileLinkClass` を縦並び（アイコン + ラベル）に変更

```tsx
function mobileLinkClass(active: boolean) {
  return `flex flex-col items-center justify-center py-2 transition-colors ${
    active ? 'text-theme' : 'text-sub2 hover:text-main'
  }`
}
```

各リンクの中身を「アイコン1段＋ラベル1段」に：

```tsx
<Link href="/dashboard" className={mobileLinkClass(isActive('/dashboard'))}>
  <span className="text-lg leading-none">🏠</span>
  <span className="text-[10px] mt-0.5">ダッシュボード</span>
</Link>
```

アイコンは絵文字で軽量に：🏠 ダッシュボード / ⚾ 試合 / 📊 成績 / ⚙️ 設定 / ⏻ ログアウト。

#### ③ ログアウトはボタンとして同じスタイル

```tsx
<button onClick={handleLogout} className={mobileLinkClass(false)}>
  <span className="text-lg leading-none">⏻</span>
  <span className="text-[10px] mt-0.5">ログアウト</span>
</button>
```

#### ④ メインコンテンツに下部パディングを追加

`app/(protected)/layout.tsx` の main ラッパに `pb-16 sm:pb-0` を付与し、コンテンツが下部タブに重ならないようにする。

```tsx
<main className="max-w-3xl mx-auto px-4 py-4 pb-16 sm:pb-0">
  {children}
</main>
```

#### ⑤ z-index 階層整理

- グローバルナビ（R-1）: `z-40`
- /stats のタブ（Q-2 既実装）: `z-30`
- モーダル / ドロワー: `z-50` 以上

タブを画面下部の同位置に重ねるのではなく、グローバルナビが最下層に常に表示され、その上に各ページ専用のタブが乗るのは避ける（積み上がって 2 段になると 375px で縦領域を食う）。**Q-2 のタブを再検討し、グローバルナビと同じ下部に置くなら "ページ専用タブを下部、グローバルナビは画面外スワイプで表示" などの 1 段化が必要**。今回は最小実装としてグローバルナビのみ下部固定し、Q-2 のタブはそのまま下部に残す方針。スマホ縦領域は `pb-28` 程度に増やして両方の合計分を確保する。

### 受け入れ基準

- スマホ 375px で画面下部に 5 列タブバーが固定表示される（ダッシュボード／試合／成績／設定／ログアウト）
- どのページからでもグローバルナビが下部から呼べる
- アクティブなセクションは `text-theme`、それ以外は `text-sub2`
- PC 表示（`sm:` 以上）では従来のサイドバーが表示され、下部固定にはならない
- /stats ページの Q-2 タブと縦領域が衝突せず、両方タップできる

---

━━━━━━━━━━━━━━━━
【R-2】🔴 優先度：高
試合登録の年セレクタを「現在 -20 年 〜 現在 +5 年」に拡大
対象ファイル: `app/(protected)/games/_components/DateScrollPicker.tsx`
━━━━━━━━━━━━━━━━

### 背景

Q-6 で導入したスクロールピッカーは、年の選択肢が `Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i)` で「現在 -2 年〜現在 +2 年」の 5 年しか選べない。
- 過去試合の遡及入力ができない（昨シーズン以前を入力したい場合に手詰まり）
- 来シーズンの試合予定登録もできない

最小コストで「現在 -20 年〜現在 +5 年」の 26 年に拡大する。

### 現状

```tsx
// DateScrollPicker.tsx 現状
const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i)
```

### 実装方針

実装前に必ず `DateScrollPicker.tsx` を Read して現状を確認すること。

```tsx
// 変更後（-20 年 〜 +5 年、合計 26 年）
const years = Array.from({ length: 26 }, (_, i) => new Date().getFullYear() - 20 + i)
```

オプションのデフォルト位置は現在年のままにする（`value={year}` の初期値が `new Date().getFullYear()` であれば自動で中央付近にスクロール表示される）。

### 受け入れ基準

- 試合登録 (`/games/new`) と試合編集 (`/games/[id]/edit`) の両方で同一コンポーネントが使われているため、片方修正すれば両方反映される
- 年セレクタを開くと `2006年`〜`2031年` の選択肢が表示される（実行年が 2026 年の場合）
- 選択時にデフォルト年は現在年（`new Date().getFullYear()`）
- `<select>` の幅 `w-24` のままで 26 選択肢が内部スクロールで表示される（横幅オーバーしない）

### 注意

- DB 変更なし
- 既存の year-month-day の連動ロジック（うるう年の日数調整など）は無変更

---

━━━━━━━━━━━━━━━━
【R-3】🔴 優先度：高
試合一覧の各カードに「ひとことメモ」1 行目の先頭 10 文字程度を引用表示
対象ファイル: `app/(protected)/games/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

各試合に登録された `notes`（ひとことメモ）は試合詳細ページに遷移しないと内容が確認できない。「あの試合のコンディションメモ何だっけ？」を一覧で振り返れないと、メモ機能自体の使用頻度が下がる。
1 行目の先頭 10 文字程度をカードに引用表示することで、一覧性を保ちつつメモの存在と概要を即視認できるようにする。

### 現状

`games/page.tsx` の試合カード（L218-234 付近）は `opponent` / `score` / `stadium` / `AtBatStats` を表示しているのみで `notes` には触れていない。`notes` は Supabase の select で取得されているかも未確認（Q-3 で `notes` を select に含めているはず）。

### 実装方針

実装前に必ず `games/page.tsx` を Read して現在のカード JSX を確認すること。

#### ① クエリで `notes` を取得（Q-3 で既に含めていれば不要）

```tsx
.select('id, game_date, opponent, result, score_us, score_them, stadium, notes, at_bats(*)')
```

#### ② メモプレビュー文字列を生成

```tsx
function memoPreview(notes: string | null): string | null {
  if (!notes) return null
  const first = notes.split('\n')[0].trim()
  if (!first) return null
  return first.length > 10 ? first.slice(0, 10) + '…' : first
}
```

#### ③ カード内表示（既存メタ情報行と同じ視覚レベルで横並びに）

球場名と同じ行、または直下の行に：

```tsx
{memoPreview(game.notes) && (
  <span className="text-xs text-sub2 truncate flex items-center gap-1 min-w-0">
    📝 {memoPreview(game.notes)}
  </span>
)}
```

### 受け入れ基準

- `notes` が空 / 改行のみ / null の試合では何も表示しない（バッジ自体出さない）
- 10 文字以下の場合は全文表示、超える場合は先頭 10 文字 + `…`
- 既存の試合カード行レイアウト（対戦相手 / スコア / 結果 / 球場 / 打席統計）を崩さない
- 375px スマホ幅で他の情報を押し出さず、必要なら `truncate` で自己 ellipsis
- `text-xs text-sub2` で控えめなトーンに揃え、KPI 数値を強調するメインカラーは使わない

### 注意

- DB 変更なし（既存 `notes` カラムの参照のみ）
- 改行コードは `\n` を想定。CRLF が混入する可能性があれば `notes.replace(/\r\n/g, '\n').split('\n')[0]` で正規化

---

━━━━━━━━━━━━━━━━
【R-4】🔴 優先度：高
試合一覧の各カードに「打順・守備位置」と「投手成績サマリ」を追記
対象ファイル: `app/(protected)/games/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

試合一覧でその試合に「何番・どの守備位置で出たか」「投手で出た試合か（出ているならどのくらい投げたか）」は、復習・振り返りに最重要な情報だが、現在は試合詳細ページに移動しないと分からない。**文字量は極力少なめで**、一覧カード内に追記する。

### 現状

- `at_bats` は select 済み（既存）。`fielding_position` / `batting_order` は各打席に格納されている。
- `pitching_stats` はトップレベルの select に含まれていない可能性が高い（要 Read 確認）。
- カード右側の小バッジ群はあるが、「打順」「ポジション」「投手成績」は出ていない。

### 実装方針

実装前に必ず `games/page.tsx` を Read して、現在のカード構造と select 内容を確認すること。

#### ① クエリ拡張（pitching_stats を 1:1 で取得）

```tsx
// 変更後（at_bats と並列で pitching_stats も取得）
.select('id, game_date, opponent, result, score_us, score_them, stadium, notes, at_bats(*), pitching_stats(*)')
```

`pitching_stats` は 1 試合 1 件想定（既存スキーマ通り）。配列で来るので `[0]` を参照する。

#### ② 打順・守備位置の最頻値を算出

```tsx
import { FIELDING_POSITIONS, type AtBat, type FieldingPosition } from '@/lib/supabase/types'

function topBattingOrder(atBats: AtBat[]): number | null {
  if (atBats.length === 0) return null
  const counts = new Map<number, number>()
  for (const a of atBats) counts.set(a.batting_order, (counts.get(a.batting_order) ?? 0) + 1)
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]
}

function topFieldingPosition(atBats: AtBat[]): FieldingPosition | null {
  const counts = new Map<FieldingPosition, number>()
  for (const a of atBats) if (a.fielding_position) {
    counts.set(a.fielding_position, (counts.get(a.fielding_position) ?? 0) + 1)
  }
  if (counts.size === 0) return null
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0][0]
}
```

#### ③ 投手成績サマリ文字列

```tsx
import { formatIP } from '@/lib/stats'

function pitchingSummary(ps: PitchingStat | undefined): string | null {
  if (!ps) return null
  return `⚾ ${formatIP(ps.innings_pitched)}回 ${ps.strikeouts}K ${ps.earned_runs}自責`
}
```

#### ④ カード内表示（既存メタ情報の右側に追記、極小フォント）

```tsx
const order = topBattingOrder(game.at_bats)
const pos = topFieldingPosition(game.at_bats)
const posLabel = pos ? FIELDING_POSITIONS.find(p => p.value === pos)?.label : null
const pitch = pitchingSummary(game.pitching_stats?.[0])

{(order || posLabel) && (
  <span className="text-xs text-sub2 shrink-0">
    {order ? `${order}番` : ''}{posLabel ? ` ${posLabel}` : ''}
  </span>
)}
{pitch && (
  <span className="text-xs text-sub2 shrink-0">{pitch}</span>
)}
```

### 受け入れ基準

- 打席が 1 件以上ある試合のみ「○番 △」（打順 + 守備位置短縮ラベル）が表示される
- 投手成績がある試合のみ「⚾ 5.0回 5K 1自責」形式の超短縮サマリが表示される
- フォントは `text-xs text-sub2` で控えめに、メインの対戦相手・スコア表示を邪魔しない
- スマホ 375px 幅で他の情報を押し出さず、必要なら 2 段折り返し or `truncate`
- 守備位置が記録されていない試合では打順のみ表示、両方なしの場合はバッジを出さない

### 注意

- DB 変更なし（既存テーブルからの select 拡張のみ）
- `pitching_stats` の N+1 を避けるため、上記のように親 select の relation 名で一括取得すること（追加クエリは禁止）
- 1 試合に複数の `pitching_stats` 行がスキーマ上は存在しうるが、本プロジェクトでは 1 試合 1 件想定（既存実装に追従）。複数件来た場合は `[0]` を参照する単純実装で OK

---

━━━━━━━━━━━━━━━━
【R-6】🔴 優先度：高
/stats 内タブが R-1 下部ナビと衝突して非表示になっている問題を解消
対象ファイル: `app/(protected)/stats/page.tsx`
━━━━━━━━━━━━━━━━

### 背景（実機で確認された不具合）

R-1（グローバルナビをスマホ画面下部固定 `z-40`）を投入したところ、もともと Q-2 で同じく画面下部固定にされていた `/stats` ページ内のタブ（シーズン累計／試合別／打席ログ／投手成績／打球方向／分析）が **完全に R-1 ナビに覆い隠され、ユーザーから「分析タブが見えない」と報告された**。
R バッチの「全体注意事項」内でも予告していた重複問題が、最小実装で `pb-20` のままリリースしたため実機で顕在化した。

```tsx
// 現状: /stats のモバイルタブ（Q-2）
<div className="lg:hidden fixed bottom-0 left-0 right-0 z-20 bg-lv1 border-t border-s2">
  ...
</div>

// 現状: グローバルナビ（R-1）
<nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-lv1 border-t border-s2 grid grid-cols-5">
  ...
</nav>
```

両方とも `bottom-0` で z-index 差により R-1 が上にあり、Q-2 タブが完全に隠れる。

### 修正方針の選択肢比較

| 案 | 概要 | メリット | デメリット |
|---|---|---|---|
| **A. 2段スタック** | /stats タブを `bottom-14`（グローバルナビ高さ ≈56px）に置き、main の `pb` を `pb-32` に拡大 | 両方下部に集約、片手操作維持 | 縦領域を 2 段分（約 110〜120px）消費。375×667 端末で本文領域圧迫。新ページに同パターン拡張する度に z/bottom 調整が必要で疎結合の原則に反する |
| **B. /stats タブを画面上部 sticky に変更**（推奨） | `<div class="sticky top-0 z-30 bg-lv1">` でページタイトル直下に固定。PC 用タブと共通化 | 縦領域圧迫が下段 1 段分のみ。コード共通化（`hidden lg:block` / `lg:hidden` の二重定義を解消）。R-1 と完全に非干渉。将来他ページに同パターンを拡張しても衝突しない | 「片手操作で /stats 内タブを切り替える」という Q-2 当初の主目的は後退。ただし sticky でスクロール後も常に画面内に見えるため、操作のために大きく戻る必要はない |
| **C. ハンバーガー/セレクトに集約** | `<select>` で `/stats` 内タブを切り替え | 縦領域消費ゼロ | UX が一変、ユーザー学習コストが高い、6タブ→1セレクトで一覧性低下 |

**採用: 案 B（/stats タブを画面上部 sticky 化、PC と共通化）**

理由:
- 縦領域圧迫の致命性を避けられる（特に小型 iPhone）
- 既存の「PC 用タブ（`hidden lg:block`）」と「スマホ用タブ（`lg:hidden fixed bottom-0`）」の **二重実装を 1 つに統一できる**ためメンテ性が大幅向上
- R-1 はグローバル/全ページ共通、Q-2 系のページ内タブは sticky-top という **役割分担が明確化**し、今後 /games や他ページに同パターンを拡張しても破綻しない（疎結合の原則）
- Q-2 の片手操作要件は、**より重要なグローバルナビ（R-1）が下部にある時点で大半達成済み**。/stats 内タブはサブナビなので上部 sticky でも実害は小さい

### 実装方針（案 B 採用前提）

実装前に必ず `stats/page.tsx` L243〜L277 を Read して現状の二重実装を確認すること。

#### ① 既存の二重タブ実装を 1 つの sticky-top タブに統合

```tsx
// 変更前: PC 用 + スマホ用の二重実装（L243〜L277）
{/* PC 用タブ */}
<div className="hidden lg:block border-b border-s2">
  <div className="flex overflow-x-auto">
    {TAB_LIST.map(...)}
  </div>
</div>
{/* スマホ用: 画面下部固定タブバー */}
<div className="lg:hidden fixed bottom-0 left-0 right-0 z-20 bg-lv1 border-t border-s2">
  <div className="flex">
    {TAB_LIST.map(...)}
  </div>
</div>

// 変更後: 1 つの sticky-top タブに統合
<div className="sticky top-0 z-30 bg-lv2 border-b border-s2 -mx-4 px-4">
  <div className="flex overflow-x-auto max-w-5xl mx-auto">
    {TAB_LIST.map(({ key, label }) => (
      <button
        key={key}
        onClick={() => handleTabChange(key)}
        className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px outline-none transition-colors duration-150 ${
          tab === key
            ? 'text-theme border-theme'
            : 'text-sub2 hover:text-main border-transparent'
        }`}
      >
        {label}
      </button>
    ))}
  </div>
</div>
```

#### ② main の下部パディングを R-1 のみ考慮した値に戻す

R-6 で /stats 専用の `pb-16 lg:pb-0` が不要になるため、コンテンツ内ラッパの `pb` を見直す：

```tsx
// 変更前（stats/page.tsx L280, L292 付近）
<div className="space-y-3 min-h-[520px] pb-16 lg:pb-0">
<div className="space-y-4 min-h-[520px] pb-16 lg:pb-0" ...>

// 変更後（R-1 のグローバル下部ナビ分は layout.tsx の pb-20 が担うので不要）
<div className="space-y-3 min-h-[520px]">
<div className="space-y-4 min-h-[520px]" ...>
```

#### ③ 横スクロールの視認性確保

スマホ 375px で 6 タブ全部はみ出る → `overflow-x-auto` のままで OK。
- タブの幅は `whitespace-nowrap` 維持
- スクロールヒントとして右端にフェードを足したい場合は将来課題（R バッチ範囲外）

#### ④ sticky の親要素に注意

`PageWrapper.tsx` や `layout.tsx` の親要素に `overflow-hidden` が掛かっていると sticky が無効になる。実装前に `layout.tsx` の `<main>` 系階層を Read で確認し、必要に応じて `overflow-x-clip`（縦の sticky は維持）に変更すること。

#### ⑤ z-index 整理（最終形）

```
モーダル / ドロワー: z-50 以上
グローバルナビ R-1: z-40 (fixed bottom-0)
/stats 内タブ R-6:  z-30 (sticky top-0)
/games の各種フィルター/カードバッジ: z-10〜z-20
```

### 受け入れ基準

- スマホ 375px で `/stats` を開くと、6 タブ全部が横スクロール可能な状態で **ページ最上部に sticky** で表示される
- 下にスクロールしてもタブはページ上部に追従して常に見える
- R-1 のグローバルナビ（ダッシュボード/試合/成績/設定/ログアウト）は引き続き下部固定で表示される
- PC（`lg:` 以上）でも同じ sticky-top タブが表示され、見た目のレイアウトは従来 PC タブと大きく変わらない
- `/stats` 以外のページ（/dashboard, /games, /settings）には影響しない
- DB 変更なし

### 注意

- **本件は R バッチの一部として R-1〜R-5 と地続きの修正**だが、R バッチ全 5 項目は既にデプロイ済み（commit b757fd2）のため、R-6 は **単独で 1 コミットとしてリリース**する（後追い修正の追跡性を確保）。
- 「機能まとめリリース」原則の例外として、R-6 のような **既リリース機能の不具合修正は単独 1 コミットでもよい**。むしろ「R バッチ後追い修正」であることを commit message に明示する：
  ```
  fix: stats inner tabs hidden behind global bottom nav after R-1 (R-6 follow-up fix)
  ```
- 既存の Q-2 系（下部固定タブ）の設計思想を `/stats` に限り上書きする形になるため、将来 /games などで同種の「ページ内タブ」を実装する際は **必ず sticky-top パターンに揃える**こと（R-6 で確立する標準）。

---

━━━━━━━━━━━━━━━━
【R-7】🔴 優先度：高
PWA standalone モードで下部ナビの左右端ラベルが見切れる問題を safe-area-inset で解消
対象ファイル: `app/(protected)/_components/Nav.tsx` / `app/(protected)/layout.tsx` / `app/layout.tsx`（viewport meta）/ `app/globals.css`
━━━━━━━━━━━━━━━━

### 背景（実機 PWA で確認された不具合）

R-1 で下部固定にしたグローバルナビ（ダッシュボード/試合/成績/設定/ログアウト）が、**iOS でホーム画面に追加して Web アプリ化（PWA standalone モード）したときに、左端「ダッシュボード」と右端「ログアウト」が画面端で見切れる**。
Safari の通常ブラウジング時は URL バー込みでビューポートが計算されるため目立ちにくいが、PWA standalone モードでは：

- ホーム画面追加後、`<meta name="apple-mobile-web-app-capable" content="yes">` 系の設定で全画面化される
- iPhone X 系以降は **画面下部にホームインジケータ**、**左右に丸み（rounded corners）** があり、`fixed bottom-0 left-0 right-0` は物理画面の真の端まで広がってラベルを画面外に追いやる
- 結果として 5 列 grid の **両端カラム（ダッシュボード / ログアウト）** が画面端の "見えない領域" に食い込み、ラベルが切れて見える

### 現状

```tsx
// Nav.tsx 現状 — safe-area-inset 未対応
<nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-lv1 border-t border-s2 grid grid-cols-5">
  ...
</nav>
```

```tsx
// app/layout.tsx の viewport meta — viewport-fit が未確認
// （PWA standalone で safe-area-inset を有効化するには viewport-fit=cover が必要）
```

`env(safe-area-inset-*)` / `viewport-fit=cover` のいずれもアプリ側で明示設定されておらず、PWA で iOS が確保すべき安全領域がレイアウトに反映されていない。

### 修正方針（採用案）

> **採用: safe-area-inset 環境変数で左右下にバッファ余白を持たせる**（DB 変更なし・フロントエンドの CSS/レイアウト調整のみ）

要点は 4 つ:
1. `<meta name="viewport" content="... viewport-fit=cover">` を有効化し、iOS がコンテンツ領域を端まで広げて `env(safe-area-inset-*)` を提供する状態にする
2. R-1 の `<nav>` に **左 / 右 / 下** の safe-area-inset 分のパディングを足す（ラベル切れ防止 + ホームインジケータ被り防止）
3. `<main>` の `pb-20` も safe-area-inset-bottom 込みで再計算する（コンテンツが下部ナビに被らない）
4. PWA standalone でも Safari ブラウジングでも崩れない汎用設計にする（`env()` は通常ブラウザでは 0 を返すため、影響は標準モードで実質ゼロ）

### 実装方針

実装前に必ず `Nav.tsx` / `layout.tsx`（保護領域 layout）/ `app/layout.tsx`（root meta）/ `globals.css` を Read して現状を確認すること。

#### ① root layout の viewport meta に `viewport-fit=cover` を追加

```tsx
// app/layout.tsx
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',   // ← 追加
}
```

> 既に `Viewport` オブジェクトを export していない場合は `<meta>` 直書きで対応可。Next.js 14 App Router の慣習に従い、`Viewport` export を優先する。

#### ② Nav.tsx の `<nav>` に safe-area-inset パディングを追加

`fixed bottom-0 left-0 right-0` のままにし、内側に **左/右/下のパディング**を追加：

```tsx
<nav
  className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-lv1 border-t border-s2 grid grid-cols-5"
  style={{
    paddingLeft: 'env(safe-area-inset-left)',
    paddingRight: 'env(safe-area-inset-right)',
    paddingBottom: 'env(safe-area-inset-bottom)',
  }}
>
  ...
</nav>
```

ポイント:
- **Tailwind ではなく `style` で `env()` を直書き**するのが最も簡潔（Tailwind arbitrary value `pl-[env(safe-area-inset-left)]` も動作するが、JIT モードでないと使えないケースがある）
- `env(safe-area-inset-bottom)` はホームインジケータ高（iPhone X+ で約 34px）を返すため、ナビ下端がインジケータと重ならず、ラベルがその上に余裕を持って配置される
- `env(safe-area-inset-left/right)` は portrait では通常 0、landscape や Dynamic Island 機種で非ゼロ。Portrait でも丸みの分の物理クリップを考えると 2-4px の最小バッファを足してもよい（後述）

#### ③ さらに最小バッファを上乗せ（任意・推奨）

PWA でない通常 Safari でも、画面端の物理タップ精度を考えると **左右 4px 程度の最小余白**は欲しい。`env()` と `max()` を組み合わせる：

```tsx
style={{
  paddingLeft: 'max(env(safe-area-inset-left), 0.25rem)',
  paddingRight: 'max(env(safe-area-inset-right), 0.25rem)',
  paddingBottom: 'env(safe-area-inset-bottom)',
}}
```

> `max()` は CSS 標準（iOS Safari 11.2+）で広くサポート済み。最小 4px (`0.25rem`) を保証しつつ、PWA で safe-area-inset が大きい時はそちらを優先する。

#### ④ main の下部パディングも safe-area-inset 込みに

```tsx
// 変更前（layout.tsx）
<main className="lg:pl-60 px-4 py-6 pb-20 lg:pb-6">

// 変更後: PWA で home indicator 分も確保
<main
  className="lg:pl-60 px-4 py-6 lg:pb-6"
  style={{ paddingBottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
>
```

> `pb-20` = `5rem`（80px）は R-1 ナビ自身の高さ用、`env(safe-area-inset-bottom)` がさらに R-7 で追加されたナビ内側 padding 分。両者を `calc()` で合算する。
> もしくは `tailwind.config.ts` に `pb-safe` カスタムプリセットを追加して `pb-[calc(5rem+env(safe-area-inset-bottom))]` を使う形でもよいが、複雑化を避けるなら `style` 直書きが簡潔。

#### ⑤ globals.css に補助的なフォールバックは不要

`env()` は未対応ブラウザでは "値なし" となり、CSS パーサが行ごと無視する。古いブラウザでも `padding-bottom: 5rem;` のような **フォールバック値を `style` で直書き** していれば実害なし。今回はモバイル iOS 中心想定なので追加のグローバル CSS は不要。

### 受け入れ基準

- iOS Safari でアプリを「ホーム画面に追加」→ アイコンから起動した PWA standalone モードで、画面下部ナビ 5 項目（ダッシュボード/試合/成績/設定/ログアウト）の **ラベルが全て切れずに完全に表示される**
- iPhone のホームインジケータ（画面下部の細いバー）と R-1 ナビが視覚的に重ならない
- 通常の Safari ブラウジング（PWA でない通常モード）でも、左右端のラベルが画面端ギリギリにならず、4px 以上の余白が確保される
- PC / タブレット表示（`lg:` 以上）には影響なし（モバイル下部ナビは `lg:hidden`）
- /stats など他ページのコンテンツが下部ナビに被らない（main の `paddingBottom` が safe-area-inset を含むため）
- DB 変更なし

### 注意（R バッチ全体方針との整合）

- **DB 変更なし**: フロントエンドの CSS パディング調整と viewport meta のみ
- **疎結合**: グローバル state や Context は追加しない。`env()` で OS から提供される値を直接 CSS に流すだけの宣言的な実装
- **後追い修正単独リリース**: R-7 は R-1 のリリース後に発覚した不具合のため、R-1〜R-5 とは独立した 1 コミット 1 デプロイ（Step 9r-fix2）で投入する（R-6 と同様の例外運用）。コミットメッセージで「R-1 follow-up fix」であることを明示
- **PWA 対応の起点**: 今回 `viewport-fit=cover` を初めて入れるため、**将来 PWA 関連の追加調整（safe-area-inset を含むレイアウト変更、splash screen、status bar style 等）の前提条件として確立**される。他ページに `fixed` 要素を追加する際は **必ず safe-area-inset を考慮**するルールを R-7 で固める

### 補足: viewport-fit=cover の副作用チェック項目

`viewport-fit=cover` を入れると iOS の挙動が以下のように変わる。リリース後に必ず確認：

| 確認項目 | 期待動作 |
|---|---|
| 上部の status bar（時計・電池） | 通常表示が黒文字 → ダークテーマでは見えにくくなる可能性。`apple-mobile-web-app-status-bar-style` 設定要確認 |
| 横スクロール発生有無 | コンテンツが横にはみ出していないか（`overflow-x` の意図しない発火） |
| ランドスケープ表示 | 横向き時の左右ノッチ部分にコンテンツが入り込まないか |
| Pull-to-refresh 挙動 | iOS Safari の引っ張り更新が誤発火しないか |

問題が出た場合は `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">` 等で個別対応。

---

━━━━━━━━━━━━━━━━
【R-5】🔴 優先度：高
試合登録の試合日デフォルトを「直前に登録した試合日」にする
対象ファイル: `app/(protected)/games/new/page.tsx` / `app/(protected)/games/_components/DateScrollPicker.tsx`（参照のみ）
━━━━━━━━━━━━━━━━

### 背景

試合を続けて登録する局面（例: 試合当日にまとめて先週末分を入力、新しいシーズンが始まって過去 2 試合分を遡及入力など）では、**前回登録した試合と前後 1〜2 週間の試合をまとめて登録するケースが圧倒的に多い**。にもかかわらず現状は `<DateScrollPicker>` のデフォルトが「今日」固定になっているため、毎回ピッカーをスクロールして日付を遡らせる手間が発生している。
直前に登録した試合日を `localStorage` に記憶し、次回 `/games/new` を開いた時のデフォルト値として復元することで、**続けて登録する 2 試合目以降のスクロール操作をほぼゼロにする**。

### 現状

- `/games/new`（`app/(protected)/games/new/page.tsx`）の `gameDate` 初期値は `new Date().toISOString().slice(0, 10)` のように「今日」を固定で入れている想定（要 Read 確認）。
- 試合保存時は Supabase に insert するだけで、フロント側で「最後に登録した日付」を覚える仕組みは無い。

### 実装方針

実装前に必ず `games/new/page.tsx` を Read して、現在の `gameDate` state 初期値と「保存ボタン onClick」の処理を確認すること。

#### ① 初期値を `localStorage` から読み込む

```tsx
const STORAGE_KEY = 'games_last_registered_date'

const [gameDate, setGameDate] = useState<string>(() => {
  if (typeof window === 'undefined') return new Date().toISOString().slice(0, 10)
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved)) return saved
  return new Date().toISOString().slice(0, 10)
})
```

- 保存値が無ければ「今日」をフォールバックとして使う（初回ユーザー体験を維持）
- 形式バリデーション（`YYYY-MM-DD`）で破損データ混入を弾く
- `localStorage` は `sessionStorage` ではなくブラウザを閉じても残るスコープを使う（**「直前に登録した試合日」は週をまたいでも残ってほしいため**）

#### ② 試合登録成功時に `localStorage` へ書き込む

保存ボタンの `onClick`（Supabase insert 直後・成功時）に追記：

```tsx
// 既存の insert 後に追記
const { error } = await supabase.from('games').insert({ ... }).select().single()
if (!error) {
  localStorage.setItem(STORAGE_KEY, gameDate)  // ← 追加
  router.push(`/games/${data.id}`)
}
```

エラー時は書き込まない（失敗した日付を覚えると次回も誤った値で復元してしまうため）。

#### ③ サーバー初回レンダリングとの整合性

`useState(() => ...)` の初期化関数内で `typeof window === 'undefined'` チェックを必ず入れる。Next.js App Router の Client Component でも、SSR/SSG ステップで `localStorage` を参照すると `ReferenceError` で落ちる可能性があるため。

### 受け入れ基準

- 初回起動時は「今日」がデフォルトのまま（既存挙動の互換性を保つ）
- 1 件登録した直後に再度 `/games/new` を開くと、その登録した試合日が `DateScrollPicker` のデフォルト値として入っている
- ブラウザを完全に閉じて再度開いた後も、最後に登録した試合日がデフォルトになる（`localStorage` のスコープを利用）
- 試合登録に **失敗** したケースでは `localStorage` に上書きされない
- `/games/[id]/edit`（編集ページ）は対象外。編集はあくまでその試合の `game_date` をロードして表示するため、本機能は無関係

### 注意（R バッチ全体方針との整合）

- **DB 変更なし**: 既存テーブルへの参照のみ、`localStorage` でフロント完結
- **疎結合**: グローバル state や Context は導入せず、`useState` + `localStorage` の最小実装
- **1 コミットでまとめる**: R-1〜R-5 は同一 commit（Step 9r）にまとめて投入する（R バッチ共通注意事項参照）
- 「直前に登録した試合日」というセマンティクス上、`sessionStorage` ではなく `localStorage` を選ぶこと。途中でブラウザを閉じてから「続きの試合を登録する」ユースケースを満たすため

---

## デプロイ計画

### Step 9a（P-1 + P-2 / 同一ファイル）
```
コミット: feat: games list period filter + reset button (P-1, P-2)
スクリプト: push-step9a.sh / run-step9a.bat
対象ファイル:
  app/(protected)/games/page.tsx
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 9b（P-3 + P-5 / ダッシュボード + 一覧ステータス）
```
コミット: feat: unrecorded badge on dashboard, unrecorded status on games list (P-3, P-5)
スクリプト: push-step9b.sh / run-step9b.bat
対象ファイル:
  app/(protected)/dashboard/page.tsx
  app/(protected)/games/page.tsx
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 9c（P-4 + P-6 / 打席入力 + 試合詳細）
```
コミット: feat: copy last at-bat (P-4), inline note edit on game detail (P-6)
スクリプト: push-step9c.sh / run-step9c.bat
対象ファイル:
  app/(protected)/games/[id]/at-bats/page.tsx
  app/(protected)/games/[id]/page.tsx
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 9d（P-7 + P-8 / 低優先度）
```
コミット: feat: scroll restore on games list (P-7), calendar view (P-8)
スクリプト: push-step9d.sh / run-step9d.bat
対象ファイル:
  app/(protected)/games/page.tsx
  app/(protected)/games/_components/GamesCalendar.tsx  ← 新規
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 9e（Q-3 + Q-4 / ダッシュボード改善 + フィルター永続化）
```
コミット: fix: exclude noted games from unrecorded banner (Q-3), persist filter state (Q-4)
スクリプト: push-step9e.sh / run-step9e.bat
対象ファイル:
  app/(protected)/dashboard/page.tsx
  app/(protected)/games/page.tsx
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 9f（Q-1 + Q-2 / 試合登録ボタン + タブ下部固定）
```
コミット: feat: add new game button on detail page (Q-1), sticky bottom tab bar (Q-2)
スクリプト: push-step9f.sh / run-step9f.bat
対象ファイル:
  app/(protected)/games/[id]/page.tsx
  app/(protected)/stats/page.tsx
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 9g（Q-6 + Q-7 + Q-8 / 日付ピッカー + iOS ズーム防止）
```
コミット: feat: date scroll picker (Q-6), fix date field overflow (Q-7), prevent iOS zoom (Q-8)
スクリプト: push-step9g.sh / run-step9g.bat
対象ファイル:
  app/(protected)/games/_components/DateScrollPicker.tsx  ← 新規
  app/(protected)/games/new/page.tsx
  app/(protected)/games/[id]/edit/page.tsx
  app/(protected)/games/[id]/at-bats/page.tsx
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 9h（Q-5 / フォントサイズ調整）
```
コミット: style: increase base font size for readability (Q-5)
スクリプト: push-step9h.sh / run-step9h.bat
対象ファイル:
  app/globals.css
  tailwind.config.ts
  app/(protected)/layout.tsx
  ※ 影響のあったページを個別に追加
```

### Step 9r（R-1 + R-2 + R-3 + R-4 + R-5 / R バッチ全 5 項目を 1 コミットで投入）
```
コミット: feat: implement R-1〜R-5 (mobile bottom nav / year range -20+5 / memo preview & order&pitching summary on games list / remember last game date)
スクリプト: push-step9r.sh / run-step9r.bat
対象ファイル:
  app/(protected)/_components/Nav.tsx
  app/(protected)/layout.tsx
  app/(protected)/games/_components/DateScrollPicker.tsx
  app/(protected)/games/new/page.tsx
  app/(protected)/games/page.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 9r-fix（R-6 / R バッチ後追い修正・/stats 内タブ非表示の解消）
```
コミット: fix: stats inner tabs hidden behind global bottom nav after R-1 (R-6 follow-up fix)
スクリプト: push-step9r-fix.sh / run-step9r-fix.bat
対象ファイル:
  app/(protected)/stats/page.tsx
  app/globals.css
  tailwind.config.ts
  app/(protected)/layout.tsx   ※ 親要素に overflow-hidden が掛かっていた場合のみ
```

### Step 9r-fix2（R-7 / R-1 後追い修正・PWA standalone モード safe-area 対応）
```
コミット: fix: respect iOS safe-area-inset on global bottom nav for PWA standalone (R-7 follow-up fix)
スクリプト: push-step9r-fix2.sh / run-step9r-fix2.bat
対象ファイル:
  app/(protected)/_components/Nav.tsx
  app/(protected)/layout.tsx
  app/layout.tsx                ※ viewport meta に viewport-fit=cover を追加
  app/globals.css
  tailwind.config.ts
```

> 例外運用: R-6 は既にデプロイ済みの R バッチ（commit b757fd2）の不具合修正のため、R-1〜R-5 とまとめず単独 1 コミットでリリースする。「機能まとめリリース」原則は新機能投入時に適用され、後追い修正はトレーサビリティのため独立コミットが望ましい。R-7 も同様の後追い修正として独立コミットでリリースする。

> R バッチ全体注意事項（再掲）: DB 変更なし・1 コミット 1 デプロイにまとめる・疎結合維持・375px での回帰チェック必須。
