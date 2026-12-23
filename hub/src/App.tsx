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
import Research from './pages/Research'
import { GAME_ICONS } from './gameIcons'
import { useState } from 'react'

import {
  GENRES, GENRE_COLORS, games, matchGenre,
  type Game, type Genre,
} from './games'
import { GAME_LISTS } from './gameLists'
import { RESEARCH_DONE, RESEARCH_TOTAL } from './research'
import { Icon } from './components/Icon'

function Tag({ text }: { text: string }) {
  return (
    <span
      className="font-sans-jp inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full"
      style={{
        background: '#fffaf0',
        color: '#4a3524',
        border: '1.5px solid #4a3524',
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
              background: active ? color : '#fffaf0',
              color: '#4a3524',
              border: '2.5px solid #4a3524',
              // 選んでいるものだけ影をつけて浮かせる。押すと沈む
              boxShadow: active ? '3px 3px 0 #4a3524' : '2px 2px 0 rgba(74, 53, 36, 0.3)',
              transform: active ? 'translate(-1px, -1px)' : 'translateY(0)',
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
  // 中身を焼き込んだものを使う。別ファイルとして取りに行くと
  // 1ページ表示ごとに14件のリクエストが増えるため（src/gameIcons.ts）。
  // 焼き込みが無いゲームは従来どおりURLで読み込む。
  const imgSrc = GAME_ICONS[game.id] ?? `/icons/${game.id}.svg`

  return (
    <div
      className="w-[64px] h-[64px] rounded-full flex items-center justify-center flex-shrink-0 select-none relative overflow-hidden"
      style={{
        // その本の色をベタで置き、こげ茶の輪郭で囲む。
        background: available ? game.accentColor : 'rgba(74, 53, 36, 0.11)',
        border: `2.5px solid ${available ? '#4a3524' : 'rgba(74, 53, 36, 0.35)'}`,
        boxShadow: 'none',
        filter: 'none',
        opacity: available ? 1 : 0.5,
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
    </div>
  )
}

function GameRow({ game }: { game: Game }) {
  const isAvailable = game.status === 'available'

  const inner = (
    <div
      className="relative flex items-center gap-3.5 px-4 py-4 transition-all duration-200 active:scale-[0.985] active:brightness-90"
      style={{
        borderRadius: '16px',
        background: game.cardBg,
        // 輪郭を太く、影はぼかさず右下へずらす。印刷したシールを貼った見え方。
        border: `2.5px solid ${isAvailable ? '#4a3524' : 'rgba(74, 53, 36, 0.3)'}`,
        boxShadow: isAvailable ? '4px 4px 0 #4a3524' : 'none',
      }}
    >
      <GameIcon game={game} available={isAvailable} />

      <div className="flex-1 min-w-0">
        <p
          className="font-cinzel text-[9px] font-bold tracking-[0.16em] uppercase mb-0.5"
          // 半透明で薄めるとカードの色の上で 4.5:1 に届かない（3.3〜3.5しか出ない）。
          // 本文より控えめに見せたいだけなので、濃さを決めた不透明の色を使う。
          style={{ color: isAvailable ? '#6b5338' : '#7d6650' }}
        >
          {game.nameEn}
        </p>
        <h2 className="font-serif-jp font-black text-[16px] leading-snug mb-1.5 truncate pr-1" style={{ color: '#4a3524' }}>
          {game.name}
        </h2>
        <p
          className="font-sans-jp text-[11px] leading-relaxed mb-2"
          style={{ color: '#5c4733' }}
        >
          {game.description}
        </p>
        <div className="flex flex-wrap gap-1 mb-1.5">
          {game.tags.map(tag => (
            <Tag key={tag} text={tag} />
          ))}
        </div>
        <div
          className="font-sans-jp flex gap-3 text-[10px]"
          style={{ color: '#5c4733' }}
        >
          <span className="inline-flex items-center gap-1"><Icon name="users" size={12} />{game.players}</span>
          <span className="inline-flex items-center gap-1"><Icon name="clock" size={12} />{game.duration}</span>
        </div>
      </div>

      <div className="flex-shrink-0">
        {isAvailable ? (
          <div
            className="play-btn font-serif-jp px-3 py-2.5 text-[11px] font-bold text-center leading-snug min-w-[58px]"
            style={{
              borderRadius: '999px',
              background: game.accentColor,
              // 載せる字の色は本ごとに違う。明るい色には墨、濃い色には白。
              color: game.accentOn,
              border: '2.5px solid #4a3524',
              boxShadow: '2px 2px 0 #4a3524',
            }}
          >
            今すぐ<br />遊ぶ →
          </div>
        ) : (
          <div
            className="font-sans-jp px-3 py-2.5 text-[11px] text-center leading-snug min-w-[58px]"
            style={{
              borderRadius: '999px',
              color: '#5c4733',
              background: 'rgba(74, 53, 36, 0.11)',
              border: '1.5px solid rgba(74, 53, 36, 0.18)',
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
    color: '#5c4733',
    title: 'トランプゲームの選び方ガイド｜人数・時間・覚えやすさで選ぶ定番6種',
    desc: '大富豪・7並べ・ババ抜き・神経衰弱・ページワン・ぶたのしっぽを同じ基準で比較。何人いるか・どのくらい時間があるかから逆引きできる早見表つき。',
    date: '2026.08.12',
  },
  {
    href: '/blog/four-player-online-boardgame.html',
    tag: 'まとめ・4人用',
    color: '#5c4733',
    title: '4人で遊べる無料オンラインボードゲームおすすめ',
    desc: '4人が揃ったときに開けば間違いない定番を厳選。1試合の長さと実力差の出やすさで選べるように整理しました。',
    date: '2026.08.12',
  },
  {
    href: '/blog/daifugo-strategy.html',
    tag: '攻略・戦略',
    color: '#ae5159',
    title: '大富豪の勝ち方｜強いカードを「枚数」で数える発想',
    desc: '2やジョーカーを何回場を取れるかで数える考え方、弱いカードを処理する場の作り方、相手のパスから手札を読む方法まで。',
    date: '2026.08.12',
  },
  {
    href: '/blog/daifugo-rules.html',
    tag: 'ルール・ローカルルール',
    color: '#5c4733',
    title: '大富豪のルール完全ガイド｜ローカルルール44種を一覧で解説',
    desc: '革命・8切り・スペ3返し・11バック・都落ち・貢ぎまで、地方で違うローカルルールを効果別に整理。遊ぶ前の決めごとチェックリスト付き。',
    date: '2026.08.12',
  },
  {
    href: '/blog/sevens-rules.html',
    tag: 'ルール・攻略',
    color: '#5c4733',
    title: '7並べのルールと勝ち方｜パスの使いどころと「止め」の技術',
    desc: 'パス3回制・失格処理・A-K連結を整理。どのカードを止めるか、いつパスを切るかという勝率に直結する判断基準を解説。',
    date: '2026.08.12',
  },
  {
    href: '/blog/reversi-strategy.html',
    tag: '攻略・戦略',
    color: '#5c4733',
    title: 'リバーシ攻略の基本｜「たくさん取ると負ける」理由と角の取り方',
    desc: '序盤に石を取りすぎると負ける理由、X打ち・C打ちの危険性、終盤の偶数理論まで盤面図つきで解説。',
    date: '2026.08.12',
  },
  {
    href: '/blog/babanuki-rules.html',
    tag: 'ルール・心理戦',
    color: '#5c4733',
    title: 'ババ抜きのルールと勝率を上げる引き方・引かせ方',
    desc: '運ゲーと思われがちなババ抜きの戦略を解説。バレない持ち方、引かせる見せ方、確率的に正しい引き方まで。',
    date: '2026.08.12',
  },
  {
    href: '/blog/two-player-online-boardgame.html',
    tag: 'まとめ・2人用',
    color: '#5c4733',
    title: '2人で遊べる無料オンラインボードゲームおすすめ7選',
    desc: '2人でオンライン対戦できる無料ゲームを厳選。恋人・友達・家族との2人対戦にぴったりのゲームが見つかります。',
    date: '2026.07.14',
  },
  {
    href: '/blog/bouryaku-strategy.html',
    tag: 'コツ・戦略',
    color: '#7a59a6',
    title: '謀略の攻略・必勝戦略ガイド｜チャレンジの判断基準',
    desc: 'ルールを覚えた次に読む攻略記事。コイン戦略、キャラ別の立ち回り、チャレンジすべきタイミングを解説。',
    date: '2026.07.14',
  },
  {
    href: '/blog/free-online-boardgames.html',
    tag: 'まとめ',
    color: '#5c4733',
    title: '無料で遊べるオンラインボードゲームおすすめ5選',
    desc: 'ブラウザだけで今すぐ遊べる無料ゲームを厳選紹介。友達や家族と楽しめるゲームを探している方へ。',
    date: '2026.05.24',
  },
  {
    href: '/blog/bomb-online-free.html',
    tag: 'ブラフ・遊び方',
    color: '#ac5358',
    title: 'BOMBのルールと遊び方｜エモートで相手を揺さぶれ',
    desc: '爆弾かりんごか——ブラフをかます心理戦ゲーム「BOMB」のルールとエモート活用法を解説。',
    date: '2026.05.27',
  },
  {
    href: '/blog/bluff-game-tips.html',
    tag: 'コツ・戦略',
    color: '#bc4350',
    title: 'ブラフゲームで勝つ5つのコツ｜心理戦の基本',
    desc: 'BOMBや謀略に共通する勝ち方のコツ。読まれない方法、ブラフの頻度、告発のタイミングを解説。',
    date: '2026.06.02',
  },
  {
    href: '/blog/poko-light-strategy.html',
    tag: 'パズル・攻略',
    color: '#5c4733',
    title: 'ポコっとライト攻略ガイド｜全点灯を狙う基本戦術',
    desc: 'タップで周囲が切り替わるパズルの攻略法。追いかけ法の基本とパターン別戦術を総合解説。',
    date: '2026.06.02',
  },
]

function BlogSection() {
  return (
    <section className="px-4 pb-10 max-w-xl mx-auto">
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
      <div className="flex flex-col gap-3">
        {BLOG_POSTS.map(post => (
          <a
            key={post.href}
            href={post.href}
            className="block no-underline"
            style={{
              // 地が #e6d9be だと、記事ごとの色の小見出しが 3.6〜4.0 までしか
              // 出ず基準に届かない。他の囲みと同じ札の色にして縁と影を付ける
              background: '#fffaf0',
              border: '2px solid #4a3524',
              borderRadius: '18px',
              boxShadow: '3px 3px 0 rgba(74, 53, 36, 0.22)',
              padding: '16px 18px',
            }}
          >
            <span className="font-cinzel text-[9px] font-bold tracking-[0.2em] uppercase block mb-1.5" style={{ color: post.color }}>
              {post.tag}
            </span>
            <p className="font-serif-jp text-[14px] font-bold text-[#4a3524] leading-snug mb-1.5">{post.title}</p>
            <p className="font-sans-jp text-[11px] leading-relaxed mb-2" style={{ color: '#5c4733' }}>
              {post.desc}
            </p>
            <p className="font-sans-jp text-[10px]" style={{ color: '#5c4733' }}>{post.date}</p>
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
    a: '掲載中のゲームはすべて1人で遊べます。1人専用のゲームは14本あり、ナンプレ・マインスイーパ・お絵かきロジック・2048・15パズル・ヒットアンドブロー・ヤッツィー・ブラックジャック・ソリティア・フリーセル・スパイダーソリティア・ピラミッド・トライピークス・ポコっとライトが該当します。トップページのジャンル「1人用」で絞り込むと、この14本だけが並びます。それ以外の対戦ゲームもすべてCPU対戦に対応しているので、「BOMB」「謀略」「大富豪」「ババ抜き」「7並べ」「神経衰弱」「リバーシ」「五目並べ」「まるばつ」「すごろく」なども相手を待たずに始められます。相手がいなくても遊べるゲームをまとめて見るには「ひとりで遊べる」の一覧をどうぞ。',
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
          収録しているのはすべて当サイトが独自に開発したオリジナルゲームです。ブラフと心理戦が熱い「BOMB」や「謀略」、定番トランプゲームの「大富豪」「ババ抜き」「7並べ」「ぶたのしっぽ」「ページワン」「神経衰弱」、定番ボードゲームの「リバーシ」「五目並べ」「まるばつ」、最大4人でオンライン対戦できる「すごろく」、レース予想を楽しむ「バーチャル競馬」、1人でじっくり遊べる「ナンプレ」「マインスイーパ」「お絵かきロジック」「2048」「15パズル」「ソリティア」など14本のパズル・1人用ゲームまで、大人数のパーティ用から幅広くそろえています。大富豪の「スチールセブン」、ババ抜きの「にせジョーカー」、7並べの「おかわりエイト」、すごろくの「ドッスン」など、オリジナルのローカルルールも搭載しています。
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
          <div
            key={item.q}
            className="rounded-2xl px-5 py-4"
            style={{
              background: '#e6d9be',
              border: '1px solid rgba(74, 53, 36, 0.18)',
            }}
          >
            <h3 className="font-sans-jp text-[13px] font-bold text-[#4a3524] leading-snug mb-2">
              <span style={{ color: '#5c4733', marginRight: '6px' }}>Q.</span>
              {item.q}
            </h3>
            <p className="font-sans-jp text-[12px] leading-relaxed" style={{ color: '#5c4733' }}>
              <span style={{ color: '#5c4733', fontWeight: 700, marginRight: '6px' }}>A.</span>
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
          {NOTICES.map(n => (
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

        {/* Games section */}
        <div className="px-5 pt-5 pb-3">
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

        <div className="mx-5 my-2" style={{ height: '1px', background: 'rgba(74, 53, 36, 0.15)' }} />

        {/* Info section */}
        <div className="px-5 pt-3">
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

        <div className="mt-auto px-5 py-5">
          <p className="font-sans-jp text-[10px]" style={{ color: '#5c4733' }}>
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
  if (path === '/research') return <Research />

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

      {/* ── Hero ── */}
      <section className="relative px-5 pt-10 pb-8 overflow-hidden">
        {/* 見出しの背後の飾り。絵文字を大きく置いていたが、端末ごとに別の絵になる */}
        <div
          className="absolute right-[6px] top-[6px] select-none pointer-events-none"
          style={{ opacity: 0.14, color: '#4a3524' }}
          aria-hidden="true"
        >
          <Icon name="cards" size={92} />
        </div>
        <div
          className="absolute left-[-6px] top-10 select-none pointer-events-none float-deco"
          style={{ opacity: 0.12, color: '#4a3524' }}
          aria-hidden="true"
        >
          <Icon name="dice" size={76} />
        </div>

        <div className="relative z-10">
          <h2
            className="font-serif-jp font-black text-[40px] leading-tight tracking-[0.04em] text-[#4a3524]"
            // 字の後ろに黄色を1段ずらして置く。駄菓子のパッケージの字の作り方
            style={{ textShadow: '3px 3px 0 #ffd277' }}
          >
            ボドゲ広場
          </h2>
          <p
            className="font-serif-jp inline-block font-bold text-[10px] mt-2.5 mb-3 px-3 py-1"
            style={{
              background: '#fffaf0', color: '#4a3524',
              border: '2px solid #4a3524', borderRadius: '999px',
            }}
          >
            むりょう・とうろくふよう
          </p>
        </div>

        <p
          className="font-sans-jp text-[12px] leading-relaxed relative z-10"
          style={{ color: '#5c4733' }}
        >
          友達と、家族と、見知らぬ誰かと。<br />
          スマホでもPCでも、オンラインでつながる<br />
          無料ボードゲームの世界。
        </p>
      </section>

      {/* このサイトの特徴。遊べるゲームを計算で調べていること */}
      <div className="px-5 mb-8 max-w-xl mx-auto">
      <a
        href="/research"
        className="px-4 py-4 rounded-2xl flex items-center gap-4"
        style={{ background: '#fffaf0', border: '2.5px solid #4a3524', boxShadow: '3px 3px 0 #4a3524', color: '#4a3524', textDecoration: 'none' }}
      >
        <Icon name="brain" size={34} />
        <span className="block flex-1 min-w-0">
          <span className="font-serif-jp font-black text-[16px] leading-snug block mb-1">遊べて、調べてある。</span>
          <span className="font-sans-jp text-[12px] leading-relaxed block" style={{ color: '#5c4733' }}>
            先手は強いのか、最善の1手はどれか。{RESEARCH_TOTAL}本のうち{RESEARCH_DONE}本を計算で調べました。
          </span>
        </span>
        <span className="font-sans-jp text-[12px] font-bold whitespace-nowrap">研究室 →</span>
      </a>
      </div>

      {/* decorative separator */}
      <div className="mx-5 mb-4">
        <span
          className="font-serif-jp font-black text-[14px]"
          style={{ color: '#4a3524', borderLeft: '6px solid #4a3524', paddingLeft: '9px' }}
        >
          ゲーム
        </span>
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
                style={{ color: '#5c4733' }}
              >
                このジャンルのゲームは準備中です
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
            style={{ color: '#5c4733' }}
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

        {genre === 'all' && comingSoon.length > 0 && (
          <div className="mt-10">
            <div className="flex items-center gap-3 mb-5">
              <div style={{ flex: 1, height: '1px', background: 'rgba(74, 53, 36, 0.18)' }} />
              <span
                className="font-cinzel text-[9px] font-bold tracking-[0.28em] uppercase"
                style={{ color: '#5c4733' }}
              >
                Coming Soon
              </span>
              <div style={{ flex: 1, height: '1px', background: 'rgba(74, 53, 36, 0.18)' }} />
            </div>
            <p
              className="font-sans-jp text-center text-[11px] mb-4"
              style={{ color: '#5c4733' }}
            >
              新しいゲームを続々追加予定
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
