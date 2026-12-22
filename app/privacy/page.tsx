// U-12: 記録の扱いを説明するページ。ログイン前でも読める（middleware.ts で許可）
// 書いてある内容は 2026-12-22 に DB の設定とコードで確かめたもの。保存する項目や預け先を変えたら、ここも直す
import type { Metadata } from 'next'
import BackButton from './_BackButton'

export const metadata: Metadata = { title: 'データの扱い' }

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: '保存するもの',
    items: [
      'Google アカウントのメールアドレス、名前、プロフィール画像の場所（ログインに使います）',
      '設定で入れた名前、ポジション、チーム名',
      '登録した試合、打席、投手成績、メモ',
      '表示テーマや入力途中の下書きなどは、お使いの端末の中だけに残ります',
    ],
  },
  {
    title: '見られる人',
    items: [
      'ほかの利用者には見えません。同じチームの人にも見えません',
      'アプリの管理者は、保守のためにデータベースの中身を見ることができます',
      '広告やアクセス解析のサービスは使っていません',
    ],
  },
  {
    title: '預けている場所',
    items: [
      '記録は Supabase、アプリは Vercel という外部のサービスに置いています。アクセスの記録（IP アドレスなど）が残ることがあります',
      '同じ管理者が作った別のアプリと、データベースとログインの仕組みを共用しています',
      'ログインは Google の画面で行います。パスワードはこのアプリに渡りません',
    ],
  },
  {
    title: '消したいとき',
    items: [
      '試合は、試合の画面の「…」から消せます。打席と投手成績もいっしょに消えます',
      'アカウントごと消したいときは、このアプリを紹介した人に伝えてください',
      'ログアウトすると、端末に残った画面と下書きが消えます',
    ],
  },
]

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-lv2 px-4 py-6">
      <div className="max-w-lg mx-auto space-y-4">
        <BackButton />
        <h1 className="text-2xl font-bold text-accent">データの扱い</h1>
        {SECTIONS.map(({ title, items }) => (
          <section key={title} className="rounded-xl border border-s2 bg-lv1 p-4">
            <h2 className="text-sm font-semibold text-main">{title}</h2>
            <ul className="mt-2 space-y-2 list-disc pl-5 text-sm text-sub1 leading-relaxed">
              {items.map(t => <li key={t}>{t}</li>)}
            </ul>
          </section>
        ))}
        <p className="px-1 pb-6 text-xs text-sub2">2026年12月22日 時点の内容です</p>
      </div>
    </main>
  )
}
