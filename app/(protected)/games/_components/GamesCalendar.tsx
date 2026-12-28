'use client'

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { todayJst } from '@/lib/date'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import MonthPickerSheet from './MonthPickerSheet'

interface GameForCalendar {
  id: string
  game_date: string
  opponent: string
  result: 'win' | 'loss' | 'draw'
  score_us: number
  score_them: number
}

interface Props {
  games: GameForCalendar[]
  /** 最初に表示する日付。なければ最新の試合の月 */
  initialDate?: string
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay() // 0=Sun
}

function yearMonth(date: string) {
  return { year: parseInt(date.slice(0, 4)), month: parseInt(date.slice(5, 7)) - 1 }
}

export default function GamesCalendar({ games, initialDate }: Props) {
  const todayStr = todayJst()
  // 最初に表示する月: 指定された日付 → 最新の試合 → 今月
  const [start] = useState(() => yearMonth(initialDate ?? games[0]?.game_date ?? todayStr))
  const [year, setYear] = useState(start.year)
  const [month, setMonth] = useState(start.month) // 0-indexed
  const [pickerOpen, setPickerOpen] = useState(false)
  const closePicker = useCallback(() => setPickerOpen(false), [])

  // 絞り込みや検索が変わり、表示中の月に該当する試合がなくなったら、該当する一番新しい試合の月へ移る。
  // 自分で空の月へ移ったときは動かさない（games が変わったときだけ見る）
  const [prevGames, setPrevGames] = useState(games)
  if (prevGames !== games) {
    setPrevGames(games)
    const shown = `${year}-${String(month + 1).padStart(2, '0')}`
    if (games.length > 0 && !games.some(g => g.game_date.startsWith(shown))) {
      const next = yearMonth(games[0].game_date)
      setYear(next.year)
      setMonth(next.month)
    }
  }

  // ゲームを日付でインデックス化
  const gameByDate = new Map<string, GameForCalendar[]>()
  for (const g of games) {
    const key = g.game_date // 'YYYY-MM-DD'
    if (!gameByDate.has(key)) gameByDate.set(key, [])
    gameByDate.get(key)!.push(g)
  }

  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)

  const prevMonth = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
  }

  const monthLabel = `${year}年${month + 1}月`
  const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

  return (
    <div className="bg-lv1 rounded-xl border border-s2 overflow-hidden">
      {/* ヘッダー */}
      <div className="flex items-center justify-between px-2 py-1 border-b border-s2">
        <button onClick={prevMonth} aria-label="前の月" className="btn w-11 h-11 inline-flex items-center justify-center rounded-xl hover:bg-lv2 text-sub1 transition-colors">
          <ChevronLeft className="w-5 h-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          disabled={games.length === 0}
          aria-label={`${monthLabel}。年と月を選ぶ`}
          aria-haspopup="dialog"
          className="btn min-h-11 px-3 inline-flex items-center gap-1 rounded-xl hover:bg-lv2 font-semibold text-main"
        >
          {monthLabel}
          {games.length > 0 && <ChevronDown className="w-4 h-4 text-sub1" aria-hidden />}
        </button>
        <button onClick={nextMonth} aria-label="次の月" className="btn w-11 h-11 inline-flex items-center justify-center rounded-xl hover:bg-lv2 text-sub1 transition-colors">
          <ChevronRight className="w-5 h-5" aria-hidden />
        </button>
      </div>

      <MonthPickerSheet
        open={pickerOpen}
        onClose={closePicker}
        games={games}
        year={year}
        month={month}
        onSelect={(y, m) => { setYear(y); setMonth(m); setPickerOpen(false) }}
      />

      {games.length === 0 && (
        <p role="status" className="px-4 py-3 text-center text-sm text-sub1 border-b border-s2">条件に一致する試合がありません</p>
      )}

      {/* 曜日ヘッダー */}
      <div className="grid grid-cols-7 border-b border-s2">
        {WEEKDAYS.map((w, i) => (
          <div key={w} className={`text-center py-2 text-xs font-medium ${
            i === 0 ? 'text-neg-t' : i === 6 ? 'text-theme' : 'text-sub2'
          }`}>{w}</div>
        ))}
      </div>

      {/* 日付グリッド */}
      <div className="grid grid-cols-7">
        {/* 空白セル */}
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} className="min-h-[56px] border-b border-r border-s2 last:border-r-0" />
        ))}
        {/* 日付セル */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const dayGames = gameByDate.get(dateStr) ?? []
          const colIndex = (firstDay + i) % 7
          const isToday = dateStr === todayStr

          return (
            <div
              key={dateStr}
              className={`min-h-[56px] border-b border-r border-s2 p-0.5 pt-1 ${
                (firstDay + i + 1) % 7 === 0 ? 'border-r-0' : ''
              }`}
            >
              <div className={`text-xs mb-1 w-5 h-5 flex items-center justify-center rounded-full mx-auto ${
                isToday
                  ? 'bg-theme text-on-theme font-bold'
                  : colIndex === 0
                  ? 'text-neg-t'
                  : colIndex === 6
                  ? 'text-theme'
                  : 'text-sub1'
              }`}>
                {day}
              </div>
              {dayGames.map(g => {
                const mark = g.result === 'win' ? '○' : g.result === 'loss' ? '●' : '△'
                const markClass = g.result === 'win' ? 'text-pos-t' : g.result === 'loss' ? 'text-neg-t' : 'text-neu-t'
                return (
                  <Link
                    key={g.id}
                    href={`/games/${g.id}`}
                    aria-label={`${dateStr} vs ${g.opponent} ${g.score_us}-${g.score_them}`}
                    className="flex flex-col items-center justify-center min-h-11 text-xs leading-tight rounded-lg bg-lv2 hover:bg-s2 transition-colors mb-0.5"
                  >
                    <span className={`font-bold ${markClass}`}>{mark}</span>
                    <span className="text-main tabular-nums whitespace-nowrap">{g.score_us}-{g.score_them}</span>
                  </Link>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
