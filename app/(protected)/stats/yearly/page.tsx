// U-6b: 年度別成績は成績画面の「打撃」「投手」タブの「年度別」へ移した。
// 以前のアドレス（ブックマーク・ホーム画面のショートカット）から来た場合は、打撃タブの年度別へ転送する。
// このファイルは U-6d で転送ごと削除する予定。
import { redirect } from 'next/navigation'

export default function YearlyStatsRedirect() {
  redirect('/stats?view=yearly')
}
