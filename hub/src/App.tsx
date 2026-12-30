import PrivacyPolicy from './pages/PrivacyPolicy'
import Terms from './pages/Terms'
import Contact from './pages/Contact'
import About from './pages/About'
import GameEmbed from './pages/GameEmbed'
import GameList from './pages/GameList'
import NotFound from './pages/NotFound'
import RecentGames from './components/RecentGames'
import NewYear from './components/NewYear'
import WaitingGames from './components/WaitingGames'
import SiteFooter from './components/SiteFooter'
import { useCanonical } from './useCanonical'
import { NOTICES } from './notices'
import Updates from './pages/Updates'
import Research from './pages/Research'
import { GAME_ICONS } from './gameIcons'
import { useRef, useState } from 'react'

import { games, type Game } from './games'
import { FILTERS, GROUPS, NAME_BREAKS, POPULAR, matchFilter, type FilterId } from './homeGroups'
import { searchGames } from './searchWords'
import { GAME_LISTS } from './gameLists'
import { RESEARCH_DONE, RESEARCH_TOTAL } from './research'
import { Icon } from './components/Icon'
import { EaseDots } from './components/Ease'
import { easeOf } from './ruleEase'

function FilterBar({ selected, onChange }: { selected: FilterId; onChange: (f: FilterId) => void }) {
  return (
    <div className="flex flex-wrap gap-1 sm:gap-2 mb-2.5" role="group" aria-label="ゲームを絞り込む">
      {FILTERS.map(f => {
        const active = f.id === selected
        return (
          <button
            key={f.id}
            onClick={() => onChange(f.id)}
            aria-pressed={active}
            className="font-sans-jp whitespace-nowrap text-[12px] font-bold px-2 min-[380px]:px-2.5 sm:px-4 py-2 transition-all duration-150 active:scale-95"
            style={{
              borderRadius: '999px',
              background: active ? '#ffcf4d' : '#fffaf0',
              color: '#4a3524',
              border: '2px solid #4a3524',
              boxShadow: active ? '2px 2px 0 #4a3524' : 'none',
            }}
          >
            {f.label}
          </button>
        )
      })}
    </div>
  )
}

/** ルールがとてもかんたんなゲームだけにする。人数の絞り込みと重ねて使える */
function EasyToggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-4">
      <button
        onClick={() => onChange(!on)}
        aria-pressed={on}
        className="font-sans-jp whitespace-nowrap text-[12px] font-bold px-3 py-2 transition-all duration-150 active:scale-95"
        style={{ borderRadius: '999px', background: on ? '#ffcf4d' : '#fffaf0', color: '#4a3524', border: '2px solid #4a3524', boxShadow: on ? '2px 2px 0 #4a3524' : 'none' }}
      >
        ルールがとてもかんたん
      </button>
      <a href="/list/kantan" className="font-sans-jp text-[11px] underline py-1.5" style={{ color: '#5c4733' }}>丸が多いほど、ルールがかんたん</a>
    </div>
  )
}

function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const box = useRef<HTMLFormElement>(null)
  return (
    <form ref={box} role="search" className="relative mb-4 scroll-mt-20" onSubmit={e => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }}>
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#5c4733' }}><Icon name="search" size={18} /></span>
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        value={value}
        onChange={e => {
          // 打ち始めたら、欄を画面の上へ。結果がキーボードに隠れないように
          if (!value) box.current?.scrollIntoView({ block: 'start' })
          onChange(e.target.value)
        }}
        aria-label="ゲームを名前でさがす"
        placeholder="名前でさがす（例：しょうぎ）"
        // 16px より小さいと、iPhone は入力のときに画面を拡大してしまう
        className="font-sans-jp w-full text-[16px] pl-10 pr-12 py-2.5"
        style={{ background: '#fffaf0', border: '2px solid #4a3524', borderRadius: '999px', color: '#4a3524' }}
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="入力を消す" className="absolute right-0 top-0 h-full w-12 flex items-center justify-center" style={{ color: '#4a3524' }}>
          <Icon name="close" size={18} />
        </button>
      )}
    </form>
  )
}

const pick = (g: Game, filter: FilterId, easy: boolean) => matchFilter(g, filter) && (!easy || easeOf(g.id) === 5)

const GRID = 'grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2.5'

function SearchResult({ query, filter, easy, onClear }: { query: string; filter: FilterId; easy: boolean; onClear: () => void }) {
  const open = GROUPS.flatMap(group => group.ids).map(id => games.find(g => g.id === id)).filter((g): g is Game => g?.status === 'available')
  const { hit, near } = searchGames(open.filter(g => pick(g, filter, easy)), query)
  const elsewhere = filter === 'all' && !easy ? 0 : searchGames(open, query).hit.length - hit.length
  const head = 'font-serif-jp font-black text-[14px] mb-2.5'
  return (
    <div className="mb-6" style={{ minHeight: '40vh', color: '#4a3524' }}>
      <h2 className={head} role="status">{hit.length > 0 ? `見つかったゲーム ${hit.length}本` : 'その名前のゲームは見つかりませんでした'}</h2>
      {hit.length > 0 && <div className={GRID}>{hit.map(g => <GameTile key={g.id} game={g} />)}</div>}
      {elsewhere > 0 && (
        <button onClick={onClear} className="font-sans-jp text-[13px] font-bold underline mt-3 py-2">絞り込みを外すと、あと{elsewhere}本あります</button>
      )}
      {near.length > 0 && (
        <>
          <h2 className={head + ' mt-5'}>説明に出てくるゲーム {near.length}本</h2>
          <div className={GRID}>{near.map(g => <GameTile key={g.id} game={g} />)}</div>
        </>
      )}
      {hit.length + near.length === 0 && <p className="font-sans-jp text-[13px] leading-relaxed">ひらがなや、短い言葉でもためしてみてください。</p>}
    </div>
  )
}

/** 種類の見出しまで飛ぶ */
function JumpBar({ filter, easy }: { filter: FilterId; easy: boolean }) {
  return (
    <nav className="flex flex-wrap gap-x-3.5 gap-y-0.5 mb-4 font-sans-jp text-[12px]" aria-label="種類へ飛ぶ">
      {GROUPS.map((group, i) => {
        const n = games.filter(g => group.ids.includes(g.id) && g.status === 'available' && pick(g, filter, easy)).length
        return n === 0 ? null : <a key={group.label} href={`#kind-${i + 1}`} className="font-bold underline py-1.5" style={{ color: '#5c4733' }}>{group.label} {n}</a>
      })}
    </nav>
  )
}

function GameIcon({ game }: { game: Game }) {
  // 中身を焼き込んだものを使う。別ファイルとして取りに行くと
  // 1ページ表示ごとに14件のリクエストが増えるため（src/gameIcons.ts）。
  // 焼き込みが無いゲームは従来どおりURLで読み込む。
  const imgSrc = GAME_ICONS[game.id] ?? `/icons/${game.id}.svg`

  return (
    <div
      className="w-[52px] h-[52px] rounded-full flex items-center justify-center flex-shrink-0 select-none relative overflow-hidden"
      style={{
        // その本の色をベタで置き、こげ茶の輪郭で囲む。
        background: game.accentColor,
        border: '2.5px solid #4a3524',
      }}
    >
      <img
        src={imgSrc}
        alt=""
        className="w-full h-full object-cover rounded-full"
        onError={e => {
          const el = e.currentTarget
          el.style.display = 'none'
          const fallback = el.nextElementSibling as HTMLElement | null
          if (fallback) fallback.style.display = 'flex'
        }}
      />
    </div>
  )
}

// 1本ぶんのタイル。全部を一目で見渡せるよう、アイコンと名前だけにする。
// 説明・人数・時間は /list/ の一覧と各ゲームのページに載せている。
function GameTile({ game }: { game: Game }) {
  const parts = NAME_BREAKS[game.id] ?? [game.name]
  return (
    <a
      href={`/games/${game.id}`}
      className="flex flex-col items-center gap-1 px-1 pt-2 pb-1.5 no-underline transition-transform duration-150 active:scale-95"
      style={{
        borderRadius: '14px',
        background: game.cardBg,
        border: '2px solid #4a3524',
        boxShadow: '2px 2px 0 #4a3524',
      }}
    >
      <GameIcon game={game} />
      <span
        className="font-sans-jp font-bold text-[11px] leading-tight text-center flex items-center justify-center"
        style={{ color: '#4a3524', minHeight: '28px', wordBreak: 'keep-all' }}
      >
        <span>{parts.map((t, i) => <span key={t}>{i > 0 && <wbr />}{t}</span>)}</span>
      </span>
      <EaseDots id={game.id} />
    </a>
  )
}

/** いちばん上の棚。絞り込んでいるときは、下の一覧と重なるだけなので出さない */
function PopularGames() {
  return (
    <section id="popular" className="mb-5">
      <h2 className="font-serif-jp font-black text-[14px] mb-2.5" style={{ color: '#4a3524' }}>人気ゲーム</h2>
      <div className={GRID}>
        {POPULAR.map(id => games.find(g => g.id === id)).filter((g): g is Game => g?.status === 'available').map(game => <GameTile key={game.id} game={game} />)}
      </div>
    </section>
  )
}

function GameGroups({ filter, easy }: { filter: FilterId; easy: boolean }) {
  return (
    <>
      {GROUPS.map((group, i) => {
        const items = group.ids
          .map(id => games.find(g => g.id === id))
          .filter((g): g is Game => g !== undefined && g.status === 'available' && pick(g, filter, easy))
        if (items.length === 0) return null
        return (
          <section key={group.label} id={`kind-${i + 1}`} className="mb-6 scroll-mt-20">
            <h2 className="font-serif-jp font-black text-[14px] mb-2.5 flex items-baseline gap-2" style={{ color: '#4a3524' }}>
              {group.label}
              <span className="font-sans-jp font-normal text-[11px]" style={{ color: '#5c4733' }}>{items.length}本</span>
            </h2>
            <div className={GRID}>
              {items.map(game => <GameTile key={game.id} game={game} />)}
            </div>
          </section>
        )
      })}
    </>
  )
}

const BLOG_POSTS = [
  { href: '/blog/trump-games-guide.html', title: 'トランプゲームの選び方ガイド｜人数・時間・覚えやすさで選ぶ定番6種' },
  { href: '/blog/two-player-online-boardgame.html', title: '2人で遊べる無料オンラインボードゲームおすすめ7選' },
  { href: '/blog/four-player-online-boardgame.html', title: '4人で遊べる無料オンラインボードゲームおすすめ' },
  { href: '/blog/daifugo-strategy.html', title: '大富豪の勝ち方｜強いカードを「枚数」で数える発想' },
  { href: '/blog/reversi-strategy.html', title: 'リバーシ攻略の基本｜「たくさん取ると負ける」理由と角の取り方' },
  { href: '/blog/bluff-game-tips.html', title: 'ブラフゲームで勝つ5つのコツ｜心理戦の基本' },
]

function BlogSection() {
  return (
    <section className="px-4 pb-10 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <div style={{ flex: 1, height: '1px', background: 'rgba(74, 53, 36, 0.18)' }} />
        <span className="font-cinzel text-[9px] font-bold tracking-[0.28em] uppercase" style={{ color: '#5c4733' }}>
          Blog
        </span>
        <div style={{ flex: 1, height: '1px', background: 'rgba(74, 53, 36, 0.18)' }} />
      </div>
      <p className="font-serif-jp text-center text-[15px] font-bold text-[#4a3524] mb-1">
        ルール・遊び方解説ブログ
      </p>
      <p className="font-sans-jp text-center text-[11px] mb-5" style={{ color: '#5c4733' }}>
        各ゲームのルール・攻略・コツをくわしく紹介
      </p>
      <div className="grid sm:grid-cols-2 gap-2">
        {BLOG_POSTS.map(post => (
          <a
            key={post.href}
            href={post.href}
            className="font-sans-jp flex items-center text-[12px] font-bold leading-snug no-underline px-4 py-3"
            style={{ background: '#fffaf0', border: '1.5px solid #4a3524', borderRadius: '12px', color: '#4a3524' }}
          >
            {post.title}
          </a>
        ))}
      </div>
      <a
        href="/blog/"
        className="block no-underline text-center mt-5 font-sans-jp text-[12px] font-bold py-3 rounded-full"
        style={{
          background: 'rgba(202, 158, 53, 0.12)',
          border: '1.5px solid rgba(202, 158, 53, 0.4)',
          color: '#5c4733',
        }}
      >
        ブログの記事をすべて見る →
      </a>
    </section>
  )
}

// トップページに表示するFAQ。index.html の FAQPage 構造化データと内容を同期させること。
const FAQ_ITEMS = [
  {
    q: 'ボドゲ広場のゲームは本当に無料ですか？',
    a: 'はい、すべてのゲームを無料で遊べます。運営費は広告収入でまかなっており、ゲーム内課金や有料プランは一切ありません。',
  },
  {
    q: '会員登録やアプリのインストールは必要ですか？',
    a: '不要です。すべてのゲームはブラウザだけで動作します。遊びたいゲームのページを開けば、そのまますぐにプレイを始められます。',
  },
  {
    q: '離れた友達と一緒に遊ぶにはどうすればいいですか？',
    a: '対戦ゲームでは部屋を作って招待URLを友達に送るだけで、同じ部屋に集まって遊べます。LINEやDiscordなどでURLを共有するのが手軽でおすすめです。',
  },
  {
    q: '1人でも遊べるゲームはありますか？',
    a: '掲載中のゲームはすべて1人で遊べます。1人専用のゲームは15本あり、ナンプレ・マインスイーパ・お絵かきロジック・2048・15パズル・ヒットアンドブロー・ヤッツィー・ブラックジャック・ソリティア・フリーセル・スパイダーソリティア・ピラミッド・トライピークス・ポコっとライト・ねこさがしが該当します。トップページで「1人用」を選ぶと、この15本だけが並びます。それ以外の対戦ゲームもすべてCPU対戦に対応しているので、「BOMB」「謀略」「大富豪」「ババ抜き」「7並べ」「神経衰弱」「リバーシ」「五目並べ」「まるばつ」「すごろく」なども相手を待たずに始められます。相手がいなくても遊べるゲームをまとめて見るには「ひとりで遊べる」の一覧をどうぞ。',
  },
  {
    q: 'スマホでも遊べますか？',
    a: 'iPhone・Android・PC・タブレットのモダンブラウザに対応しています。スマホの縦画面でも快適に遊べるよう設計しています。',
  },
  {
    q: '新しいゲームは追加されますか？',
    a: 'はい、順次追加しています。新作の公開情報はトップページ右上のお知らせ欄とブログでお伝えしています。',
  },
]

function SiteIntroSection() {
  return (
    <section className="px-5 pb-10 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <div style={{ flex: 1, height: '1px', background: 'rgba(74, 53, 36, 0.18)' }} />
        <span className="font-cinzel text-[9px] font-bold tracking-[0.28em] uppercase" style={{ color: '#5c4733' }}>
          About
        </span>
        <div style={{ flex: 1, height: '1px', background: 'rgba(74, 53, 36, 0.18)' }} />
      </div>
      <h2 className="font-serif-jp text-center text-[15px] font-bold text-[#4a3524] mb-4">
        ボドゲ広場とは
      </h2>
      <div className="font-sans-jp text-[12px] leading-relaxed space-y-3" style={{ color: '#5c4733' }}>
        <p>
          ボドゲ広場は、ブラウザだけで遊べる無料オンラインボードゲームを集めた個人運営のゲームサイトです。アプリのインストールも会員登録も不要で、ページを開いた瞬間から遊び始められる手軽さを一番大切にしています。
        </p>
        <p>
          もう1つの特徴は、遊べるゲームを計算で研究していることです。先手と後手のどちらが強いのか、どの1手が最善なのかをプログラムで調べて、結果を<a href="/research" className="underline" style={{ color: '#5c4733' }}>研究室</a>にまとめています。
        </p>
        <p>
          収録しているのはすべて当サイトが独自に開発したオリジナルゲームです。ブラフと心理戦が熱い「BOMB」や「謀略」、定番トランプゲームの「大富豪」「ババ抜き」「7並べ」「ぶたのしっぽ」「ページワン」「神経衰弱」、定番ボードゲームの「リバーシ」「五目並べ」「まるばつ」、最大6人でオンライン対戦できる「すごろく」、レース予想を楽しむ「バーチャル競馬」、1人でじっくり遊べる「ナンプレ」「マインスイーパ」「お絵かきロジック」「2048」「15パズル」「ソリティア」など15本のパズル・1人用ゲームまで、大人数のパーティ用から幅広くそろえています。大富豪の「スチールセブン」、ババ抜きの「にせジョーカー」、7並べの「おかわりエイト」、すごろくの「ドッスン」など、オリジナルのローカルルールも搭載しています。
        </p>
        <p>
          対戦ゲームは部屋を作って招待URLを友達に送るだけで、離れた相手ともオンラインで対戦できます。各ゲームのページとブログでは、ルール・遊び方・勝つためのコツも詳しく解説しています。友達や家族との集まりに、ひとりの暇つぶしに、お気軽にお楽しみください。
        </p>
      </div>
    </section>
  )
}

function FaqSection() {
  return (
    <section id="faq" className="px-5 pb-12 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <div style={{ flex: 1, height: '1px', background: 'rgba(74, 53, 36, 0.18)' }} />
        <span className="font-cinzel text-[9px] font-bold tracking-[0.28em] uppercase" style={{ color: '#5c4733' }}>
          FAQ
        </span>
        <div style={{ flex: 1, height: '1px', background: 'rgba(74, 53, 36, 0.18)' }} />
      </div>
      <h2 className="font-serif-jp text-center text-[15px] font-bold text-[#4a3524] mb-5">
        よくある質問
      </h2>
      <div className="flex flex-col gap-3">
        {FAQ_ITEMS.map(item => (
          <details
            key={item.q}
            className="rounded-2xl px-5 py-3.5"
            style={{ background: '#e6d9be', border: '1px solid rgba(74, 53, 36, 0.18)' }}
          >
            <summary className="font-sans-jp text-[13px] font-bold text-[#4a3524] leading-snug cursor-pointer">
              {item.q}
            </summary>
            <p className="font-sans-jp text-[12px] leading-relaxed mt-2" style={{ color: '#5c4733' }}>
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </section>
  )
}

// 引き出しに出すのは新しいものだけ。全部は /updates にある（全件をホームに入れると、ホームの半分がお知らせになる）
const LATEST_NOTICES = 5

function NoticeDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      <div
        className="fixed inset-0 z-30 transition-opacity duration-300"
        style={{
          background: 'rgba(255, 243, 214, 0.55)',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
        }}
        onClick={onClose}
      />
      <div
        className="fixed top-0 right-0 h-full z-40 flex flex-col"
        style={{
          width: '82vw',
          maxWidth: '320px',
          background: '#e6d9be',
          borderLeft: '2px solid rgba(74, 53, 36, 0.18)',
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(74, 53, 36, 0.15)' }}
        >
          <p className="font-serif-jp font-bold text-[15px] text-[#4a3524] inline-flex items-center gap-1.5"><Icon name="bell" size={15} />お知らせ</p>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full"
            style={{ background: 'rgba(74, 53, 36, 0.18)', color: '#5c4733' }}
            aria-label="閉じる"
          >
            <Icon name="close" size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {NOTICES.slice(0, LATEST_NOTICES).map(n => (
            <div
              key={n.id}
              className="rounded-2xl p-4"
              style={{ background: 'rgba(74, 53, 36, 0.11)', border: '1px solid rgba(74, 53, 36, 0.18)' }}
            >
              <p className="font-cinzel text-[9px] font-bold tracking-widest mb-1" style={{ color: '#5c4733' }}>
                {n.date}
              </p>
              <p className="font-serif-jp font-bold text-[13px] text-[#4a3524] mb-1.5">{n.title}</p>
              <p className="font-sans-jp text-[11px] leading-relaxed" style={{ color: '#5c4733' }}>
                {n.body}
              </p>
            </div>
          ))}
          <a href="/updates" className="font-sans-jp text-[13px] font-bold text-center underline" style={{ color: '#4a3524', padding: '12px 0' }}>
            これまでのお知らせを全部見る
          </a>
        </div>
      </div>
    </>
  )
}

function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = (path: string) => { onClose(); window.location.assign(path) }
  const availableGames = games.filter(g => g.status === 'available')

  return (
    <>
      <div
        className="fixed inset-0 z-30 transition-opacity duration-300"
        style={{
          background: 'rgba(255, 243, 214, 0.55)',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
        }}
        onClick={onClose}
      />
      <div
        className="fixed top-0 left-0 h-full z-40 flex flex-col"
        style={{
          width: '72vw',
          maxWidth: '300px',
          background: '#e6d9be',
          borderRight: '2px solid rgba(74, 53, 36, 0.18)',
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        {/* Drawer header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(74, 53, 36, 0.15)' }}
        >
          <div>
            <p className="font-cinzel text-[8px] font-bold tracking-[0.28em] uppercase" style={{ color: '#5c4733' }}>
              Board Game Collection
            </p>
            <p className="font-serif-jp font-bold text-[16px] text-[#4a3524] mt-0.5 tracking-[0.08em]">ボドゲ広場</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full"
            style={{ background: 'rgba(74, 53, 36, 0.18)', color: '#5c4733' }}
            aria-label="閉じる"
          >
            <Icon name="close" size={15} />
          </button>
        </div>

        {/* 本数が増えて画面に収まらないので、見出しの下だけを送れるようにする */}
        <div className="flex-1 overflow-y-auto flex flex-col" style={{ WebkitOverflowScrolling: 'touch' }}>
        {/* Games section */}
        <div className="px-5 pt-5 pb-3" style={{ order: 2 }}>
          <p className="font-cinzel text-[8px] font-bold tracking-[0.25em] uppercase mb-3" style={{ color: '#5c4733' }}>
            <Icon name="gamepad" size={13} />Games
          </p>
          <div className="flex flex-col gap-1">
            {availableGames.map(g => (
              <button
                key={g.id}
                onClick={() => window.location.assign(`/games/${g.id}`)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-all duration-150 active:scale-[0.98]"
                style={{ background: 'rgba(74, 53, 36, 0.09)' }}
              >
                <div
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: g.accentColor }}
                />
                <span className="font-sans-jp text-[13px] text-[#4a3524]">{g.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Info section */}
        <div className="px-5 pt-4" style={{ order: 1 }}>
          <p className="font-cinzel text-[8px] font-bold tracking-[0.25em] uppercase mb-3" style={{ color: '#5c4733' }}>
            <Icon name="copy" size={13} />Info
          </p>
          <div className="flex flex-col gap-1">
            {[
              { label: '研究室', path: '/research' },
              { label: 'ブログ', path: '/blog/' },
              { label: '更新履歴', path: '/updates' },
              { label: '企業情報', path: '/about' },
              { label: 'プライバシーポリシー', path: '/privacy-policy' },
              { label: '利用規約', path: '/terms' },
              { label: 'お問い合わせ', path: '/contact' },
            ].map(({ label, path }) => (
              <a
                key={path}
                href={path}
                onClick={e => { e.preventDefault(); navigate(path) }}
                className="font-sans-jp text-left px-3 py-2.5 rounded-2xl text-[13px] transition-all duration-150 active:scale-[0.98] block"
                style={{ color: '#5c4733', background: 'rgba(74, 53, 36, 0.09)' }}
              >
                {label}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-auto px-5 py-5" style={{ order: 3 }}>
          <p className="font-sans-jp text-[10px]" style={{ color: '#5c4733' }}>
            © 2026 ボドゲ広場
          </p>
        </div>
        </div>
      </div>
    </>
  )
}

export default function App({ path: pathProp }: { path?: string } = {}) {
  const path = pathProp ?? window.location.pathname

  if (path === '/privacy-policy') return <PrivacyPolicy />
  if (path === '/terms') return <Terms />
  if (path === '/contact') return <Contact />
  if (path === '/about') return <About />
  if (path === '/updates') return <Updates />
  if (path === '/research') return <Research />

  const gamesMatch = path.match(/^\/games\/(.+)$/)
  if (gamesMatch) return <GameEmbed gameId={gamesMatch[1]} />

  // 人数やジャンルで探す一覧ページ。/list/ は収録ゲーム全部。
  const listMatch = path.match(/^\/list\/?(.*)$/)
  if (listMatch) return <GameList slug={listMatch[1] || undefined} />

  // トップ以外の未知のURLはトップの内容を返さない（ソフト404を作らない）
  if (path !== '/' && path !== '' && path !== '/index.html') return <NotFound />

  useCanonical('/')
  const [filter, setFilter] = useState<FilterId>('all')
  const [easy, setEasy] = useState(false)
  const [query, setQuery] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: '#fff3d6',
        // 水玉。駄菓子の包み紙の地。光沢ではなく柄なので使ってよい
        backgroundImage: 'radial-gradient(#f1ddae 2.5px, transparent 2.6px)',
        backgroundSize: '18px 18px',
      }}
    >
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <NoticeDrawer open={noticeOpen} onClose={() => setNoticeOpen(false)} />

      {/* ── Header ── */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between px-4 py-3"
        style={{
          background: '#fff3d6',
          borderBottom: '3px solid #4a3524',
        }}
      >
        <button
          className="w-9 h-9 flex items-center justify-center text-[#5c4733]"
          onClick={() => setDrawerOpen(true)}
          aria-label="メニューを開く"
        >
          <Icon name="menu" size={22} />
        </button>

        <div className="text-center">
          <p
            className="font-cinzel text-[8px] font-bold tracking-[0.28em] uppercase"
            style={{ color: '#5c4733' }}
          >
            BOARD GAME COLLECTION
          </p>
          <h1
            className="font-serif-jp font-bold text-[15px] text-[#4a3524] tracking-[0.1em]"
          >
            ボドゲ広場
          </h1>
        </div>

        <button
          className="w-9 h-9 flex items-center justify-center text-[#5c4733]"
          onClick={() => setNoticeOpen(true)}
          aria-label="お知らせ"
        >
          <Icon name="bell" size={21} />
        </button>
      </header>

      {/* ゲームがすぐ目に入るよう、前置きは短くする */}
      <section className="px-4 pt-5 pb-4 max-w-3xl mx-auto">
        <h2
          className="font-serif-jp font-black text-[22px] leading-tight text-[#4a3524]"
          // 字の後ろに黄色を1段ずらして置く。駄菓子のパッケージの字の作り方
          style={{ textShadow: '2px 2px 0 #ffd277' }}
        >
          すぐ遊べる{games.filter(g => g.status === 'available').length}本のゲーム
        </h2>
        <p className="font-sans-jp text-[12px] leading-relaxed mt-1.5" style={{ color: '#5c4733' }}>
          無料・登録不要。ひとりでも、離れた友達とも。
        </p>
        {/* このサイトの特徴。遊べるゲームを計算で調べていること */}
        <a
          href="/research"
          className="mt-3 px-3 py-2 rounded-xl flex items-center gap-2.5"
          style={{ background: '#fffaf0', border: '2px solid #4a3524', color: '#4a3524', textDecoration: 'none' }}
        >
          <Icon name="brain" size={22} />
          <span className="block flex-1 min-w-0 leading-snug">
            <span className="font-serif-jp font-black text-[13px] block">遊べて、調べてある。</span>
            <span className="font-sans-jp text-[11px] block" style={{ color: '#5c4733' }}>
              先手は強い？ {RESEARCH_TOTAL}本中{RESEARCH_DONE}本を計算で研究
            </span>
          </span>
          <span className="font-sans-jp text-[12px] font-bold whitespace-nowrap">研究室 →</span>
        </a>
      </section>

      {/* 前に開いたゲームへの戻り口。記録が無ければ何も出ない */}
      <RecentGames />

      <main className="px-4 pt-2 pb-8 max-w-3xl mx-auto">
        <SearchBox value={query} onChange={setQuery} />
        <div hidden={query.trim() !== ''}><WaitingGames /></div>
        <FilterBar selected={filter} onChange={setFilter} />
        <EasyToggle on={easy} onChange={setEasy} />
        {query.trim() ? <SearchResult query={query} filter={filter} easy={easy} onClear={() => { setFilter('all'); setEasy(false) }} /> : <>{filter === 'all' && !easy && <><NewYear grid={GRID} tile={game => <GameTile key={game.id} game={game} />} /><PopularGames /></>}<JumpBar filter={filter} easy={easy} /><GameGroups filter={filter} easy={easy} /></>}

        {/*
          上の絞り込みはReactのstateなのでURLが増えず、検索エンジンからは
          絞り込んだ状態が見えない。人数や遊び方で探せる一覧ページへの入口を
          ここに置いて、ユーザーにもクローラーにも辿れるようにする。
        */}
        <nav className="mt-2">
          <p
            className="font-sans-jp text-[11px] mb-3 text-center"
            style={{ color: '#5c4733' }}
          >
            遊ぶ人数や気分から探す
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {[{ slug: '', label: '説明つきの一覧' }, ...GAME_LISTS].map(l => (
              <a
                key={l.slug || 'all'}
                href={`/list/${l.slug}`}
                className="font-sans-jp text-[12px] px-4 py-2 rounded-full"
                style={{
                  background: 'rgba(74, 53, 36, 0.13)',
                  border: '1px solid rgba(74, 53, 36, 0.26)',
                  color: '#5c4733',
                  textDecoration: 'none',
                }}
              >
                {l.label}
              </a>
            ))}
          </div>
        </nav>

      </main>

      {/* Blog */}
      <BlogSection />

      {/* Site intro */}
      <SiteIntroSection />

      {/* FAQ */}
      <FaqSection />

      {/* Footer */}
      <SiteFooter />
    </div>
  )
}
