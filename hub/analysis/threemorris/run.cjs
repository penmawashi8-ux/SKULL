// スリーメンズモリスの完全解析：4つの決まりで、全局面の勝ち・負け・引き分けを求める
const E = require('../lib/engine.cjs')('threemorris', 'ThreeMorris'), fs = require('fs'), NM = ['角', '辺', '角', '辺', 'まん中', '辺', '角', '辺', '角'], out = {};
for (const [k, opt] of [['となりへ・まん中あり', {}], ['となりへ・まん中なし', { mid: true }], ['どこへでも・まん中あり', { free: true }], ['どこへでも・まん中なし', { free: true, mid: true }]]) {
  const T = E.solve(opt), r = (out[k] = { size: T.size, start: T.get(E.start()), first: {} }); for (const [m, v] of E.values(E.start(), opt)) { const n = NM[m - 200]; r.first[n] = v; }
  let w = 0, l = 0, d = 0, wi = 0, li = 0, di = 0, far = 0; for (const [k, v] of T.V) { const put = k.length === 11 ? +k[10] : 0; if (v > 0) { w++; if (put === 6) wi++; } else if (v < 0) { l++; if (put === 6) li++; } if (Math.abs(v) !== 1000 && v) far = Math.max(far, 1000 - Math.abs(v)); } r.win = w; r.lose = l; r.draw = T.size - w - l; r.far = far; r.moveWin = wi; r.moveLose = li;
  // 置き終わった局面（動かす段階）だけの数
  let mv = 0; const seen = new Set(), st = [E.start()]; let pw = 0; const push = (S) => { const q = T.id(S); if (!seen.has(q)) { seen.add(q); st.push(S); } }; while (st.length) { const S = st.pop(); if (E.win(S, 1) || E.win(S, 2)) continue; if (S[10] === 6) mv++; for (const m of E.legal(S, null, opt)) { const N = E.apply(S, m); N[11] = 0; push(N); } } r.moving = mv;
  // 1人が完ぺき、もう1人がでたらめのとき
  let a = 12345; const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; const old = Math.random; Math.random = rnd; for (const who of [0, 1]) { let win = 0, dr = 0, len = 0; const n = 4000; for (let g = 0; g < n; g++) { let H = [E.start()], z; while (!(z = E.result(H, opt))) { const S = H[H.length - 1], L = E.legal(S, null, opt); H.push(E.apply(S, S[9] === who ? E.think(H, opt, 3) : L[Math.floor(rnd() * L.length)])); } if (z.w === who) win++; else if (z.w < 0) dr++; len += H.length - 1; } r['完ぺきが' + (who ? '後手' : '先手')] = { n, win, dr, len }; } Math.random = old;
}
// まん中から始めたときの、いちばん長くねばる手順
{ const opt = {}; let S = E.start(), line = []; const T = E.solve(opt); while (!(E.win(S, 1) || E.win(S, 2))) { const v = E.values(S, opt), b = Math.max(...v.map((x) => x[1])), m = v.find((x) => x[1] === b)[0]; line.push(m); S = E.apply(S, m); S[11] = 0; if (line.length > 30) break; } out.line = line; const S1 = E.apply(E.start(), 204); out.reply = E.values(S1, opt); }
fs.writeFileSync(__dirname + '/out.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
