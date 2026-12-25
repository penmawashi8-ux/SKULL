// パチーシ：追いかける相手との距離ごとの、取られる確率（全部の出方を数える）と、作戦をかえたときの勝率。
const E = require('../lib/engine.cjs')('pachisi', 'Pachisi'), jobs = require('../lib/jobs.cjs'), fs = require('fs'), path = require('path');
if (!process.send) {                                                   // 1匹の駒が、次の番のうちに d マス先へちょうど止まれる確率。6・10・25はもう1回
  const hit = [1]; for (let d = 1; d < 41; d++) { let v = 0; E.VAL.forEach((x, i) => { if (x === d) v += E.PROB[i]; else if (x < d && E.grace(x)) v += E.PROB[i] * hit[d - x]; }); hit[d] = v; }
  const mean = E.VAL.reduce((a, x, i) => a + x * E.PROB[i], 0), g = E.VAL.reduce((a, x, i) => a + (E.grace(x) ? E.PROB[i] : 0), 0); fs.writeFileSync(path.join(__dirname, 'exact.json'), JSON.stringify({ prob: E.PROB, val: E.VAL, mean, grace: g, turn: mean / (1 - g), rolls: 1 / (1 - g), hit }, null, 1));
}
const W = E.W0, list = [{ name: '五分', n: 300, w: W }, { name: '取られるのを気にしない', n: 300, w: { ...W, risk: 0 } }, { name: '城にとどまる', n: 300, w: { ...W, castle: 12 } }, { name: '城を使わない', n: 300, w: { ...W, castle: 0 } }, { name: '4つ/五分', n: 100, w: W, four: true }, { name: '4つ/気にしない', n: 100, w: { ...W, risk: 0 }, four: true }, { name: '4つ/とどまる', n: 100, w: { ...W, castle: 12 }, four: true }];
jobs(__filename, list, (j, i) => {
  const r = { n: 0, 勝ち: 0, 最初の人の組: 0, 番: 0, 追い返し: 0 }; for (let g = 0; g < 10; g++) { const o = { seed: Math.floor(Math.random() * 2 ** 31), four: !!j.four }, a = g & 1; let S = E.start(o); const f = S.turn % 2; while (!E.over(S)) { const x = E.auto(S); if (x) { S = E.apply(S, -1, x.m); continue; } const p = E.actors(S)[0]; S = E.apply(S, p, E.think(S, p, 3, o, { W: p % 2 === a ? j.w : W })); if (S.act[1] === 'm') r.追い返し += S.act[6]; } const t = E.over(S).team; r.n++; if (t === a) r.勝ち++; if (t === f) r.最初の人の組++; r.番 += S.tn; } return r;
}, +process.env.PAR || 4);
