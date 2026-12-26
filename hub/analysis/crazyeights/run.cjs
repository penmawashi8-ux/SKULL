// クレイジーエイト：8は最後まで残すか、早く使うか。同じ強さのCPUの片方だけ、8の使い方を変えて100点勝負をする。
const E = require('../lib/engine.cjs')('crazyeights', 'CrazyEights'), jobs = require('../lib/jobs.cjs'), { rk } = E, N = 120, list = ['ふつう', 'すぐ使う', '最後まで残す', '相手が3枚で使う', '自分が3枚で使う'].map((k) => ({ name: k, n: k === 'ふつう' ? 120 : N, k }));
const is8 = (m) => m[0] === 'p' && rk(parseInt(m.slice(1), 10)) === 7;
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 8; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g & 1; let S = E.start(o), had = [0, 0];
    while (!E.over(S)) {
      const x = E.auto(S); if (x) { if (x.m === 'next') had = [0, 0]; S = E.apply(S, -1, x.m); continue; } const p = S.turn, v = []; let m = E.think(S, p, 3, o, { w: 40, val: v }); const h = S.h[p], opp = S.h[1 - p].length;
      if (m !== 'st' && v.length > 1) {
        const W8 = v.filter((y) => is8(y[0])).sort((y, z) => z[1] - y[1]), W0 = v.filter((y) => !is8(y[0])).sort((y, z) => z[1] - y[1]);
        if (j.k === 'ふつう' && W8.length && W0.length) { const z = '相手' + Math.min(7, opp); add(z + '_回'); if (is8(m)) add(z + '_使う'); const q = '自分' + Math.min(8, h.length); add(q + '_回'); if (is8(m)) add(q + '_使う'); add('差_' + z, W8[0][1] - W0[0][1]); }
        if (p === a && W8.length && W0.length && j.k !== 'ふつう') { const use = j.k === 'すぐ使う' ? true : j.k === '最後まで残す' ? false : j.k === '相手が3枚で使う' ? opp <= 3 : h.length <= 3; m = (use ? W8 : W0)[0][0]; }
      }
      S = E.apply(S, p, m); if (S.ph === 'end') { const w = S.sum.w; add('回'); if (S.sum.block) add('止まり'); if (w >= 0) { if (w === a) add('回の勝ち'); add(w === a ? '取った点' : '取られた点', S.sum.add); const e = S.h[1 - w].filter((c) => rk(c) === 7).length; if (e) { add('8残り'); if (1 - w === a) add('8残り_自分'); } } }
    }
    add('n'); if (!E.over(S).rank[a]) add('勝ち');
  }
  return r;
}, +process.env.PAR || 4);
