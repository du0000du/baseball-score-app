'use client'

/**
 * B-4: 全チーム / チームごとの切り替え（ダッシュボード・成績・年度別・試合一覧で共用）
 * - チームが1つしかないときは表示しない
 * - 選択は URL の ?team= に反映し、cookie にも保存して次回の初期値にする
 */

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ALL_TEAMS, TEAM_COOKIE } from '@/lib/team-filter'

export interface TeamSwitcherOption {
  id: string
  name: string
  status: 'active' | 'archived'
}

export function saveTeamCookie(value: string) {
  try {
    document.cookie = `${TEAM_COOKIE}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`
  } catch {}
}

export default function TeamSwitcher({
  teams,
  selected,
  onChange,
  compact = false,
}: {
  teams: TeamSwitcherOption[]
  selected: string
  /** 指定するとURLを書き換えずにこの関数を呼ぶ（クライアントで描画するページ用） */
  onChange?: (value: string) => void
  /** U-3: 見出しの行に置くとき。幅を抑え、高さを44pxにそろえる */
  compact?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  if (teams.length <= 1) return null

  const handle = (value: string) => {
    saveTeamCookie(value)
    if (onChange) {
      onChange(value)
      return
    }
    const params = new URLSearchParams(searchParams.toString())
    params.set('team', value)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <select
      value={selected}
      onChange={(e) => handle(e.target.value)}
      aria-label="表示するチーム"
      className={`truncate border border-s2 text-sm bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme ${compact ? 'max-w-[9.5rem] h-11 rounded-xl pl-3 pr-7' : 'max-w-[12rem] rounded-lg px-3 py-1.5'}`}
    >
      <option value={ALL_TEAMS}>全チーム</option>
      {teams.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
          {t.status === 'archived' ? '（退団）' : ''}
        </option>
      ))}
    </select>
  )
}
