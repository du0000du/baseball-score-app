import { redirect, notFound } from 'next/navigation'
import { createClient, getCachedUser } from '@/lib/supabase/server'
import { fetchAdjacentGames } from '@/lib/adjacent-games'
import EditGameForm from './_EditGameForm'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditGamePage({ params }: Props) {
  const { id } = await params
  // PERF-8: layout でキャッシュ済みの user を再利用（往復ゼロ）
  const [supabase, user] = await Promise.all([createClient(), getCachedUser()])

  if (!user) redirect('/login')

  const { data: game, error } = await supabase
    .from('games')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  // PGRST116 = 該当なし、22P02 = ID の形が違う。それ以外は通信などの失敗なので「見つかりません」にしない
  if (error && error.code !== 'PGRST116' && error.code !== '22P02') throw new Error(`game load failed: ${error.code}`)
  if (!game) notFound()

  // 前後ゲームナビ用
  const { prev: prevGame, next: nextGame } = await fetchAdjacentGames(supabase, game)

  return (
    <EditGameForm
      game={game}
      prevGame={prevGame}
      nextGame={nextGame}
    />
  )
}
