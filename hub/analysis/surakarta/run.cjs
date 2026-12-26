// スラカルタ：先手の有利、取る道すじ、よく取られる駒、輪の線を大事にするとどれだけ強いか
const E = require('../lib/engine.cjs')('surakarta', 'Surakarta'), jobs = require('../lib/jobs.cjs'), W0 = E.WT;
const list = [{ name: '同じ強さ・浅い', n: 60, a: 150, b: 150 }, { name: '同じ強さ・深い', n: 100, a: 3000, b: 3000, stat: 1 }, { name: '深い対浅い', n: 30, a: 3000, b: 150 }, { name: '線を見ない', n: 60, a: 1500, b: 1500, wa: { line: 0, reach: 0, aim: 0 } }, { name: '通り道を見る', n: 60, a: 1500, b: 1500, wa: { line: 0, reach: 6, aim: 8 } }, { name: '線を重く見る', n: 60, a: 1500, b: 1500, wa: { line: 20, reach: 0, aim: 0 } }];
jobs(__filename, list, (j, i) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 4; g++) {
    const al = g & 1, H = [E.start()], id = Array.from({ length: 36 }, (_, s) => (s < 12 ? s : s > 23 ? 35 - s : -1)); let z, caps = 0;                                   // id：はじめにいた場所（自分から見て）
    while (!(z = E.result(H))) {
      const S = H[H.length - 1], t = S[36], me = t === al, L = E.legal(S); let m; if (H.length < 5) m = L[Math.floor(Math.random() * L.length)]; else m = E.run(H, { depth: 8, nodes: me ? j.a : j.b, ms: 1e7, noise: 0, w: me && j.wa ? j.wa : W0 }).m; if (!L.includes(m)) throw new Error('手がおかしい');
      const f = m & 63, x = m >> 6 & 63; if (m >> 12) { caps++; if (j.stat) { const o = []; E.hits(S, f, o); const w = o.filter((q) => q[0] === x).sort((p, q) => p[2] - q[2])[0]; add('輪' + w[2]); add(E.RING[0].includes(f) && E.RING[0].includes(x) && w[1].every((c) => E.RING[0].includes(c)) ? '青' : '赤'); add('取'); if (caps === 1) { add('初取り', H.length); add('初取り局'); } add('取られ_' + id[x]); } }
      if (j.stat) { const n = L.filter((q) => q >> 12).length; add('番'); if (n) { add('取れる番'); if (m >> 12) add('取った番'); } } id[x] = id[f]; id[f] = -1; H.push(E.apply(S, m));
    }
    const S = H[H.length - 1]; add('n'); add('手数', H.length - 1); if (z.w < 0) add('引き分け'); else { if (z.w === al) add('勝ち'); add(z.w ? '後手勝ち' : '先手勝ち'); } add('終_' + z.why);
  } return r;
}, +process.env.PAR || 4);
