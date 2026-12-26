// タブルート（北欧の「王さま逃がし」、9×9）のルールとCPU。1732年のリンネの記録の、新しい訳に合わせた。
// 局面 S：[0..80] 盤（1 攻め 2 守り 3 王）、81 手番(0攻め 1守り)、82 駒を取らない手の数。手：from | to<<7
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, N = 9, C = 40, DIR = [[-1, 0], [1, 0], [0, -1], [0, 1]], Z1 = G.zobrist(4 * 81 + 1, 1732), Z2 = G.zobrist(4 * 81 + 1, 99887);
  const RAY = Array.from({ length: 81 }, (_, s) => DIR.map(([a, b]) => { const o = []; let r = ((s / 9) | 0) + a, c = s % 9 + b; while (r >= 0 && r < N && c >= 0 && c < N) { o.push(r * 9 + c); r += a; c += b; } return o; }));
  const EDGE = Array.from({ length: 81 }, (_, s) => { const r = (s / 9) | 0, c = s % 9; return r === 0 || c === 0 || r === 8 || c === 8; });
  const ATT = [3, 4, 5, 13, 27, 36, 45, 37, 35, 44, 53, 43, 75, 76, 77, 67], DEF = [22, 31, 49, 58, 38, 39, 41, 42];
  const start = () => { const S = new Array(83).fill(0); for (const s of ATT) S[s] = 1; for (const s of DEF) S[s] = 2; S[C] = 3; return S; };
  const exit = (s) => EDGE[s];
  function gen(b, t) {
    const out = [];
    for (let s = 0; s < 81; s++) { const p = b[s]; if (!p || (p > 1 ? 1 : 0) !== t) continue; for (const l of RAY[s]) for (const x of l) { if (b[x] || (x === C && p !== 3)) break; out.push(s | x << 7); } }
    return out;
  }
  /** x へ動いた駒が取る駒。王は、玉座では4方、玉座のとなりでは残り3方、ほかでは2方をふさぐと取れる */
  function took(b, x) {
    const p = b[x], t = p > 1 ? 1 : 0, out = [];
    for (const l of RAY[x]) {
      const e = l[0]; if (e === undefined || !b[e] || (b[e] > 1 ? 1 : 0) === t) continue;
      if (b[e] === 3) { if (e === C) { if (RAY[C].every((r) => b[r[0]] === 1)) out.push(e); } else if (RAY[e].some((r) => r[0] === C)) { if (RAY[e].every((r) => r[0] === C || b[r[0]] === 1)) out.push(e); } else if (l[1] !== undefined && b[l[1]] === 1) out.push(e); continue; }
      const f = l[1]; if (f === undefined) continue; if ((b[f] && (b[f] > 1 ? 1 : 0) === t) || (f === C && !b[C])) out.push(e);
    }
    return out;
  }
  const legal = (S) => gen(S, S[81]);
  function apply(S, m) { const A = S.slice(), f = m & 127, x = m >> 7; A[x] = A[f]; A[f] = 0; const c = took(A, x); for (const e of c) A[e] = 0; A[81] ^= 1; A[82] = c.length ? 0 : S[82] + 1; return A; }
  /** 王が次の手で外に出られる道の数 */
  function ways(b) { const k = b.indexOf(3); if (k < 0) return 0; let n = 0; for (const l of RAY[k]) for (const x of l) { if (b[x]) break; if (exit(x)) { n++; break; } } return n; }
  function result(H) {
    const S = H[H.length - 1], k = S.indexOf(3, 0); if (k < 0 || k > 80) return { w: 0, why: 'king' }; if (exit(k)) return { w: 1, why: 'out' };
    if (!legal(S).length) return { w: S[81] ^ 1, why: 'stuck' }; if (S[82] >= 100) return { w: -1, why: 'long' };
    if (S[82] >= 8) { const q = S.slice(0, 82).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[82]; i -= 2) if (H[i].slice(0, 82).join() === q) n++; if (n >= 3) return { w: -1, why: 'rep' }; }
    return null;
  }
  // 形勢の重み：守りの駒、攻めの駒、王の動ける広さ、王のとなりの攻め、2手で出られる道、ななめのかべ、はし寄りの攻め
  const W0 = { d: 46, a: 26, mob: 5, near: 16, two: 13, diag: 9, base: 48 }, WA = { d: 59, a: 66, mob: 12, near: 25, two: 16, diag: 8, base: 48 };   // 攻めの番に考えるときは WA
  function board(S, W) {
    W = W || W0;
    const b = new Int8Array(81), st = []; let t = S[81], k = -1; for (let i = 0; i < 81; i++) { b[i] = S[i]; if (b[i] === 3) k = i; }
    const P = {
      k1: 0, k2: 0, qleft: 0, check: () => false, stuck: (ply) => -G.MATE + ply,
      gen(c) { if (!c) return gen(b, t); return []; },
      order(m) { const f = m & 127, x = m >> 7, p = b[f]; if (p === 3) return exit(x) ? 9000 : 5; b[f] = 0; b[x] = p; const c = took(b, x); b[x] = 0; b[f] = p; let v = 0; for (const e of c) v += b[e] === 3 ? 9000 : 100; return v; },
      make(m) { const f = m & 127, x = m >> 7, p = b[f]; b[f] = 0; b[x] = p; if (p === 3) k = x; const c = took(b, x).map((e) => [e, b[e]]); st.push([m, c, P.k1, P.k2]); P.k1 ^= Z1[p * 81 + f] ^ Z1[p * 81 + x] ^ Z1[324]; P.k2 ^= Z2[p * 81 + f] ^ Z2[p * 81 + x] ^ Z2[324]; for (const [e, q] of c) { b[e] = 0; if (q === 3) k = -1; P.k1 ^= Z1[q * 81 + e]; P.k2 ^= Z2[q * 81 + e]; } t ^= 1; return true; },
      undo() { const [m, c, u, v] = st.pop(), f = m & 127, x = m >> 7; t ^= 1; for (const [e, q] of c) { b[e] = q; if (q === 3) k = e; } b[f] = b[x]; b[x] = 0; if (b[f] === 3) k = f; P.k1 = u; P.k2 = v; },
      over(ply) { if (k < 0) return t ? -G.MATE + ply : G.MATE - ply; if (exit(k)) return t ? G.MATE - ply : -G.MATE + ply; return null; },
      value() {                                                     // 守りから見た点
        let a = 0, d = 0; for (let s = 0; s < 81; s++) { if (b[s] === 1) a++; else if (b[s] === 2) d++; } let v = d * W.d - a * W.a + W.base;
        let open = 0, mob = 0, near = 0; for (const l of RAY[k]) { let i = 0; for (; i < l.length; i++) { if (b[l[i]]) break; mob++; } if (i === l.length) open++; if (l.length && b[l[0]] === 1) near++; }
        if (open) v += t === 1 ? 5000 : open > 1 ? 1500 : 60; v += mob * W.mob - near * W.near;
        // 王が1手動いた先から、外に出られる道があるか
        let two = 0; for (const l of RAY[k]) for (const x of l) { if (b[x]) break; for (const r of RAY[x]) { if (r.includes(k)) continue; let i = 0; while (i < r.length && !b[r[i]]) i++; if (i === r.length) two++; } } v += Math.min(two, 6) * W.two;
        for (let q = 0; q < 4; q++) { let g = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const s = [r * 9 + c, r * 9 + 8 - c, (8 - r) * 9 + c, (8 - r) * 9 + 8 - c][q]; if (b[s] === 1) g++; } v -= Math.min(g, 3) * W.diag; }
        return t ? v : -v;
      },
    };
    for (let s = 0; s < 81; s++) if (b[s]) { P.k1 ^= Z1[b[s] * 81 + s]; P.k2 ^= Z2[b[s] * 81 + s]; } if (t) { P.k1 ^= Z1[324]; P.k2 ^= Z2[324]; } return P;
  }
  const LV = [null, { depth: 1, noise: 90, ms: 400 }, { depth: 2, noise: 22, ms: 800 }, { depth: 4, ms: 1000 }, { ms: 2800 }];
  const run = (H, o) => { const S = H[H.length - 1]; return G.search(board(S, o.W || (S[81] ? W0 : WA)), { ...o, past: H.slice(-30, -1).map((x) => board(x).k1) }); };
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 4) Object.assign(o, { noise: 12, depth: 2 }); return run(H, o).m; }
  root.Tablut = { start, turn: (S) => S[81], legal, apply, result, think, run, board, ways, EDGE, C, LV, W0, WA, took: (S, m) => { const A = S.slice(0, 81); A[m >> 7] = A[m & 127]; A[m & 127] = 0; return took(A, m >> 7); }, steps: (m) => [m & 127, m >> 7], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
