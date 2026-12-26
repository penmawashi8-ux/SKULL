// 十六むさし：親と子を戦わせる。読む深さを変えた対局と、子が親に「近づく」ことをどれだけ大事にするかの比べ。
const E = require('../lib/engine.cjs')('musashi', 'Musashi'), jobs = require('../lib/jobs.cjs'), rnd = (n) => Math.floor(Math.random() * n), list = [], F = E.W.far;
for (const [a, b] of [[300, 300], [3000, 3000], [300, 3000], [3000, 300]]) list.push({ name: `親${a}対子${b}`, n: 60, a, b });
for (const f of [0, 5, 10, 20]) list.push({ name: '近づく' + f, n: 60, a: 3000, b: 3000, f });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; }; E.W.far = j.f === undefined ? F : j.f;
  for (let g = 0; g < 4; g++) { const H = [E.start()]; let w; while (!(w = E.result(H))) { const N = H[H.length - 1], L = E.legal(N); H.push(E.apply(N, H.length < 3 ? L[rnd(L.length)] : E.run(H, { nodes: N[33] ? j.b : j.a, ms: 1e6 }).m)); } const S = H[H.length - 1]; add('n'); add(w.w ? '子' : '親'); add('手数', H.length - 1); add('終わり_' + w.why); if (w.why === 'shut') { add('閉じこめ'); add('閉じこめ手数', H.length - 1); if (S.indexOf(1) > 24) add('牛部屋'); add('閉じこめ残り', E.kids(S)); if (E.kids(S) === 16) add('無傷'); } }
  return r;
}, +process.env.PAR || 4);
