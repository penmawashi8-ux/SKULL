// スピード：1枚出すのにかかる時間の差が、勝率にどう出るか。止まって台をめくる回数、終わるまでの時間も測る。
const E = require('../lib/engine.cjs')('speed', 'Speed'), jobs = require('../lib/jobs.cjs'), list = [];
for (const q of [100, 95, 90, 80, 70, 60, 50]) list.push({ name: '速さ/' + q, n: 40, q, a: 1, b: 1 }); list.push({ name: '考える/先まで見る', n: 40, q: 100, a: 4, b: 1 }); for (const q of [110, 120, 130, 140, 150]) list.push({ name: '考えるが遅い/' + q, n: 40, q, a: 4, b: 1 });
jobs(__filename, list, (j) => {
  const r = { n: 0, 勝ち: 0, 引き分け: 0, めくり: 0, 枚数: 0, 秒: 0, 残り差: 0, 連続3枚以上: 0 };
  for (let g = 0; g < 100; g++) {
    const me = g & 1, T = [0, 0], base = [0, 0]; base[me] = 1.5 * j.q / 100; base[me ^ 1] = 1.5; let S = E.start({ seed: Math.floor(Math.random() * 2 ** 31) }), t = 0, run = 0, last = -1; const next = (p) => { T[p] = t + base[p] * (0.6 + Math.random() * 0.8); }; next(0); next(1);
    while (!E.over(S)) { const x = E.auto(S); if (x) { S = E.apply(S, -1, x.m); t += 1.5; next(0); next(1); last = -1; run = 0; continue; } const A = E.actors(S), p = A.length === 1 ? A[0] : T[0] < T[1] ? 0 : 1; t = Math.max(t, T[p]); S = E.apply(S, p, E.think(S, p, p === me ? j.a : j.b)); r.枚数++; if (last === p) { if (++run === 3) r.連続3枚以上++; } else { last = p; run = 1; } next(p); }
    const o = E.over(S); r.n++; if (o.rank[0] === o.rank[1]) r.引き分け++; else if (o.rank[me] === 0) r.勝ち++; r.めくり += S.fl; r.秒 += t; r.残り差 += Math.abs(o.score[0] - o.score[1]);
  } return r;
});
