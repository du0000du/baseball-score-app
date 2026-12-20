# 改修プロンプト第十二弾 — 試合一覧「リストビュー」ブラッシュアップ

> **対象**: Next.js 14 App Router / Supabase / Tailwind  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **DB変更**: なし（既存テーブルのみ使用・スキーマ変更不要）  
> **デプロイ**: `DEPLOY.md` のテンプレートに従いスクリプトを作成してデプロイまで完了させること。

---

## ⚠️ 全体方針・注意事項（必ず守ること）

1. **DB・スキーマ無変更原則**: Supabase のテーブル構造・カラム・RLS ポリシーに一切手を加えない。
2. **デザイントークン厳守**: ハードコードカラー（`bg-blue-500` 等）は一切使わない。`CLAUDE_HANDBOOK.md` Section 5 のトークン表に従う。
3. **疎結合設計**: 新規コンポーネント `GamesListCard` は `game` / `onDelete` / `confirmId` / `deletingId` / `onConfirm` props のみで受け取り、グローバル state・Context 不要。
4. **既存機能の完全保持**: 打席入力・投球入力・編集・削除ボタンは削除・統合しない。ボタンの遷移先 URL・削除フローも変更しない。
5. **既存データを再利用**: `page.tsx` の `select('*, at_bats(*), pitching_stats(*)')` はそのまま使用。追加フェッチ不要。
6. **まとめてリリース**: S-1〜S-4 を Step 12a として一括コミット。機能を分散させず、後から変更箇所を明確に特定できるようにする。
7. **スマホ幅チェック必須**: 375px 幅で打席タグが多い試合（5打席以上）でも横幅オーバーしないことを確認する（`flex-wrap` で対応）。

---

## 課題分析（MECE）

### 問題の構造

```
リストビューの「視覚的わかりやすさが不十分」
│
├── A. 打席情報の可視化が不十分
│   ├── A1. "2/4" の数値サマリでは何を打ったか分からない
│   │       → 表ビューの打席タグ（[単打][三振][ゴロ]）なら1試合の打席内容が一目瞭然
│   └── A2. 打席成績の良し悪しが色で区別できない
│           → 安打（赤）・四死球（青）・アウト（グレー）の色分けがリストに存在しない
│
├── B. カードのレイアウト・情報密度
│   ├── B1. アクションボタン行がカードの縦幅を圧迫しスクロール量が増える
│   │       → 4ボタンが常時展開でカード高さが約50px増
│   └── B2. 情報のヒエラルキーが視覚的に不明瞭
│           → スコア・対戦相手・メタ情報（打順・守備・メモ）が同じ視覚的重さで並列
│
└── C. 一覧の俯瞰性・構造化
    ├── C1. 年別のまとまりが見えない
    │       → フラットリストで「今年の試合」「去年の試合」の境目が分からない
    └── C2. 年ごとの成績サマリ（勝敗数）がない
            → どの年に何勝したかを一覧画面で把握できない
```

### 解決策の空間（MECE）

```
リストビュー改善ソリューション
│
├── 1. 打席タグ色分け表示（A1・A2 を解決）           ← S-1
│   ├── AtBatStats（数値サマリ）→ 打席タグ列に置換
│   ├── GamesTableView の RESULT_TAG を共通ファイルに切り出して再利用
│   └── 実装コスト：小〜中（共通ファイル作成 + コンポーネント改修）
│
├── 2. 年別セクションヘッダー追加（C1・C2 を解決）   ← S-2
│   ├── filteredGames を season でグループ化（GamesTableView と同じロジック）
│   ├── 各年セクションヘッダーに「{year}年  {count}試合  {wins}勝{losses}敗{draws}分」を表示
│   └── 実装コスト：小（グルーピングロジックのみ）
│
└── 3. カードレイアウトのポリッシュ（B1・B2 を解決） ← S-3
    ├── 情報ヒエラルキーの明確化（スコア大・対戦相手中・メタ情報小）
    ├── アクションボタン行のスリム化（py縮小・ラベル短縮）
    └── 実装コスト：小（スタイル調整のみ）
```

### 解決策の空間（追加）

```
UX・操作性の改善
│
├── 4. ビュー順序の変更（使用頻度順に並び替え）       ← S-4a
│   ├── 現在: ☰ リスト → 📅 月別 → 📊 表
│   └── 変更後: ☰ リスト → 📊 表 → 📅 月別
│       （「表」は新機能で使用頻度が高いと予想されるため中央に）
│
└── 5. ビュー選択の永続化                             ← S-4b
    ├── 課題: 他画面（試合詳細など）に遷移後に戻ると
    │         viewMode が 'list' にリセットされる
    └── 解決: sessionStorage に選択状態を保存
              （既存フィルター永続化（games_result / games_period 等）と同じパターン）
```

### 優先度・実装コスト

| ID | 内容 | 優先度 | 実装コスト | 効果 |
|---|---|---|---|---|
| S-1 | 打席タグ色分け表示 | 🔴 高 | 中 | 打席内容が一目瞭然・表ビューとの一貫性 |
| S-2 | 年別セクションヘッダー | 🔴 高 | 小 | 俯瞰性・年別勝敗把握 |
| S-3 | カードレイアウトポリッシュ | 🟡 中 | 小 | 情報整理・スクロール軽減 |
| S-4a | ビュートグル順序変更 | 🔴 高 | 極小 | 使いやすい順番に整理 |
| S-4b | ビュー選択の永続化 | 🔴 高 | 極小 | 他画面遷移後も選択状態を維持 |

**→ S-1〜S-4 を Step 12a として一括リリース**

---

## 🔴 優先度：高

---

━━━━━━━━━━━━━━━━
【S-1】🔴 打席タグ色分け表示
新規ファイル: `app/(protected)/games/_components/gameConstants.ts`
新規ファイル: `app/(protected)/games/_components/GamesListCard.tsx`
対象ファイル: `app/(protected)/games/page.tsx`（AtBatStats 置換・GamesListCard 呼び出し）
━━━━━━━━━━━━━━━━

### 背景

現在のリストビューは `AtBatStats` コンポーネントが `{hits}/{ab}` という数値サマリを表示しているが、表ビューの「[単打][三振][ゴロ]」タグ列のほうが打席内容を直感的に把握できる。この表示方式をリストビューにも適用し、両ビューで一貫した打席情報表現にする。

`RESULT_TAG` マッピングは `GamesTableView.tsx` 内に定義済みだが、リストビューでも同じ定義が必要になるため、共通ファイル `gameConstants.ts` に切り出して両コンポーネントから参照する。

### 実装前の必須確認事項

実装前に必ず以下を Read して現在の構造を確認すること：
- `app/(protected)/games/page.tsx`（AtBatStats コンポーネントの実装・呼び出し箇所）
- `app/(protected)/games/_components/GamesTableView.tsx`（RESULT_TAG の定義を共通化するため）
- `lib/supabase/types.ts`（AtBat['result_type'] の型定義）

### ① 共通定数ファイルの作成

**`app/(protected)/games/_components/gameConstants.ts`** を新規作成する。

```ts
import type { AtBat } from '@/lib/supabase/types'

export type TagStyle = { label: string; bg: string; text: string }

export const RESULT_TAG: Record<AtBat['result_type'], TagStyle> = {
  // 安打系 → 赤（neg トークン）
  hit:            { label: '単打',    bg: 'bg-neg/20',   text: 'text-neg-t' },
  double:         { label: '二塁打',  bg: 'bg-neg/20',   text: 'text-neg-t' },
  triple:         { label: '三塁打',  bg: 'bg-neg/20',   text: 'text-neg-t' },
  hr:             { label: 'HR',      bg: 'bg-neg/30',   text: 'text-neg-t' },
  // 四死球 → 青（theme トークン）
  walk:           { label: '四球',    bg: 'bg-theme/15', text: 'text-theme' },
  hbp:            { label: '死球',    bg: 'bg-theme/15', text: 'text-theme' },
  // アウト系 → グレー（sub2 トークン）
  strikeout:      { label: '三振',    bg: 'bg-lv2',      text: 'text-sub2' },
  groundout:      { label: 'ゴロ',    bg: 'bg-lv2',      text: 'text-sub2' },
  flyout:         { label: 'フライ',  bg: 'bg-lv2',      text: 'text-sub2' },
  infield_flyout: { label: '内飛',    bg: 'bg-lv2',      text: 'text-sub2' },
  liner_out:      { label: 'ライナー', bg: 'bg-lv2',     text: 'text-sub2' },
  sac_bunt:       { label: '犠打',    bg: 'bg-lv2',      text: 'text-sub2' },
  sac_fly:        { label: '犠飛',    bg: 'bg-lv2',      text: 'text-sub2' },
  error:          { label: 'エラー',  bg: 'bg-lv2',      text: 'text-sub2' },
  fc:             { label: '野選',    bg: 'bg-lv2',      text: 'text-sub2' },
}
```

作成後、`GamesTableView.tsx` の `RESULT_TAG` / `TagStyle` 定義をこのファイルからの import に置き換えること（`GamesTableView.tsx` 内の定義は削除し `import { RESULT_TAG, TagStyle } from './gameConstants'` に変更）。

### ② GamesListCard コンポーネントの新規作成

**`app/(protected)/games/_components/GamesListCard.tsx`** を新規作成する。  
現在 `page.tsx` 内のカードレンダリングロジック（`filteredGames.map((game) => { ... })` の内部）を切り出して、疎結合なコンポーネントにする。

```tsx
'use client'

import Link from 'next/link'
import { FIELDING_POSITIONS, type AtBat, type FieldingPosition, type PitchingStat } from '@/lib/supabase/types'
import { formatIP } from '@/lib/stats'
import { RESULT_TAG } from './gameConstants'

// page.tsx の GameWithPitching のうち GamesListCard が必要とする最小サブセット
interface GameForList {
  id: string
  game_date: string
  opponent: string
  result: 'win' | 'loss' | 'draw'
  score_us: number
  score_them: number
  stadium?: string | null
  notes?: string | null
  at_bats: AtBat[]
  pitching_stats: PitchingStat[]
}

interface Props {
  game: GameForList
  confirmId: string | null
  deletingId: string | null
  onConfirm: (id: string | null) => void
  onDelete: (id: string) => void
}
```

**内部ヘルパー関数**（page.tsx から移管）：

```tsx
function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${y}年${parseInt(m)}月${parseInt(d)}日`
}

function memoPreview(notes: string | null | undefined): string | null {
  if (!notes) return null
  const first = notes.replace(/\r\n/g, '\n').split('\n')[0].trim()
  if (!first) return null
  return first.length > 10 ? first.slice(0, 10) + '…' : first
}

function topBattingOrder(atBats: AtBat[]): number | null {
  if (atBats.length === 0) return null
  const counts = new Map<number, number>()
  for (const a of atBats) counts.set(a.batting_order, (counts.get(a.batting_order) ?? 0) + 1)
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0])
  return sorted[0][0]
}

function topFieldingPosition(atBats: AtBat[]): FieldingPosition | null {
  const counts = new Map<FieldingPosition, number>()
  for (const a of atBats) {
    if (a.fielding_position) counts.set(a.fielding_position, (counts.get(a.fielding_position) ?? 0) + 1)
  }
  if (counts.size === 0) return null
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0][0]
}

function pitchingSummaryStr(ps: PitchingStat | undefined): string | null {
  if (!ps) return null
  return `⚾ ${formatIP(ps.innings_pitched)}回 ${ps.strikeouts}K ${ps.earned_runs}自責`
}

// 打順順にソートした at_bats
function sortedAtBats(atBats: AtBat[]): AtBat[] {
  return [...atBats].sort((a, b) => a.at_bat_number - b.at_bat_number)
}
```

**コンポーネント本体**：

```tsx
export default function GamesListCard({ game, confirmId, deletingId, onConfirm, onDelete }: Props) {
  const card = "bg-lv1 rounded-xl shadow-sm border border-s2"
  const memo  = memoPreview(game.notes)
  const order = topBattingOrder(game.at_bats ?? [])
  const pos   = topFieldingPosition(game.at_bats ?? [])
  const posLabel = pos ? FIELDING_POSITIONS.find(p => p.value === pos)?.label ?? null : null
  const pitch = pitchingSummaryStr(game.pitching_stats?.[0])
  const hasMetaExtras = memo || order || posLabel || pitch

  // 打席タグ（打順順）
  const atBatTags = sortedAtBats(game.at_bats ?? [])
  const hasAtBats = atBatTags.length > 0

  // 勝敗マーク（S-3 で size を lg に）
  const resultMark =
    game.result === 'win'  ? <span className="text-pos-t text-lg font-bold">○</span> :
    game.result === 'loss' ? <span className="text-sub2 text-lg font-bold">●</span> :
                             <span className="text-neu-t text-lg font-bold">△</span>

  return (
    <div className={`${card} overflow-hidden`}>
      {/* ── メイン行 → 詳細ページへ ── */}
      <Link
        href={`/games/${game.id}`}
        className="flex items-start justify-between px-4 py-3.5 hover:bg-lv2 transition-colors"
      >
        {/* 左: スコア + 試合情報 */}
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {/* スコアブロック（S-3: 勝敗・スコアを左端に固定表示） */}
          <div className="flex items-center gap-1 shrink-0 pt-0.5">
            {resultMark}
            <span className="text-lg font-bold tabular-nums text-main">
              {game.score_us}
              <span className="text-sub2 font-normal mx-0.5 text-base">-</span>
              {game.score_them}
            </span>
          </div>
          {/* 試合情報 */}
          <div className="min-w-0 flex-1">
            {/* 対戦相手（メイン） */}
            <div className="text-base font-semibold text-main truncate">vs {game.opponent}</div>
            {/* 日付・球場（サブ） */}
            <div className="text-xs text-sub2 mt-0.5">
              {formatDate(game.game_date)}
              {game.stadium && <span className="ml-1.5">・ {game.stadium}</span>}
            </div>
            {/* メタ情報（打順・守備・投手サマリ・メモ） */}
            {hasMetaExtras && (
              <div className="flex items-center gap-2 flex-wrap text-xs text-sub2 mt-1 min-w-0">
                {(order || posLabel) && (
                  <span className="shrink-0">
                    {order ? `${order}番` : ''}{posLabel ? ` ${posLabel}` : ''}
                  </span>
                )}
                {pitch && <span className="shrink-0">{pitch}</span>}
                {memo && (
                  <span className="truncate flex items-center gap-1 min-w-0">📝 {memo}</span>
                )}
              </div>
            )}
            {/* ── S-1: 打席タグ列 ── */}
            <div className="flex items-center gap-1 flex-wrap mt-2">
              {!hasAtBats ? (
                <span className="text-xs text-neu-t bg-neu/20 rounded px-1.5 py-0.5 font-medium">未入力</span>
              ) : (
                atBatTags.map(ab => {
                  const style = RESULT_TAG[ab.result_type]
                  return (
                    <span
                      key={ab.id}
                      className={`text-xs rounded px-1.5 py-0.5 font-medium ${style.bg} ${style.text}`}
                    >
                      {style.label}
                    </span>
                  )
                })
              )}
              {/* 投球入力済バッジ */}
              {game.pitching_stats?.length > 0 && (
                <span className="text-xs text-sub2 ml-0.5" title="投球入力済">⚾</span>
              )}
            </div>
          </div>
        </div>
        {/* 右: シェブロン */}
        <svg className="w-4 h-4 text-sub2 shrink-0 mt-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </Link>

      {/* ── アクションボタン（S-3: py を縮小しスリム化）── */}
      {confirmId === game.id ? (
        <div className="border-t border-s2 px-4 py-2.5">
          <p className="text-xs text-red-400 font-medium mb-2">この試合と全打席記録を削除しますか？</p>
          <div className="flex gap-2">
            <button
              onClick={() => onConfirm(null)}
              className="btn flex-1 py-1.5 text-xs text-sub1 bg-lv2 hover:bg-lv2 rounded-lg font-medium"
            >
              キャンセル
            </button>
            <button
              onClick={() => onDelete(game.id)}
              disabled={deletingId === game.id}
              className="btn flex-1 py-1.5 text-xs bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {deletingId === game.id ? '削除中...' : '削除する'}
            </button>
          </div>
        </div>
      ) : (
        <div className="border-t border-s2 px-3 py-2 flex gap-1.5">
          <Link
            href={`/games/${game.id}/at-bats`}
            className="btn flex-1 text-center py-1.5 text-xs font-medium bg-field-500 hover:bg-field-600 text-white rounded-lg"
          >
            打席入力
          </Link>
          <Link
            href={`/games/${game.id}/pitching`}
            className="btn flex-1 text-center py-1.5 text-xs font-medium bg-theme hover:opacity-90 text-white rounded-lg"
          >
            投球入力
          </Link>
          <Link
            href={`/games/${game.id}/edit`}
            className="btn flex-1 text-center py-1.5 text-xs font-medium bg-lv2 hover:bg-lv2 text-main rounded-lg border border-s2"
          >
            編集
          </Link>
          <button
            onClick={() => onConfirm(game.id)}
            className="btn flex-1 py-1.5 text-xs font-medium text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
          >
            削除
          </button>
        </div>
      )}
    </div>
  )
}
```

---

━━━━━━━━━━━━━━━━
【S-2】🔴 年別セクションヘッダー追加
対象ファイル: `app/(protected)/games/page.tsx`（リストビューのレンダリング部分）
━━━━━━━━━━━━━━━━

### 背景

現在のリストビューは試合がフラットに並んでいて、年をまたいだ境目が視覚的に分からない。表ビューと同様に年別グルーピング＋セクションヘッダーを追加し、各年の試合数・勝敗数も表示する。

### 実装内容

`page.tsx` のリストビュー（`filteredGames.map((game) => {...})` の外側）を以下の構造に変更する。

**年別グルーピングロジック（`filteredGames` 算出の後に追加）**：

```tsx
// S-2: リストビュー用・年別グルーピング
const groupedByYear = useMemo(() => {
  const map = new Map<number, GameWithPitching[]>()
  for (const g of filteredGames) {
    const yr = (g as GameWithPitching & { season?: number }).season
      ?? parseInt(g.game_date.slice(0, 4))
    if (!map.has(yr)) map.set(yr, [])
    map.get(yr)!.push(g)
  }
  return Array.from(map.entries()).sort((a, b) => b[0] - a[0]) // 年降順
}, [filteredGames])
```

**リストビューのレンダリング部分を以下に変更**（`filteredGames.map(...)` を置き換え）：

```tsx
{/* S-2: 年別セクション */}
<div className="space-y-4">
  {groupedByYear.map(([yr, yearGames]) => {
    const wins   = yearGames.filter(g => g.result === 'win').length
    const losses = yearGames.filter(g => g.result === 'loss').length
    const draws  = yearGames.filter(g => g.result === 'draw').length
    return (
      <div key={yr}>
        {/* 年セクションヘッダー */}
        <div className="flex items-center gap-2 px-1 mb-2">
          <span className="text-sm font-semibold text-sub1">{yr}年</span>
          <span className="text-xs text-sub2">{yearGames.length}試合</span>
          <span className="text-xs text-sub2">
            {wins}勝{losses}敗{draws > 0 ? `${draws}分` : ''}
          </span>
        </div>
        {/* 試合カードリスト */}
        <div className="space-y-2">
          {yearGames.map(game => (
            <GamesListCard
              key={game.id}
              game={game}
              confirmId={confirmId}
              deletingId={deletingId}
              onConfirm={setConfirmId}
              onDelete={handleDelete}
            />
          ))}
        </div>
      </div>
    )
  })}
</div>
```

---

━━━━━━━━━━━━━━━━
【S-3】🟡 カードレイアウトポリッシュ
対象ファイル: `app/(protected)/games/_components/GamesListCard.tsx`（S-1 で作成するコンポーネント内）
━━━━━━━━━━━━━━━━

### 背景

現在のカードは情報の視覚的優先度が平坦で、アクションボタンの高さも余裕が大きい。以下の調整でよりすっきりした印象にする。

### 実装内容（GamesListCard.tsx の中で S-1 と同時に実装すること）

S-3 の変更点は上記 `GamesListCard.tsx` のコードに既に組み込み済み：

1. **スコア表示**: `text-lg font-bold` でスコアを主役化。勝敗マークも `text-lg` に統一。
2. **情報レイアウト**: `items-start` で上揃えにし、打席タグが増えても自然に折り返す。
3. **アクションボタン**: `py-2.5 → py-2`、`py-2.5 → py-1.5` に縮小し1ボタンあたりの高さを圧縮。
4. **打席タグ位置**: 試合情報の下（メタ情報の後）に配置し、スコアの右側ではなくカードの主要コンテンツとして見せる。
5. **投球済バッジ**: `⚾` を打席タグ列の末尾に移動（従来は右端に独立表示していた）。

---

## page.tsx の変更サマリ

S-1〜S-3 を踏まえた `page.tsx` への変更点をまとめる。

### 変更点 1: import 追加（上部）

```tsx
import GamesListCard from './_components/GamesListCard'
```

### 変更点 2: 不要な関数を削除（GamesListCard に移管するため）

以下の関数は GamesListCard.tsx に移管するため `page.tsx` から削除する：
- `memoPreview()`
- `topBattingOrder()`
- `topFieldingPosition()`
- `pitchingSummary()`（GamesListCard 内では `pitchingSummaryStr()` に改名）
- `AtBatStats` コンポーネント
- `ScoreDisplay` コンポーネント
- `formatDate()`（GamesListCard 内に移管）

`formatDate()` は `page.tsx` 内の他の箇所で使用していないことを確認してから削除すること。

### 変更点 3: groupedByYear の useMemo 追加

```tsx
// S-2: リストビュー用・年別グルーピング
const groupedByYear = useMemo(() => {
  const map = new Map<number, GameWithPitching[]>()
  for (const g of filteredGames) {
    const yr = (g as GameWithPitching & { season?: number }).season
      ?? parseInt(g.game_date.slice(0, 4))
    if (!map.has(yr)) map.set(yr, [])
    map.get(yr)!.push(g)
  }
  return Array.from(map.entries()).sort((a, b) => b[0] - a[0])
}, [filteredGames])
```

### 変更点 4: リストビューのレンダリング部分を置換

`filteredGames.map((game) => { ... })` の部分全体（`<div className="space-y-2">...</div>` ブロック）を S-2 のグルーピング表示に置換する。

### 変更点 5: "さらに読み込む" ボタンの位置

年別グルーピングの最後（`groupedByYear.map(...)` の外側）に配置する：

```tsx
{hasMore && (
  <div className="pt-2 text-center">
    <button
      onClick={loadMore}
      disabled={loadingMore}
      className="px-6 py-2 text-sm font-medium text-sub1 border border-s2 rounded-lg bg-lv1 hover:bg-lv2 transition-colors disabled:opacity-50"
    >
      {loadingMore ? '読み込み中...' : 'さらに読み込む'}
    </button>
  </div>
)}
```

---

## データフロー図

```
page.tsx
├── fetchGames() → select('*, at_bats(*), pitching_stats(*)')
├── filteredGames（フィルター済み）
├── groupedByYear（S-2: year→GameWithPitching[] の Map、useMemo）
│
├── viewMode === 'list'     → 年別グルーピング表示（S-2）
│                              └── GamesListCard（S-1・S-3）
│                                  ├── 打席タグ色分け（RESULT_TAG from gameConstants）
│                                  ├── スリム化されたアクションボタン
│                                  └── confirmId/deletingId/onConfirm/onDelete props
│
├── viewMode === 'calendar' → GamesCalendar（既存・変更なし）
└── viewMode === 'table'    → GamesTableView（既存・RESULT_TAG を gameConstants から import に変更）
```

---

---

━━━━━━━━━━━━━━━━
【S-4】🔴 ビュートグルの順序変更 ＋ 選択状態の永続化
対象ファイル: `app/(protected)/games/page.tsx`（トグルボタン部分・viewMode state 初期化）
━━━━━━━━━━━━━━━━

### 背景

- **S-4a（順序変更）**: 現在のボタン順は「☰ リスト → 📅 月別 → 📊 表」だが、「表」は高密度で使い勝手がよく使用頻度が高いと想定されるため、「☰ リスト → 📊 表 → 📅 月別」に変更する。
- **S-4b（永続化）**: 試合詳細などに遷移して戻ってくると viewMode が `'list'` にリセットされる。既存のフィルター永続化（`games_result` / `games_period` 等を `sessionStorage` に保存）と同じパターンで解決する。

### 実装内容

#### ① viewMode の初期値を sessionStorage から復元（S-4b）

```tsx
// 変更前
const [viewMode, setViewMode] = useState<'list' | 'calendar' | 'table'>('list')

// 変更後
const [viewMode, setViewMode] = useState<'list' | 'calendar' | 'table'>(
  () => (typeof window !== 'undefined'
    ? (sessionStorage.getItem('games_view') as 'list' | 'calendar' | 'table') ?? 'list'
    : 'list')
)
```

#### ② 各ボタンの onClick で sessionStorage に保存（S-4b）

`setViewMode('list')` / `setViewMode('calendar')` / `setViewMode('table')` の呼び出しを、それぞれ保存処理とセットにする：

```tsx
// ☰ リスト ボタン
onClick={() => { setViewMode('list'); sessionStorage.setItem('games_view', 'list') }}

// 📊 表 ボタン
onClick={() => { setViewMode('table'); sessionStorage.setItem('games_view', 'table') }}

// 📅 月別 ボタン
onClick={() => { setViewMode('calendar'); sessionStorage.setItem('games_view', 'calendar') }}
```

#### ③ ボタンの並び順を変更（S-4a）

```tsx
// 変更前の順序
// ☰ リスト → 📅 月別 → 📊 表

// 変更後の順序（JSX の並び順をこの通りに変更する）
// ☰ リスト → 📊 表 → 📅 月別
```

JSX のボタン順を以下の通りに並べ替える（各ボタンのスタイル・className は変更しない）：

```tsx
<div className="flex gap-1">
  {/* 1番目 */}
  <button onClick={() => { setViewMode('list'); sessionStorage.setItem('games_view', 'list') }}
    className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
      viewMode === 'list' ? 'bg-theme text-white border-theme' : 'bg-lv2 border-s2 text-sub2 hover:text-main'
    }`}>☰ リスト</button>

  {/* 2番目（旧3番目から移動） */}
  <button onClick={() => { setViewMode('table'); sessionStorage.setItem('games_view', 'table') }}
    className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
      viewMode === 'table' ? 'bg-theme text-white border-theme' : 'bg-lv2 border-s2 text-sub2 hover:text-main'
    }`}>📊 表</button>

  {/* 3番目（旧2番目から移動） */}
  <button onClick={() => { setViewMode('calendar'); sessionStorage.setItem('games_view', 'calendar') }}
    className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
      viewMode === 'calendar' ? 'bg-theme text-white border-theme' : 'bg-lv2 border-s2 text-sub2 hover:text-main'
    }`}>📅 月別</button>
</div>
```

### 動作仕様

| 操作 | 動作 |
|---|---|
| 「表」ボタンをタップ | viewMode が `'table'` になり `sessionStorage['games_view'] = 'table'` が保存される |
| 試合詳細画面に遷移 → ブラウザバック | `sessionStorage` から `'table'` を読み込み、「表」ビューで表示される |
| ブラウザタブを閉じる | sessionStorage がクリアされるので、次回は `'list'`（初期値）に戻る |
| フィルターリセット（P-2） | viewMode はリセットしない（フィルター設定とビューモードは独立） |

---

## デプロイ計画

### Step 12a（S-1〜S-4 リストビューブラッシュアップ / 一括）

```
コミット: feat: brush up list view with at-bat tags, year sections, and view persistence (S-1~S-4)
スクリプト: push-step12a.sh / run-step12a.bat
対象ファイル:
  app/(protected)/games/_components/gameConstants.ts      ← 新規（RESULT_TAG 共通化）
  app/(protected)/games/_components/GamesListCard.tsx     ← 新規（カードコンポーネント切り出し）
  app/(protected)/games/_components/GamesTableView.tsx    ← 修正（RESULT_TAG を gameConstants から import）
  app/(protected)/games/page.tsx                          ← 修正（グルーピング・GamesListCard・S-4）
  app/(protected)/layout.tsx                              ← デプロイ必須3点セット
  app/globals.css                                         ← デプロイ必須3点セット
  tailwind.config.ts                                      ← デプロイ必須3点セット
```

---

## 実装者へのメモ

- **`season` フィールドの有無**: `game.season` が null の場合は `game_date.slice(0,4)` を年として使う（GamesTableView と同じ処理）。型は `GameWithPitching & { season?: number }` とキャストすれば安全。
- **`groupedByYear` の依存**: `filteredGames` が変わるたびに再計算される。フィルター変更時も自動的に更新される。
- **SkeletonRow は変更不要**: ローディング時のスケルトンは `page.tsx` 内に残す。
- **空試合（at_bats=[]）**: 「未入力」バッジを表示（GamesTableView と同じ仕様）。
- **`hasMore` バナー（「最新N件を表示中」）**: 年別グルーピングの先頭（`groupedByYear.map()` の前）に配置する。
- **型エラー対策**: `GameForList` は `GameWithPitching` のサブセット。`page.tsx` から渡す際に型エラーが出る場合は `game as GameForList` でキャストする。
- **`filteredGames.length === 0` の空表示**: `groupedByYear.length === 0` と同義なので、`groupedByYear.length === 0` で分岐する。
