// 王さまだけの終盤を、後ろから全部調べる。3対1・2対1・1対1。王1個の側が「いちばん長いななめ」にいるかどうかで分ける。
const fs = require('fs'), E = require('../lib/engine.cjs')('brazilian', 'Brazilian'), dark = [...Array(64).keys()].filter((s) => ((s >> 3) + s) & 1), ID = {}; dark.forEach((s, i) => { ID[s] = i; });
const LONG = new Set(dark.filter((s) => (s >> 3) + (s & 7) === 7));
const key = (W, b, t) => { const a = W.slice().sort((x, y) => x - y); let k = 0; for (const x of a) k = k * 33 + x + 1; return (k * 32 + b) * 2 + t; };
function solve(n) {                                   // 白の王 n 個（0から順に積み上げ）と、黒の王1個
  const pos = [], num = new Map(); (function f(i, a) { if (a.length === n) { for (let b = 0; b < 32; b++) if (!a.includes(b)) for (const t of [0, 1]) { num.set(key(a, b, t), pos.length); pos.push([a, b, t]); } return; } for (let j = i; j < 32; j++) f(j + 1, a.concat(j)); })(0, []);
  const N = pos.length, val = new Int8Array(N), dist = new Int16Array(N), pre = Array.from({ length: N }, () => []), left = new Int32Array(N); let q = [];
  for (let i = 0; i < N; i++) {
    const [a, b, t] = pos[i], S = new Array(66).fill(0); for (const x of a) S[dark[x]] = 2; S[dark[b]] = 6; S[64] = t; const L = E.legal(S); let win = false, out = 0;
    for (const m of L) { const T = E.apply(S, m), W = []; let bb = -1; for (const s of dark) { if (T[s] === 2) W.push(ID[s]); else if (T[s] === 6) bb = ID[s]; } if (bb < 0) { win = true; continue; } if (W.length < n) { out++; const v = W.length ? TB[W.length].get(key(W, bb, T[64])) : -1; if (v === 1 && !t) win = true; if (t) { if (v !== 1) left[i] = -1; else dist[i] = Math.max(dist[i], TB[W.length].dist(key(W, bb, T[64])) + 1); } continue; } const j = num.get(key(W, bb, T[64])); pre[j].push(i); if (left[i] >= 0) left[i]++; }
    if (!t && win) { val[i] = 1; dist[i] = 1; q.push(i); } if (t && !left[i]) { val[i] = 1; q.push(i); }
  }
  // 白の番は1つでも勝ちに行ければ勝ち、黒の番は全部が負けなら負け
  while (q.length) { const w = []; for (const i of q) for (const p of pre[i]) { if (val[p]) continue; if (!pos[p][2]) { val[p] = 1; dist[p] = dist[i] + 1; w.push(p); } else if (left[p] > 0) { dist[p] = Math.max(dist[p], dist[i] + 1); if (!--left[p]) { val[p] = 1; w.push(p); } } } q = w; }
  const M = new Map(), o = { n: 0, 勝ち: 0, 長いななめ_n: 0, 長いななめ_勝ち: 0, ほか_n: 0, ほか_勝ち: 0, 最長: 0 }; pos.forEach(([a, b, t], i) => { M.set(key(a, b, t), val[i]); if (t) return; o.n++; const z = LONG.has(dark[b]) ? '長いななめ' : 'ほか'; o[z + '_n']++; if (val[i]) { o.勝ち++; o[z + '_勝ち']++; const d = (dist[i] + 1) >> 1; o['手' + d] = (o['手' + d] || 0) + 1; if (d > o.最長) { o.最長 = d; o.例 = [a.map((x) => dark[x]), dark[b]]; } } });
  // 検算：勝ちと付けた局面は1手で勝ちの局面へ行け、付けなかった局面からは行けない
  let bad = 0; for (let i = 0; i < N; i++) { const [a, b, t] = pos[i], S = new Array(66).fill(0); for (const x of a) S[dark[x]] = 2; S[dark[b]] = 6; S[64] = t; const R = E.legal(S).map((m) => { const T = E.apply(S, m), W = []; let bb = -1; for (const s of dark) { if (T[s] === 2) W.push(ID[s]); else if (T[s] === 6) bb = ID[s]; } return bb < 0 ? 1 : !W.length ? 0 : W.length < n ? TB[W.length].get(key(W, bb, T[64])) : M.get(key(W, bb, T[64])); }); const w = t ? R.every((v) => v === 1) : R.some((v) => v === 1); if (w !== !!val[i]) bad++; }
  o.合わない = bad; TB[n] = { get: (k) => M.get(k), dist: (k) => dist[num.get(k)] }; return o;
}
const TB = {}, out = {}; for (const n of [1, 2, 3]) { out[n + '対1'] = solve(n); console.log(n, JSON.stringify(out[n + '対1'])); } fs.writeFileSync(__dirname + '/endgame.json', JSON.stringify(out, null, 1));
