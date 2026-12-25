// はさみ将棋のルールとCPU。
// 局面 S：[0..80] 盤（0=空 1=歩〔先手・下〕 2=と〔後手・上〕）、81 手番。取った数は、残りの枚数から分かる
// 手：from | to<<7
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, Z1 = G.zobrist(3 * 81 + 1, 555), Z2 = G.zobrist(3 * 81 + 1, 9191);
  const RAY = Array.from({ length: 81 }, (_, s) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dr, dc]) => { const a = []; let r = Math.floor(s / 9), c = s % 9; for (;;) { r += dr; c += dc; if (r < 0 || r > 8 || c < 0 || c > 8) return a; a.push(r * 9 + c); } }));
  // かど：そのマスと、となりの2マス
  const CORNER = [[0, 1, 9], [8, 7, 17], [72, 63, 73], [80, 79, 71]];
  const start = () => { const S = new Array(82).fill(0); for (let i = 0; i < 9; i++) { S[i] = 2; S[72 + i] = 1; } return S; };
  function gen(b, t, caps) { const out = []; for (let s = 0; s < 81; s++) if (b[s] === t + 1) for (const l of RAY[s]) for (const x of l) { if (b[x]) break; if (!caps || takes(b, t, s, x).length) out.push(s | x << 7); } return out; }
  /** f から to へ動いたときに取れるマス */
  function takes(b, t, f, to) {
    const me = t + 1, he = 2 - t, got = [], was = b[f]; b[f] = 0; b[to] = me;
    for (const l of RAY[to]) { let n = 0; while (n < l.length && b[l[n]] === he) n++; if (n && n < l.length && b[l[n]] === me) for (let i = 0; i < n; i++) got.push(l[i]); }
    for (const [c, x, y] of CORNER) if (b[c] === he && b[x] === me && b[y] === me && (x === to || y === to) && !got.includes(c)) got.push(c);
    b[to] = 0; b[f] = was; return got;
  }
  const legal = (S) => gen(S, S[81]);
  function apply(S, m) { const A = S.slice(), t = S[81], f = m & 127, to = m >> 7, k = takes(A, t, f, to); A[to] = A[f]; A[f] = 0; for (const x of k) A[x] = 0; A[81] = t ^ 1; return A; }
  const count = (S) => { let a = 0, b = 0; for (let i = 0; i < 81; i++) { if (S[i] === 1) a++; else if (S[i] === 2) b++; } return [a, b]; };
  /** 決着。直前に動いたのは turn^1。3枚差は、相手が次の手で取り返せなかったときに決まる */
  function decided(n, t, all) {
    const got = [9 - n[1], 9 - n[0]];
    if (all) return n[0] <= 1 ? 1 : n[1] <= 1 ? 0 : -1;
    if (got[0] >= 5) return 0; if (got[1] >= 5) return 1;
    return got[t] - got[t ^ 1] >= 3 ? t : -1;
  }
  function result(H, opt) {
    const S = H[H.length - 1], n = count(S), w = decided(n, S[81], opt.all);
    if (w >= 0) return { w, why: opt.all ? 'all' : 9 - n[w ^ 1] >= 5 ? 'five' : 'three' };
    if (!legal(S).length) return { w: S[81] ^ 1, why: 'stuck' };
    const k = S.join(); let c = 0; for (let i = H.length - 1; i >= 0; i -= 2) if (H[i].join() === k) c++;
    return c >= 4 ? { w: -1, why: 'rep' } : H.length > 300 ? { w: -1, why: 'long' } : null;
  }
  function board(S, opt) {
    const b = new Int8Array(81), st = [], n = count(S); let t = S[81]; for (let i = 0; i < 81; i++) b[i] = S[i];
    const P = {
      k1: 0, k2: 0, gen: (c) => gen(b, t, c), order: (m) => takes(b, t, m & 127, m >> 7).length * 100, check: () => false, stuck: (ply) => -G.MATE + ply,
      make(m) {
        const f = m & 127, to = m >> 7, k = takes(b, t, f, to), x = (s, a, c) => { P.k1 ^= Z1[a * 81 + s] ^ Z1[c * 81 + s]; P.k2 ^= Z2[a * 81 + s] ^ Z2[c * 81 + s]; };
        st.push([m, k, P.k1, P.k2]); b[to] = t + 1; b[f] = 0; x(f, t + 1, 0); x(to, 0, t + 1); for (const s of k) { b[s] = 0; x(s, 2 - t, 0); } n[t ^ 1] -= k.length; t ^= 1; P.k1 ^= Z1[243]; P.k2 ^= Z2[243]; return true;
      },
      undo() { const [m, k, a, c] = st.pop(); t ^= 1; b[m & 127] = t + 1; b[m >> 7] = 0; for (const s of k) b[s] = 2 - t; n[t ^ 1] += k.length; P.k1 = a; P.k2 = c; },
      over(ply) { const w = decided(n, t, opt.all); return w < 0 ? null : w === t ? G.MATE - ply : -G.MATE + ply; },
      value() {                                          // 枚数の差、動ける広さ、となりどうしのつながり
        let v = (n[0] - n[1]) * 100;
        for (let s = 0; s < 81; s++) { const p = b[s]; if (!p) continue; const g = p === 1 ? 1 : -1, c = s % 9, r = Math.floor(s / 9); let q = 0; for (const l of RAY[s]) if (l.length) { const x = b[l[0]]; if (x === p) q += 3; else if (!x) q += 1; } q += Math.min(4, p === 1 ? 8 - r : r) * 2; if ((c === 0 || c === 8) && (r === 0 || r === 8)) q -= 6; v += g * q; }
        return t ? -v : v;
      },
    };
    for (let s = 0; s < 81; s++) { P.k1 ^= Z1[b[s] * 81 + s]; P.k2 ^= Z2[b[s] * 81 + s]; } if (t) { P.k1 ^= Z1[243]; P.k2 ^= Z2[243]; }
    return P;
  }
  const LV = [null, { depth: 1, noise: 60, ms: 400 }, { depth: 2, noise: 14, ms: 700 }, { depth: 4, ms: 1000 }, { ms: 2400 }];
  function run(H, opt, o) { return G.search(board(H[H.length - 1], opt), { ...o, past: H.slice(-40, -1).map((S) => board(S, opt).k1) }); }
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 7) Object.assign(o, { noise: 5, depth: 2 }); return run(H, opt, o).m; }
  root.Hasami = { start, turn: (S) => S[81], legal, apply, result, think, run, takes, count, steps: (m) => [m & 127, m >> 7], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
