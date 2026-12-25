// ナポレオン：副官には、どの札を持っている人を指名するのがよいか。宣言13枚はどれくらい成功するか。
const E = require('../lib/engine.cjs')('napoleon', 'Napoleon'), jobs = require('../lib/jobs.cjs'), { J, J2 } = E, list = [], C = { マイティ: () => 0, 正ジャック: J, 裏ジャック: J2, 切り札のA: (t) => t * 13, ほかのA: (t) => (t === 1 ? 26 : 13) };
for (const k in C) list.push({ name: '指名/' + k, n: 150, k }); list.push({ name: '手札', n: 250, h: true });
const play = (S, o) => { while (S.ph !== 'end') { const p = S.turn; S = E.apply(S, p, E.think(S, p, 2, o, { w: 5, n: 15 })); } return S; };
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 10; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }; let S = E.start(o); while (S.ph === 'bid') { const p = S.turn; S = E.apply(S, p, E.think(S, p, 2, o, { n: 31 })); } if (S.ph === 'end') { add('流れ', 1); g--; if (r.流れ > 400) break; continue; }
    const t = S.tr, h = S.h[S.nap], top = [0, J(t), J2(t), t * 13, t === 1 ? 26 : 13];
    if (j.k) { const c = C[j.k](t); if (top.some((x) => h.includes(x) || S.tal.includes(x))) { if (top.filter((x) => h.includes(x)).length > 1 || h.includes(c) || S.tal.includes(c)) { g--; add('とばし', 1); if (r.とばし > 900) break; continue; } } S = E.apply(S, S.nap, 'a' + c); S = play(S, o); add('n', 1); add('勝ち', +S.sum.win); add('枚数', S.sum.tot); }
    else { const y = Math.min(3, [0, J(t), J2(t)].filter((x) => h.includes(x)).length), z = Math.min(7, h.filter((c) => E.su(c) === t || c === 0 || c === J2(t)).length); S = play(S, o); for (const k of ['役札' + y, '切り札' + z, '宣言' + E.num(S.hi), '全部', S.sum.solo ? '1人' : '2人']) { add(k + '_回', 1); add(k + '_勝ち', +S.sum.win); } add('枚数', S.sum.tot); add('副官の枚数', S.sum.solo ? 0 : S.got[S.adjP]); }
  } return r;
}, +process.env.PAR || 4);
