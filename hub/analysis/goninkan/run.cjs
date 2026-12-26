// ゴニンカン：「9枚」という線はちょうどよいか。「行く」と「来い」のどちらがよいか。ジョーカーはいつ出るのか。
const E = require('../lib/engine.cjs')('goninkan', 'Goninkan'), jobs = require('../lib/jobs.cjs'), { su, pt, JK } = E;
jobs(__filename, [{ name: '対局', n: 700 }], () => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 4; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, S0 = E.start(o), A = S0.h[S0.a], J = S0.h[S0.j], T = S0.tr, tr = (h) => h.filter((c) => su(c) === T).length, ta = tr(A), tj = tr(J), pa = A.filter(pt).length, aces = (h) => h.filter((c) => c !== JK && c % 13 === 0 && su(c) !== T).length;
    const best = E.think(S0, S0.a, 3, o, { w: 60 }), R = {};
    for (const m of ['iku', 'koi']) {
      let S = E.apply(S0, S0.a, m); while (S.ph !== 'end') { const p = S.turn, k = S.k, i = S.t.length, x = E.think(S, p, 3, o, { w: 14 }); S = E.apply(S, p, x); if ((x === JK || typeof x === 'string') && m === best) { add('J回' + (k + 1)); add('J_n'); add('J席' + i); } if (S.last && m === best && S.last.t.some((y) => y[1] === JK)) add('J絵札', S.last.v); }
      const n = S.sum.n; R[m] = n; add(m + '_n'); add(m + '_勝ち', S.sum.win ? 1 : 0); add(m + '_絵札', n); if (m !== best) continue; add('n'); add('選_' + m); add('絵札' + n); add('勝ち', S.sum.win ? 1 : 0); const z = ta + tj; add('切り札' + z + '_n'); add('切り札' + z + '_勝ち', S.sum.win ? 1 : 0); const y = 'A' + Math.min(3, aces(A) + aces(J)); add(y + '_n'); add(y + '_勝ち', S.sum.win ? 1 : 0);
    }
    for (const [k, c] of [['自分のAあり', aces(A) > 0], ['自分のAなし', !aces(A)], ['味方だけA', !aces(A) && aces(J) > 0], ['切り札が長い', ta > 3], ['切り札が短い', ta < 3]]) if (c) { add(k + '_n'); for (const m of ['iku', 'koi']) add(k + '_' + m, R[m] >= 9 ? 1 : 0); }
  }
  return r;
}, +process.env.PAR || 4);
