import PrivacyPolicy from './pages/PrivacyPolicy'
import Terms from './pages/Terms'
import Contact from './pages/Contact'
import About from './pages/About'
import GameEmbed from './pages/GameEmbed'
import GameList from './pages/GameList'
import NotFound from './pages/NotFound'
import RecentGames from './components/RecentGames'
import SiteFooter from './components/SiteFooter'
import { useCanonical } from './useCanonical'
import { NOTICES } from './notices'
import Updates from './pages/Updates'
import { GAME_ICONS } from './gameIcons'
import { useState } from 'react'

import {
  GENRES, GENRE_COLORS, games, matchGenre,
  type Game, type Genre,
} from './games'
import { GAME_LISTS } from './gameLists'

function Tag({ text, accentColor }: { text: string; accentColor?: string }) {
  return (
    <span
      className="font-sans-jp inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full"
      style={{
        background: accentColor ? `${accentColor}28` : 'rgba(255,255,255,0.15)',
        color: accentColor || 'rgba(255,255,255,0.82)',
        border: `1px solid ${accentColor ? accentColor + '55' : 'rgba(255,255,255,0.14)'}`,
      }}
    >
      {text}
    </span>
  )
}

function GenreFilter({ selected, onChange }: { selected: Genre; onChange: (g: Genre) => void }) {
  return (
    <div
      className="flex gap-2 overflow-x-auto px-4 pb-1 mb-4"
      style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
    >
      {GENRES.map(g => {
        const active = g.id === selected
        const color = GENRE_COLORS[g.id]
        return (
          <button
            key={g.id}
            onClick={() => onChange(g.id)}
            className="font-sans-jp flex-shrink-0 text-[12px] font-bold px-5 py-2 transition-all duration-150 active:scale-95"
            style={{
              borderRadius: '999px',
              background: active ? color : `${color}22`,
              color: active ? '#1a1c30' : color,
              border: `2px solid ${color}55`,
              boxShadow: active ? `0 4px 14px ${color}55` : 'none',
              transform: active ? 'translateY(-1px)' : 'translateY(0)',
            }}
          >
            {g.label}
          </button>
        )
      })}
    </div>
  )
}

function GameIcon({ game, available }: { game: Game; available: boolean }) {
  const color = available ? game.accentColor : 'rgba(255,255,255,0.2)'
  // 中身を焼き込んだものを使う。別ファイルとして取りに行くと
  // 1ページ表示ごとに14件のリクエストが増えるため（src/gameIcons.ts）。
  // 焼き込みが無いゲームは従来どおりURLで読み込む。
  const imgSrc = GAME_ICONS[game.id] ?? `/icons/${game.id}.svg`

  return (
    <div
      className="w-[64px] h-[64px] rounded-full flex items-center justify-center flex-shrink-0 select-none relative overflow-hidden"
      style={{
        background: `radial-gradient(circle at 38% 32%, ${available ? game.accentColor + '30' : 'rgba(255,255,255,0.05)'} 0%, rgba(0,0,0,0.35) 100%)`,
        border: `2px solid ${color}66`,
        boxShadow: available
          ? `0 0 0 3px rgba(0,0,0,0.3), 0 0 0 5px ${game.accentColor}22, 0 4px 16px ${game.accentColor}33`
          : `0 0 0 3px rgba(0,0,0,0.2)`,
        filter: available ? 'none' : 'brightness(0.45)',
      }}
    >
      <img
        src={imgSrc}
        alt={game.name}
        className="w-full h-full object-cover rounded-full"
        onError={e => {
          const el = e.currentTarget
          el.style.display = 'none'
          const fallback = el.nextElementSibling as HTMLElement | null
          if (fallback) fallback.style.display = 'flex'
        }}
      />
      <span
        aria-hidden="true"
        className="font-cinzel absolute inset-0 items-center justify-center text-[13px] font-black tracking-wider"
        style={{ display: 'none', color, textShadow: available ? `0 0 18px ${game.accentColor}90` : 'none' }}
      >
        {game.symbol}
      </span>
    </div>
  )
}

function GameRow({ game }: { game: Game }) {
  const isAvailable = game.status === 'available'

  const inner = (
    <div
      className="relative flex items-center gap-3.5 px-4 py-4 transition-all duration-200 active:scale-[0.985] active:brightness-90"
      style={{
        borderRadius: '22px',
        background: game.cardBg,
        border: '1.5px solid rgba(255,255,255,0.12)',
        boxShadow: isAvailable
          ? '0 4px 24px rgba(0,0,0,0.30), 0 1px 0 rgba(255,255,255,0.06) inset'
          : 'none',
      }}
    >
      {/* left accent stripe */}
      <div
        className="absolute left-0 top-4 bottom-4 w-[4px] rounded-r-full"
        style={{ backgroundColor: isAvailable ? game.accentColor : 'rgba(255,255,255,0.08)' }}
      />

      <GameIcon game={game} available={isAvailable} />

      <div className="flex-1 min-w-0">
        <p
          className="font-cinzel text-[9px] font-bold tracking-[0.2em] uppercase mb-0.5"
          style={{ color: isAvailable ? game.accentColor : 'rgba(255,255,255,0.22)' }}
        >
          {game.nameEn}
        </p>
        <h2 className="font-serif-jp font-bold text-[15px] leading-snug mb-1.5 text-white truncate pr-1">
          {game.name}
        </h2>
        <p
          className="font-sans-jp text-[11px] leading-relaxed mb-2"
          style={{ color: 'rgba(255,255,255,0.6)' }}
        >
          {game.description}
        </p>
        <div className="flex flex-wrap gap-1 mb-1.5">
          {game.tags.map(tag => (
            <Tag key={tag} text={tag} accentColor={isAvailable ? game.accentColor : undefined} />
          ))}
        </div>
        <div
          className="font-sans-jp flex gap-3 text-[10px]"
          style={{ color: 'rgba(255,255,255,0.4)' }}
        >
          <span>👥 {game.players}</span>
          <span>⏱ {game.duration}</span>
        </div>
      </div>

      <div className="flex-shrink-0">
        {isAvailable ? (
          <div
            className="play-btn font-serif-jp px-3 py-2.5 text-[11px] font-bold text-white text-center leading-snug min-w-[58px]"
            style={{
              borderRadius: '999px',
              background: `linear-gradient(135deg, ${game.accentColor}cc, ${game.accentColor})`,
              color: '#fff',
              boxShadow: `0 4px 14px ${game.accentColor}66`,
              textShadow: '0 1px 2px rgba(0,0,0,0.3)',
            }}
          >
            今すぐ<br />遊ぶ →
          </div>
        ) : (
          <div
            className="font-sans-jp px-3 py-2.5 text-[11px] text-center leading-snug min-w-[58px]"
            style={{
              borderRadius: '999px',
              color: 'rgba(255,255,255,0.22)',
              background: 'rgba(255,255,255,0.05)',
              border: '1.5px solid rgba(255,255,255,0.08)',
            }}
          >
            準備<br />中…
          </div>
        )}
      </div>
    </div>
  )

  if (isAvailable) {
    const gamePath = `/games/${game.id}`
    return (
      <a
        href={gamePath}
        className="block no-underline card-enter"
        onClick={e => { e.preventDefault(); window.location.assign(gamePath) }}
      >
        {inner}
      </a>
    )
  }
  return <div className="card-enter">{inner}</div>
}


const BLOG_POSTS = [
  {
    href: '/blog/trump-games-guide.html',
    tag: 'まとめ・選び方',
    color: '#60a5fa',
    title: 'トランプゲームの選び方ガイド｜人数・時間・覚えやすさで選ぶ定番6種',
    desc: '大富豪・7並べ・ババ抜き・神経衰弱・ページワン・ぶたのしっぽを同じ基準で比較。何人いるか・どのくらい時間があるかから逆引きできる早見表つき。',
    date: '2026.08.12',
  },
  {
    href: '/blog/four-player-online-boardgame.html',
    tag: 'まとめ・4人用',
    color: '#ffd43b',
    title: '4人で遊べる無料オンラインボードゲームおすすめ',
    desc: '4人が揃ったときに開けば間違いない定番を厳選。1試合の長さと実力差の出やすさで選べるように整理しました。',
    date: '2026.08.12',
  },
  {
    href: '/blog/daifugo-strategy.html',
    tag: '攻略・戦略',
    color: '#fb7185',
    title: '大富豪の勝ち方｜強いカードを「枚数」で数える発想',
    desc: '2やジョーカーを何回場を取れるかで数える考え方、弱いカードを処理する場の作り方、相手のパスから手札を読む方法まで。',
    date: '2026.08.12',
  },
  {
    href: '/blog/daifugo-rules.html',
    tag: 'ルール・ローカルルール',
    color: '#f59e0b',
    title: '大富豪のルール完全ガイド｜ローカルルール21種を一覧で解説',
    desc: '革命・8切り・スペ3返し・11バック・都落ち・貢ぎまで、地方で違うローカルルールを効果別に整理。遊ぶ前の決めごとチェックリスト付き。',
    date: '2026.08.12',
  },
  {
    href: '/blog/sevens-rules.html',
    tag: 'ルール・攻略',
    color: '#34d399',
    title: '7並べのルールと勝ち方｜パスの使いどころと「止め」の技術',
    desc: 'パス3回制・失格処理・A-K連結を整理。どのカードを止めるか、いつパスを切るかという勝率に直結する判断基準を解説。',
    date: '2026.08.12',
  },
  {
    href: '/blog/reversi-strategy.html',
    tag: '攻略・戦略',
    color: '#4ade80',
    title: 'リバーシ攻略の基本｜「たくさん取ると負ける」理由と角の取り方',
    desc: '序盤に石を取りすぎると負ける理由、X打ち・C打ちの危険性、終盤の偶数理論まで盤面図つきで解説。',
    date: '2026.08.12',
  },
  {
    href: '/blog/babanuki-rules.html',
    tag: 'ルール・心理戦',
    color: '#f472b6',
    title: 'ババ抜きのルールと勝率を上げる引き方・引かせ方',
    desc: '運ゲーと思われがちなババ抜きの戦略を解説。バレない持ち方、引かせる見せ方、確率的に正しい引き方まで。',
    date: '2026.08.12',
  },
  {
    href: '/blog/two-player-online-boardgame.html',
    tag: 'まとめ・2人用',
    color: '#ffd43b',
    title: '2人で遊べる無料オンラインボードゲームおすすめ7選',
    desc: '2人でオンライン対戦できる無料ゲームを厳選。恋人・友達・家族との2人対戦にぴったりのゲームが見つかります。',
    date: '2026.07.14',
  },
  {
    href: '/blog/bouryaku-strategy.html',
    tag: 'コツ・戦略',
    color: '#a855f7',
    title: '謀略の攻略・必勝戦略ガイド｜チャレンジの判断基準',
    desc: 'ルールを覚えた次に読む攻略記事。コイン戦略、キャラ別の立ち回り、チャレンジすべきタイミングを解説。',
    date: '2026.07.14',
  },
  {
    href: '/blog/free-online-boardgames.html',
    tag: 'まとめ',
    color: '#ffd43b',
    title: '無料で遊べるオンラインボードゲームおすすめ5選',
    desc: 'ブラウザだけで今すぐ遊べる無料ゲームを厳選紹介。友達や家族と楽しめるゲームを探している方へ。',
    date: '2026.05.24',
  },
  {
    href: '/blog/bomb-online-free.html',
    tag: 'ブラフ・遊び方',
    color: '#f87171',
    title: 'BOMBのルールと遊び方｜エモートで相手を揺さぶれ',
    desc: '爆弾かりんごか——ブラフをかます心理戦ゲーム「BOMB」のルールとエモート活用法を解説。',
    date: '2026.05.27',
  },
  {
    href: '/blog/bluff-game-tips.html',
    tag: 'コツ・戦略',
    color: '#ef4444',
    title: 'ブラフゲームで勝つ5つのコツ｜心理戦の基本',
    desc: 'BOMBや謀略に共通する勝ち方のコツ。読まれない方法、ブラフの頻度、告発のタイミングを解説。',
    date: '2026.06.02',
  },
  {
    href: '/blog/poko-light-strategy.html',
    tag: 'パズル・攻略',
    color: '#fde68a',
    title: 'ポコっとライト攻略ガイド｜全点灯を狙う基本戦術',
    desc: 'タップで周囲が切り替わるパズルの攻略法。追いかけ法の基本とパターン別戦術を総合解説。',
    date: '2026.06.02',
  },
]

function BlogSection() {
  return (
    <section className="px-4 pb-10 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
        <span className="font-cinzel text-[9px] font-bold tracking-[0.28em] uppercase" style={{ color: 'rgba(255,255,255,0.28)' }}>
          ✦ Blog ✦
        </span>
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
      </div>
      <p className="font-serif-jp text-center text-[15px] font-bold text-white mb-1">
        ルール・遊び方解説ブログ
      </p>
      <p className="font-sans-jp text-center text-[11px] mb-5" style={{ color: 'rgba(255,255,255,0.42)' }}>
        各ゲームのルール・攻略・コツをくわしく紹介
      </p>
      <div className="flex flex-col gap-3">
        {BLOG_POSTS.map(post => (
          <a
            key={post.href}
            href={post.href}
            className="block no-underline"
            style={{
              background: 'linear-gradient(135deg, #1e2248 0%, #181b38 100%)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '18px',
              padding: '16px 18px',
            }}
          >
            <span className="font-cinzel text-[9px] font-bold tracking-[0.2em] uppercase block mb-1.5" style={{ color: post.color }}>
              {post.tag}
            </span>
            <p className="font-serif-jp text-[14px] font-bold text-white leading-snug mb-1.5">{post.title}</p>
            <p className="font-sans-jp text-[11px] leading-relaxed mb-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
              {post.desc}
            </p>
            <p className="font-sans-jp text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>{post.date}</p>
          </a>
        ))}
      </div>
      <a
        href="/blog/"
        className="block no-underline text-center mt-5 font-sans-jp text-[12px] font-bold py-3 rounded-full"
        style={{
          background: 'rgba(255,212,59,0.12)',
          border: '1.5px solid rgba(255,212,59,0.4)',
          color: '#ffd43b',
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
    a: '掲載中のゲームはすべて1人で遊べます。「ポコっとライト」は完全1人用のパズルゲーム、それ以外の対戦ゲームはすべてCPU対戦に対応しており、「BOMB」「謀略」「ぶたのしっぽ」「ページワン」「大富豪」「ババ抜き」「7並べ」「神経衰弱」「リバーシ」「五目並べ」「まるばつ」「すごろく」「バーチャル競馬」のいずれも対戦相手を待たずに始められます。友達とのルームでも人数が足りない分はCPUが自動で補充されます。',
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
    <section className="px-5 pb-10 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
        <span className="font-cinzel text-[9px] font-bold tracking-[0.28em] uppercase" style={{ color: 'rgba(255,255,255,0.28)' }}>
          ✦ About ✦
        </span>
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
      </div>
      <h2 className="font-serif-jp text-center text-[15px] font-bold text-white mb-4">
        ボドゲ広場とは
      </h2>
      <div className="font-sans-jp text-[12px] leading-relaxed space-y-3" style={{ color: 'rgba(255,255,255,0.6)' }}>
        <p>
          ボドゲ広場は、ブラウザだけで遊べる無料オンラインボードゲームを集めた個人運営のゲームサイトです。アプリのインストールも会員登録も不要で、ページを開いた瞬間から遊び始められる手軽さを一番大切にしています。
        </p>
        <p>
          収録しているのはすべて当サイトが独自に開発したオリジナルゲームです。ブラフと心理戦が熱い「BOMB」や「謀略」、定番トランプゲームの「大富豪」「ババ抜き」「7並べ」「ぶたのしっぽ」「ページワン」「神経衰弱」、定番ボードゲームの「リバーシ」「五目並べ」「まるばつ」、最大4人でオンライン対戦できる「すごろく」、レース予想を楽しむ「バーチャル競馬」、1人でじっくり遊べるパズル「ポコっとライト」など、大人数のパーティ用から1人用まで幅広くそろえています。大富豪の「スチールセブン」、ババ抜きの「にせジョーカー」、7並べの「おかわりエイト」、すごろくの「ドッスン」など、オリジナルのローカルルールも搭載しています。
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
    <section className="px-5 pb-12 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
        <span className="font-cinzel text-[9px] font-bold tracking-[0.28em] uppercase" style={{ color: 'rgba(255,255,255,0.28)' }}>
          ✦ FAQ ✦
        </span>
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
      </div>
      <h2 className="font-serif-jp text-center text-[15px] font-bold text-white mb-5">
        よくある質問
      </h2>
      <div className="flex flex-col gap-3">
        {FAQ_ITEMS.map(item => (
          <div
            key={item.q}
            className="rounded-2xl px-5 py-4"
            style={{
              background: 'linear-gradient(135deg, #1e2248 0%, #181b38 100%)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <h3 className="font-sans-jp text-[13px] font-bold text-white leading-snug mb-2">
              <span style={{ color: '#ffd43b', marginRight: '6px' }}>Q.</span>
              {item.q}
            </h3>
            <p className="font-sans-jp text-[12px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.55)' }}>
              <span style={{ color: 'rgba(255,255,255,0.35)', fontWeight: 700, marginRight: '6px' }}>A.</span>
              {item.a}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

function NoticeDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      <div
        className="fixed inset-0 z-30 transition-opacity duration-300"
        style={{
          background: 'rgba(0,0,0,0.55)',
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
          background: 'linear-gradient(180deg, #1e2248 0%, #181b38 100%)',
          borderLeft: '2px solid rgba(255,255,255,0.08)',
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
        >
          <p className="font-serif-jp font-bold text-[15px] text-white">🔔 お知らせ</p>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full font-bold"
            style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)' }}
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {NOTICES.map(n => (
            <div
              key={n.id}
              className="rounded-2xl p-4"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <p className="font-cinzel text-[9px] font-bold tracking-widest mb-1" style={{ color: '#ffd43b' }}>
                {n.date}
              </p>
              <p className="font-serif-jp font-bold text-[13px] text-white mb-1.5">{n.title}</p>
              <p className="font-sans-jp text-[11px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.52)' }}>
                {n.body}
              </p>
            </div>
          ))}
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
          background: 'rgba(0,0,0,0.55)',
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
          background: 'linear-gradient(180deg, #1e2248 0%, #181b38 100%)',
          borderRight: '2px solid rgba(255,255,255,0.08)',
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        {/* Drawer header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
        >
          <div>
            <p className="font-cinzel text-[8px] font-bold tracking-[0.28em] uppercase" style={{ color: 'rgba(255,255,255,0.45)' }}>
              ✦ Board Game Collection ✦
            </p>
            <p className="font-serif-jp font-bold text-[16px] text-white mt-0.5 tracking-[0.08em]">ボドゲ広場</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full font-bold"
            style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)' }}
          >
            ✕
          </button>
        </div>

        {/* Games section */}
        <div className="px-5 pt-5 pb-3">
          <p className="font-cinzel text-[8px] font-bold tracking-[0.25em] uppercase mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
            🎮 Games
          </p>
          <div className="flex flex-col gap-1">
            {availableGames.map(g => (
              <button
                key={g.id}
                onClick={() => window.location.assign(`/games/${g.id}`)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-all duration-150 active:scale-[0.98]"
                style={{ background: 'rgba(255,255,255,0.04)' }}
              >
                <div
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: g.accentColor }}
                />
                <span className="font-sans-jp text-[13px] text-white/80">{g.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mx-5 my-2" style={{ height: '1px', background: 'rgba(255,255,255,0.07)' }} />

        {/* Info section */}
        <div className="px-5 pt-3">
          <p className="font-cinzel text-[8px] font-bold tracking-[0.25em] uppercase mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
            📋 Info
          </p>
          <div className="flex flex-col gap-1">
            {[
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
                style={{ color: 'rgba(255,255,255,0.52)', background: 'rgba(255,255,255,0.04)' }}
              >
                {label}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-auto px-5 py-5">
          <p className="font-sans-jp text-[10px]" style={{ color: 'rgba(255,255,255,0.2)' }}>
            © 2026 ボドゲ広場
          </p>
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

  const gamesMatch = path.match(/^\/games\/(.+)$/)
  if (gamesMatch) return <GameEmbed gameId={gamesMatch[1]} />

  // 人数やジャンルで探す一覧ページ。/list/ は収録ゲーム全部。
  const listMatch = path.match(/^\/list\/?(.*)$/)
  if (listMatch) return <GameList slug={listMatch[1] || undefined} />

  // トップ以外の未知のURLはトップの内容を返さない（ソフト404を作らない）
  if (path !== '/' && path !== '' && path !== '/index.html') return <NotFound />

  useCanonical('/')
  const [genre, setGenre] = useState<Genre>('all')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)

  const available = games.filter(g => g.status === 'available' && matchGenre(g, genre))
  const comingSoon = games.filter(g => g.status === 'coming-soon')

  return (
    <div
      className="min-h-screen"
      style={{ background: 'radial-gradient(ellipse at top, #1e2244 0%, #1a1c30 55%, #161824 100%)' }}
    >
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <NoticeDrawer open={noticeOpen} onClose={() => setNoticeOpen(false)} />

      {/* ── Header ── */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between px-4 py-3"
        style={{
          background: 'rgba(26, 28, 48, 0.95)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          borderBottom: '2px solid rgba(255,255,255,0.07)',
        }}
      >
        <button
          className="w-9 h-9 flex items-center justify-center text-white/60 text-xl"
          onClick={() => setDrawerOpen(true)}
        >
          ☰
        </button>

        <div className="text-center">
          <p
            className="font-cinzel text-[8px] font-bold tracking-[0.28em] uppercase"
            style={{ color: 'rgba(255,255,255,0.42)' }}
          >
            ✦ BOARD GAME COLLECTION ✦
          </p>
          <h1
            className="font-serif-jp font-bold text-[15px] text-white tracking-[0.1em]"
          >
            ボドゲ広場
          </h1>
        </div>

        <button
          className="w-9 h-9 flex items-center justify-center text-white/60 text-xl"
          onClick={() => setNoticeOpen(true)}
        >
          🔔
        </button>
      </header>

      {/* ── Hero ── */}
      <section className="relative px-5 pt-10 pb-8 overflow-hidden">
        {/* decorative background elements */}
        <div
          className="absolute right-[-4px] top-[-4px] text-[105px] select-none pointer-events-none leading-none"
          style={{ opacity: 0.12 }}
        >
          🃏
        </div>
        <div
          className="absolute left-[-10px] top-8 text-[85px] select-none pointer-events-none leading-none float-deco"
          style={{ opacity: 0.1 }}
        >
          🎲
        </div>

        {/* sparkle decorations */}
        <span className="absolute right-16 top-4 text-[16px] select-none pointer-events-none sparkle-1">⭐</span>
        <span className="absolute right-8 top-14 text-[12px] select-none pointer-events-none sparkle-2">✨</span>
        <span className="absolute left-16 top-3 text-[13px] select-none pointer-events-none sparkle-3">⭐</span>

        <p
          className="font-sans-jp text-xs mb-1.5 relative z-10"
          style={{ color: 'rgba(255,255,255,0.52)' }}
        >
          無料・登録不要でブラウザで遊べる
        </p>

        <div className="relative z-10">
          <h2
            className="font-serif-jp font-bold text-[38px] leading-tight tracking-[0.06em] text-white"
          >
            ボドゲ広場
          </h2>
          {/* wave + sparkle decoration below title */}
          <div className="flex items-center gap-2 mt-1 mb-3">
            <span style={{ color: '#ffd43b', fontSize: '13px' }}>✦</span>
            <svg width="80" height="8" viewBox="0 0 80 8" fill="none">
              <path
                d="M0 4Q10 0 20 4Q30 8 40 4Q50 0 60 4Q70 8 80 4"
                stroke="#ffd43b"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.65"
              />
            </svg>
            <span style={{ color: '#ffd43b', fontSize: '13px' }}>✦</span>
            <svg width="80" height="8" viewBox="0 0 80 8" fill="none">
              <path
                d="M0 4Q10 0 20 4Q30 8 40 4Q50 0 60 4Q70 8 80 4"
                stroke="#ffd43b"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.65"
              />
            </svg>
            <span style={{ color: '#ffd43b', fontSize: '13px' }}>✦</span>
          </div>
        </div>

        <p
          className="font-sans-jp text-[12px] leading-relaxed relative z-10"
          style={{ color: 'rgba(255,255,255,0.52)' }}
        >
          友達と、家族と、見知らぬ誰かと。<br />
          スマホでもPCでも、オンラインでつながる<br />
          無料ボードゲームの世界。
        </p>
      </section>

      {/* decorative separator */}
      <div className="flex items-center gap-3 mx-5 mb-5">
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
        <span className="font-cinzel text-[9px] tracking-[0.25em] uppercase" style={{ color: 'rgba(255,255,255,0.22)' }}>
          ✦ Games ✦
        </span>
        <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
      </div>

      {/* 前に開いたゲームへの戻り口。記録が無ければ何も出ない */}
      <RecentGames />

      {/* Genre filter */}
      <GenreFilter selected={genre} onChange={setGenre} />

      {/* Game list */}
      <main className="px-4 pb-8 max-w-xl mx-auto">
        <div className="flex flex-col gap-3">
          {available.length > 0
            ? available.map(game => <GameRow key={game.id} game={game} />)
            : (
              <p
                className="font-sans-jp text-center text-[12px] py-10"
                style={{ color: 'rgba(255,255,255,0.3)' }}
              >
                このジャンルのゲームは準備中です 🎲
              </p>
            )
          }
        </div>

        {/*
          ジャンルフィルタはReactのstateなのでURLが増えず、検索エンジンからは
          絞り込んだ状態が見えない。人数や遊び方で探せる一覧ページへの入口を
          ここに置いて、ユーザーにもクローラーにも辿れるようにする。
        */}
        <nav className="mt-8">
          <p
            className="font-sans-jp text-[11px] mb-3 text-center"
            style={{ color: 'rgba(255,255,255,0.35)' }}
          >
            遊ぶ人数や気分から探す
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {[{ slug: '', label: '収録ゲーム一覧' }, ...GAME_LISTS].map(l => (
              <a
                key={l.slug || 'all'}
                href={`/list/${l.slug}`}
                className="font-sans-jp text-[12px] px-4 py-2 rounded-full"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: 'rgba(255,255,255,0.75)',
                  textDecoration: 'none',
                }}
              >
                {l.label}
              </a>
            ))}
          </div>
        </nav>

        {genre === 'all' && comingSoon.length > 0 && (
          <div className="mt-10">
            <div className="flex items-center gap-3 mb-5">
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
              <span
                className="font-cinzel text-[9px] font-bold tracking-[0.28em] uppercase"
                style={{ color: 'rgba(255,255,255,0.28)' }}
              >
                ✦ Coming Soon ✦
              </span>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
            </div>
            <p
              className="font-sans-jp text-center text-[11px] mb-4"
              style={{ color: 'rgba(255,255,255,0.28)' }}
            >
              新しいゲームを続々追加予定 🎉
            </p>
            <div className="flex flex-col gap-3">
              {comingSoon.map(game => (
                <GameRow key={game.id} game={game} />
              ))}
            </div>
          </div>
        )}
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
