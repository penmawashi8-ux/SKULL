// ジンラミー：ノックの作戦6つの総当たり（自分どうしも）。round/out.json に書く。
const E = require('../lib/engine.cjs')('ginrummy', 'GinRummy'), jobs = require('../lib/jobs.cjs'), path = require('path'), fs = require('fs'), list = [];
const K = { 'すぐ10点': () => 10, 'いつも4点': () => 4, 'ジンだけ': () => 0, '3周まですぐ・あとはジン': (t) => t < 6 ? 10 : 0, '6周まですぐ・あとは4点': (t) => t < 12 ? 10 : 4, '山が減るほどゆるめる': (t) => t < 8 ? 0 : t < 14 ? 4 : 10 }, N = Object.keys(K);
for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) list.push({ name: N[a] + '|' + N[b], n: 1500, a: N[a], b: N[b] });
fs.mkdirSync(path.join(__dirname, 'round'), { recursive: true });
jobs(__filename, list, (j, i) => {
  const o = { seed: Math.floor(Math.random() * 2 ** 31), one: false }, a = i & 1; let S = E.start(o); for (;;) { const v = E.over(S), x = E.auto(S); if (v) return { n: 1, 勝ち: v.rank[a] === 0 ? 1 : 0 }; if (x) { S = E.apply(S, -1, x.m); continue; } const p = S.turn; S = E.apply(S, p, E.think(S, p, 3, o, { knock: K[p === a ? j.a : j.b](S.tn) })); }
}, 3, path.join(__dirname, 'round', 'out.json'));
