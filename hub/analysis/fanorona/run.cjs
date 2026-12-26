// ファノロナ：初手の5つの手、1手で取れる数、続けて取る手と止める手、いちばん多く取る手はよい手か
const E = require('../lib/engine.cjs')('fanorona', 'Fanorona'), jobs = require('../lib/jobs.cjs'), sq = (c) => 'abcdefghi'[c % 9] + (5 - ((c / 9) | 0)), name = (m) => sq(m & 63) + '-' + sq(m >> 6 & 63) + ['', 'A', 'W'][m >> 12], F = E.legal(E.start());
const list = [{ name: '強い同士', n: 60, a: 1500, b: 1500, stat: 1 }, { name: '浅い同士', n: 40, a: 100, b: 100, stat: 1 }, { name: 'いちばん多く取る', n: 40, a: 0, b: 1500 }, { name: 'いちばん多く取る対浅い', n: 40, a: 0, b: 100 }, { name: '続けない', n: 40, a: -1, b: 100 }]; F.forEach((m, k) => list.push({ name: '初手_' + name(m), n: 40, a: 1500, b: 1500, first: m }));
/** 番の全部の道すじから、いちばん多く取るものを選ぶ（続けない＝1回だけ取る） */
function greedy(S, one) { let b = null; const go = (T, h, n) => { if (h.length && (!b || n + Math.random() * 0.1 > b.n)) b = { n: n + Math.random() * 0.1, h: h.slice() }; if (T[45] !== S[45]) return; if (one && h.length) return; for (const m of E.legal(T)) { if (m === 'pass') continue; const k = E.taken(T, m).length; h.push(m); go(E.apply(T, m), h, n + k); h.pop(); } }; go(S, [], 0); return b.h; }
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 4; g++) {
    const al = j.first ? 0 : g & 1, H = [E.start()]; let z, turn = 0;
    while (!(z = E.result(H))) {
      const S = H[H.length - 1], me = S[45] === al, cap = me ? j.a : j.b; let hops; turn++;
      if (turn === 1 && j.first) hops = [j.first]; else if (turn <= (j.first ? 3 : 3)) { const L = E.legal(S); hops = [L[Math.floor(Math.random() * L.length)]]; } else hops = cap > 0 || !(E.legal(S)[0] >> 12) ? E.run(H, { depth: 8, nodes: cap > 0 ? cap : me ? j.b : j.a, ms: 1e7 }).hops : greedy(S, cap < 0);   // 取れない番は、相手と同じ強さで考える
      let T = S, n = 0; for (const m of hops) { n += E.taken(T, m).length; T = E.apply(T, m); H.push(T); if (E.result(H)) break; } if (T[45] === S[45] && !E.result(H)) { T = E.apply(T, 'pass'); H.push(T); if (j.stat) add('止めた'); }
      if (j.stat && turn > 3) { add('番'); if (n) { add('取った番'); add('取った数', n); add(n >= 5 ? '5個以上' : n + '個'); add('続けた' + Math.min(4, hops.length)); for (const m of hops) add(m >> 12 === 1 ? '近づく' : '離れる'); } }
    }
    add('n'); add('番数', turn); if (z.w < 0) add('引き分け'); else { if (z.w === al) add('勝ち'); add(z.w ? '黒勝ち' : '白勝ち'); }
  } return r;
}, +process.env.PAR || 4);
