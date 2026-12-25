// 9路盤：1手目の場所ごとの黒の勝ちやすさと、最後の差（コミは何目が釣り合うか）。
const E = require('../lib/engine.cjs')('go9', 'Go9'), jobs = require('../lib/jobs.cjs'), list = [], P = []; for (let r = 0; r <= 4; r++) for (let c = r; c <= 4; c++) P.push(r * 9 + c);
for (const p of P) list.push({ name: '1手目/' + (p % 9 + 1) + '-' + (Math.floor(p / 9) + 1), n: 80, p, g: 250 }); list.push({ name: '自由/250', n: 400, p: -1, g: 250 }, { name: '自由/1000', n: 120, p: -1, g: 1000 });
jobs(__filename, list, (j) => {
  const o = { nokomi: false }, H = [E.start()], c = {}; if (j.p >= 0) H.push(E.apply(H[0], j.p));
  while (H.length < 130 && H[H.length - 1][82] < 2) { const S = H[H.length - 1]; let m = E.run(H, o, { games: j.g, ms: 1e7 }).m; if (H.length > 44) { const q = E.own(S, 60); if (q.every((x) => Math.abs(x) > 50)) m = 81; } H.push(E.apply(S, m)); }
  const r = E.judge(H[H.length - 1], o), d = r.b - r.w; c['差_' + d] = 1; return { n: 1, 黒の勝ち: r.diff > 0 ? 1 : 0, 引き分け: r.diff === 0 ? 1 : 0, 手数: H.length - 1, 差の合計: d, ...c };
});
