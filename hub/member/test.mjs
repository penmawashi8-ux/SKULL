// Firebaseの試験用サーバーで、記録の合わせ方と決まり（rules.json）を確かめる。
//   firebase emulators:start --project demo-bodoge --only auth,database  を動かしてから  node test.mjs
import { makeSync, empty, clean, plus, diff } from './core.js'
const A = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts', DB = 'http://127.0.0.1:9000/members/', NS = '?ns=demo-bodoge-default-rtdb'
let bad = 0; const ok = (c, t) => { if (!c) { bad++; console.log('×', t) } else console.log('○', t) }
const KEYS = {}
const login = async (sub) => {
  const r = await (await fetch(A + ':signInWithIdp?key=x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ requestUri: 'http://localhost', returnSecureToken: true, postBody: 'providerId=google.com&id_token=' + encodeURIComponent(JSON.stringify({ sub, email: sub + '@example.com', email_verified: true })) }) })).json()
  KEYS[r.localId] = r.idToken; return { uid: r.localId, t: r.idToken }
}
const q = (path, t, init) => fetch(DB + path + '.json' + NS + (t ? '&auth=' + t : ''), init)
const put = (path, t, v) => q(path, t, { method: 'PUT', body: JSON.stringify(v) })
const tag = Date.now().toString(36)
const a = await login('a' + tag), b = await login('b' + tag), row = (v) => ({ v, r: '{}', o: '' })

// 決まり
ok((await q(a.uid, '')).status === 401, 'ログインなしでは読めない')
ok((await put(a.uid, '', row(1))).status === 401, 'ログインなしでは書けない')
ok((await put(a.uid, a.t, row(1))).ok, '自分の記録は書ける')
ok((await q(a.uid, b.t)).status === 401, '他人の記録は読めない')
ok((await put(a.uid, b.t, row(2))).status === 401, '他人の記録は書けない')
ok((await q(a.uid, b.t, { method: 'DELETE' })).status === 401, '他人の記録は消せない')
ok((await fetch('http://127.0.0.1:9000/members.json' + NS + '&auth=' + a.t)).status === 401, '会員の一覧は見られない')
ok((await fetch('http://127.0.0.1:9000/other.json' + NS + '&auth=' + a.t, { method: 'PUT', body: '1' })).status === 401, 'ほかの場所には書けない')
ok(!(await put(a.uid, a.t, row(1))).ok && !(await put(a.uid, a.t, row(3))).ok, '版が1つ先でないと書けない')
ok(!(await put(a.uid, a.t, { v: 2, r: 'x'.repeat(20001), o: '' })).ok, '大きすぎるものは書けない')
ok(!(await put(a.uid, a.t, { ...row(2), x: 1 })).ok, '余計なものは書けない')
ok((await q(a.uid, a.t, { method: 'DELETE' })).ok && (await (await q(a.uid, a.t)).json()) === null, '自分の記録は消せる')

// 何台かで同時に遊ぶ。通信は、届かない・返事だけ届かない・遅い、をまぜる
const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) } }
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 })()
function device(u, lossy) {
  const store = mem(), slow = () => new Promise((r) => setTimeout(r, rnd() * 6)), lose = () => lossy.on && rnd() < 0.2
  const c = makeSync({
    store, newId: () => Math.floor(rnd() * 1e12).toString(36), now: () => 1,
    get: async (id) => { await slow(); if (lose()) throw new Error('net'); const r = await q(id, KEYS[id]); if (!r.ok) throw new Error('get'); return r.json() },
    put: async (id, v) => { await slow(); if (lose()) throw new Error('net'); const r = await put(id, KEYS[id], v); await slow(); if (lossy.cut || lose()) throw new Error('返事が届かない'); return r.ok },
    del: async (id) => { await q(id, KEYS[id], { method: 'DELETE' }) },
  })
  const rec = () => clean(JSON.parse(store.getItem('bgc:record')))
  const play = (id, w) => { const r = rec(), g = r.games[id] || (r.games[id] = { t: id, n: 0, w: 0, b: 0 }); g.n++; if (w) { g.w++; r.s++; r.S = Math.max(r.S, r.s) } else r.s = 0; store.setItem('bgc:record', JSON.stringify(r)) }
  return { ...c, store, rec, play }
}
let wrong = 0
await Promise.all(Array.from({ length: 12 }, async (_, k) => {
  const u = await login('p' + k + tag), lossy = { on: true }, D = Array.from({ length: 2 + (k % 3) }, () => device(u, lossy)), want = {}
  await Promise.all(D.map(async (d) => { for (let i = 0; i < 25; i++) { const id = 'g' + Math.floor(rnd() * 4), w = rnd() < 0.5; d.play(id, w); const x = (want[id] ||= [0, 0]); x[0]++; if (w) x[1]++; if (rnd() < 0.5) { const p = d.sync(u.uid).catch(() => { }); if (rnd() < 0.5) await p; else { const id2 = 'g9'; d.play(id2, false); (want[id2] ||= [0, 0])[0]++; await p } } } }))
  lossy.on = false
  for (let i = 0; i < 2; i++) for (const d of D) await d.sync(u.uid)
  for (const d of D) { const r = d.rec(); if (Object.keys(want).some((id) => r.games[id]?.n !== want[id][0] || (r.games[id]?.w || 0) !== want[id][1])) { wrong++; console.log(k, JSON.stringify(want), JSON.stringify(r.games)) } }
}))
ok(!wrong, '12人×2〜4台、通信が2割しくじっても、回数と勝ちがぴったり合う')

// 書けたのに返事が届かず、そのあいだに別の端末が何度も書いたとき
{
  const z = await login('z' + tag), L = { on: false }, far = device(z, L), near = device(z, L)
  far.play('x', true); L.cut = true; await far.sync(z.uid).catch(() => { }); L.cut = false
  for (let i = 0; i < 20; i++) { near.play('y', false); await near.sync(z.uid) }
  await far.sync(z.uid); ok(far.rec().games.x.n === 1 && far.rec().games.y.n === 20, 'つながらないあいだに別の端末が20回書いても、二重に足さない')
}

const u = await login('q' + tag), L = { on: false }, d1 = device(u, L), d2 = device(u, L)
d1.play('x', true); d1.play('x', true); await d1.sync(u.uid); ok(d1.rec().games.x.n === 2, '会員になる前の記録も入る')
await d2.sync(u.uid); ok(d2.rec().games.x.n === 2, '別のスマホでも出る')
d1.forget(); ok(!Object.keys(d1.rec().games).length, 'ログアウトで、この端末の表示は0'); await d1.sync(u.uid); ok(d1.rec().games.x.n === 2, 'もう一度入ると戻る')
const v = await login('r' + tag); d1.forget(); d1.play('y', false); await d1.sync(v.uid); ok(!d1.rec().games.x && d1.rec().games.y.n === 1, 'ログアウトのあと別の人が入っても混ざらない')
const d3 = device(v, L); d3.store.setItem('bgc:record', d2.store.getItem('bgc:record')); d3.store.setItem('bgc:member', d2.store.getItem('bgc:member')); await d3.sync(v.uid); ok(!d3.rec().games.x && d3.rec().games.y.n === 1, 'ログアウトせず別の人に切りかえても混ざらない')
await d1.wipe(v.uid); await d3.sync(v.uid); ok(!Object.keys(d3.rec().games).length, 'すべて消すと、ほかの端末でも0')
await put(u.uid, u.t, { v: 99, r: '{壊れた', o: '' }); const w = (await (await q(u.uid, u.t)).json()).v; await put(u.uid, u.t, { v: w + 1, r: '{壊れた', o: '' })
ok(await d2.sync(u.uid).then(() => false, () => true) && d2.rec().games.x.n === 2, '中身が壊れていたら、上書きせず端末の記録も守る')
console.log(bad ? '× ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0)
