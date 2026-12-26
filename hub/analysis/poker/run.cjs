// ドローポーカー：仕上がりの役ごとに、4人の中で勝てる割合。勝負と言う目安を変えたときの点。Aを残すか3枚かえるか
const E = require('../lib/engine.cjs')('poker', 'Poker'), jobs = require('../lib/jobs.cjs'), list = [{ name: '仕上がり', n: 60 }]; for (const t of [0, 0.3, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95]) list.push({ name: '目安' + t, n: 60, t });
const fin = (h, D) => { const k = E.keep(h); return k.concat(D.splice(0, 5 - k.length)); }; let Q = null; const pct = (v) => { if (!Q) Q = E.table().flat().sort((a, b) => a - b); let a = 0, b = Q.length; while (a < b) { const m = (a + b) >> 1; if (Q[m] < v) a = m + 1; else b = m; } return a / Q.length; };
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 1500; g++) {
    if (j.t === undefined) { const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 0; i < 40; i++) { const k = i + Math.floor(Math.random() * (52 - i)); [d[i], d[k]] = [d[k], d[i]]; } const D = d.slice(20), H = [0, 1, 2, 3].map((p) => fin(d.slice(p * 5, p * 5 + 5), D)), v = H.map(E.rank), w = v.indexOf(Math.max(...v)); H.forEach((h, p) => { const c = E.cat(h); let k = String(c); if (c === 1) { const x = {}; for (const y of h) x[E.st(y)] = (x[E.st(y)] || 0) + 1; const s = +Object.keys(x).find((y) => x[y] === 2); k = s > 9 ? '1上' : s > 5 ? '1中' : '1下'; } add('数' + k); if (p === w) add('勝' + k); }); add('n'); continue; }
    // 1人だけ目安を変え、ほかの3人は「上から何割」の同じ目安（0.6）で打つ
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g & 3; let S = E.start(o); while (S.ph !== 'end') { const p = S.turn, h = S.h[p]; S = E.apply(S, p, S.ph === 'draw' ? 'd' + h.filter((c) => !E.keep(h).includes(c)).join() : pct(E.rank(h)) >= (p === a ? j.t : 0.6) ? 'y' : 'n'); } add('n'); add('点', S.sum.add[a]); add('二乗', S.sum.add[a] ** 2); if (S.go[a] === 1) { add('勝負'); if (S.sum.w === a) add('勝負勝ち'); }
  } return r;
}, +process.env.PAR || 4);
