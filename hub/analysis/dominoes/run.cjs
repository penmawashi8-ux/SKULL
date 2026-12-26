// ドミノ：始める人の得と、最初の牌の選び方。まったく同じ配りで、最初の牌だけを変えて最後まで打つ。
const E = require('../lib/engine.cjs')('dominoes', 'Dominoes'), jobs = require('../lib/jobs.cjs'), { pip, dbl, has } = E, list = [{ name: '最初の牌', n: 800 }, { name: '66から', n: 400, six: true }];
const best = (h, f) => h.reduce((a, b) => (f(b) > f(a) ? b : a)), fin = (S, m, o) => { S = E.apply(S, S.turn, m); let ps = 0; while (S.ph !== 'end') { if (!E.actors(S).length) { S = E.apply(S, -1, 'no'); ps++; continue; } S = E.apply(S, S.turn, E.think(S, S.turn, 3, o, { w: 14 })); } return [S.sum.a === 0 ? S.sum.add : -S.sum.add, S.sum.a === 0, S.sum.q >= 0, S.sum.q === 0, ps]; };
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 8; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }; let S = E.start(o); if (j.six) { const k = S.turn, h = S.h.slice(k).concat(S.h.slice(0, k)); S.h = h; S.turn = 0; S.by0 = 0; const x = fin(S, '27R', o); add('n'); add('勝ち', +x[1]); add('点', x[0]); continue; }
    S.win = 0; S.turn = 0; S.by0 = 0; const h = S.h[0], cnt = (c) => h.filter((x) => x !== c && (has(x, E.T[c][0]) || has(x, E.T[c][1]))).length, D = h.filter(dbl), P = { CPU: null, いちばん重い牌: best(h, pip), いちばん軽い牌: best(h, (c) => -pip(c)), 仲間が多い牌: best(h, (c) => cnt(c) * 100 + pip(c)), 仲間が少ない牌: best(h, (c) => -cnt(c) * 100 + pip(c)) };
    if (D.length) { P.重いダブル = best(D, pip); P.仲間が多いダブル = best(D, (c) => cnt(c) * 100 + pip(c)); const nd = h.filter((c) => !dbl(c)); if (nd.length) P.ダブルでない重い牌 = best(nd, pip); }
    const M = {}; for (const k in P) { const m = P[k] === null ? E.think(S, 0, 3, o, { w: 60 }) : P[k] + 'R'; if (!M[m]) M[m] = fin(S, m, o); const x = M[m], z = [k].concat(D.length ? [k + '_D'] : []); for (const y of z) { add(y + '_n'); add(y + '_勝ち', +x[1]); add(y + '_点', x[0]); } if (k === 'CPU') { add('出し切り', +x[2]); add('自分が上がり', +x[3]); add('パス', x[4]); if (D.length) { add('CPUがダブル_回'); add('CPUがダブル', +dbl(parseInt(m, 10))); } } }
  }
  return r;
}, +process.env.PAR || 4);
