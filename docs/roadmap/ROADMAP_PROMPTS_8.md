# 改修プロンプト第八弾 — 野球人 UI/UX 向上（投手成績の解説・指標拡張・サマリ強化）

> **対象**: Next.js 14 App Router / Tailwind CSS / CSS カスタムプロパティ（デザイントークン）
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`
> **参照必須**: `001_docs/CLAUDE_HANDBOOK.md`（ファイルマップ・デザイントークン・デプロイ手順）
> **デプロイ**: `002_deploy/` に `push-step8*.sh` + `run-step8*.bat` を作成し、PC 自動操作で実行まで完結させる。

---

## 概要

第八弾では「**野球をやっている人の "見るとうれしい" を増やす**」観点で、現状ヒアリングで上がった
投手成績まわりの不足・表記ゆれ・操作性の差分を中心に解消する。あわせて、本ロードマップ
作成時にプロジェクト全体を眺めて気付いた中・低優先度の改善案を併載する。

1. **🔴 高優先度（H8-1〜5）**: ユーザーから直接フィードバックがあった必須改修。**✅ すべて完了済み**。
2. **🔴 高優先度（H8-6〜10）**: 追加フィードバックによる必須改修。**✅ すべて完了済み**。
3. **🔴 高優先度（H8-11〜15）**: 追加フィードバックによる必須改修。**✅ すべて完了済み**。
4. **🔴 高優先度（H8-16〜17）**: 追加フィードバックによる必須改修。**✅ すべて完了済み**。
4. **🟡 中優先度（M8-1〜6）**: 上記と地続きで野球人の閲覧体験を底上げする中規模改修。**✅ すべて完了済み**。
5. **🟢 低優先度（L8-1〜6）**: 楽しさ・モチベーション向上に効くプラスαの提案群。

---

## タスク一覧

| ID | 内容 | 優先度 | ステータス | ファイル |
|---|---|---|---|---|
| H8-1 | 試合サマリの打席リストにポジション（守備位置）を表示 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/page.tsx` |
| H8-2 | 投手成績「FIP」に ⓘ ツールチップで解説を表示（OPS と同方式） | 🔴 高 | ✅ 完了 | `app/(protected)/stats/page.tsx` |
| H8-3 | 投手成績に「被打率（BAA）」「K/BB」「WHIP」を追加（各々 ⓘ 解説付き） | 🔴 高 | ✅ 完了 | `app/(protected)/stats/page.tsx` / `lib/stats.ts` / `lib/supabase/types.ts` |
| H8-4 | 「シーズン投手成績」→「投手成績」にタイトルリネーム（通算切替対応のため） | 🔴 高 | ✅ 完了 | `app/(protected)/stats/page.tsx` / `app/(protected)/dashboard/page.tsx` |
| H8-5 | 投手成績タブに CSV ダウンロード／コピー ボタン追加（打撃成績と統一） | 🔴 高 | ✅ 完了 | `app/(protected)/stats/page.tsx` |
| H8-6 | 試合サマリのアクションボタン「投手成績」ラベルを「投球入力」に変更 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/page.tsx` |
| H8-7 | 試合サマリページ上部に前後ゲームナビゲーション追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/page.tsx` |
| H8-8 | 打席入力ページ上部に前後ゲームナビゲーション追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/at-bats/page.tsx` |
| H8-9 | 投球入力ページ上部に前後ゲームナビゲーション追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/pitching/page.tsx` |
| H8-10 | 試合編集ページ上部に前後ゲームナビゲーション追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/edit/page.tsx` |
| H8-11 | 試合一覧「投手成績入力済」バッジの表記を「投球入力済」に修正 | 🔴 高 | ✅ 完了 | `app/(protected)/games/page.tsx` |
| H8-12 | 試合サマリページ上部の前後ナビ動作確認・未実装なら追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/page.tsx` |
| H8-13 | 打席入力ページ上部の前後ナビ動作確認・未実装なら追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/at-bats/page.tsx` |
| H8-14 | 投球入力ページ上部の前後ナビ動作確認・未実装なら追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/pitching/page.tsx` |
| H8-15 | 試合編集ページ上部の前後ナビ動作確認・未実装なら追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/edit/page.tsx` |
| H8-16 | 打席入力ページに「投球入力」「試合サマリー」へのページ内ナビボタン追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/at-bats/page.tsx` |
| H8-17 | 投球入力ページに「打席入力」「試合サマリー」へのページ内ナビボタン追加 | 🔴 高 | ✅ 完了 | `app/(protected)/games/[id]/pitching/page.tsx` |
| M8-1 | 投手指標の解説辞書を共通モジュール化（`lib/statTooltips.ts`） | 🟡 中 | ✅ 完了 | `app/lib/statTooltips.ts`（新規） / `stats/page.tsx` |
| M8-2 | 試合サマリのアクションボタン（打席入力／投球入力）を「未入力／編集」で文言・色を出し分け | 🟡 中 | ✅ 完了 | `app/(protected)/games/[id]/page.tsx` |
| M8-3 | 試合サマリ「打席リスト」に最終カウント／打球方向の小バッジを追加 | 🟡 中 | ✅ 完了 | `app/(protected)/games/[id]/page.tsx` |
| M8-4 | 試合別投手成績テーブル（`pitching` タブ下）に「防御率（単試合）」列を追加 | 🟡 中 | ✅ 完了 | `app/(protected)/stats/page.tsx` |
| M8-5 | 試合一覧（`/games`）の各カードに「投手成績入力済」バッジを表示 | 🟡 中 | ✅ 完了 | `app/(protected)/games/page.tsx` |
| M8-6 | ダッシュボード「シーズン投手成績」タイトルを「投手成績」へ統一＋直近登板サマリ | 🟡 中 | ✅ 完了 | `app/(protected)/dashboard/page.tsx` |
| L8-1 | 守備ポジション別 打撃成績（守備位置ごとの打率／OPS）を成績タブに追加 | 🟢 低 | ⬜ 未完了 | `app/(protected)/stats/page.tsx` |
| L8-2 | 投手成績にも「シェア用コピー」プリセット文（テーマ絵文字・ハッシュタグ付き） | 🟢 低 | ⬜ 未完了 | `app/(protected)/stats/page.tsx` |
| L8-3 | 投手成績の「球速・球種別」入力（任意）と平均球速サマリの土台 | 🟢 低 | ⬜ 未完了 | DB マイグレーション + `pitching/page.tsx` |
| L8-4 | 試合サマリに「ハイライト打席ピン留め」（自分のベストプレー1件をマーク） | 🟢 低 | ⬜ 未完了 | `app/(protected)/games/[id]/page.tsx` / DB |
| L8-5 | 通算「QS（Quality Start）数・QS率」を投手成績に追加（解説 ⓘ 付き） | 🟢 低 | ⬜ 未完了 | `lib/stats.ts` / `stats/page.tsx` |
| L8-6 | サマリ・成績ページの「PDF（A4 1枚）スタッツシート」エクスポート | 🟢 低 | ⬜ 未完了 | `app/(protected)/stats/page.tsx` ほか |

---

# 🔴 高優先度（H8-1〜5 完了済み）

## ✅ H8-1: 試合サマリの打席リストにポジション（守備位置）を表示

**対象ファイル**: `app/(protected)/games/[id]/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧の1試合のサマリページについて、ポジションの記載があった場合には、サマリページにもポジションを記載するようにしてほしい」とのフィードバック。
打席入力（`/games/[id]/at-bats`）では `fielding_position` を保存しているのに、サマリ画面の打席リストでは表示されないため、**「自分がどのポジションで出ていたか」がサマリだけ見ても分からない**状態。
特に試合中にコンバート（外野→内野など）した日や、複数ポジション兼任のチームでは、後から見返すときに重要な情報。
入力済データを表示するだけで実装コストは低く、即体感の向上が見込める。

### 現状

`app/(protected)/games/[id]/page.tsx` の打席リスト（L220 付近）は以下の構造で、
`ab.fielding_position` を一切表示していない。

```tsx
<div key={ab.id} className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-lv2">
  <span className="text-xs text-sub2 w-5 shrink-0 text-right">{ab.at_bat_number}</span>
  <span className="text-xs bg-theme/15 text-accent px-1.5 py-0.5 rounded font-medium shrink-0 w-9 text-center">
    {ab.batting_order}番
  </span>
  <span className={`text-sm font-medium flex-1 min-w-0 truncate ...`}>{label}</span>
  ...
</div>
```

### 実装方針

1. `import { FIELDING_POSITIONS } from '@/lib/supabase/types'` を追加。
2. 打順バッジの直後に **守備位置バッジ**（`label` = 短縮表記「投/捕/一/...」）を挟む。
   - `ab.fielding_position === null` の場合はバッジ自体を出さない（既存データ互換）。
3. デザイン: 打順バッジと並びを揃え、`bg-lv1 border border-s2 text-sub1` の **控えめトーン**で打順との視覚競合を避ける。
4. 打席ごとに守備が違う場合は各行で独立に出る（=コンバート可視化）。試合中ずっと同ポジションなら冗長だが、視覚ノイズは小さい。

### 変更箇所（実装例）

```tsx
{atBats.map((ab) => {
  const label = getAtBatLabel(ab.result_type as ResultType, ab.direction as Direction | null)
  const isHit = ['hit', 'double', 'triple', 'hr'].includes(ab.result_type)
  const rbiVal = ab.rbi_count ?? (ab.is_rbi ? 1 : 0)
  const sbVal = ab.stolen_base_count ?? (ab.is_stolen_base ? 1 : 0)
  // ▼ 追加: 守備位置の短縮ラベル
  const posLabel = ab.fielding_position
    ? FIELDING_POSITIONS.find(p => p.value === ab.fielding_position)?.label ?? null
    : null
  return (
    <div key={ab.id} className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-lv2">
      <span className="text-xs text-sub2 w-5 shrink-0 text-right">{ab.at_bat_number}</span>
      <span className="text-xs bg-theme/15 text-accent px-1.5 py-0.5 rounded font-medium shrink-0 w-9 text-center">
        {ab.batting_order}番
      </span>
      {/* ▼ 追加: 守備位置バッジ（記録があるときのみ） */}
      {posLabel && (
        <span
          className="text-xs bg-lv1 border border-s2 text-sub1 px-1.5 py-0.5 rounded font-medium shrink-0 w-7 text-center"
          title={FIELDING_POSITIONS.find(p => p.value === ab.fielding_position)?.full}
        >
          {posLabel}
        </span>
      )}
      <span className={`text-sm font-medium flex-1 min-w-0 truncate ${isHit ? 'text-green-600 dark:text-green-400' : 'text-main'}`}>
        {label}
      </span>
      ...（既存の RBI/得点/盗塁バッジ群はそのまま）
    </div>
  )
})}
```

### 受け入れ基準

- 打席に `fielding_position` が入っている行だけバッジが出る。
- 全打席バッジが出ても、スマホ幅 375px で打席結果ラベル（`label`）が著しく折り返さない（必要なら結果ラベル側を `truncate` 維持）。
- DH の表記は「DH」のままで違和感がないこと。
- **CLAUDE.md スマホ幅鉄則**: 1行内のバッジ合計幅が 375px を越えないか、Devtools で確認。

---

## ✅ H8-2: 投手成績「FIP」に ⓘ ツールチップで解説を表示

**対象ファイル**: `app/(protected)/stats/page.tsx`

### 起票理由（ユーザー指摘）

「成績 - 投手成績 の『FIP』という項目の意味がわからないので、シーズン累計に記載のあるOPSの『!』の説明が出るような仕組みで解説が出るようにしてほしい」。
打撃指標（OPS / RC27 / IsoD / IsoP）には既に **`StatTooltip` ＋ ⓘ アイコン**で
解説が表示される仕組みがあるのに、投手指標には未適用。**「指標があるのに意味が分からない」という体験は最悪**で、
ユーザーがその指標を活用できない＝表示する意味がほぼゼロになる。最小コストで「分かる」を増やせる重要改修。

### 現状

`stats/page.tsx` L52 付近に既に `STAT_TOOLTIPS` 辞書と `StatTooltip` コンポーネントがある（打撃用）。
投手成績タブ（L681）では `<StatRow left={{ label: 'FIP', ... }} ... />` のように **プレーンな文字列ラベル**で表示されている。

```ts
// 現状（打撃のみ登録）
const STAT_TOOLTIPS: Record<string, string> = {
  'RC27': '...',
  'IsoD': '...',
  'IsoP': '...',
  'OPS' : '...',
}
```

### 実装方針

1. `STAT_TOOLTIPS` に投手指標を追記（H8-3 と同時に実施推奨）。
   ```ts
   'FIP':  '本塁打・四死球・奪三振だけで投手の地力を評価する指標。守備や運の影響を排除し、防御率より「真の投球内容」を表すと言われる。3.50前後がリーグ平均、3.00以下は優秀。',
   ```
2. 投手成績ハイライト4列（防御率/WHIP/K/9/K/BB）と詳細 `StatRow`（FIP・被打率など）の **ラベル文字列を `<StatTooltip label="..." />` でラップ**する。
3. `StatTooltip` 自体は変更不要（既に `STAT_TOOLTIPS[label]` を引くだけの汎用実装）。

### 変更箇所（投手詳細リスト：L681 付近）

```tsx
// 変更前
<StatRow left={{ label: 'FIP', value: fmtDec(pStats.fip, 2) }} right={...} />

// 変更後
<StatRow left={{ label: <StatTooltip label="FIP" />, value: fmtDec(pStats.fip, 2) }} right={...} />
```

ハイライト4列も同様に：

```tsx
{[
  { label: '防御率', value: fmtERA(pStats.era) },
  { label: 'WHIP', value: fmtDec(pStats.whip, 2) },
  { label: 'K/9',  value: fmtDec(pStats.k9, 1) },
  { label: 'K/BB', value: fmtDec(pStats.kbb, 2) },
].map(({ label, value }) => (
  <div key={label} className="flex flex-col items-center py-4 px-2">
    <span className="text-xs text-sub2 mb-1"><StatTooltip label={label} /></span>
    <span className="text-2xl font-bold text-accent">{value}</span>
  </div>
))}
```

### 受け入れ基準

- ⓘ クリック（タップ）で 2〜3 行の自然な日本語解説が表示される。
- スマホでも下部モーダルシートが既存と同じ挙動で開く。
- 解説テキストに「リーグ平均」「優秀ライン」など **草野球プレイヤーが自分の値の良し悪しを判断できる目安**が含まれる。

---

## ✅ H8-3: 投手成績に「被打率（BAA）」「K/BB」「WHIP」を追加（各々 ⓘ 解説付き）

**対象ファイル**: `app/(protected)/stats/page.tsx` / `app/lib/stats.ts` / `app/lib/supabase/types.ts`

### 起票理由（ユーザー指摘）

「成績 - 投手成績 に追加で『被打率』『K/BB』『WHIP』の項目も入れてほしい。これも計算式や内容についての解説が『!』マークを押すと出るようにしてほしい」。

実態としては **WHIP と K/BB は既にハイライト4列に表示済み**（`stats/page.tsx` L662–664）だが、
**詳細リストの 2カラム**には載っておらず、解説 ⓘ も付いていない。`被打率（BAA）`は計算ロジックすら未実装。
「打者と対峙した結果としての打率」という、**投手にとって最も直感的な"被打撃結果"指標**が欠けているのは大きな機能ギャップ。

### 現状の不足

| 指標 | ハイライト4列 | 詳細 StatRow | 解説 ⓘ | `lib/stats.ts` 計算 |
|---|---|---|---|---|
| 防御率 | ✅ | – | ❌（H8-2 で追加） | ✅ `era` |
| WHIP | ✅ | ❌ | ❌（H8-2 で追加） | ✅ `whip` |
| K/9 | ✅ | ❌ | ❌（H8-2 で追加） | ✅ `k9` |
| K/BB | ✅ | ❌ | ❌（H8-2 で追加） | ✅ `kbb` |
| FIP | ❌ | ✅ | ❌（H8-2 で追加） | ✅ `fip` |
| **被打率 (BAA)** | ❌ | **❌ 未実装** | **❌ 未実装** | **❌ 未実装** |

### 実装方針

#### 1. `lib/stats.ts` に被打率（BAA）を追加

草野球記録では正確な対戦打数（BF − BB − HBP − SH − SF − CI）を取れないため、
**簡易式 BAA = 被安打 / (3 × 投球回小数 + 被安打)** を採用（一般的な草野球アプリの慣行）。

```ts
// lib/stats.ts （calcPitchingStats 内・whip 算出付近）
const baa = ipDecimal > 0
  ? hits_allowed / (ipDecimal * 3 + hits_allowed)
  : null

return {
  ...,
  pitch_count, era, whip, k9, kbb, fip, baa, win_rate,
}
```

#### 2. `lib/supabase/types.ts` の `PitchingStats` 型に `baa: number | null` を追加

```ts
export interface PitchingStats {
  ...
  whip: number | null
  k9: number | null
  kbb: number | null
  fip: number | null
  baa: number | null   // ← 追加
  win_rate: number | null
}
```

#### 3. `STAT_TOOLTIPS` への追記（H8-2 と同時）

```ts
const STAT_TOOLTIPS: Record<string, string> = {
  ...,
  'FIP':  '本塁打・四死球・奪三振だけで投手の地力を評価する指標。守備や運の影響を排除し、防御率より「真の投球内容」を表すと言われる。3.50前後がリーグ平均、3.00以下は優秀。',
  '防御率': '9イニング（草野球は7イニング基準）あたりの自責点。低いほど良い。3.00未満で優秀、4.00超は要改善。',
  'WHIP': '1イニングあたりに許した走者数（被安打 + 与四球）÷ 投球回。1.20未満で優秀、1.50超は要改善。',
  'K/9':  '9イニングあたりの奪三振数。奪三振能力の指標。7.0以上で優秀。',
  'K/BB': '奪三振 ÷ 与四球。コントロールと支配力の総合指標。3.0以上で優秀、1.0未満は要改善。',
  '被打率': '相手打者の打率。被安打 ÷ (投球回 × 3 + 被安打)で簡易計算。.250以下で優秀、.300超は要改善。',
}
```

> **注意**: ラベルは「日本語表記」で辞書キーにする（既存 OPS の流儀と揃える）。
> ハイライト4列の `'防御率'` `'WHIP'` `'K/9'` `'K/BB'` も同辞書から引ける。

#### 4. 詳細 StatRow へ追加（投手成績タブ L681 付近）

最後の行の右側 `総投球数` のさらに後に **被打率行**を追加。

```tsx
<StatRow
  left={{ label: <StatTooltip label="FIP" />, value: fmtDec(pStats.fip, 2) }}
  right={{ label: <StatTooltip label="被打率" />, value: fmtAvg(pStats.baa) }}
/>
{pStats.pitch_count !== null && (
  <StatRow
    left={{ label: 'WHIP', value: fmtDec(pStats.whip, 2) }}
    right={{ label: '総投球数', value: pStats.pitch_count }}
  />
)}
```

> **設計判断**: WHIP と K/BB はハイライト4列に既に出ているため、**詳細行で重複させるかは
> 「ハイライト=ぱっと見」「詳細=辞書ナビ」の役割分担**で決める。
> ユーザー要求は「項目を入れる」なので、詳細行にも `<StatTooltip>` 付きで再掲しておくのが
> 解説アクセス性的にも安全。`StatRow` を 2〜3 行追加する。

### 受け入れ基準

- 投手成績タブに `被打率` `WHIP` `K/BB` の値が表示される（小数3桁 / 2桁 / 2桁）。
- 各ラベル横の ⓘ から解説が出る（PC ホバー & スマホタップ両対応）。
- 投球回 0 の場合は `---` 表示で NaN を出さない（既存 `fmtAvg` / `fmtDec` の挙動を踏襲）。
- 試合別投手成績テーブルは変更しない（H8-5/M8-4 で別途）。

---

## ✅ H8-4: 「シーズン投手成績」→「投手成績」にタイトルリネーム

**対象ファイル**:
- `app/(protected)/stats/page.tsx`（L656）
- `app/(protected)/dashboard/page.tsx`（L282）

### 起票理由（ユーザー指摘）

「『シーズン投手成績』の記載だけど、ここ通算にも変更できるようになっているから『シーズン投手成績』は適切ではないので『投手成績』にタイトル変更してほしい」。

`stats/page.tsx` のヘッダーには `<select>` で「通算 / 2026年 / 2025年 / ...」を選べるのに、
セクションタイトルが「シーズン投手成績」固定だと、**通算選択時に "用語と表示が矛盾"** する。
打撃側の「シーズン累計」タブも同じ問題を孕んでいるが、ユーザー指摘は投手成績タイトルなので
今回はそこに限定して修正する（打撃側は中優先度の M8-6 で扱う）。

### 現状

```tsx
// app/(protected)/stats/page.tsx L656
<h2 className="text-sm font-semibold text-sub1 uppercase tracking-wide">シーズン投手成績</h2>

// app/(protected)/dashboard/page.tsx L282
<h2 className={`${sectionTitle} mb-4`}>シーズン投手成績</h2>
```

### 実装方針

両ファイル該当行を以下に変更：

```tsx
<h2 className="...">投手成績</h2>
```

### 受け入れ基準

- 通算（`season === 'all'`）/ シーズン選択 いずれの状態でも、タイトル文言と内容が矛盾しない。
- 試合別投手成績の方の `h2` は「試合別投手成績」のままでよい（こちらは粒度として正確）。
- ダッシュボードの該当 `h2` も同時に変更されている。

---

## ✅ H8-5: 投手成績タブに CSV ダウンロード／コピー ボタン追加（打撃成績と統一）

**対象ファイル**: `app/(protected)/stats/page.tsx`

### 起票理由（ユーザー指摘）

「打撃成績と同様に投手成績もCSV出力とコピーができるようにしてほしい」。

打撃側（L428–480）には既に **CSV ダウンロード**と **テーマ絵文字付きシェア用コピー**の2ボタンがあるのに、
投手成績タブには無い。投手は **「自分の登板を SNS にあげたい」「監督にメールで送りたい」**ニーズが
むしろ打者より強い（登板機会が少ない＝1試合の達成感が大きい）ので、機能対称性の観点でも追加必須。

### 実装方針

打撃の実装（L431–479）を雛形にして、投手成績用に項目を差し替える。
配置場所は **投手成績ハイライト4列＋詳細 StatRow ブロックの最下部**（`</div>` 直前）に
打撃と同様のスタイルで `flex justify-end gap-2` の操作行を追加。

#### CSV カラム設計（試合別投手成績）

| 列 | 内容 |
|---|---|
| 日付 | `g.game_date` |
| 対戦相手 | `g.opponent` |
| 結果 | 勝/敗/S/H/- |
| 投球回 | `formatIP(ps.innings_pitched)` |
| 被安打 | `ps.hits_allowed` |
| 被本塁打 | `ps.home_runs_allowed` |
| 奪三振 | `ps.strikeouts` |
| 与四球 | `ps.walks` |
| 与死球 | `ps.hit_batsmen` |
| 失点 | `ps.runs_allowed` |
| 自責点 | `ps.earned_runs` |
| 投球数 | `ps.pitch_count ?? ''` |
| 完投 | `ps.complete_game ? '○' : ''` |

#### コピー（シェア）テキストひな型

```
⚾【2026年 投手成績】
防御率 2.45 / WHIP 1.18 / K/9 7.2
12登板 5勝2敗 56回 45奪三振
#草野球 #baseball
```

`theme === 'abema'` のときは `📺` プレフィックスと `#ABEMA` ハッシュタグを末尾に。

### 変更箇所（実装スケッチ）

```tsx
{/* 投手成績ハイライト＋詳細 ブロックの末尾に追加 */}
<div className="px-5 py-3 border-t border-s2 flex justify-end gap-2">
  {/* CSV ダウンロード */}
  <button
    type="button"
    onClick={() => {
      const headers = ['日付','対戦相手','結果','投球回','被安打','被本塁打','奪三振','与四球','与死球','失点','自責点','投球数','完投']
      const resultLabels: Record<string, string> = { win:'勝', loss:'敗', save:'S', hold:'H', none:'-' }
      const rows = pitchingStats.map(ps => {
        const g = games.find(gm => gm.id === ps.game_id)
        return [
          g?.game_date ?? '',
          g?.opponent ?? '',
          resultLabels[ps.result] ?? '-',
          formatIP(ps.innings_pitched),
          ps.hits_allowed, ps.home_runs_allowed, ps.strikeouts,
          ps.walks, ps.hit_batsmen, ps.runs_allowed, ps.earned_runs,
          ps.pitch_count ?? '',
          ps.complete_game ? '○' : '',
        ]
      })
      const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
      const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pitching_stats_${season}.csv`
      a.click()
      URL.revokeObjectURL(url)
      setCsvFlash(true)
      setTimeout(() => setCsvFlash(false), 1500)
    }}
    className="text-xs text-sub2 hover:text-theme border border-s2 rounded-lg px-3 py-1.5 transition-colors"
  >
    ⬇ CSV
  </button>

  {/* シェア用コピー */}
  <button
    type="button"
    onClick={() => {
      const label = season === 'all' ? '通算' : `${season}年`
      const prefix = theme === 'abema' ? '📺' : '⚾'
      const themeLine = theme === 'abema' ? ' #ABEMA' : ''
      const text =
`${prefix}【${label} 投手成績】
防御率 ${fmtERA(pStats.era)} / WHIP ${fmtDec(pStats.whip, 2)} / K/9 ${fmtDec(pStats.k9, 1)}
${pStats.games}登板 ${pStats.wins}勝${pStats.losses}敗 ${formatIP(pStats.innings_pitched)}回 ${pStats.strikeouts}奪三振
#草野球 #baseball${themeLine}`
      navigator.clipboard.writeText(text).then(() => {
        setCopiedFlash(true)
        setTimeout(() => setCopiedFlash(false), 800)
      })
    }}
    className="text-xs text-sub2 hover:text-theme border border-s2 rounded-lg px-3 py-1.5 transition-colors"
  >
    📋 コピー
  </button>
</div>
```

### 受け入れ基準

- 投手成績タブにも CSV / コピー ボタンが、打撃側と同一スタイル・同一位置で出る。
- CSV は BOM 付き UTF-8 で Excel が文字化けしない。
- コピー後のトーストは既存の `copiedFlash` / `csvFlash` を流用して挙動が打撃と統一される。
- 通算選択時はファイル名 `pitching_stats_all.csv`、シェア文言は `【通算 投手成績】` になる。

---

# 🔴 高優先度（H8-6〜10 完了済み）

## ✅ H8-6: 試合サマリのアクションボタン「投手成績」ラベルを「投球入力」に変更

**対象ファイル**: `app/(protected)/games/[id]/page.tsx`

### 起票理由（ユーザー指摘）

試合詳細サマリページ（試合一覧から遷移後）のアクションボタンに「投手成績」と表示されているが、
**正しい操作の名称は「投球入力」**であるとのフィードバック。
投手成績は入力した結果として参照するデータであり、ボタンラベルとしては「投球入力」が操作の実態を正確に表す。

### 実装方針

`games/[id]/page.tsx` 内のアクションボタンラベルを検索し、「投手成績」→「投球入力」に変更する。

```tsx
// 変更前（例）
<span>投手成績</span>

// 変更後
<span>投球入力</span>
```

アイコン・リンク先（`/games/${game.id}/pitching`）・スタイルは変更しない。

### 受け入れ基準

- 試合詳細サマリのアクションボタンに「投球入力」と表示される。
- リンク先（`/games/[id]/pitching`）は変わらない。
- 入力済判定による文言出し分け（M8-2）と組み合わせる場合も、ベースラベルは「投球入力」を使う。

---

## ✅ H8-7: 試合サマリページ上部に前後ゲームナビゲーション追加

**対象ファイル**: `app/(protected)/games/[id]/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧 → 試合サマリ」と遷移した後に前後の試合サマリへ直接移動したい。
現状は一覧ページへ戻ってから別の試合を選ぶ必要があり、**複数試合を連続で確認・更新する操作が面倒**。
`← 前の試合` / `次の試合 →` ナビを画面上部に追加することで更新の利便性が大幅に向上する。

### データ取得方針

サーバーコンポーネント（または useEffect）で、現在の試合の `game_date` を使って
**前後の試合 ID を取得**する。

```ts
// 前の試合: game_date が現在より小さい最新1件
const prevGame = await supabase
  .from('games')
  .select('id, game_date, opponent')
  .lt('game_date', currentGame.game_date)
  .order('game_date', { ascending: false })
  .limit(1)
  .single()

// 次の試合: game_date が現在より大きい最古1件
const nextGame = await supabase
  .from('games')
  .select('id, game_date, opponent')
  .gt('game_date', currentGame.game_date)
  .order('game_date', { ascending: true })
  .limit(1)
  .single()
```

同日に複数試合がある場合は `id` も条件に加えてタイブレーク。

### UI 実装方針

ページ上部（ヘッダーとコンテンツの間）に **横並びナビバー**を追加：

```tsx
<div className="flex items-center justify-between px-4 py-2 border-b border-s2 text-sm">
  {prevGame ? (
    <Link href={`/games/${prevGame.id}`} className="flex items-center gap-1 text-sub1 hover:text-theme transition-colors">
      <span>‹</span>
      <span className="hidden sm:inline">{prevGame.game_date} {prevGame.opponent}</span>
      <span className="sm:hidden">前の試合</span>
    </Link>
  ) : (
    <span className="text-sub2 text-xs">最初の試合</span>
  )}

  <span className="text-xs text-sub2">{currentGame.game_date}</span>

  {nextGame ? (
    <Link href={`/games/${nextGame.id}`} className="flex items-center gap-1 text-sub1 hover:text-theme transition-colors">
      <span className="hidden sm:inline">{nextGame.game_date} {nextGame.opponent}</span>
      <span className="sm:hidden">次の試合</span>
      <span>›</span>
    </Link>
  ) : (
    <span className="text-sub2 text-xs">最新の試合</span>
  )}
</div>
```

### 受け入れ基準

- 前の試合が存在しない（最古）場合は「最初の試合」等のグレーテキストを表示し、リンクなし。
- 次の試合が存在しない（最新）場合は「最新の試合」等のグレーテキストを表示し、リンクなし。
- スマホ幅 375px で前後リンクが重ならない（対戦相手名は `hidden sm:inline` で PC のみ表示）。
- デザイントークンのみ使用（ハードコードカラー禁止）。

---

## ✅ H8-8: 打席入力ページ上部に前後ゲームナビゲーション追加

**対象ファイル**: `app/(protected)/games/[id]/at-bats/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧 → 打席入力」と遷移した後に、前後の試合のサマリページへ直接移動したい。
打席入力後に次の試合の入力に続けて進めるワークフロー（複数試合分の記録更新）に役立つ。

### 実装方針

H8-7 と同じデータ取得ロジック・UI コンポーネントを再利用する。
ナビリンク先は **試合サマリページ** (`/games/[id]`) とする（打席入力→サマリ→次の試合 の流れ）。

```tsx
// 前後リンク先は /games/[prevGame.id] および /games/[nextGame.id]
<Link href={`/games/${prevGame.id}`}>‹ 前の試合</Link>
<Link href={`/games/${nextGame.id}`}>次の試合 ›</Link>
```

### 受け入れ基準

- H8-7 と同一の受け入れ基準を満たす。
- 打席入力フォームのレイアウトに影響を与えない（ナビは上部固定バーとして配置）。

---

## ✅ H8-9: 投球入力ページ上部に前後ゲームナビゲーション追加

**対象ファイル**: `app/(protected)/games/[id]/pitching/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧 → 投球入力（旧称：投手成績）」と遷移した後に、前後の試合のサマリページへ直接移動したい。
H8-8 と同様の操作性向上。

### 実装方針

H8-7/H8-8 と同じコンポーネント・ロジックを流用。

```tsx
// 前後リンク先は /games/[prevGame.id] および /games/[nextGame.id]
<Link href={`/games/${prevGame.id}`}>‹ 前の試合</Link>
<Link href={`/games/${nextGame.id}`}>次の試合 ›</Link>
```

### 受け入れ基準

- H8-7 と同一の受け入れ基準を満たす。
- 投球入力フォームのレイアウトに影響を与えない。

---

## ✅ H8-10: 試合編集ページ上部に前後ゲームナビゲーション追加

**対象ファイル**: `app/(protected)/games/[id]/edit/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧 → 編集」と遷移した後に、前後の試合のサマリページへ直接移動したい。
複数試合の基本情報（対戦相手・日時・結果等）を連続で修正するユースケースで利便性が上がる。

### 実装方針

H8-7〜9 と同じコンポーネント・ロジックを流用。

```tsx
// 前後リンク先は /games/[prevGame.id] および /games/[nextGame.id]
<Link href={`/games/${prevGame.id}`}>‹ 前の試合</Link>
<Link href={`/games/${nextGame.id}`}>次の試合 ›</Link>
```

### 受け入れ基準

- H8-7 と同一の受け入れ基準を満たす。
- 編集フォームのレイアウトに影響を与えない。

---

# 🔴 高優先度（H8-11〜15）

## H8-11: 試合一覧「投手成績入力済」バッジの表記を「投球入力済」に修正

**対象ファイル**: `app/(protected)/games/page.tsx`

### 起票理由（ユーザー指摘）

M8-5 で追加した ⚾ バッジの `title` 属性（ホバー時ツールチップ）が「投手成績入力済」と表示されているが、
アプリ全体で「投球入力」に統一する方針（H8-6 参照）に合わせ、**「投球入力済」に変更**する。

### 実装方針

```tsx
// 変更前
<span className="text-sm" title="投手成績入力済">⚾</span>

// 変更後
<span className="text-sm" title="投球入力済">⚾</span>
```

### 受け入れ基準

- 試合一覧の ⚾ バッジにカーソルを当てると「投球入力済」と表示される。
- バッジの見た目・表示条件（`pitching_stats?.length > 0`）は変更しない。

---

## H8-12: 試合サマリページ上部の前後ゲームナビゲーション確認・追加

**対象ファイル**: `app/(protected)/games/[id]/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧 → 試合サマリ」と遷移した後、**前後の試合のサマリページへ直接移動できる記号（ナビゲーション）**
を画面上部に追加してほしい。複数試合を連続で確認・更新する操作の利便性向上が目的。

### 実装方針

H8-7 で `GameNavBar` コンポーネントを実装済みのため、動作を検証し未反映・表示不具合があれば修正する。
未実装の場合は以下のパターンで追加する：

```tsx
// ページ上部
<GameNavBar gameId={game.id} prevGame={prevGame} nextGame={nextGame} />
```

前後の試合は `game_date` 降順で取得し、現在の試合の前後にあたるものを渡す。
リンク先は `/games/[prevGame.id]`（サマリページ）・`/games/[nextGame.id]`（サマリページ）。

### 受け入れ基準

- 試合サマリページ上部に「‹ 前の試合」「次の試合 ›」のナビが表示される。
- 最古の試合では「‹ 前の試合」が非表示（または無効化）、最新の試合では「次の試合 ›」が非表示。
- リンク先は正しいサマリページ（`/games/[id]`）になっている。

---

## H8-13: 打席入力ページ上部の前後ゲームナビゲーション確認・追加

**対象ファイル**: `app/(protected)/games/[id]/at-bats/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧 → 打席入力」と遷移した後、**前後の試合のサマリページへ直接移動できる記号**を
画面上部に追加してほしい。試合をまたいで連続で打席入力・確認できると更新の利便性が上がる。

### 実装方針

H8-8 で実装済みのため動作を検証し、未反映・表示不具合があれば修正する。
リンク先は前後の `/games/[id]`（サマリページ）。

### 受け入れ基準

- H8-12 と同一の受け入れ基準を満たす。
- 打席入力フォームのレイアウトに影響を与えない（ナビは上部に配置）。

---

## H8-14: 投球入力ページ上部の前後ゲームナビゲーション確認・追加

**対象ファイル**: `app/(protected)/games/[id]/pitching/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧 → 投球入力」と遷移した後、**前後の試合のサマリページへ直接移動できる記号**を
画面上部に追加してほしい。H8-13 と同様の操作性向上。

### 実装方針

H8-9 で実装済みのため動作を検証し、未反映・表示不具合があれば修正する。
リンク先は前後の `/games/[id]`（サマリページ）。

### 受け入れ基準

- H8-12 と同一の受け入れ基準を満たす。
- 投球入力フォームのレイアウトに影響を与えない。

---

## H8-15: 試合編集ページ上部の前後ゲームナビゲーション確認・追加

**対象ファイル**: `app/(protected)/games/[id]/edit/page.tsx`

### 起票理由（ユーザー指摘）

「試合一覧 → 編集」と遷移した後、**前後の試合のサマリページへ直接移動できる記号**を
画面上部に追加してほしい。複数試合の基本情報（対戦相手・日時・結果等）を連続修正するユースケースで利便性が上がる。

### 実装方針

H8-10 で実装済みのため動作を検証し、未反映・表示不具合があれば修正する。
リンク先は前後の `/games/[id]`（サマリページ）。

### 受け入れ基準

- H8-12 と同一の受け入れ基準を満たす。
- 編集フォームのレイアウトに影響を与えない。

---

# 🔴 高優先度（H8-16〜17）

## H8-16: 打席入力ページに「投球入力」「試合サマリー」へのナビボタン追加

**対象ファイル**: `app/(protected)/games/[id]/at-bats/page.tsx`

### 起票理由（ユーザー指摘）

「打席入力」ページに遷移後、同じ試合の「投球入力」や「試合サマリー」へ移動する手段がない。
現状は一覧へ戻ってから再遷移する必要があり、**同一試合内での入力作業切り替えが面倒**。
上部（既存の前後ナビバーの下など）に現在の試合向けのページ内リンクボタンを設置することで
打席・投球・サマリーを行き来しやすくする。

### 実装方針

ページ上部の戻るリンク／GameNavBar の直下に、現在の試合 ID を使ったリンクボタンを横並びで配置する。

```tsx
{/* 同一試合内ナビ */}
<div className="flex gap-2">
  <Link
    href={`/games/${gameId}/pitching`}
    className="flex-1 text-center py-1.5 text-xs font-medium bg-theme hover:opacity-90 text-white rounded-lg"
  >
    ⚾ 投球入力
  </Link>
  <Link
    href={`/games/${gameId}`}
    className="flex-1 text-center py-1.5 text-xs font-medium bg-lv2 border border-s2 text-main hover:bg-lv2 rounded-lg"
  >
    📋 試合サマリー
  </Link>
</div>
```

### 受け入れ基準

- 打席入力ページから「投球入力」「試合サマリー」へワンタップで遷移できる。
- ボタンはデザイントークンのみ使用（ハードコードカラー禁止）。
- 前後ゲームナビ（GameNavBar）と視覚的に区別できるレイアウトにする。

---

## H8-17: 投球入力ページに「打席入力」「試合サマリー」へのナビボタン追加

**対象ファイル**: `app/(protected)/games/[id]/pitching/page.tsx`

### 起票理由（ユーザー指摘）

「投球入力」ページに遷移後、同じ試合の「打席入力」や「試合サマリー」へ移動する手段がない。
H8-16 と対称的な問題。打席・投球両方を記録するユーザーが同一試合内を行き来できるよう
ページ内ナビボタンを追加する。

### 実装方針

H8-16 と同じパターンで、ボタンのリンク先を入れ替えて配置する。

```tsx
{/* 同一試合内ナビ */}
<div className="flex gap-2">
  <Link
    href={`/games/${gameId}/at-bats`}
    className="flex-1 text-center py-1.5 text-xs font-medium bg-field-500 hover:bg-field-600 text-white rounded-lg"
  >
    🏏 打席入力
  </Link>
  <Link
    href={`/games/${gameId}`}
    className="flex-1 text-center py-1.5 text-xs font-medium bg-lv2 border border-s2 text-main hover:bg-lv2 rounded-lg"
  >
    📋 試合サマリー
  </Link>
</div>
```

### 受け入れ基準

- 投球入力ページから「打席入力」「試合サマリー」へワンタップで遷移できる。
- H8-16 と同一の受け入れ基準を満たす。

---

# 🟡 中優先度（M8-1〜6 完了済み）

## ✅ M8-1: 投手指標の解説辞書を共通モジュール化（`lib/statTooltips.ts`）

**対象ファイル**: `app/lib/statTooltips.ts`（新規） / `app/(protected)/stats/page.tsx`

### 起票理由（提案）

H8-2/H8-3 で `STAT_TOOLTIPS` の辞書がさらに膨らむ。今後ダッシュボードや試合詳細でも
同じ解説を使い回したくなる場面が出る（今でも dashboard 側で同じ指標を表示している）。
**辞書を `lib/statTooltips.ts` に切り出し、`StatTooltip` コンポーネント自体も共通化**することで、
解説文の単一情報源（SSOT）を確保し、文言ゆれと二重メンテを防げる。

### 実装方針

1. `app/lib/statTooltips.ts` に `STAT_TOOLTIPS` を移動・export。
2. `app/(protected)/_components/StatTooltip.tsx` を新規作成（既存 `stats/page.tsx` 内の実装をそのまま移管）。
3. `stats/page.tsx` および `dashboard/page.tsx` から共通モジュールを import して使う。
4. キーは「日本語ラベル」で統一。英語キーが残るもの（FIP/WHIP/K/9/K/BB/IsoD/IsoP/RC27/OPS）はそのまま。

### 受け入れ基準

- 既存タブで⼀切表示が変わらない（リファクタのみ）。
- import 元が 2 ファイル以上に増えても、辞書の参照先は `lib/statTooltips.ts` 1 箇所に集約。

---

## M8-2: 試合サマリのアクションボタンを「未入力／編集」で出し分け

**対象ファイル**: `app/(protected)/games/[id]/page.tsx`

### 起票理由（提案）

現状、試合サマリの3ボタン（打席入力／投球入力／編集）は **入力済かどうか関係なく同じ表示**。
打席や投手成績がすでに入力済の場合、「打席入力」というラベルは「**追加入力？それとも編集？**」と
迷いを生む。`atBats.length > 0` や `pitching != null` で文言を **「打席を編集」「投球を編集」** に切り替え、
色も少しトーンダウンさせると、「もう入力した／していない」が一目でわかる。

### 実装方針

```tsx
<Link href={`/games/${game.id}/at-bats`} className={`... ${atBats.length > 0 ? 'bg-lv2 text-main border border-s2' : 'bg-pos text-pos-t border border-pos/40'}`}>
  <span className="text-2xl">🏏</span>
  <span>{atBats.length > 0 ? '打席を編集' : '打席入力'}</span>
</Link>
```

投球側も `pitching` の有無で同様に切り替え。

### 受け入れ基準

- 未入力時は緑（CTA 強）、入力済時はニュートラル（編集トーン）になる。
- ラベル文言が状態を反映する。

---

## M8-3: 試合サマリの打席リストに「最終カウント」「打球方向」の小バッジ追加

**対象ファイル**: `app/(protected)/games/[id]/page.tsx`

### 起票理由（提案）

`AtBat` には `count_balls` `count_strikes` `direction` が保存されているのに、サマリでは
**結果ラベルとRBI/盗塁バッジしか出ていない**。
草野球プレイヤーが後から「あの三振、どんなカウントだったか」「あの安打どっちに飛んだか」を
振り返るのは戦術的にも記憶想起的にも価値が高い。文字情報なので追加コストはほぼゼロ。

### 実装方針

H8-1 の守備位置バッジと同列に、もしくは結果ラベルの右下に小さく
`2-1` `右安` などを `text-xs text-sub2` で添える。

### 受け入れ基準

- 値が null の場合は何も出さない。
- スマホ幅 375px で行が破綻しない（必要なら 2 段表示にするか、`hidden sm:inline` で表示制御）。

---

## M8-4: 試合別投手成績テーブルに「単試合 防御率」列を追加

**対象ファイル**: `app/(protected)/stats/page.tsx`

### 起票理由（提案）

現状、試合別投手成績テーブル（L687–730）には自責点と投球回が出ているが、**1試合ごとの防御率**は
ユーザーが暗算する必要がある。`gameEra = (ps.earned_runs * 21) / ps.innings_pitched` の式は
分析タブの ERA 推移グラフ（H7-3）で既に算出ロジックがあるので、テーブルにも同じ計算で 1 列追加するだけ。
登板ごとの良否を一覧で比較できるようになり、調子の波が見える化される。

### 受け入れ基準

- 投球回 0 のときは `-` 表示。
- 列追加でスマホ横スクロール幅が増えるので、`overflow-x-auto` 維持＋カラム幅は `whitespace-nowrap`。

---

## M8-5: 試合一覧に「投手成績入力済」バッジを表示

**対象ファイル**: `app/(protected)/games/page.tsx`

### 起票理由（提案）

試合一覧カード（L218–234）には打席数のサマリ（`AtBatStats`）は出るが、**投手成績の有無が一覧で分からない**。
投手で出た試合をひと目で判別したい層（兼任プレイヤー・監督）にとっては地味に重要。
カード右側に `⚾`（既登録時のみ点灯、未入力はグレー or 非表示）の小アイコンを足すだけで OK。

### 実装方針

`games` 取得クエリに `pitching_stats(id)` を join で含めるか、`select('*, at_bats(*), pitching_stats(id)')` で
存在チェックだけする。バッジ位置は既存 `AtBatStats` の隣。

### 受け入れ基準

- 投手成績がある試合だけ ⚾ バッジが点灯。
- 既存レイアウトを崩さない。

---

## M8-6: ダッシュボード「シーズン投手成績」タイトル統一＋直近登板サマリ

**対象ファイル**: `app/(protected)/dashboard/page.tsx`

### 起票理由（提案）

H8-4 でタイトルを「投手成績」に揃えるついでに、ダッシュボードの投手ブロックは
現状ハイライト指標のみで「直近の登板はいつ／どんな内容だったか」が分からない。
直近1〜2試合の登板結果（`例: 5/3 vs 巨人 6回 1失点 ○`）を 1〜2行のミニカードで表示すると、
**「次の登板への気持ちの準備」が一気に上がる**。打撃側の「最近の活躍」セクションに対応する形。

### 実装方針

`pitching_stats` を `game_date desc` で 2 件取得し、ミニリストで表示。
リンクは `/games/[id]` へ。

---

# 🟢 低優先度

## L8-1: 守備ポジション別 打撃成績（成績タブに追加）

**対象ファイル**: `app/(protected)/stats/page.tsx`

### 起票理由（提案）

H8-1 で守備位置を可視化するなら、**「守備位置ごとの打撃成績」**まで行きたい。
`allAtBats` を `fielding_position` で groupBy して、ポジション別の打席数・打率・OPS を表示する小テーブル。
「センター守備のときは集中して打てる／キャッチャーのときは疲れて打率落ちる」など、
**守備位置と打撃の相関**は本人にとって発見が多いはず。`stats/page.tsx` 既存の `FIELDING_POSITIONS` を流用できる。

---

## L8-2: 投手成績にもシェア用コピー文をテーマ別に最適化

**対象ファイル**: `app/(protected)/stats/page.tsx`

### 起票理由（提案）

H8-5 で実装するコピーテキストを、**チームテーマ（HNF/HTG/TYS/TRG）ごと**に
プリセット文（絵文字・ハッシュタグ・チーム名フレーズ）を切り替えられるようにする。
打撃側はまだ ABEMA 限定なので、両方まとめて「テーマ × 指標カテゴリ別の文言テーブル」を作って共通化する。

---

## L8-3: 球速・球種別入力（任意）と平均球速サマリの土台

**対象ファイル**: DB マイグレーション + `pitching/page.tsx`

### 起票理由（提案）

スピードガン持ちのチームや、球種記録したい本格派ユーザーのために、
`pitching_pitches` テーブル（任意）を追加して球種別／球速分布のサマリを表示する。
**入力は任意**で、入力しないユーザーには既存 UI と完全互換。
将来「球速分布ヒストグラム」「球種別 被打率」など分析タブの拡張余地が大きい。

---

## L8-4: 試合サマリに「ハイライト打席ピン留め」

**対象ファイル**: `app/(protected)/games/[id]/page.tsx` / DB（`at_bats.is_highlight BOOLEAN`）

### 起票理由（提案）

各試合で「自分のベストプレー」を 1 件だけ ⭐ でピン留めできる機能。
ダッシュボードの「最近の活躍」に **ピン留めされた打席を優先表示**することで、
"ハイライト集" 的な楽しみ方ができる。野球を続けるモチベーション設計として価値が高い。

---

## L8-5: 通算「QS（Quality Start）数・QS率」を追加

**対象ファイル**: `app/lib/stats.ts` / `app/(protected)/stats/page.tsx`

### 起票理由（提案）

QS = 6 回以上自責 3 以下（プロ基準）。草野球は 7 イニング制が多いため、
**「6回以上 自責 3 以下」または「全イニング完投で自責 3 以下」**で簡易判定し、QS 回数と QS 率を表示。
先発投手の安定性指標として、防御率より直感的にわかりやすい。ⓘ で計算式の解説必須。

---

## L8-6: PDF（A4 1枚）スタッツシート エクスポート

**対象ファイル**: `app/(protected)/stats/page.tsx` ほか

### 起票理由（提案）

シーズン終了時や、入団テスト・トライアウト用に **「印刷して持っていける」自分の成績シート**を
PDF でダウンロードできる機能。ヘッダーにチーム名・名前・ポジション、本文に打撃成績／投手成績／
直近10試合のミニチャートを A4 1枚レイアウトで配置。`html2pdf.js` または `react-pdf` で実装可能。
草野球プレイヤーにとって "自分のスタッツシート" を物理的に持てる体験は、サービス愛着の決定打になる。

---

## 全タスク優先度サマリー

| ID | 内容 | 優先度 | ステータス |
|---|---|---|---|
| H8-1 | 試合サマリ打席リストにポジション表示 | 🔴 高 | ✅ 完了 |
| H8-2 | 投手成績「FIP」に ⓘ ツールチップで解説 | 🔴 高 | ✅ 完了 |
| H8-3 | 投手成績に「被打率」「K/BB」「WHIP」追加（解説 ⓘ 付き） | 🔴 高 | ✅ 完了 |
| H8-4 | 「シーズン投手成績」→「投手成績」リネーム | 🔴 高 | ✅ 完了 |
| H8-5 | 投手成績タブに CSV ダウンロード／コピー追加 | 🔴 高 | ✅ 完了 |
| H8-6 | 試合サマリのアクションボタン「投手成績」→「投球入力」ラベル変更 | 🔴 高 | ✅ 完了 |
| H8-7 | 試合サマリページ上部に前後ゲームナビゲーション追加 | 🔴 高 | ✅ 完了 |
| H8-8 | 打席入力ページ上部に前後ゲームナビゲーション追加 | 🔴 高 | ✅ 完了 |
| H8-9 | 投球入力ページ上部に前後ゲームナビゲーション追加 | 🔴 高 | ✅ 完了 |
| H8-10 | 試合編集ページ上部に前後ゲームナビゲーション追加 | 🔴 高 | ✅ 完了 |
| H8-11 | 試合一覧「投手成績入力済」バッジ表記を「投球入力済」に修正 | 🔴 高 | ✅ 完了 |
| H8-12 | 試合サマリページ上部の前後ナビ確認・追加 | 🔴 高 | ✅ 完了 |
| H8-13 | 打席入力ページ上部の前後ナビ確認・追加 | 🔴 高 | ✅ 完了 |
| H8-14 | 投球入力ページ上部の前後ナビ確認・追加 | 🔴 高 | ✅ 完了 |
| H8-15 | 試合編集ページ上部の前後ナビ確認・追加 | 🔴 高 | ✅ 完了 |
| H8-16 | 打席入力ページに「投球入力」「試合サマリー」ナビボタン追加 | 🔴 高 | ✅ 完了 |
| H8-17 | 投球入力ページに「打席入力」「試合サマリー」ナビボタン追加 | 🔴 高 | ✅ 完了 |
| M8-1 | 指標解説辞書を `lib/statTooltips.ts` に共通化 | 🟡 中 | ✅ 完了 |
| M8-2 | 試合サマリ アクションボタンを「未入力／編集」で出し分け | 🟡 中 | ✅ 完了 |
| M8-3 | 打席リストに最終カウント／打球方向バッジ追加 | 🟡 中 | ✅ 完了 |
| M8-4 | 試合別投手成績テーブルに「単試合防御率」列追加 | 🟡 中 | ✅ 完了 |
| M8-5 | 試合一覧に「投手成績入力済」バッジ表示 | 🟡 中 | ✅ 完了 |
| M8-6 | ダッシュボード タイトル統一＋直近登板サマリ | 🟡 中 | ✅ 完了 |
| L8-1 | 守備ポジション別 打撃成績集計 | 🟢 低 | ⬜ 未完了 |
| L8-2 | 投手成績シェア用コピー文をテーマ別最適化 | 🟢 低 | ⬜ 未完了 |
| L8-3 | 球速・球種別入力（任意）と平均球速サマリの土台 | 🟢 低 | ⬜ 未完了 |
| L8-4 | ハイライト打席ピン留め機能 | 🟢 低 | ⬜ 未完了 |
| L8-5 | QS（Quality Start）数・QS 率を追加 | 🟢 低 | ⬜ 未完了 |
| L8-6 | PDF（A4 1枚）スタッツシートエクスポート | 🟢 低 | ⬜ 未完了 |
