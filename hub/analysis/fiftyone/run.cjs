// 51：何点でストップと言うべきか。相手3人の構えも変えて比べる。
const E = require('../lib/engine.cjs')('fiftyone', 'FiftyOne'), jobs = require('../lib/jobs.cjs'), list = [];
for (const f of [44, 48, 51]) for (const s of [38, 41, 44, 46, 48, 49, 50, 51]) list.push({ name: `相手${f}_自分${s}`, n: 60, f, s });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 16; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g & 3; let S = E.start(o); while (!E.over(S)) { const x = E.auto(S); if (x) { S = E.apply(S, -1, x.m); continue; } const p = S.turn; S = E.apply(S, p, E.think(S, p, 3, o, { W: { ...E.W0, drop: 0, stop: p === a ? j.s : j.f } })); if (S.ph === 'end') { const m = S.sum; add('回'); add('周', S.tn / 4); add('点', m.add[a]); if (m.stop === a) { add('ストップ'); if (m.bad) add('失敗'); } if (m.stop < 0) add('時間切れ'); for (const v of m.v) if (v === 51) add('51'); } }
    const z = E.over(S), t = z.rank.filter((k) => !k).length; add('n'); if (!z.rank[a]) add('勝ち', 1 / t);
  }
  return r;
}, +process.env.PAR || 4);
