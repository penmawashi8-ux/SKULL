// 連珠：禁じ手があると、先手（黒）の勝率はどれだけ下がるか。同じCPUどうしで、禁じ手あり・なしを比べる。
const E = require('../lib/engine.cjs')('renju', 'Renju'), jobs = require('../lib/jobs.cjs'), list = [];
for (const d of [1000, 6000]) for (const free of [false, true]) list.push({ name: (free ? 'なし/' : 'あり/') + d, n: d === 1000 ? 300 : 120, d, free });   // d = 1手に調べる局面の数
jobs(__filename, list, (j) => {
  E.RULE.free = j.free; const H = [E.start()], r = {}, add = (k, v) => { r[k] = (r[k] || 0) + (v === undefined ? 1 : v); }; let w, met = {}; const R = (a) => a[Math.floor(Math.random() * a.length)];
  while (!(w = E.result(H))) { const S = H[H.length - 1], L = E.legal(S); let m; if (H.length < 4) m = R(L); else { m = E.run(H, { depth: 12, nodes: j.d, ms: 1e7, width: 10, noise: H.length < 9 ? 40 : 8 }).m; if (!L.includes(m)) m = R(L); }
    if (!S[225] && !j.free && H.length > 4) { for (let p = 0; p < 225; p++) { const f = E.foul(S, p); if (f) met[f] = 1; } } H.push(E.apply(S, m)); }
  add('n'); if (w.w === 0) add('勝ち'); if (w.w < 0) add('引き分け'); add('手数', H.length - 1); for (const f in met) add('出た_' + f); if (Object.keys(met).length) add('出た_どれか');
  if (w.w === 1 && !j.free && w.why === 'five') { const S = H[H.length - 2], T = H[H.length - 3]; const wins = []; for (let p = 0; p < 225; p++) if (!T[p]) { const A = T.slice(); A[225] = 1; if (E.result([E.apply(A, p)])) wins.push(p); } if (wins.length === 1 && E.foul(T, wins[0])) add('禁じ手で負け'); else if (wins.some((p) => E.foul(T, p))) add('禁じ手がからむ負け'); }
  return r;
}, +process.env.PAR || 4);
