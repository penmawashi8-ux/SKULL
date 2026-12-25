import { useEffect, useRef, useState } from 'react'
import { games } from '../games'
import { GAME_ICONS } from '../gameIcons'

// 野良マッチで、いま相手を待っている人がいるゲームをさがす。
//
// 待っている人の画面は、中継サーバーに bgcat-w-<ゲーム> の名前で出ている
// （public/play/lib/p2p.js の beacon）。そこへ短い問いかけを送り、答えが返ったものだけを並べる。
// 開いただけでは通信しない。ボタンを押したときだけ、つないで、すぐ切る。
const TARGETS = games.filter(g => g.url?.startsWith('/play/') && g.tags.includes('オンライン対戦') && g.id !== 'bomb')
const WAIT_MS = 3500

function relay(): string {
  const q = new URLSearchParams(location.search), host = q.get('peerhost')
  return host ? `ws://${host}:${q.get('peerport') ?? '9000'}/` : 'wss://0.peerjs.com/'
}

export default function WaitingGames() {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [found, setFound] = useState<string[]>([])
  const ws = useRef<WebSocket | null>(null)
  useEffect(() => () => ws.current?.close(), [])

  const search = () => {
    if (state === 'busy') return
    setState('busy'); setFound([])
    const rnd = () => Math.random().toString(36).slice(2)
    let asked = false, over = false
    const end = (s: 'done' | 'error') => { if (over) return; over = true; clearTimeout(limit); setState(s); sock.close() }
    const sock = new WebSocket(`${relay()}peerjs?key=peerjs&id=bgcat-ask-${rnd()}&token=${rnd()}`)
    const limit = setTimeout(() => end('error'), 9000)
    ws.current = sock
    sock.onmessage = e => {
      let m: { type?: string; payload?: { here?: string } }
      try { m = JSON.parse(String(e.data)) } catch { return }
      if (m.type === 'OPEN' && !asked) {
        asked = true
        for (const g of TARGETS) sock.send(JSON.stringify({ type: 'CANDIDATE', dst: `bgcat-w-${g.id}`, payload: { ask: 1 } }))
        setTimeout(() => end('done'), WAIT_MS)
      }
      const id = m.payload?.here
      if (id && TARGETS.some(g => g.id === id)) setFound(f => (f.includes(id) ? f : [...f, id]))
    }
    sock.onerror = () => end('error')
    sock.onclose = () => end('error')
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
