'use client'

/**
 * B-3: 試合の所属チームを選ぶ部品（試合登録・編集・一括登録で共用）
 * - 選べるのは「在籍中」のチーム。編集時は、今の試合のチームが退団済みでも選択肢に残す
 * - 選択肢が1つしかないときは何も表示しない（チームが1つのユーザーには今までどおりの画面）
 */

import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Team } from '@/lib/supabase/types'

export type TeamOption = Pick<Team, 'id' | 'name' | 'is_default' | 'status'>

/** 自分のチーム一覧を取得する。defaultId は既定チームの id */
export function useTeams(supabase: SupabaseClient) {
  const [teams, setTeams] = useState<TeamOption[]>([])
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let alive = true
    supabase
      .from('teams')
      .select('id, name, is_default, status')
      .order('is_default', { ascending: false })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (!alive) return
        setTeams((data ?? []) as TeamOption[])
        setLoaded(true)
      })
    return () => { alive = false }
  }, [supabase])
  const defaultId = teams.find((t) => t.is_default)?.id ?? teams[0]?.id ?? ''
  return { teams, defaultId, loaded }
}

/** 選択肢: 在籍中のチーム ＋（編集時）今の値が退団済みチームならそれも */
export function selectableTeams(teams: TeamOption[], currentId?: string) {
  return teams.filter((t) => t.status === 'active' || t.id === currentId)
}

export default function TeamSelect({
  teams,
  value,
  onChange,
  label = 'チーム',
  labelClassName = 'block text-sm font-medium text-main mb-1',
  selectClassName = 'w-full border border-s2 rounded-lg px-3 py-2 min-h-11 text-base bg-lv1 text-main focus:outline-none focus:ring-2 focus:ring-theme',
}: {
  teams: TeamOption[]
  value: string
  onChange: (id: string) => void
  label?: string
  labelClassName?: string
  selectClassName?: string
}) {
  const options = selectableTeams(teams, value)
  if (options.length <= 1) return null
  return (
    <div>
      <label className={labelClassName}>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClassName}>
        {options.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
            {t.is_default ? '（既定）' : ''}
            {t.status === 'archived' ? '（退団）' : ''}
          </option>
        ))}
      </select>
    </div>
  )
}
