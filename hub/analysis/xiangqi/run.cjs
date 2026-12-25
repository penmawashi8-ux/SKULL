// 中国象棋：砲と馬はどちらが強いか。駒は兵いくつ分か。片方の駒をはずして、同じCPUどうしで戦わせる。
const E = require('../lib/engine.cjs')('xiangqi', 'Xiangqi'), jobs = require('../lib/jobs.cjs'), NM = ['', '帥', '仕', '相', '馬', '車', '砲', '兵'], list = [{ name: '五分', n: 300, a: [], b: [] }];
for (const p of [2, 3, 4, 5, 6, 7]) list.push({ name: NM[p] + '抜き', n: 120, a: [p], b: [] }); list.push({ name: '馬対砲', n: 300, a: [4], b: [6] }, { name: '馬馬対砲砲', n: 150, a: [4, 4], b: [6, 6] }, { name: '車対馬砲', n: 150, a: [5], b: [4, 6] }, { name: '車対砲砲', n: 150, a: [5], b: [6, 6] }, { name: '車対馬馬', n: 150, a: [5], b: [4, 4] });
jobs(__filename, list, (j, i) => {
  const S = E.start(), a = i & 1, take = (p, s) => { const o = []; for (let q = 0; q < 90; q++) if (S[q] === p + s * 8) o.push(q); S[o[Math.floor(Math.random() * o.length)]] = 0; }; j.a.forEach((p) => take(p, a)); j.b.forEach((p) => take(p, a ^ 1));   // a 側が j.a をはずす
  const H = [S]; let r; while (!(r = E.result(H)) && H.length < 260) H.push(E.apply(H[H.length - 1], E.run(H, { depth: 2, ms: 1e7, noise: H.length < 9 ? 50 : 10 }).m)); const w = r ? r.w : -1;
  return { n: 1, 勝ち: w === a ? 1 : 0, 引き分け: w < 0 ? 1 : 0, 紅の勝ち: w === 0 ? 1 : 0, 手数: H.length - 1, ['終わり方_' + (r ? r.why : 'long')]: 1 };
}, +process.env.PAR || 4);
