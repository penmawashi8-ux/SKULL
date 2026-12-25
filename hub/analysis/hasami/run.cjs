// はさみ将棋：先手と後手のどちらが勝ちやすいか、取った直後に取り返される割合、決まりの違い。
const E = require('../lib/engine.cjs')('hasami', 'Hasami'), jobs = require('../lib/jobs.cjs'), list = [];
for (const all of [false, true]) for (const [d, n] of [[1, 1200], [2, 800], [3, 240], [4, 60]]) list.push({ name: (all ? '最後の1枚/' : '5枚か3枚差/') + d, n, d, all });
jobs(__filename, list, (j) => {
  const o = { all: j.all }, H = [E.start()], c = {}; let r, back = 0, cap = 0, was = 0, first = 0; const add = (k) => { c[k] = (c[k] || 0) + 1; };
  while (!(r = E.result(H, o))) { const S = H[H.length - 1], m = E.run(H, o, { depth: j.d, ms: 1e7, noise: H.length < 9 ? 14 : 4 }).m, k = E.takes(S.slice(0, 81), S[81], m & 127, m >> 7).length; if (was) { if (k) back++; } if (k) { cap++; add('まとめて' + Math.min(4, k)); if (!first) first = S[81] + 1; } was = k; H.push(E.apply(S, m)); }
  return { n: 1, 先手の勝ち: r.w === 0 ? 1 : 0, 後手の勝ち: r.w === 1 ? 1 : 0, 引き分け: r.w < 0 ? 1 : 0, 手数: H.length - 1, 取った回数: cap, すぐ取り返した: back, 先に取った側が勝ち: r.w >= 0 && r.w === first - 1 ? 1 : 0, ['決まり方_' + r.why]: 1, ...c };
});
