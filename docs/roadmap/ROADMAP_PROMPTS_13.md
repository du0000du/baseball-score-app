# ROADMAP_PROMPTS_13 — スプレーチャート（打球方向 ver2）＋旧 direction2 削除

> 作成日：2026-05-15（初版）→ 2026-05-15 改訂（スプレーチャート版）  
> **対象**: `app/(protected)/stats/page.tsx` / `_components/SprayChart.tsx` / `_components/DirectionListView.tsx`（削除）  
> **DB変更**: なし（既存テーブルのみ使用・スキーマ変更不要）  
> **デプロイ Step**: Step 13（再）  
> **デプロイ**: `DEPLOY.md` のテンプレートに従いスクリプトを作成してデプロイまで完了させること。

---

## ⚠️ 全体を通しての警告・注意点

- **DB 変更禁止**: 既存のテーブル構造・カラム・RPC 関数には一切手を加えない
- **旧 direction2 の完全削除が前提**: `DirectionListView.tsx` ファイル削除・`stats/page.tsx` から direction2 関連コードを除去してからスプレーチャートを追加する（削除→追加の順序厳守）
- **疎結合設計**: 新コンポーネント `SprayChart.tsx` は props のみで動作させ、`page.tsx` への依存を最小化する
- **既存タブ保持**: ver1（`DirectionChart.tsx`）は変更せずそのまま残す
- **デプロイ必須3点セット**: `layout.tsx` / `globals.css` / `tailwind.config.ts` を必ずスクリプトに含める
- **SVGカラー例外ルール**: スプレーチャート内の打球線・ドットに使う3色（長打=赤・単打=青・凡打=グレー）は SVG stroke に Tailwind クラスが適用できないため、定数として定義する唯一の例外とする。Tailwind ハードコードカラーではなく hex 定数として分離し、コメントで明記すること
- **デプロイは PC 操作で自動実行**: スクリプト作成後、`002_deploy/run-step13.bat` をダブルクリックして自動デプロイまで完結させる

---

## 課題分析（MECE）

### 現状の「打球方向」タブ（ver1: DirectionChart）の問題点

| 軸 | 現状（ver1: セクター別ヒートマップ） | 課題 |
|----|--------------------------------------|------|
| **可視化形式** | 扇型を方向別セクターに分割し、打球数の割合を色の濃淡で表現 | 「どこに飛んだか」の面的傾向はわかるが、各打席が点として識別できない。1打席ごとの文脈（安打か凡打か）が色に溶けてしまう |
| **結果との紐付け** | 方向分布のみ（安打・凡打の区別なし） | 「この方向は安打になりやすい」という傾向を直感的に把握できない |
| **個別打席の参照** | 集計表示のみ | 「右中間に打ったあの打席は何回目か」など個別打席への遡及不可 |

### 解決アプローチ（3軸の補完）

1. **視覚的直感性**: スプレーチャート（線/ドット）により「どこに飛んだか」を実際のフィールド図上にマッピング。ver1 の集計ヒートマップと相互補完する
2. **結果の色分け統合**: 長打（赤）・単打（青）・凡打（グレー）を1本の線の色で表現することで、「どの方向に打ったら安打になりやすいか」の傾向を一目で把握できる
3. **密集対策（ビューモード切替）**: 打席数が多い場合に線が重なって読みにくくなる問題を、ライン／ドットの切替と結果種別フィルターで対処する

---

## 実装仕様

### ファイル構成

| ファイル | 対応 | 内容 |
|---------|------|------|
| `app/(protected)/_components/DirectionListView.tsx` | **DELETE** | 旧 direction2。ファイルごと削除する |
| `app/(protected)/_components/SprayChart.tsx` | **NEW** | スプレーチャートコンポーネント（疎結合・props のみ） |
| `app/(protected)/stats/page.tsx` | **MODIFY** | 旧 direction2 削除 ＋ 新 direction2（スプレーチャート）追加 |
| `002_deploy/push-step13.sh` | **MODIFY** | デプロイスクリプト更新（削除+コピー+コミット） |
| `002_deploy/run-step13.bat` | 既存のまま | BAT ラッパー（変更不要） |

---

### S-0: 旧 direction2 の削除（前処理・必須）✅ 完了

**ローカルファイルの削除:**

```bash
# アプリ作業ディレクトリから削除
rm "app/(protected)/_components/DirectionListView.tsx"
```

**`stats/page.tsx` から除去する箇所（6箇所）:**

```ts
// 1. Tab 型から削除
// 削除前: type Tab = '...' | 'direction' | 'direction2' | 'analytics'
// 削除後: type Tab = '...' | 'direction' | 'analytics'

// 2. TAB_LIST から削除
// { key: 'direction2', label: '打球一覧' },   ← この行を削除

// 3. SWIPE_TABS から削除
// 'direction2' を配列から除去

// 4. TAB_TITLES から削除
// 'direction2': '打球一覧',   ← この行を削除

// 5. validTabs から削除
// 'direction2' を配列から除去

// 6. import を削除
// import DirectionListView from '@/app/(protected)/_components/DirectionListView'  ← 削除

// 7. レンダリングブロックを削除
// {tab === 'direction2' && ( ... <DirectionListView /> ... )}  ← ブロックごと削除
```

---

### S-1: `SprayChart.tsx` 新規作成 ✅ 完了

#### Props 型

```ts
interface GameWithAtBats extends Game {
  at_bats: AtBat[]
}
interface Props {
  games: GameWithAtBats[]  // at_bats を含む全試合データ（日付降順）
}
```

#### コンポーネント全体構造

```
┌──────────────────────────────────┐
│  [ライン] [ドット]   ビューモード切替  │  ← セグメントコントロール
├──────────────────────────────────┤
│  [すべて] [長打] [単打] [凡打]       │  ← 結果フィルター
├──────────────────────────────────┤
│                                  │
│   ╭──────────────────────────╮   │
│   │   SVG スプレーチャート    │   │   ← メインビジュアル（1:1 比率）
│   │   野球場フィールド図      │   │
│   │   打球線 / ドット描画     │   │
│   ╰──────────────────────────╯   │
├──────────────────────────────────┤
│ ─ 長打  ─ 単打  ─ 凡打            │  ← 凡例
├──────────────────────────────────┤
│ 計 42打席 / 安打 18 / 凡打 24      │  ← サマリー1行
├──────────────────────────────────┤
│ 方向別内訳: 左 ██ 8  中 ████ 15  右 ██ 7  内野 ████ 12  │  ← 方向別ミニバー
└──────────────────────────────────┘
```

#### SVG フィールド仕様

```
viewBox: "0 0 360 310"
ホームベース中心: (180, 292)
外野フェンス半径: 260px
ファウルラインの角度: 左 -42°、右 +42°（垂直=センター=0° 基準）
```

**座標計算（打球線の終点）:**

```ts
// 角度 deg から x, y を計算（deg=0 がセンター方向=真上）
const rad = (deg * Math.PI) / 180
const endX = HX + dist * Math.sin(rad)   // HX=180
const endY = HY - dist * Math.cos(rad)   // HY=292（上方向が負）
```

**フィールド描画（SVG パス定義）:**

```ts
// 1. 外野グラス（扇形）
// ファウルライン左端: (180 + 260*sin(-42°), 292 - 260*cos(-42°)) ≈ (-14, 99)
// ファウルライン右端: (180 + 260*sin(+42°), 292 - 260*cos(+42°)) ≈ (374, 99)
// SVG arc: M -14 99 A 260 260 0 0 1 374 99 L 180 292 Z
// fill: 芝色（#4a7c59 or CSS var）→ グリーン系のデザイントークンがなければ固定値

// 2. 内野土（ひし形）
// 各塁の座標（ベース間距離 = 88px）:
// ホーム: (180, 292)
// 1塁:   (180 + 88*sin(42°), 292 - 88*cos(42°)) ≈ (239, 227)
// 2塁:   (180, 292 - 88*√2) ≈ (180, 168)
// 3塁:   (180 - 88*sin(42°), 292 - 88*cos(42°)) ≈ (121, 227)
// ひし形パス: M 180 292 L 239 227 L 180 168 L 121 227 Z
// fill: 土色（#c8a87a）

// 3. ピッチャーズサークル（中心 (180, 230)、radius 12）

// 4. ファウルライン（白、strokeWidth 1.5）

// 5. 外野フェンスライン（弧、白破線、strokeWidth 1.5）

// 6. 塁のマーカー（3×3 の小正方形、fill white）

// SVG のフィールド色は視認性が必要なため固定値を許容する
// ただし背景色（土・芝）のみ。打球線の色はSVGカラー定数で定義
```

#### 打球描画の定義

**方向 → 角度マッピング（SVG 座標系、垂直=0°）:**

```ts
const DIRECTION_ANGLE_DEG: Record<string, number> = {
  // 外野
  left:         -42,
  left_center:  -21,
  center:         0,
  right_center:  21,
  right:         42,
  // 内野
  third_base:   -37,
  shortstop:    -18,
  pitcher:        2,
  second_base:    9,
  first_base:    30,
  catcher:        3,
}
```

**result_type → 飛距離マッピング（px、外野フェンス = 260px）:**

```ts
const RESULT_DISTANCE_PX: Partial<Record<ResultType, number>> = {
  hr:             270,  // フェンス越え
  triple:         235,
  double:         200,
  hit:            162,  // 浅い外野 / 内野抜け
  flyout:         180,
  liner_out:      168,
  sac_fly:        190,
  groundout:       95,
  sac_bunt:        52,
  infield_flyout:  78,
  error:          100,
  fc:              90,
  // strikeout / walk / hbp: 0 → 線を描画しない
}
```

**打球線の色（SVGカラー専用定数 ― 唯一の例外）:**

```ts
// SVG stroke/fill に Tailwind クラス不可のため定数定義（コメント必須）
// ※ Tailwind デザイントークンの代替として定義。変更する場合はここだけ修正
const SPRAY_COLORS = {
  long_hit: '#E53935', // 長打（二塁打・三塁打・本塁打）
  single:   '#1E88E5', // 単打
  out:      '#616161', // 凡打・その他
} as const

// 分類関数
function getSprayColor(resultType: ResultType): string | null {
  if (['double', 'triple', 'hr'].includes(resultType)) return SPRAY_COLORS.long_hit
  if (resultType === 'hit')                             return SPRAY_COLORS.single
  if (RESULT_DISTANCE_PX[resultType])                  return SPRAY_COLORS.out
  return null  // strikeout / walk / hbp → 描画しない
}
```

**描画スタイル:**

| パラメータ | ライン モード | ドット モード |
|-----------|-------------|-------------|
| stroke | SPRAY_COLORS 対応色 | — |
| strokeWidth | 2.5 | — |
| strokeOpacity | 0.55（重なりで自然に濃くなる） | — |
| fill | — | SPRAY_COLORS 対応色 |
| fillOpacity | — | 0.55 |
| circle radius | — | 4 |

#### ビューモード切替（セグメントコントロール）

```ts
type ViewMode = 'line' | 'dot'
const [viewMode, setViewMode] = useState<ViewMode>('line')
```

- 表示: `[ライン] [ドット]` — デザイントークン使用、選択中は `bg-theme text-theme-t`、非選択は `bg-lv2 text-sub2`

#### 結果フィルター

```ts
type ResultFilter = 'all' | 'long_hit' | 'single' | 'out'
const [filter, setFilter] = useState<ResultFilter>('all')
```

- 表示: `[すべて] [長打] [単打] [凡打]` — 横並びの小ボタン
- 選択中は対応色の薄背景（長打選択時は `style={{ backgroundColor: SPRAY_COLORS.long_hit + '22' }}`）

#### 凡例

チャート左下にオーバーレイ表示（`absolute left-2 bottom-2`）:

```tsx
<div className="absolute left-2 bottom-2 bg-lv1/80 rounded px-2 py-1 space-y-0.5">
  <div className="flex items-center gap-1.5">
    <svg width="16" height="4"><line x1="0" y1="2" x2="16" y2="2" stroke={SPRAY_COLORS.long_hit} strokeWidth="2.5"/></svg>
    <span className="text-[10px] text-sub2">長打</span>
  </div>
  {/* 単打・凡打も同様 */}
</div>
```

#### サマリー（チャート下部）

```tsx
// 1行サマリー
<p className="text-xs text-sub2 text-center mt-2">
  計 <span className="font-semibold text-main">{total}</span>打席　
  安打 <span className="font-semibold text-main">{hits}</span>　
  長打 <span className="font-semibold" style={{ color: SPRAY_COLORS.long_hit }}>{longHits}</span>　
  凡打 <span className="font-semibold text-main">{outs}</span>　
  打率 <span className="font-semibold text-main">.{avgStr}</span>
</p>
```

#### 方向別ミニバーグラフ（チャート最下部）

5方向（左/左中/中/右中/右）＋内野の打球数をシンプルな横バーで表示:

```
左   ██████ 8
左中 ████ 5
中   ██████████ 14
右中 ████████ 10
右   ████ 5
内野 ████████████ 16
```

- バー: `bg-lv2` ベース、打球数に比例した幅
- ラベル: `text-xs text-sub2`、数値: `text-xs font-semibold text-main`
- max幅: `max-w-[120px]`（スマホ幅でも収まるサイズ）
- グラフ全体: `mt-3 space-y-1`

#### 空データ処理

| ケース | 表示 |
|--------|------|
| `games.length === 0` | page.tsx 側でハンドリング（コンポーネントには渡さない） |
| 方向データが全打席で null | SVG フィールド図はそのまま描画。中央に「打球方向データがありません」を `text-sub2 text-sm` でオーバーレイ |
| 個別打席の `direction` が null | RESULT_DISTANCE_PX に距離があっても描画しない（方向不明では線が引けない） |
| filter 適用後に該当打席ゼロ | フィールド図はそのまま。「該当する打席がありません」をオーバーレイ |

---

### S-2: `stats/page.tsx` 変更（最小変更）✅ 完了

#### S-2a: 旧 direction2 の除去（S-0 で既に実施済み前提）

S-0 で除去済みの前提で作業する。未実施の場合は S-0 を先に完了させること。

#### S-2b: 新 direction2（スプレーチャート）の追加

**変更箇所（6箇所 ＋ import）:**

```ts
// 1. Tab 型に追加
type Tab = 'season' | 'per-game' | 'log' | 'pitching' | 'direction' | 'direction2' | 'analytics'

// 2. TAB_LIST: direction の直後に挿入
{ key: 'direction2', label: 'スプレー' },

// 3. SWIPE_TABS: direction の直後に挿入
const SWIPE_TABS: Tab[] = ['season', 'per-game', 'log', 'pitching', 'direction', 'direction2', 'analytics']

// 4. TAB_TITLES に追加
'direction2': 'スプレーチャート',

// 5. validTabs に追加
const validTabs: Tab[] = ['season', 'per-game', 'log', 'pitching', 'direction', 'direction2', 'analytics']

// 6. import 追加（ファイル先頭）
import SprayChart from '@/app/(protected)/_components/SprayChart'
```

**レンダリングブロック（`{tab === 'direction' && ...}` の直後に追加）:**

```tsx
{/* タブ5-2: スプレーチャート（direction2） */}
{tab === 'direction2' && (
  games.length === 0 ? (
    <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-12 text-center text-sub2 text-sm">
      試合データがありません
    </div>
  ) : (
    <SprayChart games={games} />
  )
)}
```

---

### S-3: デプロイスクリプト更新・実行 ✅ 完了（commit: db740cf）

**`002_deploy/push-step13.sh`（上書き更新）:**

```bash
#!/usr/bin/env bash
set -euo pipefail

REPO="/c/Users/daiki/Desktop/temp-baseball-fix"
APP="/c/Users/daiki/Desktop/000_Uematsu/003_事業/01_野球スコアアプリ/app"
LOG="$APP/003_archive/logs/push_step13_log.txt"

mkdir -p "$(dirname "$LOG")"
echo "=== push-step13.sh 開始: $(date) ===" | tee "$LOG"

cd "$REPO"
echo "Pulling latest..." | tee -a "$LOG"
git pull origin main >> "$LOG" 2>&1

echo "旧 DirectionListView.tsx を削除..." | tee -a "$LOG"
git rm --ignore-unmatch "app/(protected)/_components/DirectionListView.tsx" >> "$LOG" 2>&1

echo "ファイルコピー中..." | tee -a "$LOG"
mkdir -p "app/(protected)/_components"

cp "$APP/app/(protected)/_components/SprayChart.tsx"  "app/(protected)/_components/SprayChart.tsx"
cp "$APP/app/(protected)/stats/page.tsx"               "app/(protected)/stats/page.tsx"
cp "$APP/app/(protected)/layout.tsx"                   "app/(protected)/layout.tsx"
cp "$APP/app/globals.css"                              "app/globals.css"
cp "$APP/tailwind.config.ts"                           "tailwind.config.ts"

echo "コピー完了" | tee -a "$LOG"

git add \
  "app/(protected)/_components/SprayChart.tsx" \
  "app/(protected)/stats/page.tsx" \
  "app/(protected)/layout.tsx" \
  "app/globals.css" \
  "tailwind.config.ts"

git -c user.email="<your-email>" -c user.name="Daiki Uematsu" \
  commit -m "feat: add spray chart (direction ver2) + remove direction list view (S-0~S-2)" \
  || echo "Nothing to commit" | tee -a "$LOG"

git push origin main >> "$LOG" 2>&1

echo "=== push 完了: $(date) ===" | tee -a "$LOG"
```

---

## Step まとめ

| Step | 作業 | ファイル | 備考 |
|------|------|---------|------|
| S-0 | 旧 DirectionListView.tsx 削除・stats/page.tsx から旧 direction2 除去 | `_components/DirectionListView.tsx` / `stats/page.tsx` | 先に実施 |
| S-1 | SprayChart.tsx 新規作成 | `_components/SprayChart.tsx` | SVGフィールド + 打球線/ドット + サマリー |
| S-2 | stats/page.tsx に新 direction2 タブ追加 | `stats/page.tsx` | タブ名「スプレー」 |
| S-3 | デプロイスクリプト更新＋PC操作で自動デプロイ | `002_deploy/push-step13.sh` | git rm + copy + push |

---

## Definition of Done ✅ 全完了（commit: db740cf）

- [x] 「打球方向」タブ（ver1: DirectionChart）が変更なく従来通り動作する
- [x] 旧「打球一覧」タブ（DirectionListView）がアプリ上に表示されない（削除済）
- [x] 「打球方向」の右隣に「スプレー」タブが追加されている
- [x] スワイプ遷移が `打球方向 → スプレー → 分析` の順で動作する
- [x] SVG フィールド図（外野芝・内野土・ファウルライン・各塁）が正しく描画される
- [x] 打球線がホームベースを起点に direction の角度・result の距離に応じて描画される
- [x] 長打=赤・単打=青・凡打=グレーの色分けが正しい
- [x] 線の不透明度 0.55 により重なった打席が自然に濃くなる
- [x] ライン/ドット の切替が動作する
- [x] すべて/長打/単打/凡打 のフィルターが動作する
- [x] チャート下部に打席数・安打数・打率のサマリーが表示される
- [x] 方向別ミニバーグラフが表示される
- [x] direction=null の打席は描画されない（クラッシュしない）
- [x] 打球データゼロ時に「打球方向データがありません」と表示される
- [x] スマホ幅（375px）で横スクロールや文字崩れがない
- [x] Vercel 本番デプロイ完了（Ready 確認）

---

## 実装後の記録

実装完了後は `001_docs/CLAUDE_HANDBOOK.md` の Section 10（実装ログ）に1行追記すること。

---

---

# 追補: SprayChart 高優先度改修（Step 13b）

> 追記日：2026-05-16  
> **対象ファイル**: `app/(protected)/_components/SprayChart.tsx`（単一ファイルの修正のみ）  
> **DB変更**: なし  
> **デプロイ Step**: Step 13b  

## ⚠️ 全体を通しての警告・注意点

- **DB 変更禁止**: 既存のテーブル構造・RPC 関数には一切手を加えない
- **SprayChart.tsx のみ修正**: stats/page.tsx 等は変更しない（疎結合を維持）
- **ハードコードカラー例外ルール継続**: SVG チャートカラーは `SPRAY_COLORS` 定数にまとめ、それ以外にカラーコードを散在させない
- **スマホ幅（375px）での動作確認必須**: 変更後にフィールド図・バーグラフがスマホ幅で崩れないことを確認する
- **デプロイは PC 操作で自動実行**: スクリプト作成後、`002_deploy/run-step13b.bat` をダブルクリックして自動デプロイまで完結させる

---

## 課題分析（MECE）

| 軸 | 現状の課題 | 解決アプローチ |
|----|-----------|--------------|
| **長打の識別** | 二塁打・三塁打・本塁打が同一の赤で描画され区別できない | 3色に分け（二塁打=オレンジ・三塁打=紫・本塁打=赤）、打球の「重さ」を色で瞬時に判断できるようにする |
| **同方向線の重なり** | 同じ方向への複数打球が1本の線に重なり本数が読み取れない | 同一 direction ごとにわずかな角度オフセット（扇形展開）を付け、本数を視覚的に表現する |
| **ゲージの視認性** | 方向別バーグラフが単色・細く、「ゲージが溜まる」感覚がない | バーを背景色付きのトラック（溝）＋フィル色で構成し、数値が増えるほど溝が埋まる視覚効果を演出する |
| **ドットの見にくさ** | ドットが小さく（r=4.5）、不透明度が低い（0.55）ため、スマホで視認困難 | 半径を拡大（r=8）、不透明度を高く（0.82）し、縁取りを追加して重なり判別を補助する |
| **ファウルライン上のドット** | left / right 方向のドットがファウルラインと重なり線と点の区別がつかない | left・right のドット配置角度をフェアゾーン寄りに 5〜6° オフセットし、ライン上への描画を回避する |

---

## 実装仕様

### P-1: 長打の3色分け（`SPRAY_COLORS` 拡張）✅ 完了

**`SPRAY_COLORS` 定数を以下に置き換える:**

```ts
// SVGチャート専用セマンティックカラー定数
// ※ SVG stroke/fill に Tailwind クラスが使えないため例外的に定義
const SPRAY_COLORS = {
  hr:      '#E53935', // 本塁打 - 赤
  triple:  '#8E24AA', // 三塁打 - 紫
  double:  '#F57C00', // 二塁打 - オレンジ
  single:  '#1E88E5', // 単打   - 青
  out:     '#757575', // 凡打・その他 - グレー
} as const
```

**`getSprayColor()` を更新:**

```ts
function getSprayColor(rt: ResultType): string | null {
  if (rt === 'hr')                              return SPRAY_COLORS.hr
  if (rt === 'triple')                          return SPRAY_COLORS.triple
  if (rt === 'double')                          return SPRAY_COLORS.double
  if (rt === 'hit')                             return SPRAY_COLORS.single
  if (RESULT_DISTANCE_PX[rt] !== undefined)     return SPRAY_COLORS.out
  return null  // strikeout / walk / hbp → 描画しない
}
```

**凡例を5行に更新（本塁打・三塁打・二塁打・単打・凡打）:**

```tsx
{([
  { label: '本塁打', color: SPRAY_COLORS.hr      },
  { label: '三塁打', color: SPRAY_COLORS.triple  },
  { label: '二塁打', color: SPRAY_COLORS.double  },
  { label: '単打',   color: SPRAY_COLORS.single  },
  { label: '凡打',   color: SPRAY_COLORS.out     },
] as const).map(({ label, color }) => (
  // ...凡例行
))}
```

**フィルターボタン**: 「長打」ボタンは二塁打・三塁打・本塁打をまとめてフィルター（既存の `matchesFilter` ロジックを維持）。描画時に個別色を使う点のみ変更。

---

### P-2: ライン改善（太さ増・同方向扇形展開）✅ 完了

#### P-2a: 線を太くする
`strokeWidth` を `2.5` → `3.5` に変更。

#### P-2b: 同一方向の線を扇形展開する

**考え方**: 同じ `direction` に複数の打席がある場合、各線に ±数° の角度オフセットを付けることで、
本数が増えるほど扇のように広がり、視覚的に「多い」ことが伝わる。

```ts
// 同一 direction 内の index から角度オフセットを計算
const SPREAD_DEG = 1.8  // 1本ずつずらす角度（度）
const MAX_HALF_SPREAD = 6  // 最大片側 ±6° まで

function calcLineOffset(indexInGroup: number, groupSize: number): number {
  if (groupSize <= 1) return 0
  // 均等分散: 中央を 0° として左右に広げる
  const spread = Math.min((groupSize - 1) * SPREAD_DEG / 2, MAX_HALF_SPREAD)
  const step = groupSize > 1 ? spread * 2 / (groupSize - 1) : 0
  return -spread + indexInGroup * step
}
```

**プロット前処理**: 描画時に direction ごとにグループ化し、各打席に `offsetDeg` を付与する。

```ts
// plottable を direction でグループ化してオフセット付きリストに変換
const plottableWithOffset = useMemo(() => {
  // direction ごとのインデックスカウンター
  const dirCounter: Record<string, number> = {}
  const dirGroupSizes: Record<string, number> = {}

  // まず方向ごとの総数を集計
  for (const ab of plottable) {
    const key = ab.direction!
    dirGroupSizes[key] = (dirGroupSizes[key] ?? 0) + 1
  }

  // オフセットを付与
  return plottable.map(ab => {
    const key = ab.direction!
    const idx = dirCounter[key] ?? 0
    dirCounter[key] = idx + 1
    return {
      ...ab,
      offsetDeg: calcLineOffset(idx, dirGroupSizes[key]),
    }
  })
}, [plottable])
```

**線の描画**: `calcEndpoint` を `offsetDeg` 込みで呼ぶよう修正。

```ts
// calcEndpoint を offsetDeg 対応版に
function calcEndpoint(dir: string, rt: ResultType, offsetDeg = 0): { x: number; y: number } | null {
  const angleDeg = DIRECTION_ANGLE_DEG[dir]
  const dist     = RESULT_DISTANCE_PX[rt]
  if (angleDeg === undefined || !dist) return null
  const rad = ((angleDeg + offsetDeg) * Math.PI) / 180
  return { x: HX + dist * Math.sin(rad), y: HY - dist * Math.cos(rad) }
}
```

---

### P-3: 方向別ゲージ改善 ✅ 完了

**現状のバーグラフを「ゲージ（溝 + フィル）」スタイルに変更:**

```tsx
{/* 方向別ゲージ */}
<div className="bg-lv2 rounded-xl p-3 space-y-2">
  <p className="text-[10px] text-sub2 font-medium">方向別打球数</p>
  {([
    { key: 'left',         label: '左',   color: '#1E88E5' },
    { key: 'left_center',  label: '左中', color: '#43A047' },
    { key: 'center',       label: '中',   color: '#FB8C00' },
    { key: 'right_center', label: '右中', color: '#43A047' },
    { key: 'right',        label: '右',   color: '#1E88E5' },
    { key: 'infield',      label: '内野', color: '#757575' },
  ] as const).map(({ key, label, color }) => {
    const count = dirCounts[key] ?? 0
    const pct   = (count / maxDirCount) * 100
    return (
      <div key={key} className="flex items-center gap-2">
        {/* ラベル */}
        <span className="text-[10px] text-sub2 w-6 text-right shrink-0">{label}</span>
        {/* ゲージトラック */}
        <div className="relative flex-1 h-3.5 bg-lv1 rounded-full overflow-hidden border border-s2">
          {/* フィルバー */}
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: color, opacity: 0.75 }}
          />
          {/* 目盛り線（25% / 50% / 75%） */}
          {[25, 50, 75].map(tick => (
            <div
              key={tick}
              className="absolute inset-y-0 w-px bg-s2/50"
              style={{ left: `${tick}%` }}
            />
          ))}
        </div>
        {/* 数値 */}
        <span className="text-[10px] font-semibold text-main w-4 shrink-0 text-right">{count}</span>
      </div>
    )
  })}
</div>
```

**ポイント:**
- トラック（溝）: `bg-lv1 border border-s2` で凹んだ溝を表現
- フィルバー: 方向別に色を分け（左右=青・左中右中=緑・中=オレンジ・内野=グレー）
- 目盛り: 25%/50%/75% に薄い縦線を入れてゲージ感を演出
- アニメーション: `transition-all duration-500` でフィルが滑らかに伸びる

---

### P-4: ドット表示の改善 ✅ 完了

**半径・不透明度・縁取りの更新:**

```tsx
// ドットモード描画
<circle
  key={ab.id}
  cx={f(ep.x)} cy={f(ep.y)}
  r="8"                        // 4.5 → 8 に拡大
  fill={color}
  fillOpacity="0.82"           // 0.55 → 0.82 に濃く
  stroke="white"               // 白縁取りで重なりを判別しやすく
  strokeWidth="1"
  strokeOpacity="0.6"
/>
```

---

### P-5: ファウルライン付近のドットオフセット ✅ 完了

`left` / `right` 方向はファウルライン（±42°）上に乗るため、ドットをフェアゾーン側（内側）にずらす。
ライン描画（P-2）は角度そのまま維持し、**ドット専用の座標計算関数**を別に用意する。

```ts
// ドット配置専用の角度補正（left/right のみフェアゾーン寄りにオフセット）
const DOT_ANGLE_OFFSET: Partial<Record<string, number>> = {
  left:  6,   // -42° → -36°（フェアゾーン寄り）
  right: -6,  // +42° → +36°（フェアゾーン寄り）
}

function calcDotEndpoint(dir: string, rt: ResultType): { x: number; y: number } | null {
  const baseAngle = DIRECTION_ANGLE_DEG[dir]
  const dist      = RESULT_DISTANCE_PX[rt]
  if (baseAngle === undefined || !dist) return null
  const offset = DOT_ANGLE_OFFSET[dir] ?? 0
  const rad = ((baseAngle + offset) * Math.PI) / 180
  return { x: HX + dist * Math.sin(rad), y: HY - dist * Math.cos(rad) }
}
```

**描画の切り分け:**

```tsx
// viewMode に応じて endpoint を使い分ける
const ep = viewMode === 'line'
  ? calcEndpoint(ab.direction, ab.result_type, ab.offsetDeg)  // ライン: 扇展開オフセット適用
  : calcDotEndpoint(ab.direction, ab.result_type)              // ドット: ファウルライン回避オフセット適用
```

---

## ファイル構成（Step 13b）

| ファイル | 対応 | 内容 |
|---------|------|------|
| `app/(protected)/_components/SprayChart.tsx` | **MODIFY** | P-1〜P-5 の全改修を反映 |
| `002_deploy/push-step13b.sh` | **NEW** | デプロイスクリプト |
| `002_deploy/run-step13b.bat` | **NEW** | BAT ラッパー |

**`002_deploy/push-step13b.sh`:**

```bash
#!/usr/bin/env bash
set -euo pipefail

REPO="/c/Users/daiki/Desktop/temp-baseball-fix"
APP="/c/Users/daiki/Desktop/000_Uematsu/003_事業/01_野球スコアアプリ/app"
LOG="$APP/003_archive/logs/push_step13b_log.txt"

mkdir -p "$(dirname "$LOG")"
echo "=== push-step13b.sh 開始: $(date) ===" | tee "$LOG"

cd "$REPO"
git pull origin main >> "$LOG" 2>&1

cp "$APP/app/(protected)/_components/SprayChart.tsx"  "app/(protected)/_components/SprayChart.tsx"
cp "$APP/app/(protected)/layout.tsx"                   "app/(protected)/layout.tsx"
cp "$APP/app/globals.css"                              "app/globals.css"
cp "$APP/tailwind.config.ts"                           "tailwind.config.ts"

git add \
  "app/(protected)/_components/SprayChart.tsx" \
  "app/(protected)/layout.tsx" \
  "app/globals.css" \
  "tailwind.config.ts"

git -c user.email="<your-email>" -c user.name="Daiki Uematsu" \
  commit -m "feat: spray chart improvements (P-1~P-5) - 4-color hits, line fan, gauge, larger dots, foul offset" \
  || echo "Nothing to commit" | tee -a "$LOG"

git push origin main >> "$LOG" 2>&1
echo "=== push 完了: $(date) ===" | tee -a "$LOG"
```

**`002_deploy/run-step13b.bat`:**

```bat
@echo off
"C:\Program Files\Git\bin\bash.exe" "%~dp0push-step13b.sh"
pause
```

---

## Step まとめ（Step 13b）✅ 全完了（commit: a1ac2d6）

| Step | 作業 | 内容 |
|------|------|------|
| P-1 ✅ | SPRAY_COLORS 拡張・3色長打描画 | hr=赤・triple=紫・double=オレンジ・凡例5行 |
| P-2 ✅ | ライン太く（3.5）+ 同方向扇形展開 | calcLineOffset・plottableWithOffset・offsetDeg 対応 calcEndpoint |
| P-3 ✅ | 方向別ゲージ改善 | トラック溝＋フィルバー＋目盛り＋方向別カラー |
| P-4 ✅ | ドット大型化・高コントラスト化 | r=8・fillOpacity=0.82・stroke white縁取り |
| P-5 ✅ | left/right ドットのファウルライン回避 | calcDotEndpoint で ±6° フェアゾーンオフセット |

## Definition of Done（Step 13b）

- [x] 本塁打=赤・三塁打=紫・二塁打=オレンジ・単打=青・凡打=グレー の5色が正しく描画される
- [x] 凡例が5行（本塁打〜凡打）で表示される
- [x] 同じ方向への複数打球が扇形に広がって本数が視覚的に判別できる
- [x] strokeWidth が太くなり線が明確に見える
- [x] 方向別ゲージがトラック（溝）＋フィルバーで表示され、目盛りが入っている
- [x] ドットのサイズが大きく、白縁取りで視認性が高い
- [x] left/right 方向のドットがファウルラインから離れてフェアゾーン内に描画される
- [x] ライン/ドット切替が正常動作する（各モードで上記改修が反映される）
- [x] スマホ幅（375px）で横スクロールや文字崩れがない
- [x] Vercel 本番デプロイ完了（Ready 確認）commit: a1ac2d6

---

## 追補: SprayChart ライン フェアゾーン内展開（Step 13c）

> 追記日：2026-05-16  
> **対象ファイル**: `app/(protected)/_components/SprayChart.tsx`（単一ファイルの修正のみ）  
> **デプロイ Step**: Step 13c

### 課題

| 現象 | 原因 | 解決 |
|------|------|------|
| left / right のラインがファウルラインと重なり見にくい | `left`=-42°・`right`=+42° がちょうどファウルライン上で、扇形展開（±6°）により一部がフェア外へ | 基準角を 6° 内側にシフト（left=-36°・right=+36°） → 扇形展開後の最大角が -42° / +42° に収まる |
| 隣接方向グループのラインが重なる | 基準角のずれにより left 群 と left_center 群の端が重複することがある | 基準角シフト後、グループ間ギャップを確認し 3° 以上確保する |

### P-6: ライン フェアゾーン完全収容

**`DIRECTION_ANGLE_DEG` 変更:**

```ts
// Before
left:  -42,  // ファウルライン上 → 扇形で外にはみ出す
right:  42,  // 同上
third_base: -37,  // 扇形で -43° になる可能性

// After
left:  -36,  // MAX_HALF_SPREAD=6° を足しても -42°（ファウルライン内ぎりぎり）
right:  36,  // 対称
third_base: -33,  // 扇形 ±6° で最大 -39°（フェアゾーン内）
```

**`calcEndpoint` にクランプ追加（安全ネット）:**

```ts
function calcEndpoint(dir: string, rt: ResultType, offsetDeg = 0): { x: number; y: number } | null {
  const angleDeg = DIRECTION_ANGLE_DEG[dir]
  const dist     = RESULT_DISTANCE_PX[rt]
  if (angleDeg === undefined || !dist) return null
  // フェアゾーン（±42°）クランプ
  const clamped = Math.max(-42, Math.min(42, angleDeg + offsetDeg))
  const rad = (clamped * Math.PI) / 180
  return { x: HX + dist * Math.sin(rad), y: HY - dist * Math.cos(rad) }
}
```

**グループ間ギャップ検証（MAX_HALF_SPREAD=6 のとき）:**

| direction | 基準角 | 展開範囲 | 右隣との最小ギャップ |
|-----------|--------|---------|---------------------|
| left | -36° | -42° 〜 -30° | 3°（left_center:-27° まで） |
| left_center | -21° | -27° 〜 -15° | 9°（center:-6° まで） |
| center | 0° | -6° 〜 +6° | 9° |
| right_center | +21° | +15° 〜 +27° | 3° |
| right | +36° | +30° 〜 +42° | — |

すべてのグループ間に 3° 以上のギャップがあり、ライン同士の重なりは発生しない。

**デプロイ:**
- スクリプト: `002_deploy/push-step13c.sh` / `run-step13c.bat`
- コミットメッセージ: `fix: clamp spray chart lines to fair zone (P-6)`

**✅ 完了 — commit: 3931f02 / Vercel READY 確認済**

---

## 追補: 内野安打と外野安打の視覚的区別（Step 13d）

> 追記日：2026-05-16  
> **対象ファイル**: `app/(protected)/_components/SprayChart.tsx`（単一ファイルの修正のみ）  
> **DB変更**: なし（result_type / direction の既存フィールドのみ活用）  
> **デプロイ Step**: Step 13d

### 課題

| 現象 | 原因 | 解決 |
|------|------|------|
| ラインモードで「単打（hit）」が外野安打なのか内野安打なのか判別できない | `result_type === 'hit'` が全安打を同一距離（162px）で描画 | direction が内野方向（pitcher/catcher/first_base/second_base/third_base/shortstop）の hit は短い距離（95px）で描画 → ライン長さ・ドット位置で外野/内野を自動区別 |

### 設計方針

- **DB変更なし**: `result_type='hit'` + `direction=内野方向` → 内野安打として処理
- **外野安打**: ライン長さ 162px（現行維持）、ドット位置も同距離
- **内野安打**: ライン長さ 95px（`groundout` 相当）、ドット位置も同距離
- **色は同じ**: 両方とも `SPRAY_COLORS.single`（青）のまま。距離でのみ区別
- **凡例に注記追加**: 「単打（長=外野 / 短=内野）」を示すサブテキスト

### P-7: 内野安打・外野安打の距離分け

**内野方向セット（既存 `INFIELD_DIRS` を流用）:**

```ts
const INFIELD_DIRS = new Set([
  'pitcher', 'catcher', 'first_base', 'second_base', 'third_base', 'shortstop'
])
```

**`getDistance()` 関数を新規追加（RESULT_DISTANCE_PX の上位ラッパー）:**

```ts
// P-7: 内野安打（hit + 内野方向）は短い距離で描画
const INFIELD_HIT_DISTANCE_PX = 95  // groundout と同等距離

function getDistance(dir: string, rt: ResultType): number | undefined {
  if (rt === 'hit' && INFIELD_DIRS.has(dir)) return INFIELD_HIT_DISTANCE_PX
  return RESULT_DISTANCE_PX[rt]
}
```

**`calcEndpoint` / `calcDotEndpoint` を `getDistance` 利用に変更:**

```ts
// calcEndpoint（ライン用）
function calcEndpoint(dir: string, rt: ResultType, offsetDeg = 0): { x: number; y: number } | null {
  const angleDeg = DIRECTION_ANGLE_DEG[dir]
  const dist     = getDistance(dir, rt)   // ← P-7: RESULT_DISTANCE_PX[rt] から変更
  if (angleDeg === undefined || !dist) return null
  const clamped = Math.max(-42, Math.min(42, angleDeg + offsetDeg))
  const rad = (clamped * Math.PI) / 180
  return { x: HX + dist * Math.sin(rad), y: HY - dist * Math.cos(rad) }
}

// calcDotEndpoint（ドット用）
function calcDotEndpoint(dir: string, rt: ResultType): { x: number; y: number } | null {
  const angleDeg = DIRECTION_ANGLE_DEG[dir]
  const dist     = getDistance(dir, rt)   // ← P-7: 同様
  if (angleDeg === undefined || !dist) return null
  const offset = DOT_ANGLE_OFFSET[dir] ?? 0
  const rad = ((angleDeg + offset) * Math.PI) / 180
  return { x: HX + dist * Math.sin(rad), y: HY - dist * Math.cos(rad) }
}
```

**凡例の単打行にサブテキストを追加:**

```tsx
// 単打の凡例行に「長=外野/短=内野」注記
{ label: '単打', subLabel: '長=外野 / 短=内野', color: SPRAY_COLORS.single },
```

```tsx
<div key={label} className="flex items-center gap-1.5">
  <svg width="16" height="4" aria-hidden="true">
    <line x1="0" y1="2" x2="16" y2="2" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
  </svg>
  <div>
    <span className="text-[10px] text-sub2">{label}</span>
    {subLabel && <span className="text-[9px] text-sub2/70 block leading-none">{subLabel}</span>}
  </div>
</div>
```

### Definition of Done（Step 13d）✅ 全完了（commit: 8dc80d7）

- [x] direction が外野方向（left/left_center/center/right_center/right）の hit → 162px（外野）
- [x] direction が内野方向（pitcher等）の hit → 95px（内野付近）
- [x] ラインモードで外野安打は長い線、内野安打は短い線で表示される
- [x] ドットモードで外野安打は外野付近、内野安打は内野付近に点が置かれる
- [x] 凡例の「単打」行に「長=外野 / 短=内野」注記が表示される
- [x] 他の result_type（double/triple/hr/groundout 等）の距離は変わらない
- [x] Vercel 本番デプロイ完了（Ready 確認）commit: 8dc80d7

**デプロイ:**
- スクリプト: `002_deploy/push-step13d.sh` / `run-step13d.bat`
- コミットメッセージ: `feat: distinguish infield vs outfield hit by line length (P-7)`
