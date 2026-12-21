'use client'

/**
 * B-2: 所属チームの管理（設定画面）
 * - 一覧（名前・既定・在籍中/退団・試合数）
 * - 追加 / 名前変更 / 既定に設定 / 退団・復帰 / 削除（試合 0件かつ既定でないときだけ）
 * ルール: 既定チームは1つ・在籍中であること。既定チームは退団・削除できない（先に別チームを既定にする）。
 */

import { useCallback, useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Team } from '@/lib/supabase/types'

type TeamRow = Team & { games: { count: number }[] }

const NAME_MAX = 40

export default function TeamManager({ supabase, userId }: { supabase: SupabaseClient; userId: string }) {
  const [teams, setTeams] = useState<TeamRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('teams')
      .select('*, games(count)')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('status', { ascending: true })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    if (err) setError('チームの読み込みに失敗しました: ' + err.message)
    else setTeams((data ?? []) as TeamRow[])
    setLoading(false)
  }, [supabase, userId])

  useEffect(() => { load() }, [load])

  const run = async (fn: () => Promise<{ error: { message: string } | null }>, failMsg: string) => {
    setBusy(true)
    setError('')
    const { error: err } = await fn()
    if (err) {
      setError(err.message.includes('teams_user_id_name_key') ? '同じ名前のチームがすでにあります' : `${failMsg}: ${err.message}`)
    }
    await load()
    setBusy(false)
  }

  const validName = (s: string) => {
    const t = s.trim()
    return t.length >= 1 && t.length <= NAME_MAX
  }

  const handleAdd = async () => {
    if (!validName(newName)) return
    const isFirst = teams.length === 0
    await run(
      async () => supabase.from('teams').insert({
        user_id: userId,
        name: newName.trim(),
        is_default: isFirst,
        sort_order: teams.length,
      }),
      '追加に失敗しました',
    )
    setNewName('')
  }

  const handleRename = async (team: TeamRow) => {
    if (!validName(editName)) return
    const name = editName.trim()
    await run(async () => {
      const res = await supabase.from('teams').update({ name }).eq('id', team.id)
      // 既定チームの名前はダッシュボード等の見出しにも使っているため合わせる
      if (!res.error && team.is_default) {
        return supabase.from('users').update({ team_name: name }).eq('id', userId)
      }
      return res
    }, '名前の変更に失敗しました')
    setEditingId(null)
  }

  const handleSetDefault = (team: TeamRow) =>
    run(async () => supabase.rpc('set_default_team', { p_team_id: team.id }), '既定チームの変更に失敗しました')

  const handleArchive = (team: TeamRow, archive: boolean) =>
    run(
      async () => supabase.from('teams').update({ status: archive ? 'archived' : 'active' }).eq('id', team.id),
      archive ? '退団の設定に失敗しました' : '復帰の設定に失敗しました',
    )

  const handleDelete = (team: TeamRow) =>
    run(async () => supabase.from('teams').delete().eq('id', team.id), '削除に失敗しました')

  const inputClass = 'w-full min-w-0 min-h-11 border border-s2 rounded-lg px-3 py-2 text-sm bg-lv1 text-main placeholder-sub2 focus:outline-none focus:ring-2 focus:ring-theme'
  const smallBtn = 'shrink-0 text-xs min-h-9 px-3 rounded-lg border border-s2 text-sub1 hover:bg-lv2 disabled:opacity-40 btn'

  return (
    <div className="bg-lv1 rounded-xl shadow-sm border border-s2 p-4 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-sub1 tracking-wide">所属チーム</h3>
        <p className="text-xs text-sub2 mt-1">
          複数のチームに所属している場合は、チームごとに試合を記録できます。新しい試合は「既定」のチームで登録されます。
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-sub2">読み込み中...</p>
      ) : (
        <ul className="space-y-2">
          {teams.length === 0 && <li className="text-sm text-sub2">まだチームがありません</li>}
          {teams.map((t) => {
            const gameCount = t.games?.[0]?.count ?? 0
            const archived = t.status === 'archived'
            const editing = editingId === t.id
            return (
              <li key={t.id} className={`rounded-lg border border-s2 px-3 py-2.5 ${archived ? 'opacity-60' : ''}`}>
                {editing ? (
                  <div className="flex items-center gap-2">
                    <input
                      autoFocus
                      value={editName}
                      maxLength={NAME_MAX}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleRename(t) }}
                      className={inputClass}
                    />
                    <button className={smallBtn} disabled={busy || !validName(editName)} onClick={() => handleRename(t)}>保存</button>
                    <button className={smallBtn} disabled={busy} onClick={() => setEditingId(null)}>取消</button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-main truncate">{t.name}</span>
                      {t.is_default && (
                        <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-theme text-on-theme">既定</span>
                      )}
                      {archived && (
                        <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-neu text-neu-t">退団</span>
                      )}
                      <span className="ml-auto shrink-0 text-xs text-sub2 tabular-nums">{gameCount}試合</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button
                        className={smallBtn}
                        disabled={busy}
                        onClick={() => { setEditingId(t.id); setEditName(t.name) }}
                      >
                        名前変更
                      </button>
                      {!t.is_default && !archived && (
                        <button className={smallBtn} disabled={busy} onClick={() => handleSetDefault(t)}>既定にする</button>
                      )}
                      {!t.is_default && (
                        <button className={smallBtn} disabled={busy} onClick={() => handleArchive(t, !archived)}>
                          {archived ? '復帰' : '退団'}
                        </button>
                      )}
                      {!t.is_default && gameCount === 0 && (
                        <button className={`${smallBtn} text-neg-t`} disabled={busy} onClick={() => handleDelete(t)}>削除</button>
                      )}
                    </div>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={newName}
          maxLength={NAME_MAX}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd() }}
          placeholder="チーム名を入力して追加"
          className={inputClass}
        />
        <button
          onClick={handleAdd}
          disabled={busy || !validName(newName)}
          className="shrink-0 min-h-11 bg-theme hover:opacity-90 disabled:opacity-50 text-on-theme font-medium px-4 rounded-lg text-sm btn"
        >
          追加
        </button>
      </div>

      {error && <p className="text-sm text-neg-t">{error}</p>}
      <p className="text-xs leading-relaxed text-sub2">
        既定チームは退団・削除できません（先に別のチームを既定にしてください）。試合が登録されているチームは削除できず、退団にすると過去の成績を残したまま新しい試合の選択肢から外れます。
      </p>
    </div>
  )
}
