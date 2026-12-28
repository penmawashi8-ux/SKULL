// 「コツ」「つまずくポイント」に書いた手順を、数え上げと対局で確かめる。
//   node analysis/tips/check.mjs [項目名]
const only = process.argv[2]
const part = (name, f) => { if (!only || only === name) { console.log('\n■', name); f() } }
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) >>> 8) / 16777216
const ri = n => Math.floor(rnd() * n)

part('hitblow', () => {            // 入っている4つの数が分かったあと、2か所を入れかえる
  const P = []; const go = (a, r) => r.length ? r.forEach((x, i) => go([...a, x], r.filter((_, j) => j !== i))) : P.push(a); go([], [0, 1, 2, 3])
  const c = {}; let up2 = 0, both = 0, same = 0, neither = 0
  for (const ans of P) { const g = [0, 1, 2, 3], h = [1, 0, 2, 3], hit = x => x.filter((v, i) => v === ans[i]).length, d = hit(h) - hit(g); c[d] = (c[d] || 0) + 1
    if (d === 2) { up2++; if (ans[0] === 1 && ans[1] === 0) both++ }
    if (d === 0) { same++; if (![0, 1].includes(ans[0]) && ![0, 1].includes(ans[1])) neither++ } }
  console.log('ヒットの増え方', c, '2増→2つとも正解', both, '/', up2, ' 変わらず→どちらの数もその2か所には無い', neither, '/', same)
})

const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
const won = m => L.some(l => l.every(i => m.includes(i)))
part('marubatsu', () => {
  const memo = new Map(); const v = (me, op) => { if (won(op)) return -1; if (me.length + op.length === 9) return 0
    const k = [...me].sort() + '/' + [...op].sort(); if (memo.has(k)) return memo.get(k); let b = -1
    for (let i = 0; i < 9; i++) if (!me.includes(i) && !op.includes(i)) b = Math.max(b, -v(op, [...me, i])); memo.set(k, b); return b }
  for (const [n, f] of [['まん中', 4], ['かど', 0], ['辺', 1]]) { const ok = []; for (let i = 0; i < 9; i++) if (i !== f && v([f], [i]) === 0) ok.push(i); console.log(n, 'から：後手の正解', ok.length, '/ 8', ok.join(',')) }
})
part('vanish', () => {             // 消えるまるばつ：3個まで。4個目で、いちばん古い印が消える
  // 状態 = (手番の人の列, 相手の列)。負けから逆にたどる
  const id = new Map(), S = []; const key = (a, b) => a.join('') + '/' + b.join('')
  const add = (a, b) => { const k = key(a, b); if (!id.has(k)) { id.set(k, S.length); S.push([a, b]) } return id.get(k) }
  add([], []); const nx = [], win = []
  for (let s = 0; s < S.length; s++) { const [me, op] = S[s]; nx[s] = []; win[s] = 0
    for (let i = 0; i < 9; i++) { if (me.includes(i) || op.includes(i)) continue; const n = (me.length === 3 ? me.slice(1) : me).concat(i); if (won(n)) win[s] = 1; else nx[s].push([add(op, n), i]) } }
  const d = new Int32Array(S.length); for (let s = 0; s < S.length; s++) if (win[s]) d[s] = 1     // +n：n手で勝ち −n：n手で負け
  for (let ch = 1, n = 2; ch && n < 200; n++) { ch = 0; for (let s = 0; s < S.length; s++) { if (d[s]) continue
    const ds = nx[s].map(x => d[x[0]]); if (n % 2 && ds.some(x => x < 0 && -x === n - 1)) { d[s] = n; ch = 1 } else if (n % 2 === 0 && ds.length && ds.every(x => x > 0 && x <= n - 1)) { d[s] = -n; ch = 1 } } if (n < 40) ch = 1 }
  console.log('局面', S.length, '始まり', d[0], '（+n＝先手がn手目に勝つ）'); console.log('マスは左上から0〜8。1手目ごと（後手から見た数。−は先手の勝ち、0は決着なし）', nx[0].map(([t, i]) => i + ':' + d[t]).join(' '))
  let mx = 0; for (const x of d) mx = Math.max(mx, Math.abs(x)); console.log('いちばん長い', mx, '引き分け（くり返し）', d.filter(x => !x).length)
  const c = nx[0].filter(([, i]) => i === 4 || i === 0 || i === 1); for (const [t, i] of c) console.log('1手目', i, '後手の2手目ごと', nx[t].map(([u, j]) => j + ':' + d[u]).join(' '))
})
part('puzzle15', () => {           // 行の右はし2枚：3と4の入れ方
  const slide = (g, z) => { const e = g.indexOf(0); const a = Math.abs(e % 4 - z % 4) + Math.abs((e >> 2) - (z >> 2)); if (a !== 1) throw 0; const h = [...g]; h[e] = h[z]; h[z] = 0; return h }
  for (const [n, top, low] of [['右はしに3・真下に4', 3, 4], ['右はしに4・真下に3', 4, 3]]) { let g = Array.from({ length: 16 }, (_, i) => 20 + i); g[0] = 1; g[1] = 2; g[2] = 0; g[3] = top; g[7] = low; g = slide(g, 3); g = slide(g, 7); console.log(n, '→ 1行目', g.slice(0, 4).join(' ')) }
})
part('poko', () => {               // 記事のシード表：追いかけたあとの最終行 → 1行目に押す列
  const T = { 3: { '110': [2, 3], '101': [1, 2, 3], '100': [1], '011': [1, 2], '010': [1, 3], '001': [3], '000': [2] },
    5: { '01110': [1, 2], '01001': [1, 3], '10101': [1, 4], '11000': [2, 3], '00100': [2, 4], '00011': [3, 4], '10010': [3, 5] } }
  const C6 = { 1: [1, 3], 2: [4], 3: [1, 5], 4: [2, 6], 5: [3], 6: [4, 6] }
  for (const n of [3, 4, 5, 6]) { let bad = 0, N = 20000
    const tap = (g, r, c) => { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const y = r + a, x = c + b; if (y >= 0 && y < n && x >= 0 && x < n) g[y * n + x] ^= 1 } }
    const chase = g => { for (let r = 1; r < n; r++) for (let c = 0; c < n; c++) if (!g[(r - 1) * n + c]) tap(g, r, c); return g.slice(-n).join('') }
    for (let t = 0; t < N; t++) { const g = new Array(n * n).fill(1); for (let i = 0; i < 40; i++) tap(g, ri(n), ri(n)); const e = chase(g); if (!e.includes('0')) continue
      if (n === 4) { bad++; continue } const s = n === 6 ? [...e].flatMap((x, i) => x === '0' ? C6[i + 1] : []) : T[n][e]; if (!s) { bad++; continue } for (const c of s) tap(g, 0, c - 1); if (chase(g).includes('0')) bad++ }
    console.log(n + '×' + n, N, '面のうち解けない', bad) }
})
part('nim', () => {                // 最後を取ったら負け。相手にわたすと勝てる形か
  const m = new Map(); const W = a => { a = a.filter(x => x).sort(); if (!a.length) return true; const k = a.join(); if (m.has(k)) return m.get(k); let w = false
    a.forEach((x, i) => { for (let t = 1; t <= x && !w; t++) { const b = [...a]; b[i] -= t; if (!W(b)) w = true } }); m.set(k, w); return w }
  for (const a of [[1, 1], [2, 2], [3, 3], [5, 5], [1], [1, 1, 1], [1, 2, 3]]) console.log(a.join('・'), 'を相手にわたすと', W(a) ? '負け' : '勝ち')
})
part('owari', () => {              // 種が何個で、相手の穴に2回ふれるか（出発の穴はとばす）
  console.log([0, 1, 2, 3, 4, 5].map(p => { for (let n = 1; ; n++) { let i = p, c = {}; for (let s = n; s;) { i = (i + 1) % 12; if (i === p) continue; c[i] = (c[i] || 0) + 1; s-- } if ([6, 7, 8, 9, 10, 11].some(q => c[q] === 2)) return `左から${p + 1}番目:${n}個` } }).join(' '))
})
part('g2048', () => {              // 合体が2組あるとき、残すか、まとめるか。2方向と4方向
  const line = a => { const f = a.filter(x => x), o = []; let m = 0; for (let i = 0; i < f.length; i++) if (f[i] === f[i + 1]) { o.push(f[i] + 1); i++; m++ } else o.push(f[i]); while (o.length < 4) o.push(0); return [o, m] }
  const idx = [0, 1, 2, 3].map(d => [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => d === 0 ? i * 4 + j : d === 1 ? (3 - j) * 4 + i : d === 2 ? i * 4 + 3 - j : j * 4 + i)))   // 左 下 右 上
  const move = (b, d) => { const n = [...b]; let ch = false, m = 0; for (const l of idx[d]) { const [o, k] = line(l.map(i => b[i])); m += k; l.forEach((i, j) => { if (n[i] !== o[j]) ch = true; n[i] = o[j] }) } return ch ? [n, m] : null }
  const spawn = b => { const e = []; b.forEach((x, i) => x || e.push(i)); b[e[ri(e.length)]] = rnd() < .9 ? 1 : 2 }
  const P = { '4方向を順に': o => o.sort((a, b) => a.d - b.d)[ri(o.length)], '左と下。合体の多いほう': o => o.sort((a, b) => (a.d > 1) - (b.d > 1) || (a.d === 3) - (b.d === 3) || b.m - a.m)[0], '左と下。合体の少ないほう': o => o.sort((a, b) => (a.d > 1) - (b.d > 1) || (a.d === 3) - (b.d === 3) || a.m - b.m)[0] }
  for (const n in P) { let mv = 0, s = [0, 0, 0]; const N = 3000; for (let g = 0; g < N; g++) { let b = new Array(16).fill(0); spawn(b); spawn(b); for (;;) { const o = []; for (let d = 0; d < 4; d++) { const r = move(b, d); if (r) o.push({ d, b: r[0], m: r[1] }) } if (!o.length) break; b = P[n](o).b; spawn(b); mv++ } const x = Math.max(...b); s[0] += x >= 8; s[1] += x >= 9; s[2] += x >= 10 } console.log(n, '平均', (mv / N).toFixed(0), '手  256以上', (s[0] / N * 100).toFixed(1) + '%', '512以上', (s[1] / N * 100).toFixed(1) + '%') }
})
part('mancala', () => {            // ベーシック（取りなし・先に空にしたら勝ち）。穴6・石4。左の人の勝率
  const Q = 6, mv = (b, s, p) => { const c = [...b], sk = s ? 6 : 13; let n = c[p], i = p; c[p] = 0; while (n) { i = (i + 1) % 14; if (i === sk) continue; c[i]++; n-- } const E = x => { for (let k = 0; k < 6; k++) if (c[x * 7 + k]) return false; return true }; const ex = i === (s ? 13 : 6); return { c, next: ex ? s : 1 - s, end: E(s) ? s : E(1 - s) ? 1 - s : -1 } }
  const legal = (b, s) => [0, 1, 2, 3, 4, 5].map(k => s * 7 + k).filter(i => b[i]); const sum = (b, s) => legal(b, s).reduce((a, i) => a + b[i], 0)
  const A = { でたらめ: (b, s, l) => l[ri(l.length)], ゴールに近い穴から: (b, s, l) => l.at(-1), 石の少ない穴から: (b, s, l) => l.reduce((a, i) => b[i] <= b[a] ? i : a), 石の多い穴から: (b, s, l) => l.reduce((a, i) => b[i] > b[a] ? i : a), 'もう1手、なければゴールに近い穴': (b, s, l) => l.filter(i => mv(b, s, i).next === s).at(-1) ?? l.at(-1),
    '1手先（石の差）': (b, s, l) => { let t = -99, r = l[0]; for (const i of l) { const m = mv(b, s, i), v = m.end === s ? 90 : m.end >= 0 ? -90 : sum(m.c, 1 - s) - sum(m.c, s) + (m.next === s ? 1 : 0); if (v >= t) { t = v; r = i } } return r } }
  for (const op of ['でたらめ', '1手先（石の差）']) for (const n in A) { let w = 0; const N = 4000; for (let g = 0; g < N; g++) { let b = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], s = 0; const me = g % 2; for (let r = 0; r < 2; r++) { const m = mv(b, s, legal(b, s)[ri(legal(b, s).length)]); b = m.c; s = m.next } for (let t = 0; t < 500; t++) { const l = legal(b, s); const m = mv(b, s, (s === me ? A[n] : A[op])(b, s, l)); b = m.c; if (m.end >= 0) { w += m.end === me; break } s = m.next } } console.log('相手', op, '：', n, (w / N * 100).toFixed(1) + '%') }
})
