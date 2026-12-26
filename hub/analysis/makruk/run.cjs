// マークルック：先手の得、引き分けの多さ、駒の値打ち（同じ強さのCPUどうし）。
const E = require('../lib/engine.cjs')('makruk', 'Makruk'), jobs = require('../lib/jobs.cjs'), rnd = (n) => Math.floor(Math.random() * n), NM = { 2: '馬', 3: 'コーン', 5: 'メット' }, list = [{ name: 'ふつう', n: 100 }];
for (const [a, b] of [[2, 3], [3, 5], [2, 5]]) list.push({ name: NM[a] + 'と' + NM[b], n: 60, a, b });            // 先手か後手の片方だけ、駒 a を1つ失い、もう片方は駒 b を1つ失った形で始める
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 4; g++) {
    const S = E.start(), t = g & 1; if (j.a) for (const [w, q] of [[t, j.a], [t ^ 1, j.b]]) { const Z = [...Array(64).keys()].filter((s) => S[s] === q + w * 8); S[Z[rnd(Z.length)]] = 0; }
    const H = [S]; let w; while (!(w = E.result(H))) { const N = H[H.length - 1]; H.push(E.apply(N, H.length < 5 ? E.run(H, { nodes: 300, ms: 1e6, depth: 2, noise: 60 }).m : E.run(H, { nodes: 2500, ms: 1e6 }).m)); }
    add('n'); add('手数', H.length - 1); add('終わり_' + w.why); if (j.a) add(w.w < 0 ? '引き分け' : w.w === t ? '勝ち' : '負け'); else add(w.w < 0 ? '引き分け' : w.w ? '後手' : '先手'); if (H.some((x) => x[66])) add('数えた');
  }
  return r;
}, +process.env.PAR || 4);
