// ライアーズダイス：「うそだ！」と言う目安と、相手の宣言をどれだけ信じるか。
const E = require('../lib/engine.cjs')('liarsdice', 'LiarsDice'), jobs = require('../lib/jobs.cjs'), list = [{ name: 'ふつう', n: 100 }];
for (const c of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]) list.push({ name: '目安' + c, n: 100, w: { call: c } }); for (const t of [0, 0.4, 0.8, 1.2, 1.6, 2.4]) list.push({ name: '信じる' + t, n: 100, w: { trust: t } }); for (const b of [0, 0.15, 0.4]) list.push({ name: 'はったり' + b, n: 100, w: { bluff: b } });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; }, X = { ...E.W0, ...j.w };
  for (let g = 0; g < 8; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g & 3; let S = E.start(o); while (!E.over(S)) { const x = E.auto(S); if (x) { S = E.apply(S, -1, x.m); continue; } const p = S.turn, T = E.total(S), b = S.bid; S = E.apply(S, p, E.think(S, p, 3, o, { W: p === a ? X : E.W0 })); if (S.ph === 'end' && !j.w) { add('うそだ'); if (S.sum.lie) add('うそだった'); const k = Math.round(b[0] / T / (E.wild(S, b[1]) ? 1 / 3 : 1 / 6) * 4) / 4, z = k < 1 ? '1倍より少ない' : k < 1.25 ? '1倍' : k < 1.5 ? '1.25倍' : k < 1.75 ? '1.5倍' : '1.75倍以上'; add('割_' + z); if (S.sum.lie) add('割_' + z + '_うそ'); } }
    const z = E.over(S); add('n'); if (!z.rank[a]) add('勝ち');
  }
  return r;
}, +process.env.PAR || 4);
