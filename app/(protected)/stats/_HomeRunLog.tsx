'use client'

// 「深掘り」タブのホームラン。いつ・どこで・どの方向に打ったかを、新しい順に1本ずつ見せる。球場でしぼれる。
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, MapPin } from 'lucide-react'
import { countByStadium, homeRunKind, homeRuns, type HomeRun } from '@/lib/home-runs'
import { DIRECTION_LABELS, OUTFIELD_DIRECTION_LABELS, type Direction, type OutfieldDirection } from '@/lib/supabase/types'
import type { RecordGame } from '@/lib/stadium-record'

const CARD = 'rounded-xl border border-s2 bg-lv1 p-4'
const STADIUM_KEY = 'baseball_stats_hr_stadium'
const OUTFIELD = Object.keys(OUTFIELD_DIRECTION_LABELS) as OutfieldDirection[]
const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

/** 2026-12-23 → 12月23日（水） */
function monthDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return `${m}月${d}日（${WEEKDAYS[new Date(y, m - 1, d).getDay()]}）`
}

export default function HomeRunLog({ games }: { games: RecordGame[] }) {
  const all = useMemo(() => homeRuns(games), [games])
  const stadiums = useMemo(() => countByStadium(all), [all])
  // 試合を開いて戻っても、選んだ球場のまま見られるようにする
  const [saved, setSaved] = useState(() => (typeof window === 'undefined' ? '' : sessionStorage.getItem(STADIUM_KEY) ?? ''))
  const picked = stadiums.find(s => s.key === saved)
  const list = picked ? all.filter(h => h.stadium?.key === picked.key) : all

  if (all.length === 0) {
    return <div className={`${CARD} py-12 text-center text-sm text-sub2`}>ホームランを記録すると、ここに1本ずつ残ります</div>
  }
  const seasons = Array.from(new Set(list.map(h => h.season)))
  const choose = (key: string) => { setSaved(key); sessionStorage.setItem(STADIUM_KEY, key) }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h2 className="text-lg font-bold text-main">ホームランの記録</h2>
        <p className="mt-0.5 text-sm text-sub1">いつ、どこで、どの方向に打ったかを新しい順に並べています。全シーズンの記録です。</p>
      </div>

      {stadiums.length > 0 && (
        <select
          value={picked?.key ?? ''} aria-label="球場でしぼる" onChange={e => choose(e.target.value)}
          className="w-full h-12 rounded-xl border border-s2 bg-lv1 px-3 text-base text-main focus:outline-none focus:ring-2 focus:ring-theme"
        >
          <option value="">すべての球場（{all.length}本）</option>
          {stadiums.map(s => <option key={s.key} value={s.key}>{s.name}（{s.count}本）</option>)}
        </select>
      )}

      <Directions list={list} />

      {seasons.map(season => {
        const rows = list.filter(h => h.season === season)
        return (
          <section key={season} aria-label={`${season}年のホームラン`}>
            <h3 className="mb-2 flex items-baseline gap-2 px-1 text-sm font-semibold text-sub1">
              {season}年<span className="text-xs font-normal text-sub2">{rows.length}本</span>
            </h3>
            <ul className="divide-y divide-s2 rounded-xl border border-s2 bg-lv1">
              {rows.map(h => <Row key={h.id} hr={h} />)}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function Row({ hr }: { hr: HomeRun }) {
  // 相手の名前は長くなりやすいので最後に置く（切れるのは名前だけにする）
  const detail = [homeRunKind(hr.rbi), `第${hr.atBatNumber}打席`, `vs ${hr.opponent}`].filter(Boolean).join('・')
  return (
    <li>
      <Link href={`/games/${hr.gameId}`} className="flex items-center gap-3 px-4 py-3 hover:bg-lv2">
        <span className="w-10 shrink-0 text-center text-theme tabular-nums">
          <b className="text-xl leading-none">{hr.no}</b><span className="text-xs">号</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-main">{monthDay(hr.date)}</span>
          <span className="mt-0.5 flex items-start gap-1 text-sm text-main">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sub2" aria-hidden />
            <span className="min-w-0 break-words">{hr.stadium?.name ?? '球場の登録なし'}</span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-sub2">{detail}</span>
        </span>
        <span className="w-16 shrink-0 text-center">
          <Field direction={hr.direction} />
          <span className="block text-xs font-semibold text-main whitespace-nowrap">{hr.direction ? DIRECTION_LABELS[hr.direction] : '記録なし'}</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-sub2" aria-hidden />
      </Link>
    </li>
  )
}

/** 打った方向を示す小さなグラウンド。左右はバックネット側から見た向き */
const ANGLE: Partial<Record<Direction, number>> = { left: -38, left_center: -19, center: 0, right_center: 19, right: 38 }
function Field({ direction }: { direction: Direction | null }) {
  const angle = direction ? ANGLE[direction] : undefined
  const at = (deg: number, r: number) => [24 + r * Math.sin((deg * Math.PI) / 180), 31 - r * Math.cos((deg * Math.PI) / 180)]
  const [lx, ly] = at(-45, 25)
  const [rx, ry] = at(45, 25)
  const [x, y] = at(angle ?? 0, 27)
  return (
    <svg viewBox="0 0 48 34" className="mx-auto h-9 w-12" aria-hidden>
      <path d={`M24 31 L${lx} ${ly} A25 25 0 0 1 ${rx} ${ry} Z`} fill="var(--bg_lv2)" stroke="var(--sub_text_lv2)" strokeWidth="1" strokeLinejoin="round" />
      {angle !== undefined && (
        <>
          <line x1="24" y1="31" x2={x} y2={y} stroke="var(--theme)" strokeWidth="2" strokeLinecap="round" />
          <circle cx={x} cy={y} r="3" fill="var(--theme)" />
        </>
      )}
    </svg>
  )
}

function Directions({ list }: { list: HomeRun[] }) {
  const counts = OUTFIELD.map(d => list.filter(h => h.direction === d).length)
  const max = Math.max(1, ...counts)
  return (
    <section className={CARD} aria-label="方向ごとの本数">
      <h3 className="text-sm font-semibold text-main">方向ごとの本数</h3>
      <ul className="mt-3 grid grid-cols-5 gap-1 text-center">
        {OUTFIELD.map((d, i) => (
          <li key={d} className="rounded-lg py-2" style={{ background: counts[i] === 0 ? 'var(--bg_lv2)' : `color-mix(in srgb, var(--theme) ${Math.round(12 + (counts[i] / max) * 23)}%, var(--bg_lv1))` }}>
            <span className={`block text-lg font-bold tabular-nums ${counts[i] === 0 ? 'text-sub2' : 'text-main'}`}>{counts[i]}</span>
            <span className="block text-xs text-main whitespace-nowrap">{OUTFIELD_DIRECTION_LABELS[d]}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
