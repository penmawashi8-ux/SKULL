// 花合わせ：役の出やすさ、役を追う得、席の順番、点の内わけ。
const E = require('../lib/engine.cjs')('hanaawase', 'HanaAwase'), jobs = require('../lib/jobs.cjs'), list = [{ name: 'ふつう', n: 200 }];
for (const [k, w] of [['札の点だけ', { yaku: 0, block: 0 }], ['じゃまをしない', { block: 0 }], ['役を3倍追う', { yaku: 3 }], ['捨て札を気にしない', { give: 0 }]]) list.push({ name: k, n: 200, w });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; }, X = { ...E.W0, ...j.w };
  for (let g = 0; g < 30; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g % 3; let S = E.start(o); const f = S.turn; while (S.ph !== 'end') { const x = E.auto(S); if (x) { S = E.apply(S, -1, x.m); continue; } const p = S.turn; S = E.apply(S, p, E.think(S, p, 3, o, { W: p === a ? X : E.W0 })); }
    const m = S.sum; add('n'); add('差', m.add[a]); add('差2', m.add[a] ** 2); if (m.add[a] === Math.max(...m.add)) add('勝ち', 1 / m.add.filter((v) => v === m.add[a]).length); if (!j.w) { for (let q = 0; q < 3; q++) { add('席' + (q - f + 3) % 3, m.add[q]); for (const [n] of m.y[q]) add('役_' + n); } add('役の数', m.y.reduce((x, y) => x + y.length, 0)); if (m.y.every((y) => !y.length)) add('役なし'); const w = m.add.indexOf(Math.max(...m.add)); if (m.v[w] === Math.max(...m.v)) add('札も最多'); if (m.ys[w]) add('勝者に役'); for (const c of [0, 8, 28, 40, 44, 32]) for (let q = 0; q < 3; q++) if (S.g[q].includes(c)) { add('札' + c + '_数'); add('札' + c + '_点', m.add[q]); } }
  }
  return r;
}, +process.env.PAR || 4);
