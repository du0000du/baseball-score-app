// 打席入力の上に出す試合の概要（U-9a: page.tsx から分離）
import type { AtBat, Game } from '@/lib/supabase/types'

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${y}年${parseInt(m)}月${parseInt(d)}日`
}

function ResultBadge({ result }: { result: Game['result'] }) {
  if (result === 'win')  return <span className="text-pos-t font-bold">勝</span>
  if (result === 'loss') return <span className="text-neg-t font-bold">負</span>
  return <span className="text-yellow-600 dark:text-yellow-400 font-bold">分</span>
}

export default function GameSummary({ game, atBats }: { game: Game; atBats: AtBat[] }) {
  // 現試合の累計成績（atBats state から計算）
  const gameAb = atBats.filter(a =>
    ['hit','double','triple','hr','strikeout','groundout','outfield_groundout','flyout','infield_flyout','liner_out','foul_flyout','sac_fly','error','fc'].includes(a.result_type)
  ).length
  const gameHits = atBats.filter(a =>
    ['hit','double','triple','hr'].includes(a.result_type)
  ).length
  const gameHrs = atBats.filter(a => a.result_type === 'hr').length
  const gameRbi = atBats.reduce((s, a) => s + (a.rbi_count ?? 0), 0)

  return (
    <div className="bg-lv1 border border-s2 text-main rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-sub1">{formatDate(game.game_date)}</div>
          <div className="text-xl font-bold mt-0.5">vs {game.opponent}</div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold">
            {game.score_us} - {game.score_them}
          </div>
          <div className="text-sm mt-0.5">
            <ResultBadge result={game.result} />
          </div>
        </div>
      </div>
      <div className="mt-2 text-sm text-sub1">
        {atBats.length}打席記録済み
      </div>
      {atBats.length > 0 && (
        <div className="mt-0.5 text-xs text-sub2">
          {gameHits}安打/{gameAb}打数{gameHrs >= 1 ? ` ${gameHrs}HR` : ''}{gameRbi >= 1 ? ` ${gameRbi}打点` : ''}
        </div>
      )}
    </div>
  )
}
