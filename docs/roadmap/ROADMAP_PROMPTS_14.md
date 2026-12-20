# ROADMAP_PROMPTS_14 — スプレーチャート 視認性改修

> 作成日：2026-05-16  
> **対象ファイル**: `app/(protected)/_components/SprayChart.tsx`（Step 14a） / `app/(protected)/stats/page.tsx`（Step 14b）  
> **DB変更**: なし（既存テーブル・カラム・RPC 関数に一切手を加えない）  
> **デプロイ Step**: Step 14a / Step 14b  

---

## ⚠️ 全体を通しての警告・注意点

- **DB 変更禁止**: 既存のテーブル構造・RPC 関数には一切手を加えない
- **まとめてリリース**: SprayChart.tsx 改修（P-8 / P-9 / P-11 / P-12）は Step 14a として 1 コミットにまとめる。stats/page.tsx タブ改修（P-10）は Step 14b として独立コミット。ファイルが異なるため分割する
- **疎結合維持**: SprayChart.tsx は引き続き props のみで動作させ、外部 import・グローバル依存を増やさない
- **SVG カラー例外ルール継続**: SVG stroke/fill に Tailwind クラスが使えないため、カラーは定数で定義し続ける。globals.css への変数追加は行わない
- **デプロイは PC 操作で自動実行**: スクリプト作成後、`002_deploy/run-step14a.bat` / `run-step14b.bat` をダブルクリックして自動デプロイまで完結させる
- **テーマ検出の事前確認**: P-9 を実装する前に `app/(protected)/settings/page.tsx` または `ThemeProvider` を Read し、ライトモード時に `<html>` に付与されるクラス名（例: `'light'` など）を確認してから `useIsDark` フックを実装すること

---

## 課題分析（MECE）

| 軸 | 現状の問題 | 根本原因 | 解決アプローチ |
|----|-----------|---------|--------------|
| **凡例重なり**（最優先） | 凡例が SVG の left-2 bottom-2 に絶対配置されており、左方向の打球線と完全に被る | `absolute` でチャート内にオーバーレイしているため | チャート外（フィルター下）に横並びの独立行として移動（P-8） |
| **ダーク時の色コントラスト** | 紫(#8E24AA)・オレンジ(#F57C00)・グレー(#757575) が濃い緑(#4a7c59) のフィールド上で識別困難 | SVG カラー定数が彩度・明度ともに低すぎ、暗い背景での輝度差が不足 | 明るい系統色に置き換え＋ライン後ろに暗色輪郭（2パス描画）を追加（P-9） |
| **タブの見切れ** | 横スクロールタブが途中で切れており、続きがあることが視覚的に分からない | スクロールコンテナにフェード表示がなく、アクティブタブへの自動スクロールもない | グラデーションマスク追加＋アクティブタブへ scrollIntoView（P-10） |
| **サマリー可読性** | 「凡打 17打率 .414」のように数値とラベルが繋がって見える | 単一行の `<p>` にすべて詰め込んでおり、階層が視覚的に表現されていない | 3 行階層化・最重要指標（打率）を先頭大文字で配置（P-11） |
| **方向別バーの視認性** | ラベル幅が `w-6`(24px) で「左中」「右中」が収まらない場合がある。数値が小さく `w-4` で 2 桁の場合に見切れる。最大値が最も多い方向の実数のため差が強調されない。内野は外野方向と性質が異なるが視覚的に同列表示 | 固定幅の設定ミス・動的 max 未設定・内野グループの未分離 | ラベル幅拡張・動的 max（×1.1）・バー高さ増・数値幅拡張・内野区切り線追加（P-12） |

---

## 実装仕様

---

### P-8: 凡例のチャート外配置（最優先）

**変更対象**: `SprayChart.tsx`

#### 現状

```tsx
{/* SVG を囲む relative div 内に absolute で重ねている */}
<div className="relative w-full" style={{ aspectRatio: '360 / 310' }}>
  <svg ...>...</svg>

  {/* ← これを削除 */}
  <div className="absolute left-2 bottom-2 bg-lv1/85 rounded-lg px-2 py-1.5 space-y-1">
    {legendItems.map(...)}
  </div>
</div>
```

#### 改修後

凡例を **フィルターボタン行と SVG コンテナの間** に新しい `<div>` として挿入する。横スクロール可能な 1 行レイアウト。

```tsx
{/* ①フィルターボタン（変更なし） */}
<div className="flex gap-1.5 flex-wrap">...</div>

{/* ② P-8: 凡例（チャート外・横並び・スクロール可） ← NEW */}
<div className="flex gap-3 overflow-x-auto scrollbar-none pb-0.5">
  {([
    { label: '本塁打', subLabel: null,         color: SPRAY_COLORS.hr     },
    { label: '三塁打', subLabel: null,         color: SPRAY_COLORS.triple },
    { label: '二塁打', subLabel: null,         color: SPRAY_COLORS.double },
    { label: '単打',   subLabel: '長=外野/短=内野', color: SPRAY_COLORS.single },
    { label: '凡打',   subLabel: null,         color: SPRAY_COLORS.out    },
  ] as { label: string; subLabel: string | null; color: string }[]).map(({ label, subLabel, color }) => (
    <div key={label} className="flex items-center gap-1.5 shrink-0">
      <svg width="16" height="4" aria-hidden="true" className="shrink-0">
        <line x1="0" y1="2" x2="16" y2="2" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div>
        <span className="text-[11px] text-sub2 leading-none">{label}</span>
        {subLabel && (
          <span className="text-[9px] text-sub2/60 block leading-none mt-0.5">{subLabel}</span>
        )}
      </div>
    </div>
  ))}
</div>

{/* ③ SVG コンテナ（絶対配置の凡例 div を削除した状態） */}
<div className="relative w-full" style={{ aspectRatio: '360 / 310' }}>
  <svg ...>...</svg>
  {/* absolute の凡例 div は削除済み */}
</div>
```

**ポイント:**
- `shrink-0` で各アイテムが押しつぶされず、画面幅が狭くても横スクロールで全件表示
- `scrollbar-none` でスクロールバーを非表示（iOS / Android ともに）
- `subLabel` は 9px で単打のみ 2 行表示

---

### P-9: テーマ対応カラー再設計

**変更対象**: `SprayChart.tsx`

#### 課題の構造

SVG フィールドの芝色（`#4a7c59`）は固定であり、その上に乗る打球線が暗い系統色（紫 `#8E24AA`、オレンジ `#F57C00`、グレー `#757575`）だと輝度差が不足して識別できない。ページ背景のダーク/ライト切替に加え、SVG フィールド色自体もテーマに合わせて調整することで視認性を最大化する。

#### P-9a: 明るいカラーセットへ更新（単一定数・両モード対応）

```ts
// P-9: カラー再設計 — 芝(#4a7c59 / #2D5A3D)の上で識別できる明るい系統色
// ダーク・ライト両モードで機能する中間値を採用し、さらに輪郭（後述 P-9b）で補完
const SPRAY_COLORS = {
  hr:     '#FF5252', // 本塁打 - 明るい赤     (旧: #E53935)
  triple: '#CE93D8', // 三塁打 - 明るい紫     (旧: #8E24AA → 暗すぎた)
  double: '#FFB74D', // 二塁打 - 明るいアンバー (旧: #F57C00 → やや暗い)
  single: '#64B5F6', // 単打   - 明るい水色   (旧: #1E88E5 → やや暗い)
  out:    '#9E9E9E', // 凡打   - 明るいグレー  (旧: #757575 → 暗すぎた)
} as const
```

同様に `GAUGE_COLORS` も合わせて更新する（バーグラフは背景が `bg-lv1` のためそのままでも可だが、SPRAY_COLORS と色味を揃えると視認性と一貫性が向上）:

```ts
const GAUGE_COLORS: Record<string, string> = {
  left:         '#64B5F6', // 明るい青
  left_center:  '#66BB6A', // 明るい緑
  center:       '#FFB74D', // 明るいアンバー
  right_center: '#66BB6A',
  right:        '#64B5F6',
  infield:      '#9E9E9E', // 明るいグレー
}
```

#### P-9b: ライン輪郭（2パス描画）

打球線を 2 回描画することで、芝の上でも内野土の上でも色が浮き立つ。

```tsx
{/* 打球描画 — 2パス方式（輪郭 → 本体） */}

{/* パス 1: 輪郭（暗色・太め） */}
{viewMode === 'line' && plottableWithOffset.map(ab => {
  if (!ab.direction) return null
  const ep = calcEndpoint(ab.direction, ab.result_type, ab.offsetDeg)
  if (!ep) return null
  return (
    <line
      key={`outline-${ab.id}`}
      x1={HX} y1={HY}
      x2={f(ep.x)} y2={f(ep.y)}
      stroke="rgba(0,0,0,0.35)"
      strokeWidth="5.5"         // 本体(3.5) + 1px × 2 の輪郭
      strokeOpacity="1"
      strokeLinecap="round"
    />
  )
})}

{/* パス 2: 本体色 */}
{viewMode === 'line' && plottableWithOffset.map(ab => {
  if (!ab.direction) return null
  const color = getSprayColor(ab.result_type)
  if (!color) return null
  const ep = calcEndpoint(ab.direction, ab.result_type, ab.offsetDeg)
  if (!ep) return null
  return (
    <line
      key={`line-${ab.id}`}
      x1={HX} y1={HY}
      x2={f(ep.x)} y2={f(ep.y)}
      stroke={color}
      strokeWidth="3.5"
      strokeOpacity="0.85"      // 輪郭が後ろにあるため不透明度を上げる
      strokeLinecap="round"
    />
  )
})}

{/* ドットモードは変更なし（既存の viewMode === 'dot' ブロックをそのまま残す） */}
{viewMode === 'dot' && plottableWithOffset.map(ab => { ... })}
```

**注意**: 2パス方式では `key` の衝突を避けるため、輪郭側に `outline-` プレフィックスを付与すること。

#### P-9c: テーマ連動フィールド色

ダークモード時はフィールドをより暗い深緑にすることで、明るい線色との輝度差を拡大する。

```ts
// useIsDark フック（SprayChart コンポーネント内で使用）
// 実装前に settings/page.tsx または ThemeProvider を Read し、
// ライトモード時に <html> に付与されるクラス名を確認して以下を調整すること
function useIsDark(): boolean {
  const [isDark, setIsDark] = useState(true)
  useEffect(() => {
    const check = () => {
      // ※ 'light' はアプリのライトテーマクラス名。実装前に要確認
      setIsDark(!document.documentElement.classList.contains('light'))
    }
    check()
    const ob = new MutationObserver(check)
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => ob.disconnect()
  }, [])
  return isDark
}
```

```tsx
// コンポーネント内で使用
const isDark = useIsDark()

// SVG フィールド色をテーマ連動に
const FIELD_GRASS = isDark ? '#2D5A3D' : '#4a7c59'
const FIELD_SOIL  = isDark ? '#7A6040' : '#c8a87a'
```

```tsx
{/* フィールド背景をテーマ連動色に */}
<path d={fieldOutline} fill={FIELD_GRASS} />
<path d={infieldDiamond} fill={FIELD_SOIL} />
<circle cx={...} cy={...} r="10" fill={isDark ? '#6B5535' : '#b8986a'} />
```

---

### P-10: タブ自動スクロール＋グラデーションマスク

**変更対象**: `app/(protected)/stats/page.tsx`

#### 現状の問題

横スクロールタブコンテナ（`overflow-x-auto`）において:
1. タブ切替時にアクティブタブが画面外のままになることがある
2. 「まだ続きがある」ことを示すグラデーションフェードがない

#### P-10a: アクティブタブへの自動スクロール

```tsx
// stats/page.tsx への追加 import
import { useRef, useEffect } from 'react'

// タブコンテナ ref
const tabScrollRef = useRef<HTMLDivElement>(null)
// 各タブボタンの ref マップ
const tabButtonRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({})

// tab 変更時に自動スクロール
useEffect(() => {
  const btn = tabButtonRefs.current[tab]
  const container = tabScrollRef.current
  if (!btn || !container) return

  // scrollIntoView は親をまたぐと効かないため手動計算
  const containerRect = container.getBoundingClientRect()
  const btnRect = btn.getBoundingClientRect()
  const scrollLeft = container.scrollLeft + (btnRect.left - containerRect.left)
    - containerRect.width / 2 + btnRect.width / 2
  container.scrollTo({ left: scrollLeft, behavior: 'smooth' })
}, [tab])
```

既存のタブボタン JSX に `ref` を追加:

```tsx
<button
  ref={el => { tabButtonRefs.current[t.key] = el }}
  key={t.key}
  ...
>
  {t.label}
</button>
```

タブコンテナ div に `ref` を追加:

```tsx
<div
  ref={tabScrollRef}
  className="flex overflow-x-auto scrollbar-none ..."
>
```

#### P-10b: グラデーションマスク

```tsx
{/* タブコンテナを relative で囲む */}
<div className="relative">
  {/* 左フェード（先頭まで戻れることを示す） */}
  <div
    className="absolute left-0 top-0 bottom-0 w-8 pointer-events-none z-10"
    style={{ background: 'linear-gradient(to right, var(--lv1-bg, #000) 0%, transparent 100%)' }}
  />
  {/* 右フェード（続きがあることを示す） */}
  <div
    className="absolute right-0 top-0 bottom-0 w-8 pointer-events-none z-10"
    style={{ background: 'linear-gradient(to left, var(--lv1-bg, #000) 0%, transparent 100%)' }}
  />

  {/* 既存タブコンテナ（ref 追加済み） */}
  <div ref={tabScrollRef} className="flex overflow-x-auto scrollbar-none ...">
    ...
  </div>
</div>
```

**注意**: グラデーションの終端色 `var(--lv1-bg, #000)` は、アプリで実際に使用している背景色の CSS 変数名に合わせること。`getComputedStyle(document.documentElement).getPropertyValue('...')` で実測して確認する。暫定的に `var(--theme, #000)` など既知の変数名を使用してよい。

---

### P-11: サマリー 3 行階層化

**変更対象**: `SprayChart.tsx`

#### 現状

```tsx
{/* 単一行 — "凡打 17打率 .414" のように繋がって見える */}
<p className="text-xs text-sub2 text-center leading-relaxed">
  計 <span className="font-semibold text-main">{summary.total}</span>打席
  安打 <span ...>{summary.hits}</span>（...）
  凡打 <span ...>{summary.outs}</span>
  打率 <span ...>{summary.avgStr}</span>
</p>
```

#### 改修後

```tsx
{/* P-11: サマリー 3行階層化 */}
<div className="space-y-1 px-1">
  {/* 1行目: 最重要指標（打席数・打率） */}
  <p className="text-sm text-sub2">
    <span className="text-main font-semibold">{summary.total}</span>
    <span className="text-sub2"> 打席　／　打率 </span>
    <span className="text-main font-bold text-base">{summary.avgStr}</span>
  </p>
  {/* 2行目: 安打内訳 */}
  <p className="text-xs text-sub2">
    安打 <span className="font-semibold text-main">{summary.hits}</span>（
    <span className="font-semibold" style={{ color: SPRAY_COLORS.hr }}>本{summary.hrs}</span>・
    <span className="font-semibold" style={{ color: SPRAY_COLORS.triple }}>三{summary.triples}</span>・
    <span className="font-semibold" style={{ color: SPRAY_COLORS.double }}>二{summary.doubles}</span>・
    <span className="font-semibold" style={{ color: SPRAY_COLORS.single }}>単{summary.singles}</span>）
  </p>
  {/* 3行目: 凡打 */}
  <p className="text-xs text-sub2/70">
    凡打 <span className="font-semibold">{summary.outs}</span>
    <span className="ml-2 text-[10px]">
      （打数 {summary.abCount}　三振・四死球を除く）
    </span>
  </p>
</div>
```

**ポイント**:
- 打率を 1 行目に移動し `text-base font-bold` で最大化
- 「凡打 17」と「打率」の間に行区切りを入れることで視覚的分離を解消
- 凡打行の末尾に打数の補足をグレー小文字で追加（必要に応じて削除可）

---

### P-12: 方向別バーグラフ改善

**変更対象**: `SprayChart.tsx`

#### 改修点一覧

| 改修項目 | 変更前 | 変更後 |
|---------|--------|--------|
| ラベル幅 | `w-6`（24px）— 「左中」「右中」が詰まる | `w-8`（32px）— 2文字収容 |
| バー高さ | `h-3.5`（14px） | `h-4`（16px）— より視認しやすく |
| 数値サイズ | `text-[10px]` | `text-xs`（12px）`font-semibold` |
| 数値幅 | `w-4`（16px）— 2桁で見切れ | `w-6`（24px）— 余裕を確保 |
| 最大値 | `Math.max(...values, 1)` | `Math.max(...values, 1) * 1.1`— 差を強調 |
| 内野区切り | なし | 外野 5 方向と内野の間に `<hr>` |

#### 改修後コード

```tsx
{/* P-12: 方向別ゲージバーグラフ */}
<div className="bg-lv2 rounded-xl p-3 space-y-2">
  <p className="text-[10px] text-sub2 font-medium">方向別打球数</p>

  {/* 外野 5 方向 */}
  {([
    { key: 'left',         label: '左'   },
    { key: 'left_center',  label: '左中' },
    { key: 'center',       label: '中'   },
    { key: 'right_center', label: '右中' },
    { key: 'right',        label: '右'   },
  ] as const).map(({ key, label }) => {
    const count = dirCounts[key] ?? 0
    const pct   = (count / maxDirCount) * 100
    const color = GAUGE_COLORS[key]
    return (
      <div key={key} className="flex items-center gap-2">
        <span className="text-[10px] text-sub2 w-8 text-right shrink-0">{label}</span>
        <div className="relative flex-1 h-4 bg-lv1 rounded-full overflow-hidden border border-s2">
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: color, opacity: 0.75 }}
          />
          {[25, 50, 75].map(tick => (
            <div key={tick} className="absolute inset-y-0 w-px bg-s2/60" style={{ left: `${tick}%` }} />
          ))}
        </div>
        <span className="text-xs font-semibold text-main w-6 shrink-0 text-right">{count}</span>
      </div>
    )
  })}

  {/* 区切り線（外野・内野グループ分離） */}
  <hr className="border-s2/50 my-1" />

  {/* 内野（性質が異なるため分離表示） */}
  {(() => {
    const count = dirCounts['infield'] ?? 0
    const pct   = (count / maxDirCount) * 100
    return (
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-sub2 w-8 text-right shrink-0">内野</span>
        <div className="relative flex-1 h-4 bg-lv1 rounded-full overflow-hidden border border-s2">
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: GAUGE_COLORS['infield'], opacity: 0.75 }}
          />
          {[25, 50, 75].map(tick => (
            <div key={tick} className="absolute inset-y-0 w-px bg-s2/60" style={{ left: `${tick}%` }} />
          ))}
        </div>
        <span className="text-xs font-semibold text-main w-6 shrink-0 text-right">{count}</span>
      </div>
    )
  })()}
</div>
```

また、`maxDirCount` の算出を動的 × 1.1 に変更する:

```ts
// P-12: 差を強調するため最大値に 1.1 倍のマージンを持たせる
const maxDirCount = Math.max(...Object.values(dirCounts), 1) * 1.1
```

---

## ファイル構成

### Step 14a（SprayChart.tsx 視認性全改修）

| ファイル | 対応 | 変更内容 |
|---------|------|---------|
| `app/(protected)/_components/SprayChart.tsx` | **MODIFY** | P-8・P-9・P-11・P-12 を一括実装 |
| `002_deploy/push-step14a.sh` | **NEW** | デプロイスクリプト |
| `002_deploy/run-step14a.bat` | **NEW** | BAT ラッパー |

**`002_deploy/push-step14a.sh`:**

```bash
#!/usr/bin/env bash
set -euo pipefail

REPO="/c/Users/daiki/Desktop/temp-baseball-fix"
APP="/c/Users/daiki/Desktop/000_Uematsu/003_事業/01_野球スコアアプリ/app"
LOG="$APP/003_archive/logs/push_step14a_log.txt"

mkdir -p "$(dirname "$LOG")"
echo "=== push-step14a.sh 開始: $(date) ===" | tee "$LOG"

cd "$REPO"
echo "Pulling latest..." | tee -a "$LOG"
git pull origin main >> "$LOG" 2>&1

echo "ファイルコピー中..." | tee -a "$LOG"
mkdir -p "app/(protected)/_components"

cp "$APP/app/(protected)/_components/SprayChart.tsx"  "app/(protected)/_components/SprayChart.tsx"
cp "$APP/app/(protected)/layout.tsx"                   "app/(protected)/layout.tsx"
cp "$APP/app/globals.css"                              "app/globals.css"
cp "$APP/tailwind.config.ts"                           "tailwind.config.ts"

echo "コピー完了" | tee -a "$LOG"

git add \
  "app/(protected)/_components/SprayChart.tsx" \
  "app/(protected)/layout.tsx" \
  "app/globals.css" \
  "tailwind.config.ts"

git -c user.email="<your-email>" -c user.name="Daiki Uematsu" \
  commit -m "feat: spray chart UI improvements - legend outside chart, brighter colors, line outline, 3-line summary, gauge enhancements (P-8~P-9,P-11~P-12)" \
  || echo "Nothing to commit" | tee -a "$LOG"

git push origin main >> "$LOG" 2>&1
echo "=== push 完了: $(date) ===" | tee -a "$LOG"
```

**`002_deploy/run-step14a.bat`:**

```bat
@echo off
"C:\Program Files\Git\bin\bash.exe" "%~dp0push-step14a.sh"
pause
```

### Step 14b（stats/page.tsx タブナビゲーション改善）

| ファイル | 対応 | 変更内容 |
|---------|------|---------|
| `app/(protected)/stats/page.tsx` | **MODIFY** | P-10: タブ自動スクロール＋グラデーションマスク |
| `002_deploy/push-step14b.sh` | **NEW** | デプロイスクリプト |
| `002_deploy/run-step14b.bat` | **NEW** | BAT ラッパー |

**`002_deploy/push-step14b.sh`:**

```bash
#!/usr/bin/env bash
set -euo pipefail

REPO="/c/Users/daiki/Desktop/temp-baseball-fix"
APP="/c/Users/daiki/Desktop/000_Uematsu/003_事業/01_野球スコアアプリ/app"
LOG="$APP/003_archive/logs/push_step14b_log.txt"

mkdir -p "$(dirname "$LOG")"
echo "=== push-step14b.sh 開始: $(date) ===" | tee "$LOG"

cd "$REPO"
git pull origin main >> "$LOG" 2>&1

cp "$APP/app/(protected)/stats/page.tsx"  "app/(protected)/stats/page.tsx"
cp "$APP/app/(protected)/layout.tsx"       "app/(protected)/layout.tsx"
cp "$APP/app/globals.css"                  "app/globals.css"
cp "$APP/tailwind.config.ts"               "tailwind.config.ts"

git add \
  "app/(protected)/stats/page.tsx" \
  "app/(protected)/layout.tsx" \
  "app/globals.css" \
  "tailwind.config.ts"

git -c user.email="<your-email>" -c user.name="Daiki Uematsu" \
  commit -m "feat: stats tab auto-scroll to active + gradient fade mask (P-10)" \
  || echo "Nothing to commit" | tee -a "$LOG"

git push origin main >> "$LOG" 2>&1
echo "=== push 完了: $(date) ===" | tee -a "$LOG"
```

**`002_deploy/run-step14b.bat`:**

```bat
@echo off
"C:\Program Files\Git\bin\bash.exe" "%~dp0push-step14b.sh"
pause
```

---

## Step まとめ

| Step | 作業 | ファイル | 内容 |
|------|------|---------|------|
| P-8 | 凡例チャート外配置 | SprayChart.tsx | absolute 削除 → フィルター下に横並び独立行 |
| P-9 | カラー再設計＋輪郭描画＋テーマ連動フィールド色 | SprayChart.tsx | SPRAY_COLORS 明るい系統色・2パスライン・useIsDark |
| P-10 | タブ自動スクロール＋グラデーションマスク | stats/page.tsx | scrollIntoView + 左右フェード |
| P-11 | サマリー 3 行階層化 | SprayChart.tsx | 打率最上段・安打内訳・凡打行に分離 |
| P-12 | 方向別バーグラフ改善 | SprayChart.tsx | ラベル幅拡張・h-4・動的max×1.1・内野区切り |

---

## Definition of Done（Step 14a）✅ 全完了（commit: be64733）

- [x] 凡例がフィールド図に重ならず、フィルターボタンの下に横並びで表示される
- [x] 左方向の打球線が凡例に隠れず視認できる
- [x] 「長=外野/短=内野」の注記が凡例内の「単打」行に小文字で表示される
- [x] 全 5 色ライン（本塁打・三塁打・二塁打・単打・凡打）がダークモードのフィールド上で識別可能
- [x] ライン後ろに暗色輪郭が描画され、芝上・内野土上いずれでも浮き立つ
- [x] テーマ切替時にフィールド芝色が連動して変化する（ダーク=深緑・ライト=通常緑）
- [x] サマリーが 3 行に分かれており「打率」が 1 行目に大きく表示される
- [x] 「凡打 17打率」のような繋がりが解消されている
- [x] 方向別バーのラベル（左中・右中）が切れずに表示される
- [x] 方向別バーの数値が 2 桁でも見切れない
- [x] 外野グループと内野グループの間に区切り線が表示される
- [x] スマホ幅（375px）で横スクロールや文字崩れがない
- [x] Vercel 本番デプロイ完了（Ready 確認）

## Definition of Done（Step 14b）✅ 全完了（commit: 893aec6）

- [x] タブ切替時にアクティブタブが画面内（中央寄り）にスムーズスクロールされる
- [x] タブコンテナの左右端にグラデーションフェードが表示される
- [x] フェードが示すスクロール可能方向に実際にスクロールできる
- [x] スワイプ操作や既存のタブ切替ロジックに影響がない
- [x] Vercel 本番デプロイ完了（Ready 確認）

---

## 実装後の記録

実装完了後は `001_docs/CLAUDE_HANDBOOK.md` の Section 10（実装ログ）に 1 行追記すること。
