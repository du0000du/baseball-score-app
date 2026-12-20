> **注意（2026-12-20）**: Section 7「デプロイ手順」と Section 8「PC・Chrome 自動操作」は旧方式です。現在はリポジトリ直下の `CLAUDE.md` と `DEPLOY.md`（プルリクエスト方式）に従ってください。Section 3 のファイルマップの行番号は Next.js 14 時点のもので、ずれている可能性があります。

# Claude 作業ハンドブック — 草野球記録アプリ

> **目的**: Claude の使用量を最小化しながら確実に実装を進めるためのリファレンス  
> **更新ルール**: 実装・デプロイ後に「エラー対処集」と「既知のパターン」を追記していく

---

## 1. トークン節約の原則

| 原則 | 悪い例（トークン大） | 良い例（トークン小） |
|---|---|---|
| **仕様は変更前後コード付きで書く** | 「サイドバーの色を修正してください」 | 変更前・変更後のコードスニペットを明示 |
| **ファイル読み込みを省く** | Claude に Read させる | 行番号を指定してピンポイントで Edit |
| **デプロイは PC 操作で自動実行する** | ユーザーに `.bat` を手動実行させる | computer-use で `002_deploy/run-*.bat` をダブルクリックして自動完結 |
| **1セッション1タスク** | N-1・G-1・A-1 をまとめて | 1件ずつ集中して依頼 |
| **エラーは事前に確認** | Claude に調べさせる | このドキュメントの「エラー対処集」を参照 |

---

## 2. 依頼テンプレート（コピペ用）

### 2-1. ファイル Edit 依頼（Read 不要版）

```
以下のファイルを編集してください。各ファイルは必ず Read してから編集すること。

対象: app/(protected)/XXX/page.tsx の L○○○ 付近

【変更前】
（ここに現在のコードを貼る）

【変更後】
（ここに修正後のコードを貼る）

デプロイスクリプトは作成のみ行い、実行はしない。
コミットメッセージ: feat: XXX
```

### 2-2. 新機能追加（パターン別）

→ Section 4「よく使う実装パターン」を参照してコードごと貼る

### 2-3. デプロイスクリプト作成依頼

```
push-<feature>.sh と run-<feature>.bat を 002_deploy/ に作成してください。
含めるファイル:
- app/(protected)/XXX/page.tsx
- （必ず）app/(protected)/layout.tsx
- （必ず）app/globals.css
- （必ず）tailwind.config.ts

コミットメッセージ: feat: XXX
ログ出力先: 003_archive/logs/push_<feature>_log.txt
```

---

## 3. ファイルマップ（行番号付きクイックリファレンス）

### 3-1. 主要ファイルと行数

| ファイル | 行数 | 主な役割 |
|---|---|---|
| `app/(protected)/stats/page.tsx` | 808行 | 成績ページ（タブ管理・全チャート） |
| `app/(protected)/games/page.tsx` | 289行 | 試合一覧 |
| `app/(protected)/games/[id]/page.tsx` | 273行 | 試合詳細 |
| `app/(protected)/dashboard/page.tsx` | 248行 | ダッシュボード |
| `app/(protected)/_components/Nav.tsx` | 111行 | ナビゲーション |
| `lib/stats.ts` | 123行 | 統計計算関数 |
| `app/globals.css` | 131行 | CSS 変数（カラートークン本体） |
| `tailwind.config.ts` | 60行 | Tailwind トークン定義 |

### 3-2. stats/page.tsx セクションマップ

| 行 | 内容 |
|---|---|
| 1–9 | import（recharts: LineChart, PieChart, BarChart, Cell など） |
| 15 | `type Tab` 定義 |
| 22–36 | `avgColor` / `opsColor` ヘルパー関数（U-4） |
| 133–140 | `TAB_LIST` 配列 |
| 156 | `validTabs` 配列（sessionStorage 復元） |
| 259 | `tab === 'season'` セクション開始 |
| 332 | `tab === 'per-game'` セクション開始 |
| 458 | `tab === 'log'` セクション開始（試合別タイムライン, U-5） |
| 517 | `tab === 'pitching'` セクション開始 |
| 608 | `tab === 'direction'` セクション開始 |
| 619 | `tab === 'analytics'` セクション開始（分析タブ, A-1）|

### 3-3. games/[id]/page.tsx セクションマップ

| 行 | 内容 |
|---|---|
| 70 | `card`, `sectionTitle` 変数定義 |
| 108–136 | アクションボタン（打席・投球・編集） |
| 137–216 | 打撃成績カード |
| 217–270 | 投手成績カード |

### 3-4. Nav.tsx セクションマップ

| 行 | 内容 |
|---|---|
| 29–32 | `mobileLinkClass` 関数 |
| 34–37 | `sidebarLinkClass` 関数 |
| 42–71 | モバイルナビ（`<nav>` タグ） |
| 74–108 | デスクトップサイドバー（`<aside>` タグ） |

---

## 4. よく使う実装パターン

### 4-1. stats/page.tsx にタブを追加する

**Step 1**: `type Tab` に追加
```ts
// L15
type Tab = 'season' | 'per-game' | 'log' | 'pitching' | 'direction' | 'analytics' | '新しいkey'
```

**Step 2**: `TAB_LIST` に追加
```ts
// L133付近
{ key: '新しいkey', label: '表示名' }
```

**Step 3**: `validTabs` に追加
```ts
// L156付近
const validTabs: Tab[] = [..., '新しいkey']
```

**Step 4**: タブコンテンツを `{tab === 'direction' && (...)}` の直後に追加
```tsx
{tab === '新しいkey' && (
  <div className="space-y-4">
    {/* コンテンツ */}
  </div>
)}
```

---

### 4-2. recharts チャートを追加する

**現在 import 済みのコンポーネント** (stats/page.tsx L9):
```ts
import {
  LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  BarChart, Bar
} from 'recharts'
```

**BarChart テンプレート**（高さ指定・デザイントークン対応）:
```tsx
<ResponsiveContainer width="100%" height={160}>
  <BarChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
    <CartesianGrid strokeDasharray="3 3" stroke="var(--border_lv2)" />
    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }} />
    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }} />
    <Tooltip />
    <Bar dataKey="value" name="ラベル" fill="var(--theme)" />
  </BarChart>
</ResponsiveContainer>
```

**LineChart テンプレート**:
```tsx
<ResponsiveContainer width="100%" height={200}>
  <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
    <CartesianGrid strokeDasharray="3 3" stroke="var(--border_lv2)" />
    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }} />
    <YAxis tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }} />
    <Tooltip />
    <Line type="monotone" dataKey="value" stroke="var(--theme)" strokeWidth={2}
          dot={{ r: 3, fill: 'var(--theme)' }} connectNulls />
  </LineChart>
</ResponsiveContainer>
```

**PieChart（ドーナツ）テンプレート**:
```tsx
<div className="relative">
  <ResponsiveContainer width="100%" height={200}>
    <PieChart>
      <Pie data={data} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value">
        {data.map((entry, i) => <Cell key={entry.name} fill={COLORS[i]} />)}
      </Pie>
      <Tooltip formatter={(v: number, name: string) => [`${v}`, name]} />
    </PieChart>
  </ResponsiveContainer>
  {/* 中央テキスト */}
  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
    <span className="text-2xl font-bold text-accent">{centerValue}</span>
    <span className="text-xs text-sub2">ラベル</span>
  </div>
</div>
```

---

### 4-3. カードコンポーネントのスタイル

```tsx
const card = 'bg-lv1 rounded-xl shadow-sm border border-s2'

// 使用例
<div className={`${card} p-5`}>
  <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide mb-3">セクションタイトル</h2>
  {/* コンテンツ */}
</div>
```

---

### 4-4. アクションボタン（縦2段レイアウト）

```tsx
<div className="grid grid-cols-3 gap-3">
  <Link href="/XXX"
    className="flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl font-semibold text-sm bg-pos text-pos-t border border-pos/40 hover:opacity-90 transition-opacity shadow-sm">
    <span className="text-2xl leading-none">🏏</span>
    <span>ラベル</span>
  </Link>
</div>
```

---

## 5. デザイントークン一覧（ハードコードカラー禁止）

### 5-1. カラートークン対応表

| Tailwind クラス | CSS 変数 | ライト値 | ダーク値 | 用途 |
|---|---|---|---|---|
| `bg-lv1` | `--bg_lv1` | `#FFFFFF` | `#1E2530` | カード・フォーム背景 |
| `bg-lv2` | `--bg_lv2` | `#EEF1F5` | `#141920` | ページ背景 |
| `bg-theme` / `text-theme` | `--theme` | `#3474CE` | `#7AABDE` | ボタン・アクティブ |
| `text-accent` | `--accent` | `#FF6B6A` | `#FF9796` | タイトル・KPI数値 |
| `text-main` | `--main_text` | `#333333` | `#E2E8F0` | 本文 |
| `text-sub1` | `--sub_text_lv1` | `#666666` | `#A0AABA` | ラベル・補助 |
| `text-sub2` | `--sub_text_lv2` | `#999999` | `#6E7888` | キャプション |
| `border-s1` | `--stroke_lv1` | `#BBBBBB` | `#4B5563` | 目立つ罫線 |
| `border-s2` | `--stroke_lv2` | `#DCDCDC` | `#2D3748` | 細い罫線 |
| `bg-pos` / `text-pos-t` | `--pos_bg` / `--pos_text` | 緑 | 緑 | 安打・勝利 |
| `bg-neg` / `text-neg-t` | `--neg_bg` / `--neg_text` | 赤 | 赤 | アウト・敗戦 |
| `bg-neu` / `text-neu-t` | `--neu_bg` / `--neu_text` | 黄 | 黄 | 引き分け |

### 5-2. recharts 内でのトークン使用（CSS変数を直接指定）

```ts
stroke="var(--theme)"
fill="var(--pos_text)"
stroke="var(--sub_text_lv2)"
stroke="var(--border_lv2)"   // ← グリッド線
```

### 5-3. 禁止パターン

```tsx
// ❌ NG
className="bg-blue-500 text-green-500"
style={{ color: '#3474CE' }}

// ✅ OK
className="bg-theme text-pos-t"
style={{ color: 'var(--theme)' }}
```

---

## 6. lib/stats.ts の関数リファレンス

| 関数 | 引数 | 戻り値 | 説明 |
|---|---|---|---|
| `calcBattingStats(atBats)` | `AtBat[]` | `BattingStats` | 打率・OPS など全打撃指標を計算 |
| `calcPitchingStats(stats)` | `PitchingStat[]` | `PitchingStats` | ERA・WHIP など全投手指標を計算 |
| `fmtAvg(n)` | `number \| null` | `string` | 打率を `.333` 形式で返す |
| `fmtERA(n)` | `number \| null` | `string` | 防御率を `3.00` 形式で返す |
| `fmtDec(n, d)` | `number \| null, digits` | `string` | 小数を任意桁で返す |
| `formatIP(outs)` | `number` | `string` | 投球回を `6.1` 形式で返す |

**BattingStats の主要フィールド**:
```ts
{ pa, ab, hits, doubles, triples, hrs, rbi, runs, sb, cs,
  strikeouts, walks, hbp, sac_bunt, sac_fly,
  avg, obp, slg, ops, isod, isop, rc27 }
```

---

## 7. デプロイ手順（確実版）

### 基本フロー

```
1. Claude に push-<feature>.sh + run-<feature>.bat を 002_deploy/ に作成させる
2. エクスプローラーで app/002_deploy/ を開く
3. run-<feature>.bat をダブルクリックする（ウィンドウが出て消える）
4. 003_archive/logs/push_<feature>_log.txt を開いて確認する
5. Vercel ダッシュボードを確認する
```

### 確認すべきログの末尾

```
Pushing...
To https://github.com/du0000du/baseball-score-app.git
   xxxxxxx..xxxxxxx  main -> main
Exit code: 0
=== Done ===
```

### Vercel 確認 URL

```
https://vercel.com/du0000dus-projects/baseball-score-app/deployments
```

ステータスが **Ready ● Current** になれば本番反映完了。

### スクリプトに必ず含めるファイル（抜けると ダークモード崩れ）

```bash
cp "$APP/app/(protected)/layout.tsx"  "app/(protected)/layout.tsx"
cp "$APP/app/globals.css"             "app/globals.css"
cp "$APP/tailwind.config.ts"          "tailwind.config.ts"
```

---

## 8. PC・Chrome 自動操作の注意点

### computer-use の実績

| 操作 | 結果 | 推奨対応 |
|---|---|---|
| `request_access` ダイアログ | **タイムアウトしやすい**（180秒） | ユーザーが手動で承認するか、bash で代替 |
| エクスプローラーでの .bat ダブルクリック | 承認後は**成功する** | 承認に時間がかかる場合は手動実行 |
| Vercel ダッシュボードの確認 | Chrome MCP で**確実に動く** | 問題なし |
| ファイル移動・作成 | bash / Write ツールで**確実** | computer-use 不要 |

### 結論: デプロイは「ユーザーが .bat を手動実行」を基本とする

computer-use の `request_access` は承認待ちでタイムアウトするリスクがある。
Claude には「スクリプト作成のみ」を依頼し、実行はユーザーが自分で行う。

---

## 9. エラー対処集

### 9-1. Git push が失敗する

**症状**: `fatal: could not read Username for 'https://github.com'`  
**原因**: sandbox（Claudeの bash 環境）は GitHub 認証を持っていない  
**対処**: ユーザーが `run-<feature>.bat` を手動実行する（ユーザーの PC には認証情報がある）

---

### 9-2. Vercel ビルド失敗

**確認先**: `https://vercel.com/du0000dus-projects/baseball-score-app/deployments` のログ  
**よくある原因**:
- TypeScript エラー（型が合っていない）
- 存在しない Tailwind クラスを使用（例: `bg-field-500` は未定義）
- import 漏れ（recharts コンポーネントを使っているのに import していない）

**対処テンプレート**:
```
Vercel のビルドログに以下のエラーが出ています:
（エラー文をそのまま貼る）

対象ファイル: app/(protected)/XXX/page.tsx
修正してください。
```

---

### 9-3. ダークモードで背景が白くなる

**原因**: `app/(protected)/layout.tsx` または `app/globals.css` がデプロイに含まれていなかった  
**対処**: デプロイスクリプトの「必須ファイル3点セット」を確認する（Section 7 参照）

---

### 9-4. Tailwind クラスが効かない

**原因**: `tailwind.config.ts` に定義されていないクラスを使用  
**確認方法**: `tailwind.config.ts` のトークン一覧（Section 5）と照合  
**対処**: `bg-field-500` など未定義クラスは `bg-pos` など定義済みトークンに置き換える

---

### 9-5. recharts が "not exported from recharts" エラー

**対処**: `stats/page.tsx` の import 行（L9）を確認し、使うコンポーネントを追加  
```ts
import { ..., PieChart, Pie, Cell, BarChart, Bar } from 'recharts'
```

---

### 9-6. ❌ スクロールリセット・アンチパターン（要注意）

**症状**: タブ切り替えや同一ページ内の状態更新のたびにページ最上部へ自動スクロールされる

**根本原因**: `PageWrapper.tsx` の `useEffect` deps 配列に `children` を含めてしまっている

```tsx
// ❌ NG — children を deps に入れると子コンポーネントの再レンダリングで毎回スクロールリセット
useEffect(() => {
  window.scrollTo(0, 0)
}, [pathname, children])   // ← children は絶対に入れない

// ✅ 正しい — pathname のみ監視
useEffect(() => {
  if (prevPathname.current !== pathname) { ... }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [pathname])
```

**再発確認 grep**:
```bash
grep -rn "children" app/(protected)/_components/PageWrapper.tsx
grep -rn "window.scrollTo\|scrollTop = 0" app/
```

**鉄則**: `PageWrapper` 系コンポーネントの `useEffect` deps は `[pathname]` のみ。  
`children` を deps に入れることは一切禁止。実装時に必ずこの項目と照合すること。

---

## 10. 実装ログ（完了した変更の記録）

| 日付 | タスクID | 内容 | コミット |
|---|---|---|---|
| 2026-05-09 | N-1 | Nav.tsx サイドバーライトモード文字色修正 | `51fd100` |
| 2026-05-09 | G-1 | games/[id]/page.tsx アクションボタン刷新 | `51fd100` |
| 2026-05-09 | A-1 | stats/page.tsx 分析タブ（BIダッシュボード）追加 | `51fd100` |
| 2026-05-09 | U-4 | stats/page.tsx 打率・OPS 閾値カラーリング（avgColor/opsColor）※デプロイ済（step3aに含む） | `51fd100` |
| 2026-05-09 | U-5 | stats/page.tsx 打席ログ→試合別タイムライン表示 ※デプロイ済（step3aに含む） | `51fd100` |
| 2026-05-09 | U-6 | dashboard/page.tsx 直近試合に「詳細」リンク追加 ※デプロイ済（step1に含む） | `c10a902` |
| 2026-05-09 | U-4 | stats/page.tsx + dashboard/page.tsx 打率・OPS 閾値カラーリング（step3b） | pending |
| 2026-05-09 | U-5 | stats/page.tsx 打席ログ→試合別タイムライン（step3b） | pending |
| 2026-05-09 | U-6 | dashboard/page.tsx 詳細リンク追加（step3b） | pending |
| 2026-05-09 | L-1 | liner_out 追加: types.ts・at-bats/page.tsx・migration 003（step4a・要DB先行） | `d916d59` |
| 2026-05-09 | D-1 | DirectionChart.tsx OUT_TYPES に liner_out 追加（step4b） | `492a67e` |
| 2026-05-09 | B-1 | stats/page.tsx 分析タブに打順別成績テーブル追加（step4b） | `492a67e` |
| 2026-05-09 | B-2 | stats/page.tsx 分析タブに対戦相手別成績カード追加（step4b） | `492a67e` |
| 2026-05-09 | B-3 | dashboard/page.tsx 打撃成績カードに実績バッジ表示追加（step4b） | `492a67e` |
| 2026-05-09 | F-1 | at-bats/page.tsx 守備ポジション選択UI追加・types.ts FieldingPosition 型追加・migration 006（step4c・要DB先行） | `db4284c` |
| 2026-05-09 | P-2 | stats/page.tsx シーズンデータをクライアントキャッシュ化（step4c） | `db4284c` |
| 2026-05-09 | E-1 | stats/page.tsx 防御率トレンドグラフ 7回制換算（×21）修正・ラベル日本語統一（step5a） | `04a3033` |
| 2026-05-09 | H-1 | games/[id]/page.tsx 打撃成績グリッドに四死球列追加（grid-cols-8）（step5a） | `04a3033` |
| 2026-05-09 | H-2 | stats/page.tsx 試合別タブ「四球」→「四死球」（walks+hbp合算）（step5a） | `04a3033` |
| 2026-05-09 | S-2 | stats/page.tsx タブコンテンツdivに overflowAnchor:none 追加（スクロールバグ修正）（step5b） | `c36f407` |
| 2026-05-09 | S-3/S-4 | DirectionChart.tsx min-h追加 + React.memo化（打球方向スクロールバグ修正）（step5b） | `c36f407` |
| 2026-05-09 | A-1 | stats/page.tsx 分析タブにOPS推移チャート追加（試合別RBI/HRの上）（step5b） | `c36f407` |
| 2026-05-09 | A-2 | stats/page.tsx 分析タブのOPSゲージ削除（step5b） | `c36f407` |
| 2026-05-10 | T-1 | stats/page.tsx StatTooltip を fixed+getBoundingClientRect+viewportクランプ版に置き換え（PC左端見切れ修正）（step5c） | `09eec3d` |
| 2026-05-10 | C-1 | stats/page.tsx 年度セレクタに「通算」追加・season state を number\|'all' 対応・fetchData 条件分岐・sessionStorage対応（step5c） | `09eec3d` |
| 2026-05-10 | M-2 | at-bats/page.tsx 保存トースト追加・globals.css に fade-in-out keyframes追加（step5d） | `d71fdc2` |
| 2026-05-10 | M-3 | dashboard/page.tsx 試合ゼロ時のEmpty State追加（step5d） | `d71fdc2` |
| 2026-05-10 | N-1 | stats/page.tsx 分析タブに守備位置別成績テーブル追加（step5d） | `d71fdc2` |
| 2026-05-10 | N-2 | dashboard/page.tsx 連続安打ストリーク表示追加・打席ゼロ試合スキップ対応（step5d/5e） | `7f7519a` |
| 2026-05-10 | L-1 | games/page.tsx AtBatStats に打点(rbi_count)表示追加（step5d） | `d71fdc2` |
| 2026-05-10 | L-2 | stats/page.tsx シーズン成績タブに「成績をコピー」ボタン追加（step5d） | `d71fdc2` |
| 2026-05-10 | L-4 | public/manifest.json 作成・app/layout.tsx に manifest link追加（PWAフェーズ1）（step5d） | `d71fdc2` |
| 2026-05-10 | M-1 | stats/page.tsx タブコンテンツdivにスワイプ操作追加（touchStartX/Y + 縦スクロール判定）（step5f） | `94bdb10` |
| 2026-05-10 | M-4 | stats/page.tsx ログタブにフィルタボタン追加（logFilter state・試合グループ内フィルタ）（step5f） | `94bdb10` |
| 2026-05-10 | L-3 | stats/page.tsx 分析タブに月別BarChart・球場別成績テーブル追加（step5f） | `94bdb10` |
| 2026-05-10 | N-3 | at-bats/page.tsx カウント入力UI追加・INSERT/UPDATE payload更新・types.ts count_balls/count_strikes追加・migration 007作成（step5f・要Supabase migration実行） | `94bdb10` |
| 2026-05-10 | TH-1〜5 | ABEMAテーマ追加: globals.css `.abema` トークン+フォント+フォームオーバーライド・tailwind.config darkMode selector更新・ThemeProvider `abema` 対応・settings/page.tsx 4列テーマUI追加（step6a） | `c4ac341` |
| 2026-05-10 | CH-1・2 | stats/page.tsx 打率推移を試合別→分析タブへ移動・安打種別直下・PC全幅（lg:col-span-2）。OPS推移もPC全幅化・height 200（step6b） | `aa8525d` |
| 2026-05-10 | M6-1〜7 | globals.css テーマ切替アニメーション・dashboard 安打内訳行・at-bats ↑↓並替ボタン+aria-label・error.tsx 新規作成・settings ログアウトボタン・DirectionChart SVG aria-label（step6c） | `cd01566` |
| 2026-05-10 | FX-1〜3 | dashboard/page.tsx チーム戦績・7列グリッド・直近N試合 フォントサイズ縮小・gap 縮小でスマホ横幅オーバー修正。CLAUDE.md/HANDBOOK に PC自動デプロイ鉄則・テーマ追加時スマホ横幅チェック鉄則追加（step6d） | `33a3581` |
| 2026-05-10 | L6-1〜6 | settings シーズン管理UI・stats CSV エクスポート・マルチシーズン比較グラフ・SNSコピー拡張・PWAオフラインキュー（IndexedDB+sw.js）・クライアントQueryCache（lib/query-cache.ts）・dashboard JSXコメント位置バグ修正（step6e） | `b7e2573` |
| 2026-05-10 | H7-1〜6 | dashboard OPS見切れ修正(text-xl+tabular-nums)・DirectionChart スクロールバグ修正(type=button+min-h固定)・stats 防御率推移デュアルラインチャート・settings 全文日本語化・ABM短縮・NTDテーマ新規追加(任天堂レッド+YakuHanJPs) | `bd85bbd` |
| 2026-05-10 | H7-7 | NTDテーマ カラー再設計：store-jp.nintendo.com実測値でstore-black(#231e1e)/store-gray1(#918787)/store-lightgray(#f0f0f0)に置換。accent=#e60012統一・YakuHanJPフォント修正 | `e908b0c` |
| 2026-05-10 | H7-8〜11 | 球団テーマ4種追加：HNF(ファイターズブルー#006298)・HTG(タイガースレッド#d71518+黄#f5c400)・TYS(スワローズネイビー#040730+赤#c8102e)・TRG(クリムゾン#870011+ゴールド#f6ab00)。各公式サイト実測値使用。settings grid-cols-3対応 | `7ff9ca5` |
| 2026-05-10 | H7-12〜13 | ScoreDisplay text-white→text-main（NTDテーマスコア文字修正） + HTGテーマ再設計：--theme=#1a1a1a（黒CTA）・--accent=#f5c400（ゴールKPI）・--pos_bg=rgba(255,225,0,0.22)（勝利=黄） | `e0c3faa` |
| 2026-05-10 | M7-1〜5 | ダッシュボードシーズンセレクター(DashboardSeasonSelector.tsx新規)・打席ログ対戦相手検索フィルター・スクロール位置保持・スコア/投球数inputMode=numeric・layout.tsxタイトルテンプレート・stats/page.tsx document.title動的更新 | `4ef9665` |
| 2026-05-10 | L7-1〜5 | 対戦相手別成績テーブル化(PA+RBI追加)・試合メモ編集(notes流用)・目標打率メーター(DashboardTargetMeter.tsx新規)・マイルストーントースト(DashboardMilestoneToast.tsx新規)・前シーズン比サマリーカード | `5cac08b` |
| 2026-05-10 | DOC-1 | public/design.html v2.0.0：9テーマ・デザイントークン完全移行・マイルストーン・目標打率・PWA・前シーズン比・新規コンポーネント・DBマイグレーション007まで更新 | `0e91585` |
| 2026-05-10 | H8-1〜5 | games/[id]/page.tsx 打席リスト守備位置バッジ(H8-1)・stats FIP/被打率/WHIP/K/BB ⓘ解説追加(H8-2/3)・「投手成績」→「投手成績」リネーム(H8-4)・投手成績CSV/コピーボタン追加(H8-5) | `f091eab` |
| 2026-05-10 | H8-6 | games/page.tsx アクションボタン「投手成績」→「投球入力」ラベル修正 | `4878496` |
| 2026-05-10 | H8-7〜10 | _components/GameNavBar.tsx 新規作成・games/[id]/page.tsx・at-bats/page.tsx・pitching/page.tsx・_EditGameForm.tsx に前後ゲームナビゲーション追加（edit/page.tsx はサーバー側で prev/next 取得） | `4878496` |
| 2026-05-10 | M8-1〜6 | StatTooltip共通化(lib/statTooltips.ts+_components/StatTooltip.tsx新規)・ボタン出し分け(入力済→編集)・カウント/方向バッジ・単試合ERA列・投球バッジ(games/page.tsx)・直近登板サマリ(dashboard) | `e6bfb78` |
| 2026-05-10 | H8-11 | games/page.tsx 投球入力済バッジ title 修正（投手成績入力済→投球入力済） | `621da91` |
| 2026-05-10 | H8-16〜17 | at-bats/page.tsx に⚾投球入力+📋サマリーナビ追加、pitching/page.tsx に🏏打席入力+📋サマリーナビ追加（同一試合内ページ間ナビ） | `1706b00` |
| 2026-05-10 | SEC-1 | Supabase ANON_KEY ローテーション：新 Publishable key（sb_publishable_...）に移行。.env.local 更新・Vercel 環境変数更新・再デプロイ完了。Git 履歴クリーン確認済 | `EGRb9X7` |
| 2026-05-13 | P-1〜6 | 試合一覧 期間フィルター+リセット・未入力バッジ(dashboard/games list)・前打席コピー・メモインライン編集（step9a〜9c）| `a3c6c62` |
| 2026-05-13 | P-8 | GamesCalendar.tsx 新規作成・games/page.tsx カレンダービュー切替トグル追加（step9d） | `676da39` |
| 2026-05-13 | Q-3 | dashboard/page.tsx メモあり試合を未入力バナーカウントから除外（step9d） | `676da39` |
| 2026-05-13 | Q-4 | games/page.tsx フィルター状態(result/stadium/period)を sessionStorage で永続化（step9d） | `676da39` |
| 2026-05-13 | Q-5 | globals.css body font-size を 1.0625rem(17px)に引き上げ（step9d） | `676da39` |
| 2026-05-13 | Q-8(CSS) | globals.css @media max-width:1024px で input/textarea font-size を max(1rem,16px) に強制（step9d） | `676da39` |
| 2026-05-13 | Q-1 | games/[id]/page.tsx ヘッダーに「＋ 新しい試合を登録」Linkボタン追加（step9f） | `7474e70` |
| 2026-05-13 | Q-2 | stats/page.tsx PCタブ(hidden lg:block) + スマホ下部固定タブ(lg:hidden fixed bottom-0) 分離実装・コンテンツ pb-16 対応（step9f） | `7474e70` |
| 2026-05-13 | Q-6 | DateScrollPicker.tsx 新規作成・games/new/page.tsx・_EditGameForm.tsx で date input を置換（step9g） | `96a781d` |
| 2026-05-13 | Q-7 | DateScrollPicker の select に w-24/w-16 付与でフィールド幅はみ出し解消（step9g） | `96a781d` |
| 2026-05-13 | Q-8(specific) | games/new/page.tsx・_EditGameForm.tsx の INPUT 定数を text-base に変更（step9g） | `96a781d` |
| 2026-05-14 | R-2 | games/bulk-new/page.tsx 新規作成：スプレッドシート型一括入力フォーム（最大50行・バリデーション・スコア/勝敗矛盾自動補正・autocomplete）（step10b） | `db49d4e` |
| 2026-05-14 | R-3 | games/[id]/page.tsx に「複製して登録」ボタン追加・games/new/page.tsx に ?copy=<id> 対応・複製元バナー表示（step10b） | `db49d4e` |
| 2026-05-14 | R-2 | games/page.tsx に「📝 まとめて登録」ボタン追加（/games/bulk-new 導線）（step10b） | `db49d4e` |
| 2026-05-14 | fix | games/bulk-new/page.tsx 試合日カラム幅 w-32→w-40・min-w-[780px]→min-w-[840px]（PC 表示崩れ修正）（step10b-fix1） | `1eebf64` |
| 2026-05-14 | fix | games/[id]/edit/_EditGameForm.tsx 試合更新後リダイレクト先を /games → /games/${id}/at-bats に変更（step10b-fix2） | `4fda668` |
| 2026-05-15 | S-1 | games/_components/GamesTableView.tsx 新規作成・games/page.tsx に「📊 表」ビュー追加（年セクション sticky・打席タグ色分け・投手サマリ）（step11a） | `8986644` |
| 2026-05-15 | S-1〜4 | games/_components/gameConstants.ts 新規(RESULT_TAG共通化)・GamesListCard.tsx 新規(打席タグ列・年別セクション・スリムボタン)・GamesTableView.tsx gameConstants import化・games/page.tsx 年別グルーピング+viewMode sessionStorage永続化+ボタン順序変更(リスト→表→月別)（step12a） | `b91ddce` |
| 2026-05-16 | S-0〜2 | _components/SprayChart.tsx 新規作成(スプレーチャートver2・SVGフィールド図・打球線/ドット・ライン/ドット切替・フィルター・方向別バー)・DirectionListView.tsx 削除・stats/page.tsx に direction2タブ差し替え（step13再） | `db740cf` |
| 2026-05-16 | P-1〜5 | SprayChart.tsx 改修: 長打5色分け(hr赤/三塁打紫/二塁打橙/単打青/凡打灰)・ライン扇形展開(SPREAD_DEG=1.8°,strokeWidth=3.5)・ゲージ型バーグラフ(トラック+フィル+tick)・ドット拡大(r=8,縁取り)・ファウルオフセット(left+6°/right-6°)（step13b） | `a1ac2d6` |
| 2026-05-16 | P-6 | SprayChart.tsx ラインフェアゾーン収容: left=-36°/right=+36°(基準角6°内側シフト)・third_base=-33°・calcEndpointに±42°クランプ追加 → 扇形展開後も全ラインがファウルライン内に収まるよう保証（step13c） | `3931f02` |
| 2026-05-16 | P-7 | SprayChart.tsx 内野安打/外野安打 視覚区別: getDistance()追加(内野方向hit=95px/外野hit=162px)・calcEndpoint/calcDotEndpoint をgetDistance対応に変更・凡例「単打」行に「長=外野/短=内野」サブテキスト追加（step13d） | `8dc80d7` |
| 2026-05-16 | P-8〜P-9,P-11〜P-12 | SprayChart.tsx UI改修: 凡例チャート外横並び移動(P-8)・色強化+2パスライン描画(P-9)・サマリー3行化(P-11)・バーグラフ改善(ラベル幅/動的max×1.1/内野区切り線)(P-12)・useTheme()でテーマ連動フィールド色（step14a） | `be64733` |
| 2026-05-16 | P-10 | stats/page.tsx タブ改修: useRef+scrollTo でアクティブタブ中央自動スクロール・var(--bg_lv2)グラデーションフェードマスク追加（step14b） | `893aec6` |
| 2026-12-20 | FIX-DASH-STALE | ダッシュボードに直近試合が反映されない問題。原因は public/sw.js のキャッシュファースト（/dashboard のHTML・RSCを永続キャッシュ）。sw.js をネットワーク優先・baseball-v3 に変更。※ef330e7 で手元の古いファイルを push し dashboard/layout/next.config.js が巻き戻り→同ファイルを 05ca619 版に復元（step-fixdash2）。手元フォルダはGitHubより古い（Next14のまま）ので、今後は push 前に必ず GitHub 最新と diff を確認すること | `ab74036` |
| 2026-12-20 | SYNC | 手元 app フォルダを GitHub 最新（ab74036）に同期。上書き前の19ファイルは 003_archive/sync_backup_20261220/、旧・競合ファイル3件は _to_delete/ に退避。node_modules は Next14 のままなので、ローカル実行時は npm install が必要 | - |

> **更新ルール**: 実装完了後にこのテーブルに1行追加する。コミットハッシュは `push_*_log.txt` で確認。

---

## 11. 次回セッション開始テンプレート

```
草野球記録アプリの改修を行います。
作業ディレクトリ: C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\

参照�