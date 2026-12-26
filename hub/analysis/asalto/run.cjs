// アサルト：兵と将校のどちらが有利か。兵が横に動けるか、読みの深さ、わざと取らせる手の数
const E = require('../lib/engine.cjs')('asalto', 'Asalto'), jobs = require('../lib/jobs.cjs'), list = [];
for (const [k, side] of [['前だけ', false], ['横も', true]]) for (const d of [60, 600, 4000]) list.push({ name: `${k}_${d}対${d}`, n: d > 1000 ? 60 : 50, side, a: d, b: d, stat: d > 1000 });
list.push({ name: '前だけ_60対4000', n: 40, side: false, a: 60, b: 4000 }, { name: '前だけ_4000対60', n: 40, side: false, a: 4000, b: 60 });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; }, opt = { side: j.side };
  for (let g = 0; g < 2; g++) {
    const H = [E.start()]; let z, half = 0; while (!(z = E.result(H, opt))) { const S = H[H.length - 1], L = E.legal(S, H, opt); let hops; if (H.length < 5) hops = [L[Math.floor(Math.random() * L.length)]]; else hops = E.run(H, { depth: 9, nodes: S[33] ? j.b : j.a, ms: 1e7 }, opt).hops; for (const m of hops) { H.push(E.apply(H[H.length - 1], m)); if (E.result(H, opt)) break; } if (!half && E.held(H[H.length - 1]) >= 5) { half = 1; add('5点入った'); const lost = 24 - E.men(H[H.length - 1]); add('5点時の損', lost); r._l = lost; } }
    const S = H[H.length - 1], w = z.w ? '将校' : '兵'; add('n'); add(w); add('終_' + z.why); add('手数', H.length - 1); add('取られた', 24 - E.men(S)); if (!z.w) { add('兵勝ちの損', 24 - E.men(S)); } delete r._l;
  } return r;
}, +process.env.PAR || 4);
