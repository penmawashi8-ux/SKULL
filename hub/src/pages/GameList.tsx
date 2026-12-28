// 「ひとりで遊べる」「オンライン対戦」などの軸でゲームを並べた一覧ページ。
// slug を省略すると収録ゲーム全部の一覧になる。

import { useEffect } from 'react'
import SiteFooter from '../components/SiteFooter'
import { useCanonical } from '../useCanonical'
import { games, type Game } from '../games'
import { EaseDots } from '../components/Ease'
import { EASE_LABEL, RULES, easeOf } from '../ruleEase'
import {
  ALL_LIST_DESCRIPTION,
  ALL_LIST_TITLE,
  GAME_LISTS,
  findList,
  gamesInList,
  groupsInList,
} from '../gameLists'

// 収録数は games.ts から数える。手で書いた数字は、ゲームを足すたびに
// 必ず置いていかれる（実際、14種のまま28本になっていた）。
const ALL_TITLE = ALL_LIST_TITLE
const ALL_DESCRIPTION = ALL_LIST_DESCRIPTION
// 全ゲーム一覧の解説。一覧ページを「リンクの置き場」にしないために置く。
const ALL_NOTES: { title: string; body: string }[] = [
  {
    title: '迷ったら、この3つで決める',
    body:
      '1つめは人数です。1人専用のゲームは15本、2人で向かい合うものがいちばん多く、3人以上で囲めるものが30本あまりあります。2つめは時間。スピードやスリーメンズモリスは2分ほどで終わり、将棋やスパイダーソリティアは30分をこえることもあります。3つめは、名前の下の丸の数です。丸が多いほど、始める前におぼえることが少なくなります。',
  },
  {
    title: '生まれた国と時代で選ぶ',
    body:
      'いちばん古いのは、4500年ほど前の王の墓から見つかったウルのゲームです。ハワイのコナネ、マダガスカルのファノロナ、ネパールのバグチャル、ジャワ島のスラカルタ、西アフリカのオワリのように、その土地で生まれた遊びも入れました。将棋のなかまは、インドのチャトランガから、中国象棋・韓国のチャンギ・タイのマークルック・西洋のチェスへと広がっています。続けて遊ぶと、同じ駒が国ごとにどう変わったかが見えてきます。',
  },
  {
    title: 'どのゲームにも、調べた記事がある',
    body:
      'ここにあるゲームは、どれも計算で調べてあります。最後まで解けた小さなゲームもあれば、何千回も戦わせて作戦をくらべたものもあります。ゲームのページの「計算で分かったこと」に、いちばん大事な答えをまとめました。',
  },
]
const ALL_LEAD =
  'ボドゲ広場で遊べるゲームを、1本ずつ短い紹介をつけて並べた一覧です。気になる名前があれば、そのまま開いて遊べます。人数や気分から選びたいときは、下の「別の探し方」に、目的ごとに分けた一覧があります。'

function setTitle(title: string) {
  document.title = title
}

function setMeta(name: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.name = name
    document.head.appendChild(tag)
  }
  tag.content = content
}

function GameRow({ game }: { game: Game }) {
  return (
    <a
      href={`/games/${game.id}`}
      style={{
        display: 'block',
        background: '#fffaf0',
        border: '2px solid #4a3524',
        borderRadius: '14px',
        boxShadow: '3px 3px 0 rgba(74, 53, 36, 0.22)',
        padding: '16px 18px',
        textDecoration: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        {/* ゲームごとの色は点で添える。そのまま文字色にすると、
            ぶたのしっぽのような淡い色が札の上で読めなくなる（1.6程度） */}
        <span
          aria-hidden="true"
          style={{
            width: '10px', height: '10px', borderRadius: '50%',
            background: game.accentColor, border: '1.5px solid #4a3524', flexShrink: 0,
          }}
        />
        <span style={{ fontSize: '15px', fontWeight: 700, color: '#4a3524' }}>
          {game.name}
        </span>
        <span style={{ fontSize: '10px', letterSpacing: '0.1em', color: '#5c4733' }}>
          {game.nameEn}
        </span>
      </div>
      <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.8 }}>
        {game.description}
      </p>
      <p style={{ fontSize: '11px', color: '#5c4733', marginTop: '8px' }}>
        プレイ人数 {game.players} ／ 目安 {game.duration}
      </p>
      <p style={{ fontSize: '11px', color: '#5c4733', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
        ルール <EaseDots id={game.id} size={7} /> {EASE_LABEL[easeOf(game.id)]}
      </p>
    </a>
  )
}

/** 紹介文を出さない一覧の1行。rule のときだけ、はじめに知っておくことを添える */
function SmallRow({ game, rule }: { game: Game; rule: boolean }) {
  return (
    <a
      href={`/games/${game.id}`}
      style={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '2px 10px',
        minHeight: '44px', padding: '10px 14px', textDecoration: 'none',
        borderBottom: '1px solid rgba(74, 53, 36, 0.18)',
      }}
    >
      <span style={{ fontSize: '14px', fontWeight: 700, color: '#4a3524' }}>{game.name}</span>
      <span style={{ fontSize: '11px', color: '#5c4733', marginLeft: 'auto', whiteSpace: 'nowrap' }}>{game.duration}</span>
      {rule && <span style={{ flexBasis: '100%', fontSize: '12px', color: '#5c4733', lineHeight: 1.7 }}>{RULES[game.id][4]}</span>}
    </a>
  )
}

export default function GameList({ slug }: { slug?: string }) {
  const list = slug ? findList(slug) : undefined
  const missing = Boolean(slug) && !list

  const path = list ? `/list/${list.slug}` : '/list/'
  const title = list ? list.title : ALL_TITLE
  const description = list ? list.description : ALL_DESCRIPTION
  const lead = list ? list.lead : ALL_LEAD
  const heading = list ? list.heading + '一覧' : '収録ゲーム一覧'
  const notes = list ? list.notes : ALL_NOTES
  const shown = list ? gamesInList(list) : games.filter(g => g.status === 'available')

  useCanonical(path)
  useEffect(() => {
    if (missing) return
    setTitle(title)
    setMeta('description', description)
  }, [missing, title, description])

  if (missing) {
    window.location.assign('/list/')
    return null
  }

  return (
    <div
      style={{
        backgroundColor: '#fff3d6',
        backgroundImage: 'radial-gradient(#f1ddae 2.5px, transparent 2.6px)',
        backgroundSize: '18px 18px',
        minHeight: '100dvh',
        color: '#4a3524',
      }}
    >
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '10px 16px',
          background: '#fffaf0',
          borderBottom: '2px solid #4a3524',
        }}
      >
        <a
          href="/"
          style={{
            color: '#4a3524',
            background: '#fff3d6',
            border: '2px solid #4a3524',
            borderRadius: '999px',
            padding: '5px 12px',
            fontSize: '12px',
            textDecoration: 'none',
          }}
        >
          ← トップ
        </a>
        <span style={{ color: '#4a3524', fontWeight: 700, fontSize: '14px', flex: 1 }}>
          {heading}
        </span>
      </header>

      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '24px 16px 48px' }}>
        <nav style={{ fontSize: '11px', color: '#5c4733', marginBottom: '12px' }}>
          <a href="/" style={{ color: '#5c4733', textDecoration: 'none' }}>
            ボドゲ広場
          </a>
          {' ＞ '}
          {list ? (
            <>
              <a href="/list/" style={{ color: '#5c4733', textDecoration: 'none' }}>
                収録ゲーム一覧
              </a>
              {' ＞ ' + list.label}
            </>
          ) : (
            '収録ゲーム一覧'
          )}
        </nav>

        <h1 style={{ fontSize: '23px', fontWeight: 900, lineHeight: 1.4, marginBottom: '14px' }}>
          {heading}
        </h1>
        <p
          style={{
            fontSize: '14px',
            color: '#4a3524',
            lineHeight: 1.9,
            background: '#fffaf0',
            border: '2px solid #4a3524',
            borderLeft: '6px solid #8d6521',
            borderRadius: '0 14px 14px 0',
            boxShadow: '3px 3px 0 rgba(74, 53, 36, 0.22)',
            padding: '14px 16px',
            marginBottom: '20px',
          }}
        >
          {lead}
        </p>

        <p style={{ fontSize: '12px', color: '#5c4733', marginBottom: '14px' }}>
          このページのゲーム：{shown.length}種
        </p>

        {!list && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {shown.map(g => (
              <GameRow key={g.id} game={g} />
            ))}
          </div>
        )}
        {list && groupsInList(list).map(({ group, games: rows }) => (
          <section key={group.title} style={{ marginTop: '26px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>
              {group.title}<span style={{ fontSize: '12px', fontWeight: 400, marginLeft: '8px', color: '#5c4733' }}>{rows.length}種</span>
            </h2>
            <p style={{ fontSize: '13px', lineHeight: 1.85, color: '#5c4733', marginBottom: '12px' }}>{group.note}</p>
            {group.row === 'full' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {rows.map(g => <GameRow key={g.id} game={g} />)}
              </div>
            ) : (
              <div style={{ background: '#fffaf0', border: '2px solid #4a3524', borderRadius: '14px', overflow: 'hidden' }}>
                {rows.map(g => <SmallRow key={g.id} game={g} rule={group.row === 'rule'} />)}
              </div>
            )}
          </section>
        ))}

        <section style={{ marginTop: '40px', paddingTop: '26px', borderTop: '1px solid rgba(74, 53, 36, 0.18)' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px' }}>この一覧の選び方</h2>
          {notes.map(n => (
            <div key={n.title} style={{ marginBottom: '18px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '6px', color: '#4a3524' }}>
                {n.title}
              </h3>
              <p style={{ fontSize: '13px', lineHeight: 1.9, color: '#5c4733', margin: 0 }}>{n.body}</p>
            </div>
          ))}
        </section>

        <section style={{ marginTop: '32px', paddingTop: '26px', borderTop: '1px solid rgba(74, 53, 36, 0.18)' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>別の探し方</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {[{ slug: '', label: '収録ゲーム一覧' }, ...GAME_LISTS]
              .filter(l => l.slug !== (list?.slug ?? ''))
              .map(l => (
                <a
                  key={l.slug || 'all'}
                  href={`/list/${l.slug}`}
                  style={{
                    background: 'rgba(74, 53, 36, 0.13)',
                    border: '1px solid rgba(74, 53, 36, 0.26)',
                    borderRadius: '999px',
                    padding: '8px 16px',
                    fontSize: '12px',
                    color: '#5c4733',
                    textDecoration: 'none',
                  }}
                >
                  {l.label}
                </a>
              ))}
          </div>
        </section>
      </div>

      <SiteFooter />
    </div>
  )
}
