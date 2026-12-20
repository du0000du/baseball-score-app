# 改修プロンプト第十弾 — ベボレコ移行支援：試合一括登録機能

> **対象**: Next.js 14 App Router / Supabase / Tailwind  
> **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\01_野球スコアアプリ\app\`  
> **DB変更**: なし（既存 `games` テーブルのみ使用・スキーマ変更不要）  
> **デプロイ**: `DEPLOY.md` のテンプレートに従いスクリプトを作成してデプロイまで完了させること。

---

## ⚠️ 全体方針・注意事項（必ず守ること）

1. **DB・スキーマ無変更原則**: Supabase のテーブル構造・カラム・RLS ポリシーに一切手を加えない。フロントエンドのみで完結させること。
2. **機能まとめリリース**: 関連する改修は同一コミット・同一デプロイにまとめ、後から「どのコミットで何が変わったか」を追跡しやすくする。
3. **疎結合設計**: 新コンポーネントは props のみで親と通信し、グローバル state・Context・サードパーティ状態管理は新たに導入しない。
4. **デザイントークン厳守**: ハードコードカラー（`bg-blue-500` 等）は一切使わない。`CLAUDE_HANDBOOK.md` Section 5 のトークン表に従う。
5. **既存機能への影響を最小化**: 新ページは独立ルートとして追加し、既存ページの改修は最小限にとどめる。
6. **INSERT のみ**: 一括登録はすべて INSERT 操作。既存データの UPDATE・DELETE は行わない。

---

## 課題分析（MECE）

### 問題の構造

```
移行作業の時間コスト（ベボレコ → このアプリ）
│
├── A. データ量の問題
│   └── 試合数が多い（数十〜数百件）
│       → 1件ずつフォームで入力 = N × 入力時間
│
├── B. 入力速度の問題
│   ├── B1. 1フォーム = 1試合 の制約（画面遷移が毎回発生）
│   └── B2. 同じ対戦相手・球場を繰り返し入力する手間
│
└── C. データ変換の問題
    ├── C1. ベボレコのフォーマット ≠ このアプリのフォーマット
    └── C2. 勝敗表現・日付表現の揺れ（○/勝/win, R6/2024 等）
```

### 解決策の空間（MECE）

```
一括登録ソリューション
│
├── 1. 自動取込系（ファイルベース）       ← A・C を解決
│   └── R-1: CSV/TSV インポート機能
│       ├── ベボレコのエクスポートデータを直接活用
│       ├── カラムマッピング UI（ヘッダー → アプリフィールド）
│       ├── プレビューテーブル（取込内容の事前確認）
│       └── バッチ INSERT + 結果レポート（成功/エラー行別）
│
├── 2. 手入力高速化系                     ← A・B1 を解決
│   └── R-2: 複数行一括入力フォーム（スプレッドシート型）
│       ├── 画面遷移なしで複数試合を一度に入力
│       ├── 最大 50 行（UX ガイドライン）
│       └── 空行スキップ + エラー行ハイライト
│
└── 3. テンプレート再利用系               ← B2 を解決
    └── R-3: 試合複製機能
        ├── 詳細ページから「複製して新規登録」ボタン追加
        └── URL パラメータ ?copy=<id> で対戦相手・球場を引き継ぎ
```

### 優先度・実装コスト

| ID | 内容 | 優先度 | 実装コスト | 効果 |
|---|---|---|---|---|
| R-1 | CSV/TSV インポート | 🔴 高 | 中 | ベボレコのエクスポートデータを直接活用できれば一気に解決 |
| R-2 | 複数行一括入力フォーム | 🔴 高 | 中 | エクスポートが使えない場合の最良代替・手入力でも圧倒的に高速 |
| R-3 | 試合複製機能 | 🟡 中 | 低 | 同一チームと多数対戦する場合に効果大・実装コスト最小 |

---

## 🔴 優先度：高

---

━━━━━━━━━━━━━━━━
【R-1】🔴 優先度：高
CSV/TSV ファイル一括インポート機能
新規ファイル: `app/(protected)/games/import/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

ベボレコのエクスポートデータや手元の Excel・Numbers で管理していた試合記録を CSV としてアップロードし、一括で games テーブルに登録できる機能。CSV のヘッダー名が何であれカラムマッピング UI で対応できるため、どんな形式でも取り込める。

### 実装前の必須確認事項

実装前に必ず以下を Read して現在の構造を確認すること：
- `app/(protected)/games/new/page.tsx`（フォームの INSERT 実装）
- `app/(protected)/games/page.tsx`（一覧ページ：インポートへの導線を追加する）

### 画面フロー

```
① ファイル選択（.csv / .tsv / .txt）
       ↓
② ヘッダー検出 → カラムマッピング UI 表示
       ↓
③ プレビューテーブル（先頭5件）+ バリデーションエラー表示
       ↓
④「登録する（N件）」ボタン → Supabase バッチ INSERT
       ↓
⑤ 結果レポート（成功 N件・スキップ M件・エラー K行の詳細）
```

### 実装内容

#### ① ページ構成

```
app/(protected)/games/import/
  └── page.tsx   ← 'use client'
```

ページの状態:
```tsx
type ImportStep = 'upload' | 'mapping' | 'preview' | 'result'

const [step, setStep] = useState<ImportStep>('upload')
const [rawRows, setRawRows] = useState<Record<string, string>[]>([])
const [headers, setHeaders] = useState<string[]>([])
const [mapping, setMapping] = useState<Record<string, string>>({})
// mapping: { csvHeader: appField }  例: { "日付": "game_date", "相手": "opponent" }
const [previewRows, setPreviewRows] = useState<ParsedGame[]>([])
const [importResult, setImportResult] = useState<{ ok: number; skipped: number; errors: string[] } | null>(null)
```

#### ② CSV パース（Papa Parse を使用）

Papa Parse は Next.js で CDN から使用できる（`<Script>` タグは不要・npm ライブラリとして使用）。ただし外部ライブラリを追加したくない場合は、以下の簡易パーサーで代替可能：

```tsx
function parseCSV(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return { headers: [], rows: [] }
  // 先頭行: ヘッダー
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''))
  const rows = lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
    const row: Record<string, string> = {}
    headers.forEach((h, i) => { row[h] = vals[i] ?? '' })
    return row
  })
  return { headers, rows }
}
```

TSV（タブ区切り）にも対応する場合はセパレータを自動検出:
```tsx
function detectSeparator(text: string): ',' | '\t' {
  const firstLine = text.split(/\r?\n/)[0]
  return firstLine.includes('\t') ? '\t' : ','
}
```

#### ③ カラムマッピング UI

アプリ側のフィールド定義：
```tsx
const APP_FIELDS = [
  { value: 'game_date',  label: '試合日（必須）', required: true },
  { value: 'opponent',   label: '対戦相手（必須）', required: true },
  { value: 'result',     label: '勝敗（win/loss/draw または 勝/負/引）', required: false },
  { value: 'score_us',   label: '自チームスコア', required: false },
  { value: 'score_them', label: '相手スコア', required: false },
  { value: 'stadium',    label: '球場名', required: false },
  { value: 'notes',      label: 'メモ', required: false },
  { value: '_skip',      label: '（使用しない）', required: false },
] as const
```

ヘッダー名から自動マッピングを推測する（ユーザーの手間を省く）：
```tsx
function autoDetectMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {}
  const rules: [RegExp, string][] = [
    [/日付|date|試合日|ゲーム日/i, 'game_date'],
    [/相手|opponent|対戦相手|チーム/i, 'opponent'],
    [/結果|勝敗|result|勝ち負け/i, 'result'],
    [/自.*(点|スコア)|得点|score_us|自チーム/i, 'score_us'],
    [/相手.*(点|スコア)|失点|score_them|被得点/i, 'score_them'],
    [/球場|stadium|グラウンド|会場|フィールド/i, 'stadium'],
    [/メモ|notes|note|備考|コメント/i, 'notes'],
  ]
  headers.forEach(h => {
    for (const [pattern, field] of rules) {
      if (pattern.test(h)) { mapping[h] = field; break }
    }
    if (!mapping[h]) mapping[h] = '_skip'
  })
  return mapping
}
```

UI（カラムマッピング画面）：
```tsx
<table className="w-full text-sm border-collapse">
  <thead>
    <tr className="border-b border-s2">
      <th className="text-left py-2 px-3 text-sub2 font-medium">CSV の列名</th>
      <th className="text-left py-2 px-3 text-sub2 font-medium">対応するフィールド</th>
      <th className="text-left py-2 px-3 text-sub2 font-medium">サンプル値</th>
    </tr>
  </thead>
  <tbody>
    {headers.map(h => (
      <tr key={h} className="border-b border-s2">
        <td className="py-2 px-3 text-main font-medium">{h}</td>
        <td className="py-2 px-3">
          <select
            value={mapping[h] ?? '_skip'}
            onChange={e => setMapping(prev => ({ ...prev, [h]: e.target.value }))}
            className="text-sm border border-s2 rounded-lg px-2 py-1 bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme"
          >
            {APP_FIELDS.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </td>
        <td className="py-2 px-3 text-sub2 text-xs">{rawRows[0]?.[h] ?? ''}</td>
      </tr>
    ))}
  </tbody>
</table>
```

#### ④ データ変換・バリデーション

試合日の正規化（多様な形式に対応）：
```tsx
function normalizeDate(v: string): string | null {
  const s = v.trim()
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  // YYYY/MM/DD または YYYY.MM.DD
  const slash = s.match(/^(\d{4})[\/.](\d{1,2})[\/.](\d{1,2})$/)
  if (slash) return `${slash[1]}-${slash[2].padStart(2,'0')}-${slash[3].padStart(2,'0')}`
  // YYYYMMDD
  if (/^\d{8}$/.test(s)) return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`
  // 令和 (R6/6/1 → 2024-06-01)
  const reiwa = s.match(/^[Rr令](\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{1,2})$/)
  if (reiwa) {
    const year = 2018 + parseInt(reiwa[1])
    return `${year}-${reiwa[2].padStart(2,'0')}-${reiwa[3].padStart(2,'0')}`
  }
  return null
}
```

勝敗の正規化：
```tsx
function normalizeResult(v: string): 'win' | 'loss' | 'draw' | null {
  const s = v.trim().toLowerCase()
  if (['win', '勝', '○', 'w', '勝利', '勝ち', '1'].includes(s)) return 'win'
  if (['loss', '負', '●', 'l', '敗北', '敗け', '敗', '0'].includes(s)) return 'loss'
  if (['draw', '引', '△', 'd', '引分', '引き分け', 'tie'].includes(s)) return 'draw'
  return null
}
```

行変換関数：
```tsx
type ParsedGame = {
  game_date: string
  opponent: string
  result: 'win' | 'loss' | 'draw'
  score_us: number
  score_them: number
  stadium: string | null
  notes: string | null
  season: number
  _rowIndex: number   // エラー報告用（CSV の元の行番号）
  _error?: string     // バリデーションエラーメッセージ
}

function parseRow(row: Record<string, string>, mapping: Record<string, string>, rowIndex: number): ParsedGame {
  const get = (field: string) => {
    const key = Object.entries(mapping).find(([, v]) => v === field)?.[0]
    return key ? (row[key] ?? '').trim() : ''
  }
  const errors: string[] = []

  const rawDate = get('game_date')
  const game_date = normalizeDate(rawDate) ?? ''
  if (!game_date) errors.push(`試合日が不正: "${rawDate}"`)

  const opponent = get('opponent')
  if (!opponent) errors.push('対戦相手が空です')

  const rawResult = get('result')
  const result = normalizeResult(rawResult) ?? 'draw'
  // result は任意フィールドなのでエラーにはしない（デフォルト: draw）

  const score_us   = Math.max(0, Math.min(99, parseInt(get('score_us') || '0') || 0))
  const score_them = Math.max(0, Math.min(99, parseInt(get('score_them') || '0') || 0))
  const stadium    = get('stadium') || null
  const notes      = get('notes') || null
  const season     = game_date ? parseInt(game_date.slice(0, 4)) : new Date().getFullYear()

  return {
    game_date, opponent, result, score_us, score_them, stadium, notes, season,
    _rowIndex: rowIndex,
    _error: errors.length > 0 ? errors.join(' / ') : undefined,
  }
}
```

#### ⑤ プレビュー画面

```tsx
// 全件のパース結果を表示（エラー行は赤枠）
// 先頭5件 + 残り件数表示で UI の重さを軽減
const validRows   = previewRows.filter(r => !r._error)
const invalidRows = previewRows.filter(r => r._error)

// 空行スキップ: game_date と opponent がともに空の行は自動除外（カウントしない）
```

#### ⑥ バッチ INSERT

```tsx
const handleImport = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const insertRows = validRows.map(r => ({
    user_id:    user.id,
    game_date:  r.game_date,
    opponent:   r.opponent,
    result:     r.result,
    score_us:   r.score_us,
    score_them: r.score_them,
    stadium:    r.stadium,
    notes:      r.notes,
    season:     r.season,
  }))

  // Supabase は配列を渡すと 1回の API コールで一括 INSERT できる
  const { error } = await supabase.from('games').insert(insertRows)

  if (error) {
    // 全件失敗時はエラーを表示（部分失敗は発生しない）
    setImportResult({ ok: 0, skipped: invalidRows.length, errors: [`DB エラー: ${error.message}`] })
  } else {
    setImportResult({
      ok: insertRows.length,
      skipped: invalidRows.length,
      errors: invalidRows.map(r => `行 ${r._rowIndex + 2}: ${r._error}`),
    })
    setStep('result')
  }
}
```

#### ⑦ 試合一覧ページへの導線追加

`app/(protected)/games/page.tsx` の「試合を登録」ボタン付近に「一括インポート」リンクを追加：

```tsx
// 既存の「新しい試合を登録」ボタンの隣または下に追加
<Link
  href="/games/import"
  className="text-xs border border-s2 text-sub2 rounded-lg px-3 py-1.5 hover:text-main hover:bg-lv2 transition-colors"
>
  📁 CSV で一括登録
</Link>
```

### 注意

- ファイルは全てクライアントサイドで処理（サーバーに送信しない）
- 100行を超えるデータは 50件ずつ分割して INSERT することを推奨（Supabase のペイロード制限対策）
- 重複チェックは行わない（同一試合が2回登録されても許容する設計）

---

━━━━━━━━━━━━━━━━
【R-2】🔴 優先度：高 ✅ 完了（2026-05-14 / commit `db49d4e`）
複数行一括入力フォーム（スプレッドシート型）
新規ファイル: `app/(protected)/games/bulk-new/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

ベボレコにエクスポート機能がない・CSV 形式が不明・手元にデータがない場合でも、スプレッドシート風の入力フォームを使えば画面遷移なしに複数試合を一度に入力できる。ベボレコを見ながら手入力する場合でも、通常の 1件ずつ登録に比べて大幅に速い。

### 実装前の必須確認事項

実装前に必ず以下を Read して現在の構造を確認すること：
- `app/(protected)/games/new/page.tsx`（既存フォームの INSERT 実装・バリデーション参照）
- `app/(protected)/games/_components/DateScrollPicker.tsx`（日付ピッカーコンポーネント）

### 実装内容

#### ① ページ構成

```
app/(protected)/games/bulk-new/
  └── page.tsx   ← 'use client'
```

#### ② 行データの型定義

```tsx
type BulkRow = {
  id: string  // クライアントサイドの一意キー（crypto.randomUUID() で生成）
  game_date: string
  opponent: string
  result: 'win' | 'loss' | 'draw'
  score_us: string
  score_them: string
  stadium: string
  notes: string
}

function createEmptyRow(): BulkRow {
  return {
    id: crypto.randomUUID(),
    game_date: new Date().toISOString().split('T')[0],
    opponent: '',
    result: 'win',
    score_us: '0',
    score_them: '0',
    stadium: '',
    notes: '',
  }
}

const [rows, setRows] = useState<BulkRow[]>(() => Array.from({ length: 5 }, createEmptyRow))
```

#### ③ テーブル型入力 UI

```tsx
// スマホでは横スクロール可能なテーブルとして表示
<div className="overflow-x-auto -mx-4 px-4">
  <table className="min-w-[700px] w-full text-sm border-collapse">
    <thead>
      <tr className="border-b border-s2 text-sub2 text-xs font-medium">
        <th className="text-left py-2 px-2 whitespace-nowrap">試合日</th>
        <th className="text-left py-2 px-2 whitespace-nowrap">対戦相手 *</th>
        <th className="text-left py-2 px-2 whitespace-nowrap">球場</th>
        <th className="text-left py-2 px-2 whitespace-nowrap">勝敗</th>
        <th className="text-center py-2 px-2 whitespace-nowrap">自</th>
        <th className="text-center py-2 px-2 whitespace-nowrap">相</th>
        <th className="text-left py-2 px-2 whitespace-nowrap">メモ</th>
        <th className="w-8"></th>
      </tr>
    </thead>
    <tbody>
      {rows.map((row, i) => (
        <BulkRow key={row.id} row={row} index={i} onChange={updateRow} onRemove={removeRow} />
      ))}
    </tbody>
  </table>
</div>

<div className="flex items-center justify-between mt-4">
  <button
    type="button"
    onClick={() => setRows(prev => [...prev, createEmptyRow()])}
    disabled={rows.length >= 50}
    className="text-sm text-theme border border-theme/40 rounded-lg px-4 py-2 hover:bg-theme/10 transition-colors disabled:opacity-40"
  >
    ＋ 行を追加
  </button>
  <span className="text-xs text-sub2">{rows.length} 行 / 最大 50 行</span>
</div>
```

#### ④ 行コンポーネント（BulkRow）

```tsx
// 各セルはシンプルな input/select で構成
// 試合日は text input（YYYY-MM-DD）とする（DateScrollPicker はスペース効率が悪いため）
// エラー行は行全体に ring-2 ring-neg を付与

type BulkRowProps = {
  row: BulkRow
  index: number
  onChange: (id: string, key: keyof BulkRow, value: string) => void
  onRemove: (id: string) => void
  error?: string
}
```

各セルのクラス例：
```tsx
const CELL_INPUT = 'w-full border border-s2 rounded px-2 py-1.5 text-sm bg-lv1 text-main focus:outline-none focus:ring-1 focus:ring-theme'
```

#### ⑤ バリデーション・一括 INSERT

```tsx
const handleSubmit = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  // 空行（opponent が空）はスキップ
  const activeRows = rows.filter(r => r.opponent.trim() !== '')
  if (activeRows.length === 0) { setError('対戦相手を1件以上入力してください'); return }

  // バリデーション
  const rowErrors: Record<string, string> = {}
  activeRows.forEach(r => {
    if (!r.opponent.trim()) rowErrors[r.id] = '対戦相手は必須です'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.game_date)) rowErrors[r.id] = '日付の形式が不正です (YYYY-MM-DD)'
  })
  if (Object.keys(rowErrors).length > 0) { setRowErrors(rowErrors); return }

  const insertRows = activeRows.map(r => ({
    user_id:    user.id,
    game_date:  r.game_date,
    opponent:   r.opponent.trim(),
    result:     r.result,
    score_us:   parseInt(r.score_us) || 0,
    score_them: parseInt(r.score_them) || 0,
    stadium:    r.stadium.trim() || null,
    notes:      r.notes.trim() || null,
    season:     parseInt(r.game_date.slice(0, 4)),
  }))

  setLoading(true)
  const { error: dbError } = await supabase.from('games').insert(insertRows)
  setLoading(false)

  if (dbError) { setError('登録に失敗しました。もう一度お試しください。'); return }
  router.push('/games')
}
```

#### ⑥ 試合一覧ページへの導線追加

R-1 と同様に `games/page.tsx` の登録ボタン付近に追加：

```tsx
<Link
  href="/games/bulk-new"
  className="text-xs border border-s2 text-sub2 rounded-lg px-3 py-1.5 hover:text-main hover:bg-lv2 transition-colors"
>
  📝 複数件まとめて登録
</Link>
```

### 注意

- 最大 50 行のガイドラインはソフトリミット（disabled で追加を制限するが、既存行の削除は常に可）
- テーブルはスマホで横スクロール（`overflow-x-auto`）させる設計とする
- 試合日の入力は `<input type="date">` ではなく `type="text" placeholder="2025-06-15"` で実装し、iOS zoom を回避しつつ直接入力を許可する（DateScrollPicker はテーブルセル内では幅を取りすぎるため使用しない）

---

## 🟡 優先度：中

---

━━━━━━━━━━━━━━━━
【R-3】🟡 優先度：中 ✅ 完了（2026-05-14 / commit `db49d4e`）
試合複製機能（詳細ページから同一対戦相手を素早く再登録）
対象ファイル: `app/(protected)/games/[id]/page.tsx`・`app/(protected)/games/new/page.tsx`
━━━━━━━━━━━━━━━━

### 背景

同じリーグの対戦相手と何度も試合を重ねる場合、毎回「対戦相手名・球場名」を入力するのが手間。既存の試合詳細ページから「この試合を複製して新規登録」ボタンを押すと、対戦相手・球場を引き継いだ状態で試合登録フォームを開ける機能。ベボレコ移行時だけでなく、通常運用でも恒久的に有用。

### 実装前の必須確認事項

実装前に必ず以下を Read して現在の構造を確認すること：
- `app/(protected)/games/[id]/page.tsx`（詳細ページのヘッダー部分）
- `app/(protected)/games/new/page.tsx`（既存フォームの state 初期化部分）

### 実装内容

#### ① 詳細ページに「複製して登録」ボタンを追加

`app/(protected)/games/[id]/page.tsx` のヘッダー行に追加：

```tsx
// 既存の「← 試合一覧」「＋ 新しい試合を登録」が並ぶ行の隣に追加
<Link
  href={`/games/new?copy=${game.id}`}
  className="text-xs bg-lv2 text-main border border-s2 rounded-lg px-3 py-1.5 font-medium hover:bg-lv1 transition-colors"
>
  複製して登録
</Link>
```

#### ② 試合登録フォームで ?copy パラメータを受け取り

`app/(protected)/games/new/page.tsx` に以下を追加：

```tsx
import { useSearchParams } from 'next/navigation'

// コンポーネント内
const searchParams = useSearchParams()
const copyFromId = searchParams.get('copy')

useEffect(() => {
  if (!copyFromId) return
  supabase
    .from('games')
    .select('opponent, stadium')
    .eq('id', copyFromId)
    .single()
    .then(({ data }) => {
      if (data) {
        setForm(prev => ({
          ...prev,
          opponent: data.opponent ?? '',
          stadium: data.stadium ?? '',
        }))
      }
    })
}, [copyFromId, supabase])
```

#### ③ UI フィードバック

コピー元がある場合、フォームのタイトルに「（○○戦を複製中）」と表示してユーザーに明示する：

```tsx
{copyFromId && (
  <p className="text-xs text-theme bg-theme/10 rounded-lg px-3 py-1.5 mb-4">
    対戦相手・球場を引き継いでいます。日付・スコア・勝敗を入力してください。
  </p>
)}
```

### 注意

- `?copy=<id>` は対戦相手と球場のみを引き継ぐ。日付・スコア・勝敗・メモは引き継がない。
- セキュリティ: `select` は user_id フィルターなしで取得するが、結果は opponent と stadium のみ（RLS で他ユーザーの games は参照できないことを前提とする）。
- DB 変更不要・新コンポーネント不要。

---

## デプロイ計画

### Step 10a（R-1 CSV インポート / 新規ページ）
```
コミット: feat: CSV/TSV bulk import for games (R-1)
スクリプト: push-step10a.sh / run-step10a.bat
対象ファイル:
  app/(protected)/games/import/page.tsx         ← 新規
  app/(protected)/games/page.tsx                ← 導線追加
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 10b（R-2 複数行一括入力 / 新規ページ）✅ 完了（2026-05-14 / commit `db49d4e`）
```
コミット: feat: bulk game entry form (R-2), game duplicate shortcut (R-3), bulk-new link on games list
スクリプト: push-step10b.sh / run-step10b.bat
対象ファイル:
  app/(protected)/games/bulk-new/page.tsx       ← 新規（R-2）
  app/(protected)/games/[id]/page.tsx           ← 複製ボタン追加（R-3）
  app/(protected)/games/new/page.tsx            ← ?copy パラメータ対応（R-3）
  app/(protected)/games/page.tsx                ← 一括登録導線追加（R-2）
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

### Step 10c（R-3 試合複製 / 既存ページ改修）
```
コミット: feat: duplicate game shortcut (R-3)
スクリプト: push-step10c.sh / run-step10c.bat
対象ファイル:
  app/(protected)/games/[id]/page.tsx           ← 複製ボタン追加
  app/(protected)/games/new/page.tsx            ← ?copy パラメータ対応
  app/(protected)/layout.tsx
  app/globals.css
  tailwind.config.ts
```

---

## 実装者へのメモ

- **ベボレコのエクスポート形式が不明な場合**: R-1 のカラムマッピング UI があるため、どんな CSV でも対応可能。実際のエクスポートファイルを入手できた場合は `autoDetectMapping` の自動検出ルールにベボレコ固有のヘッダー名を追加するとよい。
- **実装順序の推奨**: R-3（複製）→ R-2（一括入力）→ R-1（CSV）の順が実装コスト低い順。ただし移行効果はR-1が最大のため、ベボレコのエクスポートを試してから優先度を判断する。
- **データ件数が多い場合（100件超）**: `supabase.from('games').insert(rows)` は 50件ずつ分割して実行することを推奨。Supabase の HTTP ペイロード上限（約 1MB）に引っかかる可能性があるため。
