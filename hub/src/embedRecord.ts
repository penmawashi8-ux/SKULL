// 枠の中のゲームのうち、自分で記録を付けられないもの（BOMB と別ドメインの5本）のぶんを、
// 終わった知らせ（bodoge:result）を受けて「あなたの記録」に足す。
// 数え方と称号は /play/lib/record.js に1つだけ置き、知らせが来たときに読み込む。

type Done = { line: string; got: string }
type RecordLib = { add: (id: string, name: string, r: string, mode: string, level: number, key: string) => Done | null }
type Told = { type?: unknown; r?: unknown; mode?: unknown; level?: unknown; key?: unknown }

const COUNTED = ['bomb', 'coup', 'page-one', 'pig-tail', 'poko-light', 'keiba']

let loading: Promise<RecordLib | null> | null = null

function loadLib(): Promise<RecordLib | null> {
  const ready = () => (window as unknown as { BodogeRecord?: RecordLib }).BodogeRecord ?? null
  if (!loading) {
    loading = new Promise((done) => {
      const s = document.createElement('script')
      s.src = '/play/lib/record.js'
      s.onload = () => done(ready())
      // 次の知らせで、もう一度読みにいけるようにしておく
      s.onerror = () => { loading = null; s.remove(); done(null) }
      document.head.appendChild(s)
    })
  }
  return loading
}

/** 知らせを待つ。戻り値は後片付けの関数。 */
export function listenForResult(
  id: string, name: string, origin: string, getFrame: () => HTMLIFrameElement | null, onDone: (d: Done) => void,
): () => void {
  if (!COUNTED.includes(id)) return () => {}
  // 別タブで遊んだぶんが待っていたら、ここで記録へ移しておく（読み込むと移る）
  if (document.cookie.includes('bgc_wait=')) void loadLib()
  let alive = true
  const onMessage = (e: MessageEvent) => {
    const d = e.data as Told | null
    if (!d || d.type !== 'bodoge:result') return
    // 広告などから偽の知らせを入れられないように、送り主を確かめる
    if (e.origin !== origin || !getFrame() || e.source !== getFrame()?.contentWindow) return
    const r = d.r === 'w' || d.r === 'l' ? d.r : ''
    const mode = d.mode === 'cpu' || d.mode === 'online' ? d.mode : ''
    const level = d.level === 1 || d.level === 2 || d.level === 3 ? d.level : 0
    void loadLib().then((lib) => {
      const done = lib?.add(id, name, r, mode, level, typeof d.key === 'string' ? d.key : '')
      if (done && alive) onDone(done)
    })
  }
  window.addEventListener('message', onMessage)
  return () => { alive = false; window.removeEventListener('message', onMessage) }
}
