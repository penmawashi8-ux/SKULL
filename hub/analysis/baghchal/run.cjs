// バグチャル：考える深さで、トラとヤギのどちらが楽か。取られた数と勝ち負け。ヤギの置き方（はしから・まん中から）。
const E = require('../lib/engine.cjs')('baghchal', 'BaghChal'), jobs = require('../lib/jobs.cjs'), rnd = (n) => Math.floor(Math.random() * n), list = [];
for (const [a, b] of [[30, 30], [300, 300], [3000, 3000], [30, 3000], [3000, 30]]) list.push({ name: `ヤギ${a}対トラ${b}`, n: 60, a, b });
for (const k of ['はし', '中', '自由']) list.push({ name: '置き方_' + k, n: 60, a: 1000, b: 1000, k });
const EDGE = (s) => { const r = (s / 5) | 0, c = s % 5; return r === 0 || r === 4 || c === 0 || c === 4; };
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 4; g++) {
    const H = [E.start()]; let w, k8 = -1; while (!(w = E.result(H))) {
      const N = H[H.length - 1]; let m; if (j.k && !N[25] && N[26] > 12) { let L = E.legal(N); const Z = L.filter((x) => j.k === '自由' || EDGE(x - 1000) === (j.k === 'はし')), safe = (Z.length ? Z : L).map((x) => [E.threat(E.apply(N, x)), Math.random(), x]).sort((x, y) => x[0] - y[0] || x[1] - y[1]); m = safe[0][2]; }        // 最初の8匹は、決めた場所のうち、すぐ食べられない所へ
      else m = H.length < 3 ? E.legal(N)[rnd(E.legal(N).length)] : E.run(H, { nodes: N[25] ? j.b : j.a, ms: 1e6 }).m; H.push(E.apply(N, m)); if (H[H.length - 1][26] === 0 && k8 < 0) k8 = H[H.length - 1][27]; }
    add('n'); add(w.w < 0 ? '引き分け' : w.w ? 'トラ' : 'ヤギ'); add('手数', H.length - 1); add('終わり_' + w.why); add('取られた', H[H.length - 1][27]); if (k8 >= 0) { add('置き終わり_' + k8); add('置き終わり_' + k8 + '_' + (w.w < 0 ? '分' : w.w ? 'トラ' : 'ヤギ')); }
  }
  return r;
}, +process.env.PAR || 4);
