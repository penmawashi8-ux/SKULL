// チャンギ：先手（楚）の得と1.5点の意味、馬と象の並びの相性、点で決まる割合。
const E = require('../lib/engine.cjs')('janggi', 'Janggi'), jobs = require('../lib/jobs.cjs'), list = []; const NM = ['象馬象馬', '馬象馬象', '馬象象馬', '象馬馬象'];
for (const a of [0, 1, 2, 3]) for (const b of [0, 1, 2, 3]) list.push({ name: NM[a] + '対' + NM[b], n: 30, a, b });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 2; g++) {
    const o = { cs: j.a, hs: j.b }, H = [E.start(o)]; let w; while (!(w = E.result(H, o))) { const N = H[H.length - 1]; H.push(E.apply(N, H.length < 5 ? E.run(H, { nodes: 400, ms: 1e6, depth: 2, noise: 50 }, o).m : E.run(H, { nodes: 2500, ms: 1e6 }, o).m)); }
    add('n'); add(w.w ? '漢' : '楚'); add('手数', H.length - 1); add('終わり_' + w.why); if (w.v) { const d = w.v[0] - w.v[1]; const e = d + 1.5; add('点の局'); add(w.w ? '点_漢' : '点_楚'); add(e > 0.1 ? 'なし_楚' : e < -0.1 ? 'なし_漢' : 'なし_同点'); } else add(w.w ? '詰み_漢' : '詰み_楚');
  }
  return r;
}, +process.env.PAR || 4);
