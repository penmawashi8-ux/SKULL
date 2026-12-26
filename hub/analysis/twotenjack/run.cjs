// ツーテンジャック：スペードのAは、いつ出すのがよいか。毒の札は、だれが取ることになるのか。
const E = require('../lib/engine.cjs')('twotenjack', 'TwoTenJack'), jobs = require('../lib/jobs.cjs'), { pt, su, rk } = E, list = [{ name: '対局', n: 800 }, { name: 'Aだけ変える', n: 800, a: true }];
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 4; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31), flip: true };
    if (j.a) {                                       // 同じ配りで、席0の「Aの出し方」だけを変える：すぐ出す／ふつう／場に10点以上あるときだけ
      let S0 = E.start(o); const q = S0.h.findIndex((h) => h.includes(0)); if (q < 0) { g--; continue; } S0.sc = [0, 0, 0, 0];
      for (const w of ['すぐ', 'CPU', '待つ']) { let S = S0; while (S.ph !== 'end') { const p = S.turn, L = E.plays(S.h[p], S.t); let m; if (p === q && L.includes(0) && L.length > 1 && w !== 'CPU') { const pot = S.t.reduce((a, x) => a + pt(x[1], S.tr), 0); if (w === 'すぐ') m = 0; else if (S.t.length && pot >= 10) m = 0; else { const v = []; E.think(S, p, 3, o, { w: 12, val: v }); const z = v.filter((x) => x[0] !== 0).sort((a, b) => b[1] - a[1])[0]; m = z[0]; } } else m = E.think(S, p, 3, o, { w: 12 }); S = E.apply(S, p, m); } add(w + '_n'); add(w + '_点', S.sum.add[q]); add(w + '_1位', S.sum.add.every((x, i) => i === q || x < S.sum.add[q]) ? 1 : 0); }
      continue;
    }
    let S = E.start(o); const by = {}; while (S.ph !== 'end') { const p = S.turn, m = E.think(S, p, 3, o, { w: 16 }), k = S.k, i = S.t.length; by[m] = [p, k, i]; S = E.apply(S, p, m); if (S.last && S.last.t.some((x) => x[1] === 0)) { const [a, b, c] = by[0], v = S.last.v + 15, z = b < 4 ? '前' : b < 9 ? '中' : '後'; add('A_回'); add('A_' + z); add('A_席' + c); add('A_席' + c + '_ほか', v); add('A_ほかの点', v); if (S.last.w !== a) throw Error('Aを出した人が取っていない'); } }
    add('n'); if (S.sum.flip >= 0) add('逆転'); S.sum.add.forEach((x, p) => { add('点2乗', x * x); add('範囲_' + (x < -20 ? 'マイナス大' : x < 0 ? 'マイナス' : x < 20 ? 'プラス' : 'プラス大')); });
    for (const c in by) { const v = pt(+c, S.tr); if (!v) continue; const own = S.got[by[c][0]].includes(+c), n = +c === 0 ? '♠A' : su(+c) === 0 ? '♠' + (rk(+c) > 10 ? 'QK' : '2・10・J') : su(+c) === S.tr ? '切' + (rk(+c) === 0 || rk(+c) > 10 ? 'QKA' : ['', '2', '', '', '', '', '', '', '', '10', 'J'][rk(+c)]) : 'ほか'; add('出_' + n + '_回'); if (own) add('出_' + n + '_自分'); }
  }
  return r;
}, +process.env.PAR || 4);
