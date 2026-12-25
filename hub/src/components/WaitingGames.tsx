import { useEffect, useRef, useState } from 'react'
import { games } from '../games'
import { GAME_ICONS } from '../gameIcons'

// 野良マッチで、いま相手を待っている人がいるゲームをさがす。
//
// 待っている人の画面は、対戦の待ち合わせとは別に「掲示板」にも名前を出している
// （public/play/lib/p2p.js の beacon と lookAround）。ここではそれを呼んで、並べるだけ。
// 開いただけでは何も読み込まず、通信もしない。ボタンを押したときだけ、つないで、すぐ切る。
const TARGETS = games.filter(g => g.url?.startsWith('/play/') && g.tags.includes('オンライン対戦') && g.id !== 'bomb')

interface P2P { lookAround(h: { onFound(id: string): void; onDone(): void; onError(): void }): { close(): void } }
const lib = () => (window as unknown as { BGP2P?: P2P }).BGP2P

function load(src: string) {
  return new Promise<void>((ok, ng) => {
    const s = document.createElement('script')
    s.src = src; s.onload = () => ok(); s.onerror = () => { s.remove(); ng(new Error(src)) }
    document.head.append(s)
  })
}

export default function WaitingGames() {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [found, setFound] = useState<string[]>([])
  const look = useRef<{ close(): void } | null>(null)
  const gone = useRef(false)
  useEffect(() => { gone.current = false; return () => { gone.current = true; look.current?.close() } }, [])

  const search = async () => {
    if (state === 'busy') return
    setState('busy'); setFound([])
    try {
      if (!lib()) { await load('/play/lib/peerjs.min.js'); await load('/play/lib/p2p.js') }
      if (gone.current) return
      look.current = lib()!.lookAround({
        onFound: id => { if (TARGETS.some(g => g.id === id)) setFound(f => (f.includes(id) ? f : [...f, id])) },
        onDone: () => setState('done'),
        onError: () => setState('error'),
      })
    } catch { setState('error') }
  }

  const list = TARGETS.filter(g => found.includes(g.id))
  return (
    <section className="mb-6 px-4 py-3.5 font-sans-jp" style={{ background: '#fffaf0', border: '2px solid #4a3524', borderRadius: '14px', color: '#4a3524' }} aria-live="polite">
      <button
        onClick={search}
        disabled={state === 'busy'}
        className="block w-full text-[13px] font-bold py-2.5 rounded-full transition-transform active:scale-95"
        style={{ background: state === 'busy' ? '#e6d9be' : '#ffcf4d', border: '2px solid #4a3524', color: '#4a3524' }}
      >
        {state === 'busy' ? 'さがしています…' : state === 'idle' ? 'いま相手を待っている人をさがす' : 'もう一度さがす'}
      </button>
      {list.length > 0 && (
        <>
          <p className="text-[12px] font-bold mt-3 mb-2">押すと、待っている人との対戦が始まります。</p>
          <div className="flex flex-wrap gap-2">
            {list.map(g => (
              <a key={g.id} href={`${g.url}#quick`} className="flex items-center gap-2 no-underline text-[13px] font-bold pl-1.5 pr-4 py-1.5" style={{ background: g.cardBg, border: '2px solid #4a3524', borderRadius: '999px', color: '#4a3524' }}>
                <img src={GAME_ICONS[g.id] ?? `/icons/${g.id}.svg`} alt="" width={32} height={32} />{g.name}
              </a>
            ))}
          </div>
        </>
      )}
      {state === 'idle' && <p className="text-[11px] mt-2" style={{ color: '#5c4733' }}>オンラインの「野良マッチ」で、だれかを待っている人がいるゲームが分かります。</p>}
      {state === 'done' && list.length === 0 && <p className="text-[12px] mt-2 leading-relaxed">いまは、待っている人がいませんでした。好きなゲームの「野良マッチ」で待っていると、次にさがした人に見つけてもらえます。</p>}
      {state === 'error' && <p className="text-[12px] mt-2 leading-relaxed">さがせませんでした。電波のよい所で、もう一度ためしてください。</p>}
    </section>
  )
}
