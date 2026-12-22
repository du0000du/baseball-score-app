// U-5: 試合登録の手順表示（① 試合情報 → ② 打席 → ③ 投手（任意））
// 登録・打席・投手の3画面の上に出し、今どこにいるかと、次に何をするかを示す。
// 試合ができた後（gameId あり）は、各手順を押してその画面へ移れる。
import Link from 'next/link'
import { Check } from 'lucide-react'

type Step = 1 | 2 | 3

const STEPS: { n: Step; label: string; note?: string; path: (id: string) => string }[] = [
  { n: 1, label: '試合情報', path: id => `/games/${id}/edit` },
  { n: 2, label: '打席',     path: id => `/games/${id}/at-bats` },
  { n: 3, label: '投手', note: '任意', path: id => `/games/${id}/pitching` },
]

export default function EntrySteps({ current, gameId }: { current: Step; gameId?: string }) {
  return (
    <nav aria-label="入力の手順">
      <ol className="grid grid-cols-3 gap-1.5">
        {STEPS.map(({ n, label, note, path }) => {
          const state = n < current ? 'done' : n === current ? 'current' : 'todo'
          const inner = (
            <>
              <span
                className={`w-6 h-6 shrink-0 inline-flex items-center justify-center rounded-full text-xs font-bold ${
                  state === 'current' ? 'bg-theme text-on-theme'
                  : state === 'done' ? 'bg-pos text-pos-t'
                  : 'bg-lv2 text-sub2 border border-s2'
                }`}
              >
                {state === 'done' ? <Check className="w-3.5 h-3.5" aria-hidden /> : n}
              </span>
              <span className={`text-xs truncate ${state === 'current' ? 'font-semibold text-main' : 'text-sub1'}`}>{label}{note && <span className="ml-1 font-normal text-sub2 max-[359px]:hidden">{note}</span>}</span>
            </>
          )
          const cls = `flex items-center gap-1 min-[360px]:gap-1.5 min-h-11 px-1.5 min-[360px]:px-2 rounded-xl border ${
            state === 'current' ? 'border-theme bg-lv1' : 'border-s2 bg-lv1'
          }`
          return (
            <li key={n} aria-current={state === 'current' ? 'step' : undefined}>
              {gameId && state !== 'current'
                ? <Link href={path(gameId)} className={cls}>{inner}</Link>
                : <div className={cls}>{inner}</div>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** 画面下に固定する操作バー（下部メニューの上）。カードの中に置くので背景はカード色 */
export const STICKY_ACTIONS =
  'sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] lg:bottom-4 z-20 -mx-2 px-2 pt-3 pb-2 bg-lv1 border-t border-s2'
