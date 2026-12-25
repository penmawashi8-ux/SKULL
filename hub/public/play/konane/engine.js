// コナネ（ハワイの石取り）のルールとCPU。
// 局面 S：[0..n²-1] 盤（1黒 2白 0空き）、n² 手番(0黒 1白)、n²+1 はじめの石を取った数（2で本番）。n は 8 か 6
// 手：はじめの2手は 128 | 取るマス、ふだんは from | to<<8（同じ向きに続けて飛ぶ）
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, Z1 = G.zobrist(3 * 64 + 1, 21), Z2 = G.zobrist(3 * 64 + 1, 987), DIR = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const size = (S) => (S.length > 50 ? 8 : 6), T = {};
  for (const n of [6, 8]) T[n] = Array.from({ length: n * n }, (_, s) => DIR.map(([a, b]) => { const o = []; let r = ((s / n) | 0) + a, c = s % n + b; while (r >= 0 && r < n && c >= 0 && c < n) { o.push(r * n + c); r += a; c += b; } return o; }));
  const start = (opt) => { const n = opt && opt.small ? 6 : 8, S = Array.from({ length: n * n }, (_, s) => (((s / n) | 0) + s % n) % 2 ? 2 : 1); S.push(0, 0); return S; };
  /** はじめに黒が取れるのは、まん中の2つか、かどの黒石 */
  const first = (n) => { const o = []; for (const [r, c] of [[0, 0], [0, n - 1], [n - 1, 0], [n - 1, n - 1], [n / 2, n / 2], [n / 2 - 1, n / 2 - 1], [n / 2 - 1, n / 2], [n / 2, n / 2 - 1]]) if ((r + c) % 2 === 0) o.push(128 | r * n + c); return o; };
  function gen(b, t, n) {
    const me = t + 1, op = 2 - t, out = [], A = T[n], N = n * n;
    for (let s = 0; s < N; s++) if (b[s] === me) for (const ray of A[s]) for (let i = 1; i < ray.length; i += 2) { if (b[ray[i - 1]] !== op || b[ray[i]]) break; out.push(s | ray[i] << 8); }
    return out;
  }
  function legal(S) {
    const n = size(S), N = n * n; if (S[N + 1] === 0) return first(n);
    if (S[N + 1] === 1) { const e = S.indexOf(0); return T[n][e].filter((r) => r.length).map((r) => 128 | r[0]); } return gen(S, S[N], n);
  }
  const between = (m, n) => { const f = m & 255, x = m >> 8, d = Math.abs(x - f) >= n ? n : 1, g = x > f ? d : -d, o = []; for (let s = f + g; s !== x + g; s += 2 * g) o.push(s); return o; };
  function apply(S, m) { const n = size(S), N = n * n, A = S.slice(); if (m < 256 && m & 128) { A[m & 127] = 0; A[N + 1]++; } else { A[m >> 8] = A[m & 255]; A[m & 255] = 0; for (const s of between(m, n)) A[s] = 0; } A[N] ^= 1; return A; }
  const result = (H) => { const S = H[H.length - 1]; return legal(S).length ? null : { w: S[size(S) ** 2] ^ 1, why: 'stuck' }; };
  function board(S) {
    const n = size(S), N = n * n, b = new Int8Array(N), st = []; let t = S[N]; for (let i = 0; i < N; i++) b[i] = S[i]; const flip = (s, p) => { P.k1 ^= Z1[p * 64 + s]; P.k2 ^= Z2[p * 64 + s]; };
    const P = {
      k1: 0, k2: 0, gen: (c) => (c ? [] : gen(b, t, n)), order: () => 0, check: () => false, stuck: (ply) => -G.MATE + ply,
      make(m) { const f = m & 255, x = m >> 8, a = between(m, n), p = b[f]; st.push([m, a, P.k1, P.k2]); b[f] = 0; b[x] = p; flip(f, p); flip(x, p); for (const s of a) { flip(s, b[s]); b[s] = 0; } P.k1 ^= Z1[192]; P.k2 ^= Z2[192]; t ^= 1; return true; },
      undo() { const [m, a, u, v] = st.pop(); t ^= 1; b[m & 255] = b[m >> 8]; b[m >> 8] = 0; for (const s of a) b[s] = 2 - t; P.k1 = u; P.k2 = v; },
      /** 動ける手の数と、動ける石の数。同じ石の手は、1つ指すと消えやすいので軽くみる */
      value() { const c = [0, 0]; for (const q of [0, 1]) { const me = q + 1, op = 2 - q; for (let s = 0; s < N; s++) if (b[s] === me) { let k = 0; for (const ray of T[n][s]) if (ray.length > 1 && b[ray[0]] === op && !b[ray[1]]) k++; if (k) c[q] += 20 + 6 * k; } } return c[t] - c[t ^ 1] - 3; },
    };
    for (let s = 0; s < N; s++) if (b[s]) flip(s, b[s]); if (t) { P.k1 ^= Z1[192]; P.k2 ^= Z2[192]; } return P;
  }
  const LV = [null, { depth: 1, noise: 60, ms: 300 }, { depth: 2, noise: 14, ms: 500 }, { ms: 800, depth: 6 }, { ms: 2400 }];
  const run = (H, o) => G.search(board(H[H.length - 1]), { ...o, rep: false });
  function think(H, opt, level) { const S = H[H.length - 1], L = legal(S); if (L[0] & 128 && L[0] < 256) return L[Math.floor(Math.random() * L.length)]; const o = { ...LV[level] }; if (level > 2 && H.length < 6) Object.assign(o, { depth: 4, noise: 6 }); return run(H, o).m; }
  root.Konane = { start, turn: (S) => S[size(S) ** 2], legal, apply, result, think, run, size, between, steps: (m) => (m < 256 && m & 128 ? [m & 127] : [m & 255, m >> 8]), LV, validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
