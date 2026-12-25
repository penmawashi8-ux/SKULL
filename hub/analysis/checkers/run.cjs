// チェッカー：同じ強さどうしの勝ち・引き分けが、読みの深さでどう変わるか。取らされる手の割合も数える。
const E = require('../lib/engine.cjs')('checkers', 'Checkers'), jobs = require('../lib/jobs.cjs'), list = [];
for (const [d, n] of [[1, 2000], [3, 1000], [5, 700], [7, 400], [9, 160]]) list.push({ name: '同じ/' + d, n, a: d, b: d }); for (const [a, b] of [[3, 1], [5, 3], [7, 5], [9, 7]]) list.push({ name: '差/' + a + '-' + b, n: 200, a, b });
jobs(__filename, list, (j, i) => {
  const H = [E.start()], x = i & 1; let r, forced = 0, multi = 0, turns = 0, first = 0, caps = 0; const got = [0, 0];
  while (!(r = E.result(H))) { const S = H[H.length - 1], t = E.turn(S), L = E.legal(S), cap = L[0] >> 6 & 15; turns++; if (cap) { caps++; if (L.length === 1) forced++; else multi++; } const m = E.run(H, { depth: (j.a === j.b ? j.a : t === x ? j.a : j.b), ms: 1e7, noise: H.length < 7 ? 25 : 4 }).m; if (cap) { got[t] += m >> 6 & 15; if (!first) first = t + 1; } H.push(E.apply(S, m)); }
  return { n: 1, 黒の勝ち: r.w === 0 ? 1 : 0, 白の勝ち: r.w === 1 ? 1 : 0, 引き分け: r.w < 0 ? 1 : 0, 強いほうの勝ち: r.w === x ? 1 : 0, 手数: H.length - 1, 番: turns, 取る番: caps, 選べない: forced, 先に取った側が勝ち: r.w >= 0 && r.w === first - 1 ? 1 : 0, 決着: r.w >= 0 ? 1 : 0 };
});
