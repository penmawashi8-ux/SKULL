// 研究室。遊べるゲームを計算で調べた結果の一覧。中身は src/research.ts。

import { useEffect } from 'react'
import { useCanonical } from '../useCanonical'
import SiteFooter from '../components/SiteFooter'
import { GAME_ICONS } from '../gameIcons'
import {
  RESEARCH, RESEARCH_DONE, RESEARCH_LEVELS, RESEARCH_TITLE, RESEARCH_TOTAL, gamesAtLevel,
} from '../research'

const INK = '#4a3524'
const SUB = '#5c4733'

export default function Research() {
  useCanonical('/research')
  useEffect(() => { document.title = RESEARCH_TITLE }, [])

  return (
    <div className="min-h-screen" style={{ background: '#eaddc1', color: SUB }}>
      <header
        className="sticky top-0 z-20 flex items-center px-4 py-3 gap-3"
        style={{ background: '#e9dcc0', borderBottom: '2px solid rgba(74, 53, 36, 0.15)' }}
      >
        <a
          href="/"
          className="w-9 h-9 flex items-center justify-center rounded-2xl text-sm font-bold"
          style={{ background: 'rgba(74, 53, 36, 0.15)', color: SUB }}
          aria-label="ホームに戻る"
        >
          ←
        </a>
        <p className="font-serif-jp font-bold text-[13px]" style={{ color: INK }}>ボドゲ広場</p>
      </header>

      <main className="px-5 pt-8 pb-16 max-w-2xl mx-auto">
        <h1 className="font-serif-jp font-black text-[24px] leading-snug mb-3" style={{ color: INK }}>
          ボドゲ研究室
        </h1>
        <p className="font-sans-jp text-[14px] leading-relaxed mb-3">
          先手と後手は、どちらが強いのか。最善の1手はどれなのか。そもそも、その配りは解けるのか。
          ボドゲ広場では、ここで遊べるゲームを1本ずつ計算で調べています。
        </p>
        <p className="font-sans-jp text-[14px] leading-relaxed mb-6">
          いま結果が出ているのは、<strong style={{ color: INK }}>{RESEARCH_TOTAL}本のうち{RESEARCH_DONE}本</strong>です。
          まだのゲームも、そのまま載せています。
        </p>

        <nav className="flex flex-wrap gap-2 mb-10" aria-label="段階">
          {RESEARCH_LEVELS.map(l => (
            <a
              key={l.level}
              href={`#${l.level}`}
              className="font-sans-jp text-[13px] font-bold px-4 py-2 rounded-full"
              style={{ background: '#fffaf0', border: `2px solid ${INK}`, color: INK, textDecoration: 'none' }}
            >
              {l.label} {gamesAtLevel(l.level).length}本
            </a>
          ))}
        </nav>

        {RESEARCH_LEVELS.map(l => (
          <section key={l.level} id={l.level} className="mb-12" style={{ scrollMarginTop: '72px' }}>
            <h2 className="font-serif-jp font-bold text-[19px] mb-2" style={{ color: INK }}>{l.label}</h2>
            <p className="font-sans-jp text-[13px] leading-relaxed mb-4">{l.about}</p>
            <ul className="list-none p-0 m-0 flex flex-col gap-3">
              {gamesAtLevel(l.level).map(g => {
                const r = RESEARCH[g.id]
                return (
                  <li
                    key={g.id}
                    className="flex gap-4 rounded-2xl p-4"
                    style={{ background: '#fffaf0', border: '1.5px solid rgba(74, 53, 36, 0.35)' }}
                  >
                    <img
                      src={GAME_ICONS[g.id] ?? `/icons/${g.id}.svg`}
                      alt=""
                      width={48}
                      height={48}
                      className="rounded-full flex-shrink-0"
                      style={{ width: '48px', height: '48px', border: `2px solid ${INK}` }}
                    />
                    <div className="min-w-0">
                      <h3 className="font-serif-jp font-bold text-[15px] mb-1" style={{ color: INK }}>{g.name}</h3>
                      <p className="font-sans-jp text-[13px] leading-relaxed mb-2">{r.finding}</p>
                      <p className="font-sans-jp text-[13px] flex flex-wrap gap-x-5 gap-y-1">
                        {r.href && (
                          <a href={r.href} className="underline font-bold" style={{ color: INK }}>どう調べたかを読む</a>
                        )}
                        <a href={`/games/${g.id}`} className="underline" style={{ color: SUB }}>遊ぶ</a>
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}

        <section>
          <h2 className="font-serif-jp font-bold text-[19px] mb-3" style={{ color: INK }}>数字の決めごと</h2>
          <ul className="font-sans-jp text-[13px] leading-relaxed list-disc pl-5 space-y-2">
            <li>記事に載せる数字は、計算で出したものだけにします。</li>
            <li>解けなかったところは「解けていない」と書きます。小さい盤の答えを、本来の盤の答えのようには書きません。</li>
            <li>調べる対象は、このサイトで実際に遊べるルールに合わせます。オリジナルルールで答えが変わるかも、できるだけ調べます。</li>
          </ul>
          <p className="font-sans-jp text-[13px] leading-relaxed mt-4">
            まちがいに気づいたときや、調べてほしいことがあるときは、
            <a href="/contact" className="underline mx-1" style={{ color: SUB }}>お問い合わせ</a>
            から教えてください。
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
