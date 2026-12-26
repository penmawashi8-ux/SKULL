// チャトランガ：駒の値を、駒をへらした対局の勝ち負けから見積もる。ふつうの対局の終わり方も数える。
const E = require('../lib/engine.cjs')('chaturanga', 'Chaturanga'), jobs = require('../lib/jobs.cjs'), NM = { 1: '兵', 2: '馬', 3: '象', 4: '車', 5: '大臣' }, rnd = (n) => Math.floor(Math.random() * n);
const list = [{ name: 'ふつう', n: 100 }, { name: '駒おち', n: 700, odds: true }];
function play(S, nodes) { const H = [S]; let r; while (!(r = E.result(H))) { const L = E.legal(H[H.length - 1]), k = H.length <= 4; H.push(E.apply(H[H.length - 1], k ? L[rnd(L.length)] : E.run(H, { nodes, ms: 1e6 }).m)); } return [r, H.length - 1, H]; }
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 6; g++) {
    const S = E.start(); let key = '';
    if (j.odds) {                                     // 両方から、でたらめに駒をぬく。ぬいた数の差（白−黒）と結果を記録する
      const d = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; for (const t of [0, 1]) for (let s = 0; s < 64; s++) { const p = S[s]; if (!p || p >> 3 !== t || (p & 7) === 6) continue; if (Math.random() < ((p & 7) === 1 ? 0.18 : 0.28)) { S[s] = 0; d[p & 7] += t ? 1 : -1; } }
      key = [1, 2, 3, 4, 5].map((q) => d[q]).join();
    }
    const [w, n] = play(S, 1200); if (j.odds) { add(key + '|' + w.w); continue; } add('n'); add('手数', n); add(w.w < 0 ? '引き分け' : w.w ? '黒' : '白'); add('終わり_' + w.why);
  }
  return r;
}, +process.env.PAR || 4);
