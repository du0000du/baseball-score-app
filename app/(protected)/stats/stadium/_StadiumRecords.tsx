'use client'

// 球場別の成績。球場を探す → その球場での打撃・投手・過去の試合を見る。
// 選んだ球場は URL に持つので、戻るボタンで一覧へ戻れる（?name=球場 / ?q=検索語&all=1 はまとめて表示）
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ChevronLeft, ChevronRight, CloudRain, Layers, Search, Sun, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { calcBattingStats, fmtAvg, fmtDec, fmtERA, formatIP } from '@/lib/stats'
import { todayJst } from '@/lib/date'
import { stadiumKey } from '@/lib/hitting-insights'
import type { AtBat, Game, PitchingStat } from '@/lib/supabase/types'
import {
  battingVerdict, materials, MIN_AB, MIN_OUTS, pitchingVerdict, recordOf, searchStadiums, shortDate, stadiumList, toRecordGames,
  type RecordGame, type StadiumRecord, type Verdict,
} from '@/lib/stadium-record'
import BackLink from '@/app/(protected)/_components/ui/BackLink'

const CARD = 'rounded-xl border border-s2 bg-lv1 p-4'
const H2 = 'text-sm font-semibold text-main'
const PATH = '/stats/stadium'
const fmtOps = (v: number | null) => fmtDec(v, 3).replace(/^0/, '')

/** 画面の読み直しをせずに URL だけ変える（Next.js が useSearchParams に反映する） */
function go(params: Record<string, string>, replace = false) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '')).toString()
  window.history[replace ? 'replaceState' : 'pushState'](null, '', q ? `${PATH}?${q}` : PATH)
  if (!replace) window.scrollTo({ top: 0 })
}

export default function StadiumRecords() {
  const params = useSearchParams()
  const [games, setGames] = useState<RecordGame[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [g, p] = await Promise.all([
      supabase.from('games').select('*, at_bats(*)').order('game_date', { ascending: true }),
      supabase.from('pitching_stats').select('*'),
    ])
    // 片方だけ読めた状態で出すと「登板なし」などと誤って見えるので、両方そろったときだけ表示する
    if (g.error || p.error) { setFailed(true); return }
    setGames(toRecordGames(g.data as (Game & { at_bats: AtBat[] })[], p.data as PitchingStat[]))
  }, [])
  useEffect(() => { load() }, [load])

  const list = useMemo(() => stadiumList(games ?? []), [games])
  // 入力中の文字は画面側で持つ（URL から戻すと、日本語の変換中に文字が崩れる）。URL へは球場を選ぶときに書く
  const [text, setText] = useState(params.get('q') ?? '')
  const all = params.get('all') === '1'
  const query = all ? params.get('q') ?? '' : text
  const pick = (next: Record<string, string>) => { go({ q: text }, true); go({ q: text, ...next }) }
  const name = params.get('name') ?? ''
  const found = useMemo(() => (query.trim() ? searchStadiums(list, query) : list), [list, query])

  if (failed) {
    return (
      <Shell>
        <div role="alert" className={`${CARD} py-10 text-center text-sm text-main`}>
          <p>成績を読み込めませんでした。</p>
          <button type="button" onClick={() => { setFailed(false); load() }} className="btn mt-3 min-h-11 px-5 rounded-lg border border-s2 font-semibold text-theme">もう一度読み込む</button>
        </div>
      </Shell>
    )
  }
  if (!games) return <Shell><div role="status" className={`${CARD} h-64 flex items-center justify-center text-sm text-sub2`}>読み込み中...</div></Shell>

  const one = name ? list.find(s => s.key === stadiumKey(name)) : undefined
  if (name || (all && found.length > 0)) {
    const picked = name ? (one ? [one] : []) : found
    return (
      <Detail
        title={name ? one?.name ?? name : `「${query.trim()}」の${found.length}球場`}
        names={name ? [] : found.map(s => s.name)}
        here={recordOf(picked.flatMap(s => s.games))}
        all={recordOf(games)}
        onBack={() => go({ q: text })}
      />
    )
  }

  return (
    <Shell>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-sub2" aria-hidden />
        <input
          type="text" inputMode="search" enterKeyHint="search" autoComplete="off" aria-label="球場名で検索"
          value={query} onChange={e => setText(e.target.value)} placeholder="球場名で検索（例：駒沢）"
          className="w-full min-h-12 rounded-xl border border-s2 bg-lv1 pl-10 pr-11 text-base text-main placeholder:text-sub2 focus:outline-none focus:ring-2 focus:ring-theme"
        />
        {query && (
          <button type="button" aria-label="検索をやめる" onClick={() => setText('')} className="absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center text-sub1">
            <X className="h-5 w-5" aria-hidden />
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div className={`${CARD} py-12 text-center text-sm text-sub2`}>試合に球場を登録すると、ここに球場別の成績が出ます</div>
      ) : found.length === 0 ? (
        <div className={`${CARD} py-10 text-center`}>
          <p className="text-sm font-semibold text-main break-words">「{query.trim()}」での記録はありません</p>
          <p className="mt-2 text-sm text-sub1">はじめての球場なら、それが一番の言い訳になります。</p>
        </div>
      ) : (
        <>
          {query.trim() && found.length > 1 && (
            <button type="button" onClick={() => pick({ all: '1' })} className="btn flex w-full min-h-14 items-center gap-3 rounded-xl border border-theme bg-lv1 px-4 text-left">
              <Layers className="h-5 w-5 shrink-0 text-theme" aria-hidden />
              <span className="flex-1 min-w-0 text-sm font-semibold text-theme break-words">「{query.trim()}」の{found.length}球場をまとめて見る</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-theme" aria-hidden />
            </button>
          )}
          <section className="rounded-xl border border-s2 bg-lv1 px-4 py-1" aria-label="球場の一覧">
            <div className="grid grid-cols-[1fr_2.75rem_2.75rem_1rem] gap-x-2 border-b border-s2 py-2 text-right text-xs text-sub2" aria-hidden>
              <span className="text-left">{query.trim() ? `${found.length}球場` : `${found.length}球場・試合の多い順`}</span><span>打率</span><span>防御率</span><span />
            </div>
            <ul className="divide-y divide-s2">
              {found.map(s => <Row key={s.key} name={s.name} games={s.games} onPick={() => pick({ name: s.key })} />)}
            </ul>
          </section>
        </>
      )}
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <BackLink href="/stats">成績</BackLink>
        <h1 className="text-2xl font-bold text-accent">球場別の成績</h1>
        <p className="mt-1 text-sm text-sub1">試合前に、その球場での自分を振り返れます。</p>
      </div>
      {children}
    </div>
  )
}

function Row({ name, games, onPick }: { name: string; games: RecordGame[]; onPick: () => void }) {
  const r = recordOf(games)
  return (
    <li>
      <button type="button" onClick={onPick} className="grid w-full min-h-14 grid-cols-[1fr_2.75rem_2.75rem_1rem] items-center gap-x-2 py-2.5 text-right tabular-nums">
        <span className="min-w-0 text-left">
          <span className="block text-sm font-medium text-main break-words">{name}</span>
          <span className="block text-xs text-sub1">{games.length}試合・前回 {shortDate(games.at(-1)!.game_date)}</span>
        </span>
        <span className="text-sm font-semibold text-main"><span className="sr-only">打率 </span>{r.batting.avg === null ? '–' : fmtAvg(r.batting.avg)}</span>
        <span className="text-sm text-main"><span className="sr-only">防御率 </span>{r.pitching.era === null ? '–' : fmtERA(r.pitching.era)}</span>
        <ChevronRight className="h-4 w-4 text-sub2" aria-hidden />
      </button>
    </li>
  )
}

// ─── 選んだ球場 ──────────────────────────────────────────────────────────

const VERDICT: Record<Verdict, { label: string; cls: string }> = {
  good: { label: '得意', cls: 'bg-pos text-pos-t' },
  bad: { label: '苦手', cls: 'bg-neg text-neg-t' },
  even: { label: 'いつもどおり', cls: 'bg-lv2 text-sub1' },
  few: { label: '記録が少なめ', cls: 'bg-lv2 text-sub1' },
}

function Detail({ title, names, here, all, onBack }: { title: string; names: string[]; here: StadiumRecord; all: StadiumRecord; onBack: () => void }) {
  const { good, excuse } = materials(here, all, todayJst())
  const b = here.batting, cb = all.batting, p = here.pitching, cp = all.pitching
  const pit = here.games.flatMap(g => g.pitching)
  const wins = pit.filter(x => x.result === 'win').length
  const losses = pit.filter(x => x.result === 'loss').length

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <button type="button" onClick={onBack} className="inline-flex min-h-11 -ml-1 items-center gap-1 pr-2 text-sm text-sub1 hover:text-main">
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden />球場を選び直す
        </button>
        <h1 className="text-2xl font-bold text-accent break-words">{title}</h1>
        {names.length > 0 && <p className="mt-1 text-xs text-sub2 break-words">{names.join('、')}</p>}
        {here.games.length > 0 && (
          <p className="mt-1 text-sm text-sub1 tabular-nums">
            {here.games.length}試合 {here.win}勝{here.loss}敗{here.draw > 0 && `${here.draw}分`}・前回 {shortDate(here.games.at(-1)!.game_date)}
          </p>
        )}
      </div>

      {here.games.length === 0 ? (
        <div className={`${CARD} py-10 text-center`}>
          <p className="text-sm font-semibold text-main">この球場での記録はありません</p>
          <p className="mt-2 text-sm text-sub1">はじめての球場なら、それが一番の言い訳になります。</p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Materials title="気持ちよく入る材料" icon={<Sun className="h-5 w-5 shrink-0 text-pos-t" aria-hidden />} items={good} empty="まだありません。今日つくりましょう。" />
            <Materials title="言い訳の材料" icon={<CloudRain className="h-5 w-5 shrink-0 text-neg-t" aria-hidden />} items={excuse} empty="見つかりません。打つしかない球場です。" />
          </div>

          <section className={CARD} aria-label="打撃成績">
            <Heading title="打撃成績" verdict={b.pa > 0 ? battingVerdict(b, cb) : null} />
            {b.pa === 0 ? <p className="py-6 text-center text-sm text-sub2">この球場での打席はまだありません</p> : (
              <>
                <Big items={[
                  { label: '打率', value: fmtAvg(b.avg), base: fmtAvg(cb.avg) },
                  { label: 'OPS', value: fmtOps(b.ops), base: fmtOps(cb.ops) },
                  { label: '本塁打', value: String(b.hrs), base: String(cb.hrs) },
                ]} />
                <Small items={[
                  ['打席', b.pa], ['打数', b.ab], ['安打', b.hits], ['二塁打', b.doubles], ['三塁打', b.triples], ['打点', b.rbi],
                  ['四死球', b.walks + b.hbp], ['三振', b.strikeouts], ['盗塁', b.sb],
                ]} />
                {b.ab < MIN_AB && <p className="mt-3 text-xs text-sub2">{MIN_AB}打数に届くと、得意・苦手が出ます。</p>}
              </>
            )}
          </section>

          <section className={CARD} aria-label="投手成績">
            <Heading title="投手成績" verdict={p.outings > 0 ? pitchingVerdict(p, cp) : null} />
            {p.outings === 0 ? <p className="py-6 text-center text-sm text-sub2">この球場での登板はまだありません</p> : (
              <>
                <Big items={[
                  { label: '防御率', value: p.era === null ? '–' : fmtERA(p.era), base: cp.era === null ? '–' : fmtERA(cp.era) },
                  { label: '投球回', value: formatIP(p.outs), base: formatIP(cp.outs) },
                  { label: '奪三振', value: String(p.k), base: String(cp.k) },
                ]} />
                <Small items={[
                  ['登板', p.outings], ['勝', wins], ['負', losses], ['被安打', p.hits], ['被本塁打', p.hrs], ['四死球', p.free],
                  ['失点', p.runs], ['自責点', p.er], ['無失点', pit.filter(x => x.runs_allowed === 0 && x.innings_pitched > 0).length],
                ]} />
                <p className="mt-3 text-xs text-sub2">防御率は7回換算です。{p.outs < MIN_OUTS && `${MIN_OUTS / 3}回に届くと、得意・苦手が出ます。`}</p>
              </>
            )}
          </section>

          <History games={here.games} showStadium={names.length > 0} />
        </>
      )}
    </div>
  )
}

function Materials({ title, icon, items, empty }: { title: string; icon: React.ReactNode; items: string[]; empty: string }) {
  return (
    <section className={CARD} aria-label={title}>
      <h2 className={`${H2} flex items-center gap-2`}>{icon}{title}</h2>
      {items.length === 0 ? <p className="mt-2 text-sm text-sub1">{empty}</p> : (
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-main marker:text-sub2">{items.map(t => <li key={t}>{t}</li>)}</ul>
      )}
    </section>
  )
}

function Heading({ title, verdict }: { title: string; verdict: Verdict | null }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className={H2}>{title}</h2>
      {verdict && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${VERDICT[verdict].cls}`}>{VERDICT[verdict].label}</span>}
    </div>
  )
}

function Big({ items }: { items: { label: string; value: string; base: string }[] }) {
  return (
    <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
      {items.map(i => (
        <div key={i.label} className="min-w-0 rounded-lg bg-lv2 px-1 py-2.5">
          <dt className="text-xs text-sub1">{i.label}</dt>
          <dd className="text-2xl font-bold text-main tabular-nums leading-tight">{i.value}</dd>
          <dd className="text-xs text-sub1 tabular-nums">通算 {i.base}</dd>
        </div>
      ))}
    </dl>
  )
}

function Small({ items }: { items: [string, number][] }) {
  return (
    <dl className="mt-3 grid grid-cols-3 gap-x-4 gap-y-1 text-sm">
      {items.map(([label, n]) => (
        <div key={label} className="flex items-baseline justify-between gap-1 border-b border-s2 py-1">
          <dt className="text-xs text-sub1 whitespace-nowrap">{label}</dt><dd className="font-semibold text-main tabular-nums">{n}</dd>
        </div>
      ))}
    </dl>
  )
}

const RESULT: Record<string, { mark: string; cls: string }> = {
  win: { mark: '○', cls: 'text-pos-t' }, loss: { mark: '●', cls: 'text-neg-t' }, draw: { mark: '△', cls: 'text-sub1' },
}

function History({ games, showStadium }: { games: RecordGame[]; showStadium: boolean }) {
  const [open, setOpen] = useState(false)
  const rows = [...games].reverse()
  const shown = open ? rows : rows.slice(0, 5)
  return (
    <section className={CARD} aria-label="この球場での試合">
      <h2 className={H2}>この球場での試合 <span className="text-xs font-normal text-sub2">新しい順</span></h2>
      <ul className="mt-1 divide-y divide-s2">
        {shown.map(g => {
          const s = calcBattingStats(g.at_bats)
          const r = RESULT[g.result]
          const lines = [
            g.at_bats.length > 0 && `打撃 ${s.ab}打数${s.hits}安打${s.hrs > 0 ? ` ${s.hrs}本塁打` : ''}${s.rbi > 0 ? ` ${s.rbi}打点` : ''}`,
            ...g.pitching.map(p => `投手 ${formatIP(p.innings_pitched)}回${p.runs_allowed}失点 ${p.strikeouts}奪三振`),
          ].filter(Boolean) as string[]
          return (
            <li key={g.id}>
              <Link href={`/games/${g.id}`} className="flex min-h-14 items-center gap-2 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-sub1 tabular-nums">{shortDate(g.game_date)}{showStadium && `・${g.stadium}`}</span>
                  <span className="block text-sm font-medium text-main break-words">vs {g.opponent}</span>
                  {(lines.length > 0 ? lines : ['成績の記録なし']).map((l, i) => <span key={i} className="block text-xs text-sub1 tabular-nums">{l}</span>)}
                </span>
                <span className="shrink-0 text-sm font-semibold text-main tabular-nums"><span className={`mr-1 ${r?.cls ?? ''}`}>{r?.mark}</span>{g.score_us}-{g.score_them}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-sub2" aria-hidden />
              </Link>
            </li>
          )
        })}
      </ul>
      {rows.length > 5 && (
        <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} className="btn mt-1 w-full min-h-11 text-sm font-medium text-theme">
          {open ? '閉じる' : `すべて見る（${rows.length}試合）`}
        </button>
      )}
    </section>
  )
}
