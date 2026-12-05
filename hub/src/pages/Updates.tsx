// 更新履歴ページ。
//
// トップページのお知らせは開閉式の小さな枠で、クローラーからも
// 読む人からも「いつまで手を入れているサイトなのか」が分かりにくい。
// 日付つきの一覧を1枚のページとして置き、フッターからたどれるようにする。
//
// 内容は src/notices.ts の1か所から出す。ここで別に持つと必ず食い違う。

import { useCanonical } from '../useCanonical'
import SiteFooter from '../components/SiteFooter'
import { NOTICES } from '../notices'

function PageHeader({ title }: { title: string }) {
  return (
    <header
      className="sticky top-0 z-20 flex items-center px-4 py-3 gap-3"
      style={{
        background: 'rgba(26, 28, 48, 0.95)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderBottom: '2px solid rgba(255,255,255,0.07)',
      }}
    >
      <a
        href="/"
        onClick={e => { e.preventDefault(); window.location.assign('/') }}
        className="w-9 h-9 flex items-center justify-center rounded-2xl text-white/55 hover:text-white/85 transition-colors text-sm font-bold"
        style={{ background: 'rgba(255,255,255,0.07)' }}
        aria-label="ホームに戻る"
      >
        ←
      </a>
      <div>
        <p className="font-cinzel text-[8px] font-bold tracking-[0.25em] uppercase" style={{ color: 'rgba(255,255,255,0.38)' }}>
          ✦ ボドゲ広場
        </p>
        <h1 className="font-serif-jp font-bold text-[13px] text-white">{title}</h1>
      </div>
    </header>
  )
}

/** '2026.12.02' を年ごとにまとめるためのキー。 */
function yearOf(date: string): string {
  return date.slice(0, 4)
}

export default function Updates() {
  useCanonical('/updates')

  const years = [...new Set(NOTICES.map(n => yearOf(n.date)))]

  return (
    <div className="min-h-screen" style={{ background: '#1a1c30', color: 'rgba(255,255,255,0.82)' }}>
      <PageHeader title="更新履歴" />

      <main className="px-5 pt-8 pb-16 max-w-2xl mx-auto">
        <h2 className="font-serif-jp font-bold text-[20px] text-white mb-3">
          ボドゲ広場の更新履歴
        </h2>
        <p className="font-sans-jp text-[13px] leading-relaxed mb-8" style={{ color: 'rgba(255,255,255,0.6)' }}>
          新しいゲームの公開、ルールの追加、遊び心地の改善など、これまでに手を入れた内容を
          新しい順に並べています。最終更新は {NOTICES[0]?.date ?? '—'} です。
        </p>

        {years.map(year => (
          <section key={year} className="mb-10">
            <h3
              className="font-cinzel font-bold text-[13px] tracking-[0.2em] mb-4 pb-2"
              style={{ color: 'rgba(255,255,255,0.45)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
            >
              {year}
            </h3>

            <ol className="list-none p-0 m-0 flex flex-col gap-5">
              {NOTICES.filter(n => yearOf(n.date) === year).map(n => (
                <li key={n.id}>
                  <p
                    className="font-sans-jp text-[11px] font-bold mb-1"
                    style={{ color: '#ffd43b' }}
                  >
                    <time dateTime={n.date.replace(/\./g, '-')}>{n.date}</time>
                  </p>
                  <h4 className="font-serif-jp font-bold text-[15px] text-white leading-snug mb-1">
                    {n.title}
                  </h4>
                  <p className="font-sans-jp text-[13px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.68)' }}>
                    {n.body}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ))}

        <p className="font-sans-jp text-[12px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>
          不具合の報告やご要望は
          <a
            href="/contact"
            onClick={e => { e.preventDefault(); window.location.assign('/contact') }}
            className="underline mx-1"
            style={{ color: '#ffd43b' }}
          >
            お問い合わせ
          </a>
          からお寄せください。いただいた内容はここに反映していきます。
        </p>
      </main>

      <SiteFooter />
    </div>
  )
}
