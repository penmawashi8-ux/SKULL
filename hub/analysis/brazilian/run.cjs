// ブラジル式チェッカー：王さま1個は、ふつうの駒いくつ分か。先手と後手の差、いちばん多く取る決まりのはたらき。
const E = require('../lib/engine.cjs')('brazilian', 'Brazilian'), jobs = require('../lib/jobs.cjs'), rnd = (n) => Math.floor(Math.random() * n), list = [];
for (const f of [0, 1]) list.push({ name: f ? '自由' : 'ふつう', n: 120, free: !!f });
for (const m of [3, 5]) for (const x of [1, 2, 3, 4]) list.push({ name: `王${m}対${m + x}`, n: 120, m, x });
const dark = [...Array(64).keys()].filter((s) => ((s >> 3) + s) & 1);
function play(S, o, nodes, open) { const H = [S]; let r, two = 0, turn = 0; while (!(r = E.result(H, o))) { const N = H[H.length - 1], L = E.legal(N, H, o); if (!o.free && L[0] >> 12) { const A = E.legal(N, H, { free: true }); turn++; if (A.length > L.length) two++; } H.push(E.apply(N, H.length <= open ? L[rnd(L.length)] : E.run(H, { nodes, ms: 1e6 }, o).m)); } return [r, H.length - 1, turn, two]; }
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 5; g++) {
    if (!j.m) { const [w, n, t, two] = play(E.start(), { free: j.free }, 3000, 4); add('n'); add('手数', n); add(w.w < 0 ? '引き分け' : w.w ? '後手' : '先手'); add('終わり_' + w.why); add('取る番', t); add('しばり', two); continue; }
    // A は王1個とふつうの駒 m 個、B はふつうの駒 m+x 個。自分の側に散らして置き、すぐ取り合いになる形はやり直す
    let S; const a = g & 1; for (;;) { S = new Array(66).fill(0); const put = (t, p, k) => { const Z = dark.filter((s) => !S[s] && (t ? s < 32 : s > 31)); for (let i = 0; i < k; i++) { const s = Z.splice(rnd(Z.length), 1)[0]; S[s] = p + t * 4; } }; put(a, 2, 1); put(a, 1, j.m); put(a ^ 1, 1, j.m + j.x); S[64] = rnd(2); const T = S.slice(); T[64] ^= 1; if (!(E.legal(S)[0] >> 12) && E.legal(T).length && !(E.legal(T)[0] >> 12)) break; }
    const [w] = play(S, {}, 3000, 0); add('n'); add(w.w < 0 ? '引き分け' : w.w === a ? '勝ち' : '負け');
  }
  return r;
}, +process.env.PAR || 4);
