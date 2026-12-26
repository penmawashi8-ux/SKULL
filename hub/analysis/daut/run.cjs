// ダウト：どれくらい怪しければ「ダウト」と言うべきか。うその割合。わざとうそをつく価値。
const E = require('../lib/engine.cjs')('daut', 'Daut'), jobs = require('../lib/jobs.cjs'), W = (x) => ({ ...E.W0, ...x }), list = [{ name: 'ふつう', n: 100 }];
for (const t of [0.3, 0.5, 0.6, 0.7, 0.8, 0.9, 0.9999]) list.push({ name: 'しきい' + t, n: 100, w: { th: t } }); list.push({ name: '言わない', n: 100, w: { th: 2, last: 2 } }); for (const b of [0.1, 0.3, 0.6]) list.push({ name: 'わざと' + b, n: 100, w: { bluff: b } }); list.push({ name: 'うその札は適当', n: 100, w: { far: 0 } });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; }, X = W(j.w);
  for (let g = 0; g < 8; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g & 3; let S = E.start(o); while (!E.over(S)) { const A = E.actors(S), p = A[Math.floor(Math.random() * A.length)], m = E.think(S, p, 3, o, { W: p === a ? X : E.W0 }); if (!j.w && S.ph === 'play') { const c = +m.slice(1), lie = E.rk(c) !== S.num, n = S.h[p].length, z = n > 12 ? '13以上' : n > 8 ? '9〜12' : n > 4 ? '5〜8' : n > 1 ? '2〜4' : '1'; add('出した'); add('手' + z); if (lie) { add('うそ'); add('手' + z + '_うそ'); } } if (m === 'D' && p === a) { add('言った'); if (E.rk(S.pile[S.pile.length - 1][1]) !== S.num) add('当たり'); } S = E.apply(S, p, m); }
    const z = E.over(S), t = z.rank.filter((k) => !k).length; add('n'); if (!z.rank[a]) add('勝ち', 1 / t); add('番', S.tn); if (S.tn >= E.MAX) add('時間切れ');
  }
  return r;
}, +process.env.PAR || 4);
