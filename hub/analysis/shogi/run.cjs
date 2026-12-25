// 将棋の駒落ちは、どれくらいのハンデか。上手（後手）の駒をはずし、上手から指す。読みの深さに差をつけて、何手ぶんの読みと釣り合うかも見る。
const E = require('../lib/engine.cjs')('shogi', 'Shogi'), jobs = require('../lib/jobs.cjs');
const H0 = { 平手: [], 香落ち: [8], 角落ち: [16], 飛車落ち: [10], 飛香落ち: [10, 8], 二枚落ち: [10, 16], 四枚落ち: [10, 16, 0, 8], 六枚落ち: [10, 16, 0, 8, 1, 7] }, list = [];
for (const h in H0) list.push({ name: h + '/2-2', n: 240, h, a: 2, b: 2 }); for (const h of ['角落ち', '飛車落ち', '二枚落ち', '四枚落ち', '六枚落ち']) { list.push({ name: h + '/3-2', n: 100, h, a: 3, b: 2 }); list.push({ name: h + '/3-1', n: 200, h, a: 3, b: 1 }); } list.push({ name: '平手/3-2', n: 100, h: '平手', a: 3, b: 2 }, { name: '平手/3-1', n: 100, h: '平手', a: 3, b: 1 }, { name: '平手/1-1', n: 400, h: '平手', a: 1, b: 1 }, { name: '平手/3-3', n: 160, h: '平手', a: 3, b: 3 });
jobs(__filename, list, (j, i) => {
  const S = E.start({}); for (const s of H0[j.h]) S[s] = 0; const T = S.length - 1; if (j.h !== '平手') S[T] = 1; else if (j.a !== j.b && i & 1) S[T] = 1;   // 上手＝後手側（上）。平手で強さに差があるときは、先後を半分ずつ
  const H = [S]; let r, drop = 0; while (!(r = E.result(H, {})) && H.length < 320) { const t = E.turn(H[H.length - 1]), m = E.run(H, { depth: t ? j.a : j.b, ms: 1e7, noise: H.length < 12 ? 60 : 15 }).m; if ((m & 127) >= E.N) drop++; H.push(E.apply(H[H.length - 1], m)); }
  return { n: 1, 上手の勝ち: r && r.w === 1 ? 1 : 0, 引き分け: !r || r.w < 0 ? 1 : 0, 手数: H.length - 1, 打つ手: drop };
});
