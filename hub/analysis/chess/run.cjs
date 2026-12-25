// チェスの駒は何点か。白から駒を1個はずし、黒からはポーンを k 個はずして、同じ強さのCPUどうしで戦わせる。
const E = require('../lib/engine.cjs')('chess', 'Chess'), jobs = require('../lib/jobs.cjs');
const NAME = { 2: 'ナイト', 3: 'ビショップ', 4: 'ルーク', 5: 'クイーン' }, K = { 2: [2, 3, 4], 3: [2, 3, 4, 5], 4: [3, 4, 5, 6], 5: [6, 7, 8] }, list = [];
for (const d of [2, 3]) list.push({ name: '五分/' + d, n: 600, d, p: 0, k: 0 }); for (const k of [1, 2, 3]) list.push({ name: 'ポーン/' + k, n: 200, d: 3, p: 0, k });
for (const p of [2, 3, 4, 5]) { list.push({ name: NAME[p] + '/0', n: 120, d: 3, p, k: 0 }); for (const k of K[p]) list.push({ name: NAME[p] + '/' + k, n: 240, d: 3, p, k }); } list.push({ name: 'ビショップ2/0', n: 400, d: 3, p: 'BB', k: 0 });
jobs(__filename, list, (j, i) => {
  const S = E.start(), a = i & 1, R = Math.random, take = (p, side) => { const s = []; for (let q = 0; q < 64; q++) if (S[q] === p + side * 8) s.push(q); const q = s[Math.floor(R() * s.length)]; S[q] = 0; const m = { 56: 2, 63: 1, 0: 8, 7: 4 }[q]; if (m) S[65] &= ~m; };
  if (j.p === 'BB') { take(3, a); take(2, a ^ 1); } else { if (j.p) take(j.p, a); for (let k = 0; k < j.k; k++) take(1, j.p ? a ^ 1 : a); }   // a 側が駒をはずす側
  const H = [S]; let r; while (!(r = E.result(H)) && H.length < 300) H.push(E.apply(H[H.length - 1], E.run(H, { depth: j.d, ms: 1e7, noise: H.length < 9 ? 60 : 12 }).m)); const w = r ? r.w : -1;
  return { n: 1, 駒をはずした側の勝ち: w === a ? 1 : 0, 引き分け: w < 0 ? 1 : 0, 白の勝ち: w === 0 ? 1 : 0, 手数: H.length - 1, ['終わり方_' + (r ? r.why : 'long')]: 1 };
});
