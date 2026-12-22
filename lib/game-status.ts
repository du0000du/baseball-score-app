/**
 * U-10: 試合の入力状況
 * - recorded  : 打席か投手成績がある
 * - absent    : どちらもなく、「出場なし」を付けてある
 * - unrecorded: どちらもなく、「出場なし」でもない（= 入力忘れ）
 * 成績を入力した試合は「出場なし」が付いていても recorded になるので、外し忘れても困らない。
 */
export type GameStatus = 'recorded' | 'absent' | 'unrecorded'

export function gameStatus(didNotPlay: boolean | null | undefined, atBats: number, pitching: number): GameStatus {
  if (atBats > 0 || pitching > 0) return 'recorded'
  return didNotPlay ? 'absent' : 'unrecorded'
}
