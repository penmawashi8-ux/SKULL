// 会員の記録を、この端末とサーバーで合わせる。通信とログインは外から渡す（試験しやすくするため）。
//
// サーバーの形  members/<uid> = { v: 版（書くたびに1ふえる）, r: 記録のJSON, o: 端末ごとの最後の書きこみの印 }
// 端末の形      bgc:record = 合計（画面に出すもの） / bgc:member = { uid, dev: 端末の印, base: 前に合わせたときの合計, pend, at }
//
// 合計どうしを足すと2台で二重になるので、「前に合わせてから増えた分」だけを足す。
// 2台が同時に書いたときは、版が1つ先でない書きこみをサーバーの決まりが断る。断られたら読み直してやり直す。
// 書けたのに返事が届かなかったときは、書きこみの印が残っているかで見分け、同じ分を2回足さない。
// 印は端末ごとに1つ。「最近の何個か」だと、つながらないあいだに別の端末がたくさん書いて押し出される。

export const MEMBER = 'bgc:member'
const RECORD = 'bgc:record'
export const empty = () => ({ games: {}, on: 0, s: 0, S: 0, got: {} })

const num = (v) => (Number.isInteger(v) && v >= 0 ? v : 0)
export function clean(r) {
  const o = empty()
  if (!r || typeof r !== 'object') return o
  for (const [id, g] of Object.entries(r.games || {})) {
    if (g && /^[\w-]{1,30}$/.test(id) && id !== '__proto__') o.games[id] = { t: String(g.t || id).slice(0, 20), n: num(g.n), w: num(g.w), b: Math.min(3, num(g.b)) }
  }
  o.on = num(r.on); o.s = num(r.s); o.S = num(r.S)
  for (const [k, d] of Object.entries(r.got || {})) if (typeof d === 'string' && k !== '__proto__') o.got[k.slice(0, 20)] = d.slice(0, 10)
  return o
}

/** a のうち、b より増えた分 */
export function diff(a, b) {
  const o = { ...empty(), on: Math.max(0, a.on - b.on), s: a.s, S: a.S, got: { ...a.got }, played: false }
  for (const [id, g] of Object.entries(a.games)) {
    const h = b.games[id] || { n: 0, w: 0 }
    const n = Math.max(0, g.n - h.n), w = Math.max(0, g.w - h.w)
    if (n || w) { o.games[id] = { t: g.t, n, w, b: g.b }; o.played = true }
  }
  return o
}

const dayNo = (d) => { const [y, m, x] = d.split('.').map(Number); return (y || 0) * 10000 + (m || 0) * 100 + (x || 0) }
/** 合計 r に、増えた分 d を足す */
export function plus(r, d) {
  const o = clean(r)
  for (const [id, g] of Object.entries(d.games)) {
    const h = o.games[id] || { n: 0, w: 0, b: 0 }
    o.games[id] = { t: g.t, n: h.n + g.n, w: h.w + g.w, b: Math.max(h.b, g.b) }
  }
  o.on += d.on
  o.S = Math.max(o.S, d.S)
  if (d.played) o.s = d.s
  // 称号は、先に取った日のほうを残す
  for (const [k, day] of Object.entries(d.got)) if (!o.got[k] || dayNo(day) < dayNo(o.got[k])) o.got[k] = day
  return o
}

export function makeSync({ store, get, put, del, newId, now, titles = (r) => r }) {
  const read = (k) => { try { return JSON.parse(store.getItem(k)) } catch { return null } }
  const local = () => clean(read(RECORD))
  const state = () => { const m = read(MEMBER); return m && typeof m === 'object' ? m : null }
  const save = (m) => store.setItem(MEMBER, JSON.stringify(m))

  /** 返り値 合わせたあとの合計。つながらないときは投げる（増えた分は端末に残り、次に足される） */
  async function sync(uid) {
    for (let i = 0; i < 6; i++) {
      const row = (await get(uid)) || { v: 0, r: '', o: '' }
      let server
      // 読めない中身を0とみなして上書きすると、記録が消える。そのときは何もしない
      if (row.r) server = clean(JSON.parse(row.r)); else server = empty()
      const ops = String(row.o || '').split(',').filter(Boolean)

      let m = state() || { uid, dev: newId().slice(0, 8), base: empty(), pend: null, at: 0 }
      let base = clean(m.base)
      if (m.pend) {
        // 前の書きこみが届いていたら、その分はもう足されている
        if (m.pend.uid === uid && ops.includes(m.dev + ':' + m.pend.op)) base = plus(base, { ...empty(), ...m.pend.d })
        m = { ...m, base, pend: null }
        save(m)
      }
      const sent = local(), d = diff(sent, base), total = titles(plus(server, d))
      const finish = () => {
        // 待っているあいだに遊んだ分も残す
        const mine = titles(plus(total, diff(local(), sent)))
        store.setItem(RECORD, JSON.stringify(mine))
        save({ uid, dev: m.dev, base: total, pend: null, at: now() })
        return mine
      }
      // 変わりがなければ書かない（退会したあとの別の端末が、空の記録を作り直すのも防ぐ）
      if (JSON.stringify(total) === JSON.stringify(server)) return finish()
      const op = newId().slice(0, 8)
      save({ ...m, uid: m.uid || uid, pend: { uid, op, d } })
      const ok = await put(uid, { v: (row.v || 0) + 1, r: JSON.stringify(total), o: [...ops.filter((x) => !x.startsWith(m.dev + ':')), m.dev + ':' + op].slice(-16).join(',') })
      if (ok) return finish()
    }
    throw new Error('busy')
  }
  /** この端末に残る会員の情報と表示を消す（ログアウト） */
  const forget = () => { store.removeItem(MEMBER); store.removeItem(RECORD) }
  /** 記録をすべて消す。会員のままでいる */
  async function wipe(uid) {
    await del(uid)
    store.removeItem(RECORD)
    save({ uid, dev: newId().slice(0, 8), base: empty(), pend: null, at: now() })
  }
  const waiting = () => { const m = state(); return !m || !!m.pend || diff(local(), clean(m.base)).played }
  return { sync, forget, wipe, state, waiting }
}
