// カシノ：「積む」は本当に得か。先手と後手の差。場に置くなら、どの数がよいか。
const E = require('../lib/engine.cjs')('casino', 'Casino'), jobs = require('../lib/jobs.cjs'), list = [{ name: 'ふつう', n: 250 }, { name: '積まない', n: 250, no: 'b' }, { name: '取れるなら取る', n: 250, take: true }];
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 4; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g & 1; let S = E.start(o); const d = S.dealer;
    while (S.ph !== 'end') {
      const p = S.turn, v = []; let m = E.think(S, p, 3, o, { w: 24, val: v }); if (!v.length) v.push([m, 0]);
      if (!j.no && !j.take) { const T = v.filter((x) => x[0][0] === 't'); if (T.length > 2 && S.rd < 6) { const av = T.reduce((x, y) => x + y[1], 0) / T.length; for (const [x, y] of T) { const n = E.num(E.parse(x).c); add('置' + n + '_回'); add('置' + n + '_値', y - av); } } add('手_' + m[0]); if (v.some((x) => x[0][0] === 'b')) { add('積める'); if (m[0] === 'b') add('積んだ'); } }
      else if (p === a) { const W = v.filter((x) => (j.no ? x[0][0] !== j.no : v.some((y) => y[0][0] === 'c') ? x[0][0] === 'c' : true)); if (W.length) m = W.sort((x, y) => y[1] - x[1])[0][0]; }
      const was = S; S = E.apply(S, p, m); if (!j.no && !j.take && m[0] === 'c') { for (const i of E.parse(m).ids) { const y = E.item(was, i); if (y.v) add(y.by === p ? '積み_自分' : '積み_相手'); } }
    }
    const A = S.sum.add, me = j.no || j.take ? a : d ^ 1; add('n'); add('点', A[me]); add('相手点', A[me ^ 1]); add(A[me] > A[me ^ 1] ? '勝ち' : A[me] < A[me ^ 1] ? '負け' : '引き分け'); if (!j.no && !j.take) for (const p of [0, 1]) S.sum.rows[p].forEach((y) => add((p === d ? '親_' : '子_') + y[0], y[2])); if (!j.no && !j.take) add('最後を取る_親', S.taker === d ? 1 : 0);
  }
  return r;
}, +process.env.PAR || 4);
