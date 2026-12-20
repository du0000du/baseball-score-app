# 改修プロンプト第二弾（バグ修正 + 高優先度UI改善）

> **対象**: Next.js 14 App Router / Supabase / Tailwind  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **デプロイ**: `DEPLOY.md` のテンプレートで `push-step2b.sh` + `run-step2b.bat` を作成してデプロイまで完了させてください。

---

## 優先度まとめ

| ID | 内容 | 優先度 |
|---|---|---|
| B-1 | スクロール位置が勝手に先頭に戻るバグ修正 | 🔴 高 |
| B-2 | ツールチップがスマホで2回タップ必要＋見切れる修正 | 🔴 高 |
| B-3 | 内野打球方向チャートの遊・二マーク位置ずれ修正 | 🔴 高 |
| U-1 | 成績ページのアクティブタブが再訪時にリセットされる | 🟡 中 |
| U-2 | 打席入力中に「この試合の成績」が見えない | 🟡 中 |
| U-3 | 試合一覧に試合成績の直接確認導線がない | 🟢 低 |

---

## バグ修正

━━━━━━━━━━━━━━━━
【バグ修正 B-1】🔴 優先度：高
スクロール位置が勝手に先頭に戻る
対象ファイル: `app/(protected)/_components/PageWrapper.tsx`
━━━━━━━━━━━━━━━━

**現象**
stats・games・at-bats などページ内をスクロールしていると、突然ページ先頭に飛んでしまう。

**根本原因（コードレビュー済み）**
`PageWrapper.tsx` の `useEffect` の依存配列に `children` が含まれている（28行目: `}, [pathname, children]`）。
React では Client Component（`stats/page.tsx`, `games/page.tsx` 等）が内部 state を更新するたびに新しい React element オブジェクトを生成するため、`children` の参照が変わる。
これにより「ページ遷移していないのに `children` 変化を検知 → `setDisplayedChildren(children)` でコンテンツを差し替え → ブラウザが内部要素の再マウントを DOM に反映する際にスクロール位置がリセット」という連鎖が起きている。

**修正方針**
`children` を `displayedChildren` state で保持して遷移アニメーション用にスワップする設計自体は維持しつつ、依存配列から `children` を取り除く。
- `pathname` が変わったときだけフェードアウト → `displayedChildren` 更新 → フェードインを行う
- `pathname` が変わっていない場合は `children` 変化に反応しない（スクロール位置を保つ）
- `displayedChildren` の初期値は `children` にしてよい

修正後のロジック概要:
```ts
useEffect(() => {
  if (prevPathname.current === null) {
    prevPathname.current = pathname
    setVisible(true)
    return
  }
  if (prevPathname.current !== pathname) {
    prevPathname.current = pathname
    setVisible(false)
    const t = setTimeout(() => {
      setDisplayedChildren(children)  // ← pathname変化時のみ更新
      setVisible(true)
    }, 60)
    return () => clearTimeout(t)
  }
  // pathname 変化なし → children に反応しない（スクロール保護）
}, [pathname])  // ← children を依存配列から削除

// pathname変化時にchildrenを最新化するため、別途同期
useEffect(() => {
  if (prevPathname.current === pathname) {
    setDisplayedChildren(children)
  }
}, [children, pathname])
```
※ 上記はあくまで方針。実際に実装時はロジックをよく検証してください。より簡潔な方法があればそちらで構いません。

---

━━━━━━━━━━━━━━━━
【バグ修正 B-2】🔴 優先度：高
セイバーメトリクスツールチップがスマホで2回タップしないと出ない＋見切れる
対象ファイル: `app/(protected)/stats/page.tsx`（内の `StatTooltip` コンポーネント）
━━━━━━━━━━━━━━━━

**現象**
スマホビューで ⓘ を1回タップしても表示されず2回目で出る。また表示されても画面端で見切れる。

**根本原因（コードレビュー済み）**
現在の実装は `onMouseEnter → setShow(true)` と `onClick → setShow(v => !v)` を両方持っている。スマホでは「タップ」が `mouseenter → click` の順で両方発火するため、1回のタップで true → false とキャンセルし合い、見た目上は何も起きない（2回目は mouseenter が発火しないので click だけで true になる）。
また `left-0` 固定 + `w-64` のツールチップはスマホ画面幅（375px前後）で右端を超えると見切れる。

**修正方針**
スマホとデスクトップで挙動を分離する:

- **デスクトップ（pointer: fine）**: `onMouseEnter/onMouseLeave` のホバー表示を維持。
- **スマホ（pointer: coarse / touchstart）**: `onClick` のみを使い、ツールチップの代わりに画面下部からスライドアップするモーダル（シンプルな `fixed bottom-0` パネル）で説明文を表示する。

モーダルのスタイル例:
```
fixed inset-x-0 bottom-0 z-50
bg-lv1 border-t border-s2 rounded-t-2xl p-6 shadow-2xl
```
背景タップで閉じる（`onClick` on overlay）。説明文はフォントサイズ `text-sm` で読みやすく。
デスクトップのツールチップ位置は `left-1/2 -translate-x-1/2` で中央揃えに変更し、`max-w-[90vw]` を加えて画面端での見切れを防ぐ。

---

━━━━━━━━━━━━━━━━
【バグ修正 B-3】🔴 優先度：高
内野打球方向チャートの遊・二マーク位置がおかしい
対象ファイル: `app/(protected)/_components/DirectionChart.tsx`
━━━━━━━━━━━━━━━━

**現象**
内野チャートで「遊（ショート）」の丸が三塁寄りに偏っており、「二（セカンド）」の丸が二塁ベース上に重なっている。
実際の守備位置と大きくズレているため、打球方向を正しく読み取りにくい。

**根本原因（コードレビュー済み）**
`DirectionChart.tsx` 内の `positions` 配列でショートが `(107, 112)`、セカンドが `(150, 77)` にハードコードされている。
ショートは三塁ベース(68,148)方向に偏りすぎ、セカンドは二塁ベース(150,62)のほぼ真上に置かれている。

**修正方針**
三・遊・二・一の4つのマークを、ダイアモンドの三塁→二塁→一塁を結ぶV字ライン上に等間隔で配置する。

SVGのviewBox(300×285)におけるダイアモンド頂点の座標は以下の通り（コード確認済み）:
- 三塁ベース: (68, 148)
- 二塁ベース: (150, 62)
- 一塁ベース: (232, 148)

V字パス（三塁→二塁→一塁）を3等分したときの各マーク中心座標（計算済み）:
```
三塁:   x=82,  y=150  ← 現行値を維持（三塁ベース内側）
遊撃:   x=127, y=91   ← 三塁→二塁ライン上、二塁ベース寄り2/3の地点
二塁:   x=173, y=91   ← 二塁→一塁ライン上、二塁ベース寄り1/3の地点
一塁:   x=218, y=150  ← 現行値を維持（一塁ベース内側）
```

`positions` 配列のうち `shortstop` と `second_base` の x/y を上記の値に変更するだけでよい。
投手・捕手は変更不要。

---

## UI改善（優先度：中）

━━━━━━━━━━━━━━━━
【UI改善 U-1】🟡 優先度：中
成績ページのアクティブタブが再訪時にリセットされる
対象ファイル: `app/(protected)/stats/page.tsx`
━━━━━━━━━━━━━━━━

**現象**
「試合別」「打席ログ」タブを開いてナビを移動し戻ると、常に「シーズン累計」タブに戻る。

**修正方針**
`sessionStorage` に最後に選択したタブ (`'baseball_stats_tab'` キー) を保存し、ページ再訪時に復元する。
シーズン変更時はタブをリセットしなくてよい（現在選択中タブを維持）。

---

━━━━━━━━━━━━━━━━
【UI改善 U-2】🟡 優先度：中
打席入力中に「この試合ここまでの成績」が見えない
対象ファイル: `app/(protected)/games/[id]/at-bats/page.tsx`
━━━━━━━━━━━━━━━━

**現象**
打席入力フォームを使っているとき、今の試合で何打数何安打かがわからない（入力リストをスクロールして数えるしかない）。

**修正方針**
ページ上部のタイトル行（「vs {opponent}」の下）に現試合の累計成績バッジを追加:
`{安打数}安打/{打数}打数 {本塁打}HR {打点}打点` を小さく `text-sub2` で表示。
既存の `atBats` state から計算するだけでよく、DB変更不要。リアルタイムで更新される。

---

## UI改善（優先度：低）

━━━━━━━━━━━━━━━━
【UI改善 U-3】🟢 優先度：低
試合一覧に試合成績の直接確認導線がない
対象ファイル: `app/(protected)/games/page.tsx`
━━━━━━━━━━━━━━━━

**修正方針**
各試合行にすでに表示しているスコア・対戦相手の横に、その試合の打席結果（例: `2/4 1HR`）を小さく表示する。現在の at_bats データは別クエリが必要になるため、games クエリに `at_bats(*)` を追加して計算する方法か、または既存の `score_us / score_them` 横に「打席入力」リンクを追加するだけでも可（実装コストとのバランスで判断してください）。

---

**コミットメッセージ**: `fix: scroll reset bug, tooltip mobile UX, stats tab memory, at-bat inline summary`
**デプロイ**: `push-step2b.sh` + `run-step2b.bat` を作成してデプロイまで完了させてください。
必ず `layout.tsx`, `globals.css`, `tailwind.config.ts` をスクリプトに含めること。
