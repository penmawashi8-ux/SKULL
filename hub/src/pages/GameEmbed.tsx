import { useEffect, useRef, useState } from 'react'
import SiteFooter from '../components/SiteFooter'
import { useCanonical } from '../useCanonical'
import { recordRecentGame } from '../recentGames'
import { GAME_CONTENT } from '../gameContent'
import { GAME_EXAMPLES } from '../gameExamples'
import { gameDescription, gameTitle } from '../gameSeo'
import { RESEARCH } from '../research'
import { externalOrigin, handoffUrl, keepAsking, listenForHandoff, type Handoff } from '../gameHandoff'
import { listenForResult } from '../embedRecord'
import { EaseDots } from '../components/Ease'
import { EASE_ITEMS, EASE_LABEL, RULES, easeOf } from '../ruleEase'
import { Icon } from '../components/Icon'
import { CARD_BG, INK, onColor, readable } from '../readable'

/** ベータ版で内容が薄いページは検索エンジンにインデックスさせない。 */
const NOINDEX_GAMES = new Set<string>()


function setMeta(name: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.name = name
    document.head.appendChild(tag)
  }
  tag.content = content
}

function setGameJsonLd(json: object) {
  let tag = document.querySelector<HTMLScriptElement>('script#game-jsonld')
  if (!tag) {
    tag = document.createElement('script')
    tag.id = 'game-jsonld'
    tag.type = 'application/ld+json'
    document.head.appendChild(tag)
  }
  tag.textContent = JSON.stringify(json)
}

export default function GameEmbed({ gameId }: { gameId: string }) {
  const game = GAME_CONTENT[gameId]
  useCanonical(`/games/${gameId}`)

  // 別タブで開いたときに iframe の中の続きから始められるようにする。
  // 別サブドメインのゲームだけが対象（/play/ 配下は同一オリジンなので
  // そのまま保存領域が共有される）。
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [handoff, setHandoff] = useState<Handoff | null>(null)
  const gameOrigin = game ? externalOrigin(game.url) : null

  // 記録を自分で付けられないゲームのぶんは、終わった知らせを受けてここで付ける
  const [recorded, setRecorded] = useState<{ line: string; got: string } | null>(null)
  // 枠の下の行はスクロールしないと見えないので、数えたときは画面の上にも数秒だけ出す
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    if (!recorded) return
    const on = setTimeout(() => setFlash(true), 0)
    const off = setTimeout(() => setFlash(false), 7000)
    return () => { clearTimeout(on); clearTimeout(off); setFlash(false) }
  }, [recorded])
  const gameName = game?.name
  useEffect(() => {
    if (!gameName) return
    const stop = listenForResult(gameId, gameName, gameOrigin ?? window.location.origin, () => frameRef.current, setRecorded)
    return () => { stop(); setRecorded(null) }
  }, [gameId, gameName, gameOrigin])

  // 枠の高さを、中のゲームが必要とする高さに合わせる。
  //
  // 68dvh 固定にしていたらスマホで 450px 前後にしかならず、盤の下が切れていた。
  // 切れたぶんは枠の中をスクロールすれば見えるが、ページ側のスクロールと
  // 取り合いになって指で触ると画面全体が動く。実測で21ゲーム中15ゲームが
  // はみ出していたので、ゲーム側（/play/lib/fit.js）に高さを教えてもらう。
  //
  // 教えてもらえないゲーム（BOMB や別ドメインのもの）は、枠の高さいっぱいに
  // 自分を組む作りなので、はみ出す代わりに窮屈になる。こちらは既定値を
  // 上げて対応する。86dvh ならスマホでも 600px 前後は取れる。
  const [frameHeight, setFrameHeight] = useState<number | null>(null)

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data as { type?: string; height?: unknown } | null
      if (!data || data.type !== 'bodoge:height') return
      // 別のiframeや拡張機能からの同名のメッセージを拾わないよう、送り主を確かめる
      if (!frameRef.current || e.source !== frameRef.current.contentWindow) return
      const h = Number(data.height)
      if (!Number.isFinite(h)) return
      setFrameHeight(Math.round(Math.min(1200, Math.max(360, h))))
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    if (!gameOrigin) return
    const stopListening = listenForHandoff(gameOrigin, setHandoff)
    // 読み込み完了で1回聞くだけでは、ゲーム側の用意が整う前に消えてしまう。
    // 詳しくは gameHandoff.ts の keepAsking のコメント。
    const stopAsking = keepAsking(() => frameRef.current, gameOrigin)
    return () => { stopAsking(); stopListening() }
  }, [gameOrigin])

  useEffect(() => {
    if (!game) return
    recordRecentGame(gameId)
    const genre = game.info.find(i => i.label === 'ジャンル')?.value ?? ''
    // 文面は gameSeo.ts に1本化してある。ここで直書きすると、
    // プリレンダリングした <title> を React が上書きしてしまう。
    document.title = gameTitle(game)
    setMeta('description', gameDescription(game))
    if (NOINDEX_GAMES.has(gameId)) setMeta('robots', 'noindex, follow')
    setGameJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Game',
          name: game.name,
          alternateName: game.nameEn,
          description: `${game.tagline}。ブラウザで無料で遊べるオンラインゲーム。`,
          url: `https://boardgamecat.com/games/${gameId}`,
          gamePlatform: 'Webブラウザ',
          inLanguage: 'ja',
          isAccessibleForFree: true,
          genre: genre.split('・'),
        },
        {
          '@type': 'FAQPage',
          mainEntity: game.faq.map(item => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'ボドゲ広場', item: 'https://boardgamecat.com/' },
            { '@type': 'ListItem', position: 2, name: game.name, item: `https://boardgamecat.com/games/${gameId}` },
          ],
        },
      ],
    })
  }, [game, gameId])

  if (!game) {
    window.location.assign('/')
    return null
  }

  const research = RESEARCH[gameId]
  const example = GAME_EXAMPLES[gameId]
  const accent = game.accent
  // 文字に使う差し色と、差し色を地にしたときの文字色
  const accentText = readable(accent, CARD_BG)
  // 番号の丸は、地を濃いほうの差し色にしてから文字を載せる。
  // もとの差し値のままだと、こげ茶でも紙色でも 4.5 に届かない色がある
  const onAccent = onColor(accentText)

  return (
    <div style={{ background: '#eaddc1', minHeight: '100dvh', color: '#4a3524' }}>
      {/* ── Header ── */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '10px 16px',
          background: 'rgba(233, 220, 192, 0.95)',
          borderBottom: '1px solid rgba(74, 53, 36, 0.18)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        <a
          href="/"
          onClick={e => { e.preventDefault(); window.location.assign('/') }}
          style={{ color: '#5c4733', background: 'rgba(74, 53, 36, 0.18)', borderRadius: '8px', padding: '5px 12px', fontSize: '12px', textDecoration: 'none' }}
        >
          ← 戻る
        </a>
        <span style={{ color: INK, fontWeight: 700, fontSize: '14px', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {game.name}
        </span>
        <a href="/" onClick={e => { e.preventDefault(); window.location.assign('/') }} style={{ color: '#5c4733', fontSize: '10px', textDecoration: 'none' }}>
          ボドゲ広場
        </a>
      </header>

      {/* ── Lead (記事としての導入。埋め込みより先に本文を見せる) ── */}
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '24px 16px 4px' }}>
        <p style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: accentText, fontWeight: 700, marginBottom: '6px' }}>
          {game.nameEn}
        </p>
        <h1 style={{ fontSize: '24px', fontWeight: 900, lineHeight: 1.4, marginBottom: '10px' }}>
          {game.name}を無料でオンラインプレイ
        </h1>
        <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.7, marginBottom: '14px' }}>
          {game.tagline}
        </p>
        <p style={{ fontSize: '14px', color: '#5c4733', lineHeight: 1.85, background: 'rgba(74, 53, 36, 0.09)', borderLeft: `3px solid ${accent}`, borderRadius: '0 8px 8px 0', padding: '14px 16px' }}>
          {game.intro[0]}
        </p>
      </div>

      {/* ── Play area (embedded, playable immediately) ── */}
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '12px 12px 0' }}>
        <div
          style={{
            position: 'relative',
            borderRadius: '14px',
            overflow: 'hidden',
            border: `1.5px solid ${accent}44`,
            boxShadow: `0 8px 32px rgba(0,0,0,0.4)`,
            background: '#f4e7cb',
          }}
        >
          <iframe
            ref={frameRef}
            src={game.url}
            title={`${game.name}をプレイ`}
            style={{
              display: 'block',
              width: '100%',
              border: 'none',
              height: frameHeight ? `${frameHeight}px` : 'min(86dvh, 760px)',
              minHeight: frameHeight ? undefined : '440px',
            }}
            allow="fullscreen; clipboard-write"
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 4px 0' }}>
          <p style={{ fontSize: '11px', color: '#5c4733' }}>
            登録不要・無料でそのまま遊べます
          </p>
          <a
            href={handoffUrl(game.url, handoff)}
            target="_blank"
            rel="noopener"
            style={{ fontSize: '11px', color: accentText, textDecoration: 'none', fontWeight: 700 }}
          >
            別タブで大きく開く ↗
          </a>
        </div>
        {recorded && flash && (
          <p aria-hidden="true" data-flash style={{ position: 'fixed', top: 'calc(8px + env(safe-area-inset-top))', left: '50%', transform: 'translateX(-50%)', zIndex: 60, width: 'max-content', maxWidth: 'calc(100vw - 24px)', margin: 0, padding: '8px 14px', border: '2px solid #4a3524', borderRadius: '12px', background: recorded.got ? '#ffd23f' : '#fffaf0', color: '#4a3524', fontSize: '13px', fontWeight: 700, lineHeight: 1.6, textAlign: 'center', pointerEvents: 'none' }}>
            {recorded.got && <span style={{ display: 'block' }}>{recorded.got}</span>}
            記録しました：{recorded.line}
          </p>
        )}
        {recorded && (
          <p role="status" data-recorded style={{ margin: '8px 0 0', padding: '8px 12px', border: '1.5px solid #4a3524', borderRadius: '12px', background: recorded.got ? '#ffd23f' : '#fffaf0', color: '#4a3524', fontSize: '12px', fontWeight: 700, lineHeight: 1.7, textAlign: 'center' }}>
            {recorded.got && <span style={{ display: 'block' }}>{recorded.got}</span>}
            {recorded.line}<a href="/play/record/" style={{ color: '#4a3524', marginLeft: '12px' }}>記録を見る</a>
          </p>
        )}
      </div>

      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '0 16px 64px' }}>
        {/* ── Overview ── */}
        <section style={{ marginTop: '36px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '14px' }}>
            {game.name}とは？
          </h2>
          {game.intro.slice(1).map((p, i) => (
            <p key={i} style={{ fontSize: '14px', color: '#5c4733', lineHeight: 1.85, marginBottom: '14px' }}>
              {p}
            </p>
          ))}

          {/* Info table */}
          <div style={{ background: 'rgba(74, 53, 36, 0.09)', border: '1px solid rgba(74, 53, 36, 0.22)', borderRadius: '16px', padding: '6px 18px', marginTop: '8px' }}>
            {game.info.map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '10px 0', borderBottom: '1px solid rgba(74, 53, 36, 0.13)' }}>
                <span style={{ fontSize: '13px', color: '#5c4733' }}>{item.label}</span>
                <span style={{ fontSize: '13px', color: '#4a3524', fontWeight: 700 }}>{item.value}</span>
              </div>
            ))}
            <details style={{ padding: '10px 0' }}>
              <summary style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px 10px', cursor: 'pointer', listStyle: 'none' }}>
                <span style={{ fontSize: '13px', color: '#5c4733', whiteSpace: 'nowrap' }}>ルールのかんたんさ</span>
                <span style={{ fontSize: '13px', color: '#4a3524', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap', marginLeft: 'auto' }}>
                  <EaseDots id={gameId} size={9} />{EASE_LABEL[easeOf(gameId)]}
                  <span style={{ fontWeight: 400, fontSize: '11px', textDecoration: 'underline', color: '#5c4733' }}>内訳</span>
                </span>
              </summary>
              <ul style={{ margin: '10px 0 0', padding: 0, listStyle: 'none', fontSize: '12px', lineHeight: 1.9, color: '#5c4733' }}>
                {EASE_ITEMS.map((x, i) => <li key={x.label}>{x.label}：{x.words[RULES[gameId][i] as number]}</li>)}
              </ul>
              <a href="/list/kantan" style={{ fontSize: '12px', color: '#5c4733', textDecoration: 'underline' }}>決め方と、とてもかんたんなゲームの一覧</a>
            </details>
            <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.75, padding: '10px 0', borderTop: '1px solid rgba(74, 53, 36, 0.13)' }}>
              はじめに知っておくこと：<b style={{ color: '#4a3524' }}>{RULES[gameId][4]}</b>
            </p>
          </div>
        </section>

        {/* ── How to play（ルールを先に、攻略は後に。並びを変えないこと） ── */}
        <section style={{ marginTop: '36px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '16px' }}>
            遊び方
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {game.howTo.map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', background: 'rgba(74, 53, 36, 0.09)', border: '1px solid rgba(74, 53, 36, 0.18)', borderRadius: '14px', padding: '16px 18px' }}>
                <span style={{ background: accentText, color: onAccent, fontSize: '13px', fontWeight: 700, width: '26px', height: '26px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px' }}>
                  {i + 1}
                </span>
                <div>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#4a3524', marginBottom: '4px' }}>{step.title}</p>
                  <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.75 }}>{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 早見表（あるゲームだけ） ── */}
        {game.table && (
          <section style={{ marginTop: '36px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '8px' }}>
              {game.table.title}
            </h2>
            {game.table.lead && (
              <p style={{ fontSize: '12px', color: '#5c4733', lineHeight: 1.8, marginBottom: '14px' }}>
                {game.table.lead}
              </p>
            )}
            {/* 横に長い表はスマホで切れるので、表だけ横に動かせるようにする */}
            <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid rgba(74, 53, 36, 0.22)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', minWidth: '320px' }}>
                <thead>
                  <tr>
                    {game.table.head.map((h, i) => (
                      <th
                        key={i}
                        scope="col"
                        style={{
                          background: accentText, color: onAccent, fontWeight: 700,
                          padding: '9px 8px', textAlign: 'left', whiteSpace: 'nowrap',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {game.table.rows.map((row, i) => (
                    <tr key={i} style={{ background: i % 2 ? 'rgba(74, 53, 36, 0.07)' : 'rgba(255, 250, 240, 0.7)' }}>
                      {row.map((cell, j) => (
                        <td
                          key={j}
                          style={{
                            padding: '9px 8px', color: '#4a3524', lineHeight: 1.7,
                            fontWeight: j === 0 ? 700 : 400,
                            borderTop: '1px solid rgba(74, 53, 36, 0.18)',
                          }}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {game.table.note && (
              <p style={{ fontSize: '12px', color: '#5c4733', lineHeight: 1.8, marginTop: '12px' }}>
                {game.table.note}
              </p>
            )}
          </section>
        )}

        {/* ── 実際の1場面（文章の説明だけでは分かりにくいゲーム） ── */}
        {example && (
          <section style={{ marginTop: '36px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '14px', lineHeight: 1.5 }}>
              {example.title}
            </h2>
            {example.body.map((p, i) => (
              <p key={i} style={{ fontSize: '14px', color: '#5c4733', lineHeight: 1.9, marginBottom: '12px' }}>{p}</p>
            ))}
          </section>
        )}

        {/* ── Features ── */}
        <section style={{ marginTop: '36px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '16px' }}>
            このゲームの特徴
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {game.features.map((f, i) => (
              <div key={i} style={{ background: 'rgba(74, 53, 36, 0.09)', border: '1px solid rgba(74, 53, 36, 0.22)', borderRadius: '14px', padding: '16px 18px' }}>
                <p style={{ fontSize: '14px', fontWeight: 700, color: accentText, marginBottom: '6px' }}>{f.title}</p>
                <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.75 }}>{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── 計算で分かったこと（記事があるゲームだけ） ── */}
        {research?.href && (
          <section style={{ marginTop: '36px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '14px' }}>
              計算で分かったこと
            </h2>
            <div style={{ background: '#fffaf0', border: '2px solid #4a3524', borderRadius: '14px', padding: '16px 18px' }}>
              <p style={{ fontSize: '14px', color: '#4a3524', lineHeight: 1.85, marginBottom: '10px' }}>{research.finding}</p>
              <p style={{ fontSize: '13px', display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>
                <a href={research.href} style={{ color: accentText, fontWeight: 700 }}>どう調べたかを読む</a>
                <a href="/research" style={{ color: '#5c4733' }}>ほかのゲームの研究</a>
              </p>
            </div>
          </section>
        )}

        {/* ── Tips ── */}
        <section style={{ marginTop: '36px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '16px' }}>
            {game.name}に勝つためのコツ
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {game.tips.map((tip, i) => (
              <div key={i} style={{ background: 'rgba(74, 53, 36, 0.09)', border: '1px solid rgba(74, 53, 36, 0.22)', borderRadius: '14px', padding: '16px 18px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#4a3524', marginBottom: '6px' }}>
                  <span style={{ color: accentText, marginRight: '8px' }}>{i + 1}.</span>
                  {tip.title}
                </h3>
                <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.85 }}>{tip.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Pitfalls ── */}
        <section style={{ marginTop: '36px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '16px' }}>
            初心者がつまずくポイント
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {game.pitfalls.map((p, i) => (
              <div key={i} style={{ background: 'rgba(193, 151, 62, 0.06)', border: '1px solid rgba(193, 151, 62, 0.2)', borderRadius: '14px', padding: '16px 18px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#5c4733', marginBottom: '6px' }}>
                  
                  {p.title}
                </h3>
                <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.85 }}>{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── FAQ ── */}
        <section style={{ marginTop: '36px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '16px' }}>
            {game.name}のよくある質問
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {game.faq.map((item, i) => (
              <div key={i} style={{ background: 'rgba(74, 53, 36, 0.09)', border: '1px solid rgba(74, 53, 36, 0.22)', borderRadius: '14px', padding: '16px 18px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#4a3524', lineHeight: 1.65, marginBottom: '8px' }}>
                  <span style={{ color: accentText, marginRight: '6px' }}>Q.</span>
                  {item.q}
                </h3>
                <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.85 }}>
                  <span style={{ color: '#5c4733', fontWeight: 700, marginRight: '6px' }}>A.</span>
                  {item.a}
                </p>
              </div>
            ))}
          </div>
          <p style={{ fontSize: '12px', color: '#5c4733', marginTop: '12px' }}>
            <a href="/#faq" style={{ color: '#5c4733' }}>料金・スマホ・オンラインについて</a>
          </p>
        </section>

        {/* ── Similar games （無いゲームでは出さない） ── */}
        {game.similar.length > 0 && (
        <section style={{ marginTop: '36px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, borderLeft: `3px solid ${accent}`, paddingLeft: '12px', marginBottom: '16px' }}>
            {game.name}が好きな人におすすめのゲーム
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {game.similar.map(sg => (
              <a
                key={sg.id}
                href={`/games/${sg.id}`}
                style={{ background: 'rgba(74, 53, 36, 0.09)', border: '1px solid rgba(74, 53, 36, 0.22)', borderRadius: '14px', padding: '16px 18px', textDecoration: 'none', display: 'block' }}
              >
                <p style={{ fontSize: '14px', fontWeight: 700, color: accentText, marginBottom: '6px' }}>
                  {sg.name} →
                </p>
                <p style={{ fontSize: '13px', color: '#5c4733', lineHeight: 1.75 }}>{sg.reason}</p>
              </a>
            ))}
          </div>
        </section>
        )}

        {/* ── Related articles ── */}
        {game.related.length > 0 && (
          <section style={{ marginTop: '40px', paddingTop: '28px', borderTop: '1px solid rgba(74, 53, 36, 0.18)' }}>
            <p style={{ fontSize: '11px', letterSpacing: '0.2em', color: '#5c4733', marginBottom: '14px' }}>
              関連記事
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {game.related.map(a => (
                <a
                  key={a.href}
                  href={a.href}
                  style={{ background: 'rgba(74, 53, 36, 0.09)', border: '1px solid rgba(74, 53, 36, 0.18)', borderRadius: '14px', padding: '14px 16px', fontSize: '13px', color: '#5c4733', textDecoration: 'none', lineHeight: 1.6 }}
                >
                  <Icon name="book" size={13} />{a.title}
                </a>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ── Footer ── */}
      <SiteFooter />
    </div>
  )
}
