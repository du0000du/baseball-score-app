/**
 * B-4: 画面上部の「全チーム / チームA / チームB…」切り替え
 * - URL の ?team=all|<チームID> を優先し、無ければ cookie（最後に選んだもの）、それも無ければ全チーム
 * - cookie にしておくことで、サーバー側で描画するページでも最後の選択を使える
 */
export const TEAM_COOKIE = 'baseball_team'
export const ALL_TEAMS = 'all'

export type TeamFilter = typeof ALL_TEAMS | string

/** 指定値が自分のチームの ID なら採用、それ以外は全チーム */
export function resolveTeamFilter(
  fromUrl: string | undefined | null,
  fromCookie: string | undefined | null,
  teamIds: string[],
): TeamFilter {
  for (const v of [fromUrl, fromCookie]) {
    if (!v) continue
    if (v === ALL_TEAMS) return ALL_TEAMS
    if (teamIds.includes(v)) return v
  }
  return ALL_TEAMS
}

/** 試合を選択中のチームで絞る（全チームならそのまま） */
export function filterByTeam<T extends { team_id?: string | null }>(items: T[], team: TeamFilter): T[] {
  return team === ALL_TEAMS ? items : items.filter((g) => g.team_id === team)
}
