// 闘獣棋：いちばん大事な動物はどれか。1匹はずした側の勝率を、8匹ぶん比べる。
const E = require('../lib/engine.cjs')('jungle', 'Jungle'), jobs = require('../lib/jobs.cjs'), NM = ['', 'ねずみ', 'ねこ', 'いぬ', 'おおかみ', 'ひょう', 'とら', 'ライオン', 'ぞう'], list = [{ name: '五分', n: 300, p: 0 }];
for (let p = 1; p < 9; p++) list.push({ name: NM[p], n: 150, p }); list.push({ name: 'ねずみ対ぞう', n: 150, p: 1, q: 8 }, { name: 'とら対ぞう', n: 150, p: 6, q: 8 });
jobs(__filename, list, (j, i) => {
  const S = E.start(), a = i & 1; if (j.p) S[S.indexOf(j.p + a * 8)] = 0; if (j.q) S[S.indexOf(j.q + (a ^ 1) * 8)] = 0;
  const H = [S]; let r; while (!(r = E.result(H)) && H.length < 300) H.push(E.apply(H[H.length - 1], E.run(H, { depth: 4, ms: 1e7, noise: H.length < 9 ? 60 : 8 }).m)); const w = r ? r.w : -1;
  return { n: 1, 勝ち: w === a ? 1 : 0, 引き分け: w < 0 ? 1 : 0, 先手の勝ち: w === 0 ? 1 : 0, 手数: H.length - 1, ['終わり方_' + (r ? r.why : 'long')]: 1 };
}, +process.env.PAR || 4);
