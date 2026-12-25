// ユーカー：切り札が何枚あれば決めてよいか。1人で戦うのは、どんな手札のときか。
const E = require('../lib/engine.cjs')('euchre', 'Euchre'), jobs = require('../lib/jobs.cjs'), { eff, su, rk } = E, list = [{ name: '決める', n: 400 }, { name: '1人', n: 300, solo: true }];
for (const v of [-0.4, 0, 0.6, 1]) list.push({ name: '基準/' + v, n: 200, v });
const go = (S, o) => { while (S.ph !== 'end') { const p = S.turn; S = E.apply(S, p, E.think(S, p, 3, o, { w: 12 })); } return S; };
jobs(__filename, list, (j, i) => {
  const r = {}, add = (k, v) => { r[k] = (r[k] || 0) + v; };
  if (j.v !== undefined) { for (let g = 0; g < 2; g++) { const o = { seed: Math.floor(Math.random() * 2 ** 31), long: true }, a = g & 1; let S = E.start(o); while (!E.over(S)) { const x = E.auto(S); if (x) { S = E.apply(S, -1, x.m); continue; } const p = S.turn; S = E.apply(S, p, E.think(S, p, 3, o, { w: 8, n: 30, W: p % 2 === a ? { r1: j.v, r2: j.v } : E.W0 })); } add('n', 1); add('勝ち', E.over(S).team === a ? 1 : 0); } return r; }
  for (let g = 0; g < 25; g++) { const o = { seed: Math.floor(Math.random() * 2 ** 31), long: true }; let S = E.start(o); const t = su(S.up), p = S.turn, h = S.h[p], T = h.filter((c) => eff(c, t) === t), rb = h.includes(t * 13 + 10), lb = h.includes((3 - t) * 13 + 10), ac = h.filter((c) => !rk(c) && su(c) !== t).length; if (j.solo && T.length < 3) { g--; continue; }   // 親の左どなりが、1周目に必ず決める
    S = go(E.apply(S, p, j.solo ? 'oa' : 'o'), o); const v = S.sum.add[0] === p % 2 ? S.sum.add[1] : -S.sum.add[1]; if (j.solo) { const B = go(E.apply(E.start(o), p, 'o'), o), u = B.sum.add[0] === p % 2 ? B.sum.add[1] : -B.sum.add[1], k = T.length + '枚' + (rb && lb ? 'J2枚' : rb ? '強いJ' : lb ? '弱いJ' : 'Jなし'); for (const x of [k, k + '_A' + Math.min(1, ac)]) { add(x + '_回', 1); add(x + '_1人', v); add(x + '_2人', u); add(x + '_4点', v === 4 ? 1 : 0); } } else for (const k of ['切り札' + T.length, '切り札' + T.length + (rb ? '_強いJ' : lb ? '_弱いJ' : '_Jなし'), '切り札' + T.length + '_A' + Math.min(2, ac), '全部']) { add(k + '_回', 1); add(k + '_点', v); add(k + '_成功', v > 0 ? 1 : 0); } }
  return r;
}, +process.env.PAR || 4);
