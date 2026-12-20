# 改修プロンプト第五弾（防御率統一 + 四死球 + スクロールバグ + OPS推移 + ツールチップ修正 + 通算成績）

> **対象**: Next.js 14 App Router / Supabase / Tailwind  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **参照必須**: `001_docs/CLAUDE_HANDBOOK.md`（ファイルマップ・デザイントークン・デプロイ手順）  
> **デプロイ**: `002_deploy/` に `push-step5c.sh` + `run-step5c.bat` を作成。実行はユーザーが手動で行う。

---

## 優先度まとめ

| ID | 内容 | 優先度 | DB変更 | 状態 |
|---|---|---|---|---|
| E-1 | 分析タブ 防御率ラベル統一 + 7回制換算修正 | 🔴 高 | なし | ✅ 完了（commit `04a3033`） |
| H-1 | 試合サマリーの打撃成績グリッドに「四死球」追加 | 🔴 高 | なし | ✅ 完了（commit `04a3033`） |
| H-2 | 成績「試合別」タブの「四球」→「四死球」（四球+死球合算） | 🔴 高 | なし | ✅ 完了（commit `04a3033`） |
| S-2 | 成績 > シーズン累計 タブでスクロールバグ発生 | 🔴 高 | なし | ✅ 完了（commit `c36f407`） |
| S-3 | 成績 > 打球方向 > 全打球 モードでスクロールバグ発生 | 🔴 高 | なし | ✅ 完了（commit `c36f407`） |
| S-4 | 成績 > 打球方向 > 安打のみ モードでスクロールバグ発生 | 🔴 高 | なし | ✅ 完了（commit `c36f407`） |
| A-1 | 分析タブに OPS推移チャートを追加（試合別 RBI/HR の上） | 🔴 高 | なし | ✅ 完了（commit `c36f407`） |
| A-2 | 分析タブの OPS ゲージを削除 | 🔴 高 | なし | ✅ 完了（commit `c36f407`） |
| T-1 | シーズン累計タブの StatTooltip（RC27/IsoD/IsoP）PC左端見切れ修正 | 🔴 高 | なし | ✅ 完了（commit `09eec3d`） |
| C-1 | 年度セレクタに「通算」追加・通算成績表示対応 | 🔴 高 | なし | ✅ 完了（commit `09eec3d`） |
| M-2 | 打席入力の連続入力フィードバック改善（保存トースト） | 🟡 中 | なし | ✅ 完了（commit `d71fdc2`） |
| M-3 | 空状態（Empty State）の改善・初回ガイダンス | 🟡 中 | なし | ✅ 完了（commit `d71fdc2`） |
| N-1 | 守備位置別打率表示（F-1実装の活用） | 🟡 中 | なし | ✅ 完了（commit `d71fdc2`） |
| N-2 | 連続安打・連続試合出塁ストリーク表示 | 🟡 中 | なし | ✅ 完了（commit `7f7519a`・打席ゼロ試合スキップ対応） |
| L-1 | 試合一覧サマリーカードの強化（試合カードに打席成績表示） | 🟡 中 | なし | ✅ 完了（commit `d71fdc2`） |
| L-2 | 成績シェア・エクスポート機能（LINEテキストコピー） | 🟡 中 | なし | ✅ 完了（commit `d71fdc2`） |
| L-4 | オフライン打席入力対応（PWA）| 🟡 中 | なし | ✅ 完了・フェーズ1（commit `d71fdc2`） |
| M-1 | モバイルのタブ操作性改善（スワイプ対応） | 🟢 低 | なし | ✅ 完了（step5f） |
| M-4 | 打席ログのフィルタ・ソート機能 | 🟢 低 | なし | ✅ 完了（step5f） |
| L-3 | 詳細アナリティクス拡張（球場別・月別） | 🟢 低 | なし | ✅ 完了（step5f） |
| N-3 | 打席入力のカウント記録（任意） | 🟢 低 | あり（カラム追加） | ✅ 完了（step5f・要Supabase migration実行） |

---

## ✅ E-1: 分析タブ 防御率ラベル統一 + 7回制換算修正（完了）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`

---

### 背景・問題

現在、分析（analytics）タブの「ERA トレンド」グラフには2つの問題がある。

1. **ラベル不統一**: 投球タブでは「防御率」と表示しているのに、分析タブのグラフタイトルは "ERA トレンド（累積）"、ツールチップは "累積ERA" と英語表記になっている。
2. **計算式誤り**: グラフ内の ERA 累積計算が 9回制（`× 27`）で実装されており、草野球の 7回制（`× 21`）と一致していない。`lib/stats.ts` の `calcPitchingStats`（L87）はすでに `* 7` で正しく実装済みだが、グラフ用のインライン計算（`stats/page.tsx` L681）が独立して `* 27` を使っている。

草野球では 1試合 = 7回 = 21アウト。防御率 = 自責点 ÷ 投球アウト数 × 21。

---

### 修正仕様

#### 変更箇所（`app/(protected)/stats/page.tsx`）

| 箇所 | 変更前 | 変更後 |
|---|---|---|
| L681: eraData reduce 内の計算式 | `(totalER * 27) / totalIP` | `(totalER * 21) / totalIP` |
| L792: グラフタイトル | `ERA トレンド（累積）` | `防御率トレンド（累積）` |
| L801: Tooltip formatter | `'累積ERA'` | `'累積防御率'` |

#### 変更箇所の詳細

```tsx
// eraData 計算（変更前）
const era = totalIP > 0 ? parseFloat(((totalER * 27) / totalIP).toFixed(2)) : 0

// 変更後（* 21 に修正）
const era = totalIP > 0 ? parseFloat(((totalER * 21) / totalIP).toFixed(2)) : 0
```

```tsx
// グラフタイトル（変更前）
<h2 ...>ERA トレンド（累積）</h2>
// 変更後
<h2 ...>防御率トレンド（累積）</h2>
```

```tsx
// Tooltip（変更前）
<Tooltip formatter={(v: number) => [fmtERA(v), '累積ERA']} />
// 変更後
<Tooltip formatter={(v: number) => [fmtERA(v), '累積防御率']} />
```

---

### 補足

- `K/9` ラベル（L550）は変更しない（野球指標として K/9 表記が一般的なため）
- FIP の定数（3.10）は 9回制標準値だが参考値として据え置く

---

## ✅ H-1: 試合サマリーの打撃成績グリッドに「四死球」追加（完了）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/games/[id]/page.tsx`

---

### 背景・問題

試合サマリーページ（`games/[id]/page.tsx`）の「打撃成績」グリッドには現在 7列（打率・打数・安打・HR・打点・盗塁・三振）が表示されているが、四球（`batting.walks`）と死球（`batting.hbp`）が含まれていない。

四死球（四球 + 死球の合計）は出塁率に直接影響する重要指標であり、選球眼・粘り強さを示す数字として草野球でも重視される。四球と死球を別々に表示するより、合算した「四死球」として1列に収める方が視認性が高い。

---

### 修正仕様

`grid-cols-7` → `grid-cols-8` に変更し、「三振」の右隣に「四死球」列を追加する。

#### 変更箇所（`app/(protected)/games/[id]/page.tsx` L147付近）

```tsx
// 変更前: grid-cols-7（7列）
<div className="grid grid-cols-7 gap-1 text-center text-xs bg-lv2 rounded-lg p-3 mb-3">
  {/* 打率・打数・安打・HR・打点・盗塁・三振 */}
  ...
  <div>
    <div className="font-semibold text-main text-sm">{batting.strikeouts}</div>
    <div className="text-sub2 mt-0.5">三振</div>
  </div>
  {/* ← ここで終わり */}
</div>

// 変更後: grid-cols-8（8列）、四死球を末尾に追加
<div className="grid grid-cols-8 gap-1 text-center text-xs bg-lv2 rounded-lg p-3 mb-3">
  {/* 打率・打数・安打・HR・打点・盗塁・三振（変更なし） */}
  ...
  <div>
    <div className="font-semibold text-main text-sm">{batting.strikeouts}</div>
    <div className="text-sub2 mt-0.5">三振</div>
  </div>
  {/* 追加: 四死球 */}
  <div>
    <div className="font-semibold text-main text-sm">{batting.walks + batting.hbp}</div>
    <div className="text-sub2 mt-0.5">四死球</div>
  </div>
</div>
```

#### 確認事項

- `batting` は `calcBattingStats(atBats)` の戻り値（`BattingStats` 型）
- `BattingStats.walks`（四球数）と `BattingStats.hbp`（死球数）はどちらも `lib/supabase/types.ts` に定義済み → **DB変更不要**
- 既存の「シーズン累計」タブでは `四球` と `死球` が別行で表示されている（L335-336）が、そちらは変更しない。試合サマリーは画面幅の都合上、合算表示が適切

---

## ✅ H-2: 成績「試合別」タブの「四球」→「四死球」（四球+死球合算）（完了）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`

---

### 背景・問題

成績ページの「試合別」タブにある試合一覧テーブルの末尾列が「四球」（`gs.walks` のみ）になっているが、H-1 と同様に死球（`gs.hbp`）が含まれていない。

試合サマリー（H-1）と表示の一貫性を持たせるため、「四球」→「四死球」に変更し、四球＋死球の合算値を表示する。

---

### 修正仕様

#### 変更箇所（`app/(protected)/stats/page.tsx` L438〜460付近）

```tsx
// 変更前: テーブルヘッダー
<th className="px-3 py-3 font-medium">四球</th>

// 変更後
<th className="px-3 py-3 font-medium">四死球</th>
```

```tsx
// 変更前: テーブルデータ
<td className="px-3 py-3 text-center text-main">{gs.walks}</td>

// 変更後
<td className="px-3 py-3 text-center text-main">{gs.walks + gs.hbp}</td>
```

#### 確認事項

- `gs` は `calcBattingStats(game.at_bats)` の戻り値（`BattingStats` 型）
- `gs.hbp` は `BattingStats` に定義済み（`lib/supabase/types.ts` L122）→ **DB変更不要**
- E-1 と同一ファイル（`stats/page.tsx`）のため、E-1 と H-2 は **同一ステップでまとめて実装・デプロイ可能**

---

## ✅ S-2 / S-3 / S-4: 成績ページ スクロールバグ修正（完了）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`
- `app/(protected)/_components/DirectionChart.tsx`

---

### 発生箇所と再現手順

| ID | 発生タブ | 発生トリガー |
|---|---|---|
| S-2 | 成績 > シーズン累計 | タブを開いてスクロール中、またはシーズン累計タブへの切り替え時 |
| S-3 | 成績 > 打球方向 > **全打球** | 打球方向タブ内で「全打球」ボタンを押したとき |
| S-4 | 成績 > 打球方向 > **安打のみ** | 打球方向タブ内で「安打のみ」ボタンを押したとき |

いずれも**ページが最上部にスクロールされる**バグ。

---

### 調査起点

`CLAUDE_HANDBOOK.md` Section 9-6 に既知のスクロールリセット・アンチパターンが記載されている。  
`PageWrapper.tsx` の useEffect deps は `[pathname]` のみで修正済み（再確認推奨）。

#### S-2（シーズン累計）の疑い箇所

`stats/page.tsx` の `handleTabChange` 関数（L200-208）:

```tsx
const handleTabChange = (newTab: Tab) => {
  setTabVisible(false)       // ← opacity: 0 のアニメーション起動
  setTab(newTab)
  requestAnimationFrame(() => {
    requestAnimationFrame(() => setTabVisible(true))
  })
}
```

`setTabVisible(false)` で `opacity: 0` + `min-h-[520px]` になる瞬間、ブラウザがレイアウト変化に反応してスクロール位置をリセットする可能性がある。  
**調査手順**:
1. `handleTabChange` 内の `setTabVisible` を一時的に無効化して再現するか確認
2. `tabVisible` アニメーションの div に `scroll-behavior: auto` か `overflow-anchor: none` を追加して抑制できるか試す

#### S-3 / S-4（打球方向）の疑い箇所

`DirectionChart.tsx` 内の `setMode` ボタン（L136-148）:

```tsx
<button onClick={() => setMode(value)}>
```

mode が変化すると `ofTotal === 0` の条件で SVG が消えてコンテンツ高さが大きく変わる。ページ高さが縮むとブラウザがスクロール位置を自動調整する場合がある。  
**調査手順**:
1. 外野・内野の両コンテナに `min-h-[200px]` 等を追加してコンテンツ高さ変化を抑制できるか確認
2. `DirectionChart` を `React.memo()` でラップし、`stats/page.tsx` の不要な再レンダリングを防止する

---

### 修正仕様（実装時に確定させること）

以下のいずれかを試して効果のある方を採用する。

**案 A（高さ保護）**: DirectionChart 内の外野・内野カードに `min-h` を付ける
```tsx
// 外野カード（L153）
<div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-5 min-h-[180px]">

// 内野カード（L215）
<div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-5 min-h-[260px]">
```

**案 B（スクロールアンカー無効化）**: タブコンテンツ div に CSS を追加
```tsx
// stats/page.tsx L265 の div
<div
  className="space-y-4 min-h-[520px]"
  style={{
    opacity: tabVisible ? 1 : 0,
    transition: tabVisible ? 'opacity 0.14s ease-out' : 'none',
    overflowAnchor: 'none',   // ← 追加
  }}
>
```

**案 C（React.memo）**: `DirectionChart` のエクスポートを memo でラップ
```tsx
// DirectionChart.tsx 末尾
export default React.memo(DirectionChart)
```

---

### 注意事項

- `CLAUDE_HANDBOOK.md` Section 9-6 の「再発確認 grep」を必ず実行してから実装に進む
- S-2/S-3/S-4 は同一 step でまとめて修正・デプロイする
- デプロイ必須3点セット（`layout.tsx` / `globals.css` / `tailwind.config.ts`）をスクリプトに含めること

---

## ✅ A-1: 分析タブに OPS 推移チャートを追加（試合別 RBI/HR の上）（完了）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`

---

### 背景・問題

分析タブに「試合別 RBI/HR」のバーチャートはあるが、OPS の時系列推移グラフがない（OPS ゲージ は現在値のみ表示）。OPS は打率・長打・選球眼を合わせた総合指標であり、時系列で見ることで調子の波や成長を把握できる。A-2（OPS ゲージ削除）とセットで実装する。

---

### 修正仕様

#### 追加する計算データ（`stats/page.tsx` 分析タブ内、`sortedGames` の直後）

```tsx
// 6. OPS 推移データ（試合別 + 累積）
const opsData = sortedGames.reduce((acc, game) => {
  const prev = acc[acc.length - 1]
  // 累積で全打席を再集計
  const allPrevGames = sortedGames.slice(0, sortedGames.indexOf(game) + 1)
  const cumStats = calcBattingStats(allPrevGames.flatMap(g => g.at_bats))
  const gameStats = calcBattingStats(game.at_bats)
  return [...acc, {
    date: formatDate(game.game_date),
    cumOps: cumStats.ops ?? 0,
    gameOps: gameStats.ops ?? 0,
  }]
}, [] as { date: string; cumOps: number; gameOps: number }[])
```

#### 追加する JSX ブロック（`/* 2. 試合別 RBI / HR */` の直前に挿入）

```tsx
{/* 新: OPS 推移 */}
{sortedGames.length >= 2 && (
  <div className={`${card} p-5`}>
    <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide mb-3">OPS 推移</h2>
    <ResponsiveContainer width="100%" height={160}>
      <LineChart data={opsData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border_lv2)" />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }} />
        <YAxis
          domain={[0, 1.4]}
          tick={{ fontSize: 11, fill: 'var(--sub_text_lv2)' }}
          tickFormatter={(v: number) => v.toFixed(1)}
        />
        <Tooltip formatter={(v: number, name: string) => [
          fmtDec(v, 3).replace(/^0/, ''),
          name === 'cumOps' ? '累積OPS' : '単試合OPS'
        ]} />
        {/* .800 ライン */}
        <Line type="monotone" dataKey="cumOps" stroke="var(--theme)" strokeWidth={2}
          dot={{ r: 3, fill: 'var(--theme)' }} name="cumOps" />
        <Line type="monotone" dataKey="gameOps" stroke="var(--sub_text_lv1)" strokeWidth={1}
          dot={false} strokeDasharray="4 2" name="gameOps" />
      </LineChart>
    </ResponsiveContainer>
    <p className="text-xs text-sub2 text-right mt-1">実線: 累積 OPS　破線: 単試合 OPS</p>
  </div>
)}
```

#### 位置

分析タブの表示順を以下に変更:
```
1. 安打種別（ドーナツ）← 変更なし
新. OPS 推移（LineChart）← 新規追加（← ここ）
2. 試合別 RBI/HR（BarChart）← 変更なし（OPS ゲージのあった場所へ繰り上がり）
3. 勝敗別打率（← 旧 3. と同じ）
4. （OPS ゲージ ← A-2 で削除）
5. 防御率トレンド（← 旧 5. と同じ）
...
```

---

## ✅ A-2: 分析タブの OPS ゲージを削除（完了）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`

---

### 背景・問題

OPS ゲージ（横棒グラフ）は現在値のスナップショットのみを表示しており、A-1 の OPS 推移チャートと情報が重複する。推移チャートの方が情報量が多く、ゲージは不要。

---

### 修正仕様

#### 削除する計算コード（L660〜669付近）

```tsx
// 4. OPS ゲージ  ← このブロックを削除
const ops = stats.ops ?? 0
const maxOps = 1.2
const opsPct = Math.min((ops / maxOps) * 100, 100)
const markerPct = Math.min((0.8 / maxOps) * 100, 100)
const opsZone =
  ops >= 0.9 ? 'bg-pos' :
  ops >= 0.8 ? 'bg-pos/50' :
  ops >= 0.7 ? 'bg-theme/30' :
  ops >= 0.6 ? 'bg-neu' : 'bg-neg'
```

#### 削除する JSX ブロック（L765〜787付近）

```tsx
{/* 4. OPS ゲージ */}
<div className={`${card} p-5`}>
  <h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide mb-3">OPS ゲージ</h2>
  ...（このブロック全体を削除）...
</div>
```

#### 注意事項

- `ops` 変数（= `stats.ops ?? 0`）は他の箇所（シーズン累計タブ）でも使われているため、削除するのは **分析タブ用のローカル計算コードのみ**
- `stats.ops` は `calcBattingStats` の戻り値に含まれるので型定義への影響なし
- A-1 と A-2 は同一ステップ（step5b）でまとめて実装する

---

### step5b デプロイ計画（S-2/S-3/S-4 + A-1 + A-2 まとめて）

コピー対象ファイル:
- `app/(protected)/stats/page.tsx`（A-1 + A-2 + S-2）
- `app/(protected)/_components/DirectionChart.tsx`（S-3 + S-4）
- `app/(protected)/layout.tsx`（必須3点セット）
- `app/globals.css`（必須3点セット）
- `tailwind.config.ts`（必須3点セット）

コミットメッセージ: `fix: スクロールバグ修正(S-2,S-3,S-4) + OPS推移チャート追加(A-1) + OPSゲージ削除(A-2)`

---

## ✅ T-1: シーズン累計タブ StatTooltip の PC 左端見切れ修正（完了）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`

---

### 背景・問題

シーズン累計タブの「RC27」「IsoD」「IsoP」ラベルの ⓘ ボタンをホバーすると解説ツールチップが表示されるが、PC 表示でこれらのラベルが画面左側に配置されているとき、ツールチップが **左方向にはみ出て見切れる**。

現在の実装（`StatTooltip` 関数コンポーネント、`stats/page.tsx` L59〜）:

```tsx
// デスクトップ: ホバーツールチップ（中央寄せ・見切れ防止）
<span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 ... w-64">
```

`left-1/2 -translate-x-1/2` で ⓘ ボタンを中心にツールチップが表示されるが、ボタンが画面左端に近い場合（IsoD は StatRow 左列、RC27 は右列だが幅によって変わる）、ツールチップ左半分が viewport 外に出る。

---

### 修正仕様

`StatTooltip` の デスクトップ用ツールチップを **`fixed` 位置 + JS で座標計算** に変更し、viewport を超えないようにクランプする。

#### 変更後コード（`stats/page.tsx` L59〜 の `StatTooltip` 関数を丸ごと置き換え）

```tsx
function StatTooltip({ label }: { label: string }) {
  const [show, setShow] = useState(false)
  const [isTouch, setIsTouch] = useState(false)
  const [tipPos, setTipPos] = useState<{ top: number; left: number } | null>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const tip = STAT_TOOLTIPS[label]

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    setIsTouch(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsTouch(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const handleMouseEnter = () => {
    if (!btnRef.current) return
    const rect = btnRef.current.getBoundingClientRect()
    const TIP_W = 256   // w-64
    const GAP = 8
    const rawLeft = rect.left + rect.width / 2 - TIP_W / 2
    const left = Math.max(GAP, Math.min(rawLeft, window.innerWidth - TIP_W - GAP))
    const top = rect.top - GAP  // -translateY(100%) で上に出る
    setTipPos({ top, left })
    setShow(true)
  }

  if (!tip) return <>{label}</>

  return (
    <span className="relative inline-flex items-center gap-1">
      {label}
      <button
        ref={btnRef}
        type="button"
        onMouseEnter={isTouch ? undefined : handleMouseEnter}
        onMouseLeave={isTouch ? undefined : () => setShow(false)}
        onClick={isTouch ? () => setShow(v => !v) : undefined}
        className="text-sub2 hover:text-theme transition-colors text-xs leading-none"
        aria-label={`${label}の説明`}
      >
        ⓘ
      </button>
      {/* デスクトップ: fixed位置ツールチップ（viewport クランプ済み） */}
      {!isTouch && show && tipPos && (
        <span
          className="fixed z-50 bg-lv1 border border-s2 text-sub1 text-xs rounded-lg shadow-lg p-2.5 w-64 pointer-events-none block font-normal"
          style={{ top: tipPos.top, left: tipPos.left, transform: 'translateY(calc(-100% - 8px))' }}
        >
          {tip}
        </span>
      )}
      {/* スマホ: 画面下部モーダルシート（変更なし） */}
      {isTouch && show && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/30"
            onClick={() => setShow(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 bg-lv1 border-t border-s2 rounded-t-2xl p-6 shadow-2xl">
            <div className="text-sm font-bold text-accent mb-2">{label}</div>
            <p className="text-sm text-sub1 leading-relaxed">{tip}</p>
          </div>
        </>
      )}
    </span>
  )
}
```

#### import 追加確認

`useRef` は既に `import { useEffect, useState, useRef } from 'react'` でインポート済みのため追加不要。

---

### 注意事項

- `absolute` → `fixed` に変更するため、ツールチップが親要素の `overflow: hidden` に影響されなくなる（✅ この変更は意図的）
- スマホ側（`isTouch === true`）の実装は変更しない
- `STAT_TOOLTIPS` の `'OPS'` エントリは分析タブの別箇所で使われている可能性があるため削除しない

---

## ✅ C-1: 年度セレクタに「通算」追加・通算成績表示対応（完了）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`

---

### 背景・問題

成績ページ右上の年度セレクタは現在年から過去 5 年分のみ選択できる。複数シーズンにまたがって通算成績（全試合を合算した打率・安打数など）を確認したいというニーズがある。

---

### 修正仕様

#### 1. state 型変更（L146付近）

```tsx
// 変更前
const [season, setSeason] = useState(currentYear)

// 変更後
const [season, setSeason] = useState<number | 'all'>(currentYear)
```

#### 2. キャッシュ型変更（L154付近）

```tsx
// 変更前
const cacheRef = useRef<Map<number, { games: GameWithAtBats[]; pitchingStats: PitchingStat[] }>>(new Map())

// 変更後
const cacheRef = useRef<Map<number | 'all', { games: GameWithAtBats[]; pitchingStats: PitchingStat[] }>>(new Map())
```

#### 3. データ取得 useEffect 変更（L167〜198付近）

```tsx
useEffect(() => {
  const fetchData = async () => {
    const cached = cacheRef.current.get(season)
    if (cached) {
      setGames(cached.games)
      setPitchingStats(cached.pitchingStats)
      setLoading(false)
      return
    }

    setLoading(true)

    // 通算の場合は season フィルタなし
    const [{ data }, { data: ps }] = season === 'all'
      ? await Promise.all([
          supabase.from('games').select('*, at_bats(*)').order('game_date', { ascending: false }),
          supabase.from('pitching_stats').select('*'),
        ])
      : await Promise.all([
          supabase.from('games').select('*, at_bats(*)').eq('season', season).order('game_date', { ascending: false }),
          supabase.from('pitching_stats').select('*, games!inner(season)').eq('games.season', season),
        ])

    const gamesData = (data ?? []) as GameWithAtBats[]
    const psData = (ps ?? []) as PitchingStat[]
    setGames(gamesData)
    setPitchingStats(psData)
    cacheRef.current.set(season, { games: gamesData, pitchingStats: psData })
    setLoading(false)
  }
  fetchData()
}, [supabase, season])
```

#### 4. セレクタ変更（L223〜232付近）

```tsx
// 変更前
<select
  value={season}
  onChange={(e) => setSeason(parseInt(e.target.value))}
  ...
>
  {years.map((y) => (
    <option key={y} value={y}>{y}年</option>
  ))}
</select>

// 変更後
<select
  value={season}
  onChange={(e) => setSeason(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
  ...
>
  <option value="all">通算</option>
  {years.map((y) => (
    <option key={y} value={y}>{y}年</option>
  ))}
</select>
```

#### 5. sessionStorage 復元 useEffect の対応（L156〜163付近）

```tsx
useEffect(() => {
  const saved = sessionStorage.getItem('baseball_stats_tab')
  const validTabs: Tab[] = ['season', 'per-game', 'log', 'pitching', 'direction', 'analytics']
  if (saved && validTabs.includes(saved as Tab)) {
    setTab(saved as Tab)
  }
  // 通算選択も復元する
  const savedSeason = sessionStorage.getItem('baseball_stats_season')
  if (savedSeason === 'all') {
    setSeason('all')
  } else if (savedSeason) {
    const parsed = parseInt(savedSeason)
    if (!isNaN(parsed)) setSeason(parsed)
  }
}, [])
```

`handleTabChange` の横にシーズン変更時のセッション保存も追加:

```tsx
// setSeason のラッパーを作成
const handleSeasonChange = (val: number | 'all') => {
  setSeason(val)
  sessionStorage.setItem('baseball_stats_season', String(val))
}
```

セレクタの `onChange` は `handleSeasonChange` を呼ぶ:

```tsx
onChange={(e) => handleSeasonChange(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
```

---

### 表示上の注意事項

- 通算選択時、成績グラフ（打率トレンド・防御率トレンド・OPS推移等）は**全試合を時系列順に並べて**表示される（年またぎのデータになる）
- 「勝率」「試合数」等の集計はすべて全シーズン合算になる → 特別な対応不要（`calcBattingStats` / `calcPitchingStats` がそのまま使える）
- 試合別タブの年表示は `game_date` の日付をそのまま表示するため自然に年が出る（変更不要）
- 通算選択時の「分析タブ」の OPS 推移・防御率トレンドは全試合で計算されるため試合数が多いと視認性が下がる可能性があるが、機能としては動作する

---

### step5c デプロイ計画（T-1 + C-1 まとめて）

コピー対象ファイル:
- `app/(protected)/stats/page.tsx`（T-1 + C-1）
- `app/(protected)/layout.tsx`（必須3点セット）
- `app/globals.css`（必須3点セット）
- `tailwind.config.ts`（必須3点セット）

コミットメッセージ: `fix: StatTooltip PC見切れ修正(T-1) + 通算成績表示対応(C-1)`

---

## 🟡 M-2: 打席入力の連続入力フィードバック改善（保存トースト）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/games/[id]/at-bats/page.tsx`
- `app/globals.css`

---

### 背景・問題

試合中、打席を連続して記録するとき、フォームがリセットされるだけで「保存できた」という視覚フィードバックがない。グラウンドの電波環境が弱い場合、保存されたかどうかを確認するコストが発生している。

---

### 改善仕様

登録成功後、**0.8秒間だけ「✓ 保存しました」トーストを表示**する。

```tsx
const [savedFlash, setSavedFlash] = useState(false)

// handleSubmit 内、resetFormKeepOrder() の直後に追加:
setSavedFlash(true)
setTimeout(() => setSavedFlash(false), 800)
```

```tsx
{savedFlash && (
  <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-pos text-pos-t text-sm font-semibold px-4 py-2 rounded-full shadow-lg animate-fade-in-out z-50">
    ✓ 保存しました
  </div>
)}
```

`globals.css` に追加:

```css
@keyframes fade-in-out {
  0%   { opacity: 0; transform: translateX(-50%) translateY(8px); }
  20%  { opacity: 1; transform: translateX(-50%) translateY(0); }
  80%  { opacity: 1; }
  100% { opacity: 0; }
}
.animate-fade-in-out {
  animation: fade-in-out 0.8s ease forwards;
}
```

---

## 🟡 M-3: 空状態（Empty State）の改善・初回ガイダンス

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/dashboard/page.tsx`
- `app/(protected)/games/page.tsx`（または試合一覧コンポーネント）

---

### 背景・問題

試合がゼロの状態でダッシュボードを開くと、カードが空白のまま表示される。初めてアプリを使うユーザーが何をすればいいかわからない状態になっている。

---

### 改善仕様

試合数が 0 のとき、ダッシュボードのメインエリアに以下を表示する:

```tsx
{games.length === 0 && (
  <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
    <div className="text-5xl">⚾</div>
    <p className="text-main font-semibold text-lg">まだ試合がありません</p>
    <p className="text-sub2 text-sm">「試合を追加」から最初の試合を登録しましょう</p>
    <a href="/games/new" className="mt-2 px-5 py-2.5 rounded-lg bg-theme text-accent text-sm font-semibold border border-s2">
      試合を追加する →
    </a>
  </div>
)}
```

---

## 🟡 N-1: 守備位置別打率表示（F-1実装の活用）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`（分析タブまたは新サブタブ）

---

### 背景・問題

step4c で守備ポジション入力（F-1）を実装したが、成績ページにポジション別の統計表示がない。せっかく記録したポジション情報が成績分析に活かされていない。

「外野（レフト・センター・ライト）で出場した試合の打率は高い」「DH起用時の方が打率が良い」といった気づきを得られることで、記録行動自体の動機づけになる。

---

### 改善仕様

分析タブに「守備位置別成績」カードを追加する。

```tsx
// fielding_position ごとにグループ化して打席を集計
const positionStats = FIELDING_POSITIONS.map(({ value, label }) => {
  const posAtBats = allAtBats.filter(ab => ab.fielding_position === value)
  if (posAtBats.length === 0) return null
  const s = calcBattingStats(posAtBats)
  return { label, ab: s.ab, hits: s.hits, avg: s.avg, hrs: s.hrs }
}).filter(Boolean)
```

記録のあったポジションのみ表示（記録なしは非表示）。
表示形式: 横並びカード or テーブル（打率・打数・安打・HR）。

---

## 🟡 N-2: 連続安打・連続試合出塁ストリーク表示

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/dashboard/page.tsx`

---

### 背景・問題

バッジシステム（B-3）は累計での達成を表彰するが、「今まさに続いている記録」への視覚化がない。「現在 3試合連続安打中」という表示はモチベーション維持に強く作用し、記録を続ける動機づけになる。

---

### 改善仕様

ダッシュボードの成績カード内に連続記録バナーを追加する。

```
🔥 現在 3試合連続安打中
```

#### ストリーク算出ロジック

```ts
// 試合を降順（最新→古い）に並べ、各試合に安打があるか判定
const sortedGames = [...games].sort((a, b) => b.game_date.localeCompare(a.game_date))
let hitStreak = 0
for (const game of sortedGames) {
  const hasHit = game.at_bats.some(ab =>
    ['hit', 'double', 'triple', 'hr'].includes(ab.result_type)
  )
  if (hasHit) hitStreak++
  else break
}
```

表示条件:
- `hitStreak >= 2` のとき「🔥 {hitStreak}試合連続安打中」を表示
- `hitStreak === 1` は表示しない（現在の試合のみでは「連続」と言えないため）

---

## 🟡 L-1: 試合一覧サマリーカードの強化

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/games/page.tsx`（または試合一覧コンポーネント）

---

### 背景・問題

試合一覧カードには日付・対戦相手・勝敗のみ表示されている。その試合での自分の成績（打率・安打数等）が一覧で見えると、「あの試合は活躍した」「先週は当たっていた」といった振り返りが一覧画面でできるようになる。見返して気持ちいい体験は記録継続の動機づけになる。

---

### 改善仕様

試合カードに以下の打席サマリーを追加表示する:

```
3打数2安打  HR:1  打点:2
```

- 試合一覧取得時に `at_bats` を JOIN して打席数・安打数・本塁打数・打点を集計
- 打数が 0 の場合は「打席記録なし」と表示
- 表示箇所: 対戦相手・スコアの下に1行追加

---

## 🟡 L-2: 成績シェア機能（LINEテキストコピー）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`（シーズン成績タブ）

---

### 背景・問題

現在は成績を仲間にシェアする手段がなく、スクリーンショットに頼る必要がある。草野球では試合後に LINE グループで成績を共有する文化があり、簡単にコピーできる機能は野球の楽しさ・チームの一体感に直結する。

---

### 改善仕様

シーズン成績タブに「成績をコピー」ボタンを追加する。

コピーテキスト例:
```
⚾ 2025 シーズン成績
打率: .312  安打: 30  本塁打: 5  打点: 23  OPS: .856
```

```tsx
const handleShareText = () => {
  const text = `⚾ ${selectedSeason} シーズン成績\n打率: ${fmtAvg(batting.avg)}  安打: ${batting.hits}  本塁打: ${batting.hrs}  打点: ${batting.rbi}  OPS: ${fmtDec(batting.ops, 3)}`
  navigator.clipboard.writeText(text)
  // M-2 と同様のトーストで「コピーしました」を表示
}
```

---

## 🟡 L-4: オフライン打席入力対応（PWA）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `public/manifest.json`（新規作成）
- `app/layout.tsx`

---

### 背景・問題

公営グラウンドや公園での試合中、Wi-Fiなし・電波弱い環境での打席入力は草野球の実態そのもの。Supabase への直接リクエストが失敗すると入力が失われる。

---

### 改善仕様（フェーズ分割）

**フェーズ1（先行実装）**: manifest.json 追加 + ホーム画面に追加対応（PWA化）のみ

```json
// public/manifest.json
{
  "name": "草野球記録アプリ",
  "short_name": "野球記録",
  "start_url": "/dashboard",
  "display": "standalone",
  "background_color": "#000000",
  "theme_color": "#000000",
  "icons": [...]
}
```

**フェーズ2（後続）**: Service Worker + IndexedDB を使った offline-first 打席入力
- オフライン時 → IndexedDB にキューイング、トースト「オフライン記録中（後で同期）」を表示
- オンライン復帰時 → キューを一括 POST して IndexedDB をクリア

---

## 🟢 M-1: モバイルのタブ操作性改善（スワイプ対応）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`

---

### 背景・問題

スマートフォンでの操作時、左右スワイプでタブ遷移できないため、タブが多い成績ページで目的タブまでスクロール→タップの2ステップが必要。

---

### 改善仕様

`onTouchStart` / `onTouchEnd` でスワイプ検出し、50px 以上のスワイプでタブを進退させる。

```tsx
const touchStartX = useRef<number | null>(null)

const handleTouchStart = (e: React.TouchEvent) => {
  touchStartX.current = e.touches[0].clientX
}

const handleTouchEnd = (e: React.TouchEvent) => {
  if (touchStartX.current === null) return
  const delta = e.changedTouches[0].clientX - touchStartX.current
  const TABS: Tab[] = ['season', 'per-game', 'log', 'pitching', 'direction', 'analytics']
  const currentIndex = TABS.indexOf(tab)
  if (delta < -50 && currentIndex < TABS.length - 1) setTab(TABS[currentIndex + 1])
  if (delta > 50 && currentIndex > 0) setTab(TABS[currentIndex - 1])
  touchStartX.current = null
}
```

注意: ページスクロールとの競合リスクがあるため、横方向スワイプに限定すること（縦方向はスルー）。

---

## 🟢 M-4: 打席ログのフィルタ・ソート機能

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`（ログタブ）

---

### 背景・問題

「ログ」タブは打席履歴の全一覧だが、フィルタなしで全打席が時系列に並ぶだけ。安打のみ・特定結果のみを確認したいニーズに応えていない。ただしシーズン成績タブで打率等の主要統計は確認できるため、優先度は低い。

---

### 改善仕様

ログタブの上部に結果タイプフィルタを追加する。

```tsx
const [logFilter, setLogFilter] = useState<ResultType | 'all'>('all')

const LOG_FILTERS: { value: ResultType | 'all'; label: string }[] = [
  { value: 'all',      label: '全部' },
  { value: 'hit',      label: '安打' },
  { value: 'double',   label: '二塁打' },
  { value: 'home_run', label: '本塁打' },
  { value: 'strikeout',label: '三振' },
  { value: 'walk',     label: '四球' },
]

const filteredLog = allAtBats.filter(ab =>
  logFilter === 'all' || ab.result_type === logFilter
)
```

---

## 🟢 L-3: 詳細アナリティクス拡張（球場別・月別）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/stats/page.tsx`（分析タブ）

---

### 備考

月2〜4試合程度の草野球ではサンプル数が少なく、月別や球場別の統計が意味を持つのはデータが十分溜まった後になる。実装優先度は低く、シーズン後半以降に検討する。

#### 月別打率

```ts
games を game_date の月でグループ化 → 月ごとに calcBattingStats → BarChart 表示
```

#### 球場別成績

```ts
games を stadium でグループ化 → 球場ごとに打率・本塁打集計 → 上位5球場をテーブル表示
```

---

## 🟢 N-3: 打席入力のカウント記録（任意）

━━━━━━━━━━━━━━━━  
対象ファイル:
- `app/(protected)/games/[id]/at-bats/page.tsx`
- `lib/supabase/types.ts`
- `supabase/migrations/007_add_count.sql`（新規）

---

### 背景・問題

何ボール何ストライクで打ったか（または打席が終わったか）を記録できると、「追い込まれた場面での三振が多い」「初球打ちの安打率が高い」といった自己分析が可能になる。守備ポジション入力（F-1）と同様に任意フィールドとして追加する。

---

### 改善仕様

- DBカラム: `at_bats` に `count_balls int2` / `count_strikes int2` を追加（nullable）
- UIは打席入力フォームに任意入力として追加（ポジション選択の後段）
- 成績ページへの反映は別タスクで検討

---

## デプロイ計画

### step5a: E-1 + H-1 + H-2（防御率修正 + 四死球追加）

コピー対象ファイル:
- `app/(protected)/stats/page.tsx`（E-1 + H-2）
- `app/(protected)/games/[id]/page.tsx`（H-1）
- `app/(protected)/layout.tsx`（必須3点セット）
- `app/globals.css`（必須3点セット）
- `tailwind.config.ts`（必須3点セット）

コミットメッセージ: `fix: 防御率7回制換算・ラベル統一(E-1) + 四死球表示追加(H-1,H-2)`

---
