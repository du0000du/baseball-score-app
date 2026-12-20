# 改修プロンプト第四弾（ライナー追加 + UI/UX + 楽しさ強化）

> **対象**: Next.js 14 App Router / Supabase / Tailwind  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **参照必須**: `001_docs/CLAUDE_HANDBOOK.md`（ファイルマップ・デザイントークン・デプロイ手順）  
> **デプロイ**: `002_deploy/` に `push-step4a.sh` + `run-step4a.bat` を作成。実行はユーザーが手動で行う。

---

## 優先度まとめ

| ID | 内容 | 優先度 | DB変更 |
|---|---|---|---|
| S-1 | スクロールリセットバグ再発調査・修正・ナレッジ化 | 🔴 高 | なし |
| D-1 | DirectionChart「アウトのみ」モードで liner_out が非カウント | 🔴 高 | なし |
| L-1 | ライナー打球種別を打席入力に追加（内野5種・外野3種） | 🔴 高 | あり（制約拡張のみ） |
| F-1 | 打席入力に守備ポジション選択を任意追加（DH含む10ポジション） | 🔴 高 | あり（カラム追加） |
| B-1 | 打順別成績分析タブ追加 | 🟡 中 | なし |
| B-2 | 対戦相手別成績カード（分析タブ拡張） | 🟡 中 | なし |
| B-3 | 実績バッジシステム（ダッシュボード） | 🟡 中 | なし |
| V-1 | 打席フォームの打順入力UX改善 | 🟡 中 | なし |
| P-1 | 試合一覧の勝敗・相手フィルタ追加 | 🟢 低 | なし |
| P-2 | 成績ページデータのクライアントキャッシュ最適化 | 🟢 低 | なし |

---

## 🔴 L-1: ライナー打球種別追加

━━━━━━━━━━━━━━━━  
対象ファイル（複数）:
- `supabase/migrations/003_add_liner.sql`（新規作成）
- `lib/supabase/types.ts`
- `app/(protected)/games/[id]/at-bats/page.tsx`

---

### 設計方針

| 項目 | 内容 |
|---|---|
| 新 `result_type` 値 | `'liner_out'`（ライナーアウト） のみ追加 |
| `direction` | 既存の値を流用（pitcher/first_base/second_base/third_base/shortstop + left/center/right）|
| DB変更の範囲 | `at_bats_result_type_check` 制約の拡張のみ。カラム追加なし |
| ライナー安打 | 既存の `hit`/`double`/`triple` + 外野 direction で表現（安打がライナー性であることは notes で補完）|

ライナーアウトの内訳:
- **内野** (5種): ピッチャー・ファースト・セカンド・サード・ショート
- **外野** (3種): レフト・センター・ライト

---

### Step 1: DB マイグレーション（Supabase SQL エディタで手動実行）

`supabase/migrations/003_add_liner.sql` として保存し、内容をSupabaseのSQL エディタで実行する。

```sql
-- Migration: 003_add_liner
-- result_type に 'liner_out'（ライナーアウト）を追加する
-- direction の制約変更は不要（既存値で対応可能）

ALTER TABLE public.at_bats
  DROP CONSTRAINT IF EXISTS at_bats_result_type_check;

ALTER TABLE public.at_bats
  ADD CONSTRAINT at_bats_result_type_check
  CHECK (result_type IN (
    'hit', 'double', 'triple', 'hr',
    'strikeout', 'groundout', 'flyout', 'infield_flyout', 'liner_out',
    'walk', 'hbp', 'sac_bunt', 'sac_fly',
    'error', 'fc'
  ));
```

**実行先**: https://supabase.com/dashboard/project/gankicjpcfmiarmhzeqs/sql  
**確認**: "Success. No rows returned" が出れば OK

---

### Step 2: `lib/supabase/types.ts` の変更

**変更箇所: L1–5（ResultType 定義）**

```ts
// 変更前
export type ResultType =
  | 'hit' | 'double' | 'triple' | 'hr'
  | 'strikeout' | 'groundout' | 'flyout' | 'infield_flyout'
  | 'walk' | 'hbp' | 'sac_bunt' | 'sac_fly'
  | 'error' | 'fc'

// 変更後
export type ResultType =
  | 'hit' | 'double' | 'triple' | 'hr'
  | 'strikeout' | 'groundout' | 'flyout' | 'infield_flyout' | 'liner_out'
  | 'walk' | 'hbp' | 'sac_bunt' | 'sac_fly'
  | 'error' | 'fc'
```

また `RESULT_TYPE_LABELS`（stats/page.tsx 等で参照）と `getAtBatLabel` が types.ts に定義されているか確認し、`liner_out` のラベルを追加すること。  
※ `RESULT_TYPE_LABELS` が types.ts にない場合は at-bats/page.tsx の `RESULT_SHORT` のみ追加する。

---

### Step 3: `app/(protected)/games/[id]/at-bats/page.tsx` の変更

#### 3-1. 定数追加（L20付近、`SHOW_INFIELD_POSITION` の下に挿入）

```ts
// ライナー守備位置（内野5種 + 外野3種）
const SHOW_LINER_POSITION: ResultType[] = ['liner_out']

const LINER_POSITIONS: { value: Direction; label: string }[] = [
  // 内野（ゴロと同じポジション、キャッチャーは除外）
  { value: 'pitcher',     label: 'ピッチャーライナー' },
  { value: 'first_base',  label: 'ファーストライナー' },
  { value: 'second_base', label: 'セカンドライナー' },
  { value: 'third_base',  label: 'サードライナー' },
  { value: 'shortstop',   label: 'ショートライナー' },
  // 外野（left/center/right のみ）
  { value: 'left',   label: 'レフトライナー' },
  { value: 'center', label: 'センターライナー' },
  { value: 'right',  label: 'ライトライナー' },
]
```

#### 3-2. `RESULT_GROUPS` の「アウト」グループに `liner_out` を追加（L40付近）

```ts
// 変更前
{
  label: 'アウト',
  color: 'bg-lv2 border-s2 text-main hover:bg-lv2',
  activeColor: 'bg-sub1 border-sub1 text-white',
  cols: 'grid-cols-4',
  items: ['strikeout', 'groundout', 'flyout', 'infield_flyout'],
},

// 変更後
{
  label: 'アウト',
  color: 'bg-lv2 border-s2 text-main hover:bg-lv2',
  activeColor: 'bg-sub1 border-sub1 text-white',
  cols: 'grid-cols-5',
  items: ['strikeout', 'groundout', 'flyout', 'infield_flyout', 'liner_out'],
},
```

#### 3-3. `RESULT_SHORT` に `liner_out` を追加（L56付近）

```ts
// 変更前
const RESULT_SHORT: Record<ResultType, string> = {
  hit: '単打', double: '二塁打', triple: '三塁打', hr: '本塁打',
  strikeout: '三振', groundout: '内野ゴロ', flyout: '外野フライ', infield_flyout: '内野フライ',
  walk: '四球', hbp: '死球',
  sac_bunt: '犠打', sac_fly: '犠飛', error: 'エラー', fc: 'FC',
}

// 変更後
const RESULT_SHORT: Record<ResultType, string> = {
  hit: '単打', double: '二塁打', triple: '三塁打', hr: '本塁打',
  strikeout: '三振', groundout: '内野ゴロ', flyout: '外野フライ', infield_flyout: '内野フライ', liner_out: 'ライナー',
  walk: '四球', hbp: '死球',
  sac_bunt: '犠打', sac_fly: '犠飛', error: 'エラー', fc: 'FC',
}
```

#### 3-4. 方向選択 UI にライナーセクションを追加

at-bats/page.tsx の方向選択 UI 部分（`{SHOW_INFIELD_POSITION.includes(resultType) && (...)}` のブロックの下）に以下を追加:

```tsx
{/* ライナー守備位置 */}
{SHOW_LINER_POSITION.includes(resultType!) && (
  <div>
    <p className="text-xs text-sub2 mb-2">ライナー先（内野5種・外野3種）</p>
    <div className="grid grid-cols-4 gap-1.5">
      {LINER_POSITIONS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          onClick={() => setDirection(value)}
          className={`py-2 px-1 rounded-lg border text-xs font-medium transition-colors ${
            direction === value
              ? 'bg-sub1 border-sub1 text-white'
              : 'bg-lv2 border-s2 text-main hover:bg-lv2'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  </div>
)}
```

---

### Step 4: ラベル表示の更新（getAtBatLabel / DIRECTION_LABELS）

`lib/supabase/types.ts` の `getAtBatLabel` 関数（または該当箇所）を確認し、`liner_out` のラベルを追加する。  
方向別ラベルは `LINER_POSITIONS` の `label` を再利用できるため、以下のパターンで実装:

```ts
// getAtBatLabel 内での liner_out の処理例
if (result === 'liner_out') {
  const liner = LINER_POSITIONS.find(p => p.value === direction)
  return liner ? liner.label : 'ライナー'
}
```

※ `getAtBatLabel` の実装場所と引数を確認してから Edit すること。

---

### デプロイ対象ファイル（L-1）

```
lib/supabase/types.ts
app/(protected)/games/[id]/at-bats/page.tsx
app/(protected)/layout.tsx   ← 必須3点セット
app/globals.css              ← 必須3点セット
tailwind.config.ts           ← 必須3点セット
```

**DB マイグレーションは Supabase SQL エディタで先に実行してからデプロイすること。**

---

## 🟡 B-1: 打順別成績分析タブ追加

━━━━━━━━━━━━━━━━  
対象ファイル: `app/(protected)/stats/page.tsx`

---

### 概要

「分析」タブ（analytics）内に「打順別成績」セクションを追加する。  
`allAtBats` を `batting_order` でグループ化し、各打順の打率・安打数・打席数・HR・打点を集計して表形式で表示。

### 実装内容（analytics タブ内に追加）

```tsx
{/* 打順別成績テーブル */}
{(() => {
  const orders = [1,2,3,4,5,6,7,8,9]
  const rows = orders.map(order => {
    const abs = allAtBats.filter(ab => ab.batting_order === order)
    if (abs.length === 0) return null
    const s = calcBattingStats(abs)
    return { order, pa: s.pa, ab: s.ab, hits: s.hits, hrs: s.hrs, rbi: s.rbi, avg: s.avg }
  }).filter(Boolean)
  if (rows.length === 0) return null
  return (
    <div className={`${card} p-5`}>
      <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide mb-3">打順別成績</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-sub2 border-b border-s2">
              <th className="text-left py-2">打順</th>
              <th className="px-2 py-2">打席</th>
              <th className="px-2 py-2">打率</th>
              <th className="px-2 py-2">安打</th>
              <th className="px-2 py-2">HR</th>
              <th className="px-2 py-2">打点</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-s2">
            {rows.map(row => (
              <tr key={row!.order} className="text-center">
                <td className="text-left py-2 font-medium text-main">{row!.order}番</td>
                <td className="px-2 py-2 text-sub1">{row!.pa}</td>
                <td className={`px-2 py-2 font-bold ${avgColor(row!.avg)}`}>{fmtAvg(row!.avg)}</td>
                <td className="px-2 py-2 text-main">{row!.hits}</td>
                <td className="px-2 py-2 text-main">{row!.hrs}</td>
                <td className="px-2 py-2 text-main">{row!.rbi}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
})()}
```

---

## 🟡 B-2: 対戦相手別成績カード（分析タブ拡張）

━━━━━━━━━━━━━━━━  
対象ファイル: `app/(protected)/stats/page.tsx`（analytics タブ内）

### 実装内容

```tsx
{/* 対戦相手別成績 */}
{(() => {
  const opponents = [...new Set(games.map(g => g.opponent))]
  if (opponents.length < 2) return null
  const rows = opponents.map(opp => {
    const oppGames = games.filter(g => g.opponent === opp)
    const oppABs = oppGames.flatMap(g => g.at_bats)
    const s = calcBattingStats(oppABs)
    const wins = oppGames.filter(g => g.result === 'win').length
    return { opp, games: oppGames.length, wins, avg: s.avg, hits: s.hits, hrs: s.hrs }
  }).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0))
  return (
    <div className={`${card} p-5`}>
      <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide mb-3">対戦相手別成績</h2>
      <div className="space-y-2">
        {rows.map(r => (
          <div key={r.opp} className="flex items-center justify-between py-1.5 border-b border-s2 last:border-0">
            <div>
              <span className="text-sm font-medium text-main">vs {r.opp}</span>
              <span className="text-xs text-sub2 ml-2">{r.games}試合 {r.wins}勝</span>
            </div>
            <div className="flex gap-3 text-sm">
              <span className={`font-bold ${avgColor(r.avg)}`}>{fmtAvg(r.avg)}</span>
              <span className="text-sub1">{r.hits}安打</span>
              {r.hrs > 0 && <span className="text-accent font-bold">{r.hrs}HR</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
})()}
```

---

## 🟡 B-3: 実績バッジシステム（ダッシュボード）

━━━━━━━━━━━━━━━━  
対象ファイル: `app/(protected)/dashboard/page.tsx`

### 概要

シーズン成績に基づいてバッジを自動付与し、ダッシュボードの打撃成績カードの下に表示する。  
全てフロントエンド計算。DB変更なし。

### バッジ定義

```ts
const BADGES = [
  { id: 'three_hundred', label: '.300打者', emoji: '🏆', cond: (s: BattingStats) => (s.avg ?? 0) >= 0.300 },
  { id: 'five_hr',       label: '5本塁打',   emoji: '💪', cond: (s: BattingStats) => s.hrs >= 5 },
  { id: 'ten_hr',        label: '10本塁打',  emoji: '🔥', cond: (s: BattingStats) => s.hrs >= 10 },
  { id: 'ten_rbi',       label: '10打点',    emoji: '⚡', cond: (s: BattingStats) => s.rbi >= 10 },
  { id: 'ten_sb',        label: '10盗塁',    emoji: '💨', cond: (s: BattingStats) => s.sb >= 10 },
  { id: 'ops_eight',     label: 'OPS .800+', emoji: '📈', cond: (s: BattingStats) => (s.ops ?? 0) >= 0.800 },
  { id: 'ops_nine',      label: 'OPS .900+', emoji: '🌟', cond: (s: BattingStats) => (s.ops ?? 0) >= 0.900 },
  { id: 'twenty_hits',   label: '20安打',    emoji: '🎯', cond: (s: BattingStats) => s.hits >= 20 },
  { id: 'no_strikeout',  label: '無三振試合10', emoji: '🛡️', cond: (s: BattingStats) => s.strikeouts === 0 && s.pa >= 10 },
]
```

### 表示（打撃成績カード直下）

```tsx
{(() => {
  const earned = BADGES.filter(b => b.cond(stats))
  if (earned.length === 0) return null
  return (
    <div className="mt-4 pt-4 border-t border-s2">
      <p className="text-xs text-sub2 mb-2">🏅 今シーズンの実績</p>
      <div className="flex flex-wrap gap-2">
        {earned.map(b => (
          <span key={b.id} className="flex items-center gap-1 text-xs bg-lv2 border border-s2 rounded-full px-2.5 py-1 text-sub1">
            <span>{b.emoji}</span>
            <span>{b.label}</span>
          </span>
        ))}
      </div>
    </div>
  )
})()}
```

---

## 🟡 V-1: 打席フォームの打順入力 UX 改善

━━━━━━━━━━━━━━━━  
対象ファイル: `app/(protected)/games/[id]/at-bats/page.tsx`

### 現状の問題

打順入力が数値の直接入力フィールドで、スマホでは数字キーパッドが出るが選択が遅い。

### 実装内容

打順を **1〜9のボタングリッド** で選択できるように変更する（現在の `<input type="number">` の代替）。

```tsx
{/* 打順選択: 1〜9 ボタングリッド */}
<div className="grid grid-cols-9 gap-1">
  {[1,2,3,4,5,6,7,8,9].map(n => (
    <button
      key={n}
      type="button"
      onClick={() => setBattingOrder(n)}
      className={`py-2 rounded-lg text-sm font-bold border transition-colors ${
        battingOrder === n
          ? 'bg-theme text-white border-theme'
          : 'bg-lv2 text-main border-s2 hover:bg-lv1'
      }`}
    >
      {n}
    </button>
  ))}
</div>
```

---

## 🟢 P-1: 試合一覧のフィルタリング改善

━━━━━━━━━━━━━━━━  
対象ファイル: `app/(protected)/games/page.tsx`

### 実装内容

既存の検索 UI に勝敗フィルタボタン（全て / 勝 / 負 / 引き分け）を追加する。

```tsx
{/* 勝敗フィルタ */}
<div className="flex gap-1">
  {(['all', 'win', 'loss', 'draw'] as const).map(r => (
    <button
      key={r}
      onClick={() => setResultFilter(r)}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
        resultFilter === r
          ? 'bg-theme text-white border-theme'
          : 'bg-lv2 text-sub1 border-s2 hover:bg-lv1'
      }`}
    >
      {r === 'all' ? '全て' : r === 'win' ? '⚪勝' : r === 'loss' ? '⚫負' : '△分'}
    </button>
  ))}
</div>
```

フィルタリングロジック:
```ts
const [resultFilter, setResultFilter] = useState<'all' | 'win' | 'loss' | 'draw'>('all')
const filtered = games.filter(g =>
  resultFilter === 'all' ? true : g.result === resultFilter
)
// existing search filter も合わせて適用
```

---

## 🟢 P-2: 成績ページのクライアントキャッシュ

━━━━━━━━━━━━━━━━  
対象ファイル: `app/(protected)/stats/page.tsx`

### 実装内容

同じシーズンのデータを再取得しないよう、`useRef` で前回取得結果をキャッシュする。  
ブラウザのタブを切り替えて戻ってきた際のチラつきを防ぐ。

```ts
// シーズンごとのキャッシュ
const cacheRef = useRef<Map<number, { games: GameWithAtBats[], pitchingStats: PitchingStat[] }>>(new Map())

useEffect(() => {
  const fetch = async () => {
    if (cacheRef.current.has(season)) {
      const cached = cacheRef.current.get(season)!
      setGames(cached.games)
      setPitchingStats(cached.pitchingStats)
      setLoading(false)
      return
    }
    setLoading(true)
    // ... 既存の fetch ロジック ...
    cacheRef.current.set(season, { games: data, pitchingStats: ps })
    setLoading(false)
  }
  fetch()
}, [supabase, season])
```

---

## 🔴 F-1: 打席入力に守備ポジション選択を任意追加（DH含む10ポジション）

━━━━━━━━━━━━━━━━  
対象ファイル（複数）:
- `supabase/migrations/006_add_fielding_position.sql`（新規作成）
- `lib/supabase/types.ts`
- `app/(protected)/games/[id]/at-bats/page.tsx`

### 概要

打席入力フォームの打順選択の直下に、**任意で**守備ポジション（DH含む10ポジション）を選択できるUIを追加する。  
同じ試合内では前の打席で選んだポジションを記憶し、次の打席でデフォルト選択状態にする（変更は任意）。  
未選択でも登録できる（nullable）。

### ポジション定義

```ts
export type FieldingPosition =
  | 'pitcher' | 'catcher'
  | 'first_base' | 'second_base' | 'third_base' | 'shortstop'
  | 'left' | 'center' | 'right'
  | 'dh'

export const FIELDING_POSITION_LABELS: Record<FieldingPosition, string> = {
  pitcher:     '投',
  catcher:     '捕',
  first_base:  '一',
  second_base: '二',
  third_base:  '三',
  shortstop:   '遊',
  left:        '左',
  center:      '中',
  right:       '右',
  dh:          'DH',
}

export const FIELDING_POSITIONS: { value: FieldingPosition; label: string; full: string }[] = [
  { value: 'pitcher',     label: '投',  full: '投手' },
  { value: 'catcher',     label: '捕',  full: '捕手' },
  { value: 'first_base',  label: '一',  full: '一塁' },
  { value: 'second_base', label: '二',  full: '二塁' },
  { value: 'third_base',  label: '三',  full: '三塁' },
  { value: 'shortstop',   label: '遊',  full: '遊撃' },
  { value: 'left',        label: '左',  full: '左翼' },
  { value: 'center',      label: '中',  full: '中堅' },
  { value: 'right',       label: '右',  full: '右翼' },
  { value: 'dh',          label: 'DH', full: 'DH' },
]
```

---

### Step 1: DB マイグレーション（006_add_fielding_position.sql）

```sql
-- at_bats に fielding_position カラムを追加（nullable）
ALTER TABLE public.at_bats
  ADD COLUMN IF NOT EXISTS fielding_position text
  CHECK (fielding_position IN (
    'pitcher', 'catcher',
    'first_base', 'second_base', 'third_base', 'shortstop',
    'left', 'center', 'right',
    'dh'
  ));
```

**実行先**: https://supabase.com/dashboard/project/gankicjpcfmiarmhzeqs/sql  
**確認**: "Success. No rows returned" が出れば OK  
**既存データへの影響**: nullable なのでゼロ（全行 NULL になるだけ）

---

### Step 2: `lib/supabase/types.ts` の変更

#### 2-1. `FieldingPosition` 型と定数を追加

```ts
// ResultType の定義のすぐ下に追加
export type FieldingPosition =
  | 'pitcher' | 'catcher'
  | 'first_base' | 'second_base' | 'third_base' | 'shortstop'
  | 'left' | 'center' | 'right'
  | 'dh'

export const FIELDING_POSITIONS: { value: FieldingPosition; label: string; full: string }[] = [
  { value: 'pitcher',     label: '投',  full: '投手' },
  { value: 'catcher',     label: '捕',  full: '捕手' },
  { value: 'first_base',  label: '一',  full: '一塁' },
  { value: 'second_base', label: '二',  full: '二塁' },
  { value: 'third_base',  label: '三',  full: '三塁' },
  { value: 'shortstop',   label: '遊',  full: '遊撃' },
  { value: 'left',        label: '左',  full: '左翼' },
  { value: 'center',      label: '中',  full: '中堅' },
  { value: 'right',       label: '右',  full: '右翼' },
  { value: 'dh',          label: 'DH', full: 'DH' },
]
```

#### 2-2. `AtBat` インターフェースに `fielding_position` を追加

```ts
export interface AtBat {
  // ... 既存フィールド ...
  fielding_position: FieldingPosition | null  // ← 追加
}
```

---

### Step 3: `app/(protected)/games/[id]/at-bats/page.tsx` の変更

#### 3-1. import に `FieldingPosition` と `FIELDING_POSITIONS` を追加

```ts
import type { AtBat, Direction, Game, ResultType, OutfieldDirection, InfieldPosition, FieldingPosition } from '@/lib/supabase/types'
import { DIRECTION_LABELS, getAtBatLabel, FIELDING_POSITIONS } from '@/lib/supabase/types'
```

#### 3-2. フォーム状態に `fieldingPosition` を追加

```ts
const [fieldingPosition, setFieldingPosition] = useState<FieldingPosition | null>(null)
```

#### 3-3. ゲームスコープのポジション記憶（同一試合内で前回値を引き継ぎ）

```ts
// 試合内ポジション記憶：前の打席のポジションをデフォルト値として使用
// atBats が更新されるたびに、最後の打席のポジションを fieldingPosition の初期値にする
useEffect(() => {
  if (atBats.length > 0) {
    const lastAb = atBats[atBats.length - 1]
    if (lastAb.fielding_position && !editingAtBatId) {
      setFieldingPosition(lastAb.fielding_position as FieldingPosition)
    }
  }
}, [atBats])  // editingAtBatId は deps に入れない（編集中に上書きしないため）
```

#### 3-4. `resetFormKeepOrder` に `fieldingPosition` 引き継ぎを追加

```ts
const resetFormKeepOrder = () => {
  setEditingAtBatId(null)
  setResultType(null)
  setDirection(null)
  setRbiCount(0)
  setIsRun(false)
  setStolenBaseCount(0)
  // fieldingPosition はリセットしない（同試合内で引き継ぐ）
}
```

#### 3-5. `handleEditAtBat` に `fielding_position` を反映

```ts
const handleEditAtBat = (ab: AtBat) => {
  // ... 既存 ...
  setFieldingPosition(ab.fielding_position as FieldingPosition | null)
  // ...
}
```

#### 3-6. `handleSubmit` の保存データに `fielding_position` を追加

```ts
const abData = {
  // ... 既存フィールド ...
  fielding_position: fieldingPosition ?? null,
}
```

#### 3-7. ポジション選択 UI（打順選択の直下に追加）

打順選択ブロックの直後、結果タイプ選択の前に挿入:

```tsx
{/* 守備ポジション（任意） */}
<div>
  <p className="text-xs text-sub2 mb-2">
    守備ポジション
    <span className="ml-1 text-[10px] bg-lv2 text-sub2 border border-s2 rounded px-1">任意</span>
  </p>
  <div className="grid grid-cols-5 gap-1.5">
    {FIELDING_POSITIONS.map(({ value, label, full }) => (
      <button
        key={value}
        type="button"
        onClick={() => setFieldingPosition(fp => fp === value ? null : value)}
        className={`py-2 rounded-lg border text-sm font-bold transition-colors ${
          fieldingPosition === value
            ? 'bg-theme text-white border-theme'
            : 'bg-lv2 text-main border-s2 hover:bg-lv1'
        }`}
        title={full}
      >
        {label}
      </button>
    ))}
  </div>
  {fieldingPosition && (
    <p className="text-xs text-theme mt-1">
      {FIELDING_POSITIONS.find(p => p.value === fieldingPosition)?.full} を選択中
      <button
        type="button"
        onClick={() => setFieldingPosition(null)}
        className="ml-2 text-sub2 hover:text-neg-t"
      >
        ✕ 解除
      </button>
    </p>
  )}
</div>
```

> **UX ポイント**:
> - 同一ボタンを再タップすると解除（トグル動作）
> - 「✕ 解除」ボタンで明示的に未選択に戻せる
> - 選択中は `テキスト to full name` で確認表示
> - 2行 × 5列グリッド（投・捕・一・二・三 / 遊・左・中・右・DH）

---

### Step 4: 打席ログ表示への反映（任意・後回し可）

`stats/page.tsx` の打席ログ（タブ3）で、ポジションが記録されている場合はバッジ横に小さく表示する。

```tsx
// 打席バッジ横に守備位置を追加（fielding_position がある場合のみ）
{ab.fielding_position && (
  <span className="text-[9px] text-sub2 bg-lv2 border border-s2 rounded px-1">
    {FIELDING_POSITION_LABELS[ab.fielding_position as FieldingPosition]}
  </span>
)}
```

---

### デプロイ対象ファイル（F-1）

```
supabase/migrations/006_add_fielding_position.sql  ← DB先行実行
lib/supabase/types.ts
app/(protected)/games/[id]/at-bats/page.tsx
app/(protected)/layout.tsx   ← 必須3点セット
app/globals.css              ← 必須3点セット
tailwind.config.ts           ← 必須3点セット
```

**DB マイグレーションは Supabase SQL エディタで先に実行してからデプロイすること。**

### デプロイ帰属

step4c として単独デプロイ（V-1・P-1・P-2 と同梱可）。

---

## 🔴 S-1: スクロールリセットバグ再発調査・修正・ナレッジ化

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/_components/PageWrapper.tsx`（調査対象）
- `001_docs/CLAUDE_HANDBOOK.md`（Section 9 エラー対処集 に追記）

### 症状

同一ページ内でタブ切り替えや状態更新を行ったときに、ページ最上部へ自動スクロールされてしまう。

### 既知の根本原因（過去に一度修正済み）

`PageWrapper.tsx` の `useEffect` deps 配列に `children` を含めていたことで、
子コンポーネントの再レンダリングのたびにスクロールリセット処理が走っていた。

**修正済みパターン（触れないこと）:**
```tsx
// ✅ 正しい — pathname のみ監視
useEffect(() => {
  if (prevPathname.current !== pathname) { ... }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [pathname])  // children を deps に入れない
```

### 再発調査タスク

1. `PageWrapper.tsx` の現状を確認し、`children` が deps に混入していないか検証
2. 他の `useEffect` で `window.scrollTo(0,0)` / `scrollTop = 0` を呼んでいる箇所がないか全ファイル grep
3. Next.js App Router の `scroll` prop（`<Link scroll={true}>` デフォルト動作）が原因でないか確認
4. 再現ルートを特定し、最小変更で修正する

### CLAUDE_HANDBOOK.md への追記内容

Section 9「よくあるエラーと対処」に以下を追加:

```
**❌ スクロールリセット・アンチパターン**
useEffect の deps に `children` を含めると、子コンポーネントの再レンダリング
（タブ切り替え・状態更新）のたびにスクロールリセット処理が走る。
PageWrapper 系コンポーネントでは deps は `[pathname]` のみにすること。
grep 対象: `}, [pathname, children]` / `window.scrollTo` / `scrollTop = 0`
```

### 完了条件

- [ ] 再発原因を特定し修正
- [ ] CLAUDE_HANDBOOK.md の Section 9 に追記
- [ ] 同じミスが再発しないようデプロイスクリプトで確認不要（コードレビューで防ぐ）

━━━━━━━━━━━━━━━━

---

## 🔴 D-1: DirectionChart「アウトのみ」モードで liner_out が非カウント

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/_components/DirectionChart.tsx`

### 症状

分析タブの打球方向チャートで「アウトのみ」フィルタを選択したとき、
`liner_out` の打席がカウントされず、チャートに表示されない。

### 根本原因

`DirectionChart.tsx` L27 付近の `OUT_TYPES` Set に `liner_out` が含まれていない。

```ts
// ❌ 現状（liner_out 漏れ）
const OUT_TYPES = new Set(['strikeout', 'groundout', 'flyout', 'infield_flyout'])

// ✅ 修正後
const OUT_TYPES = new Set(['strikeout', 'groundout', 'flyout', 'infield_flyout', 'liner_out'])
```

### 修正手順

1. `DirectionChart.tsx` L27 の `OUT_TYPES` に `'liner_out'` を追加する（1行修正）
2. 「アウトのみ」表示で liner_out 打席がチャートに反映されることを確認
3. 「全打球」モードでも liner_out が正しく表示される（direction が設定されている場合）ことを確認

### 完了条件

- [ ] `OUT_TYPES` に `liner_out` 追加
- [ ] デプロイスクリプト（step4b または step4c）に `DirectionChart.tsx` を含める

### デプロイ帰属

D-1 は変更ファイルが `_components/DirectionChart.tsx` のみのため、
step4b（B-1〜B-3）と同じスクリプトにまとめてデプロイ可能。

━━━━━━━━━━━━━━━━

---

## デプロイ計画

### step4a（L-1 のみ: 最優先）

```
DB先行: Supabase SQL エディタで 003_add_liner.sql を実行
↓
push-step4a.sh でフロント変更をデプロイ
  - lib/supabase/types.ts
  - app/(protected)/games/[id]/at-bats/page.tsx
  - app/(protected)/layout.tsx
  - app/globals.css
  - tailwind.config.ts
```

コミットメッセージ: `feat: add liner_out result type — 8 positions (L-1)`

### step4b（S-1・D-1・B-1・B-2・B-3 まとめて）

```
  - app/(protected)/_components/DirectionChart.tsx  ← D-1
  - app/(protected)/_components/PageWrapper.tsx     ← S-1（修正があれば）
  - app/(protected)/stats/page.tsx                  ← B-1, B-2
  - app/(protected)/dashboard/page.tsx              ← B-3
  - app/(protected)/layout.tsx
  - app/globals.css
  - tailwind.config.ts
```

コミットメッセージ: `fix: liner_out in DirectionChart (D-1), scroll reset (S-1), feat: batting order stats (B-1), opponent stats (B-2), achievement badges (B-3)`

### step4c（F-1・V-1・P-1・P-2 まとめて）

```
  - supabase/migrations/006_add_fielding_position.sql  ← F-1（DB先行実行）
  - lib/supabase/types.ts                               ← F-1
  - app/(protected)/games/[id]/at-bats/page.tsx         ← F-1, V-1
  - app/(protected)/games/page.tsx                      ← P-1
  - app/(protected)/stats/page.tsx                      ← P-2（+ F-1 ログ反映 任意）
  - app/(protected)/layout.tsx
  - app/globals.css
  - tailwind.config.ts
```

コミットメッセージ: `feat: fielding position input (F-1), batting order UX (V-1), game filter (P-1), stats cache (P-2)`
