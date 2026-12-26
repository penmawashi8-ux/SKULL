// スラカルタ（ジャワ島の盤ゲーム）のルールとCPU。盤は6×6。
// 局面 S：[0..35] 盤（1先手 2後手）、36 手番、37 取らない手の数。手：from | to<<6 | 取る<<12
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, N = 36, all = Array.from({ length: N }, (_, i) => i), Z1 = G.zobrist(3 * N + 1, 1970), Z2 = G.zobrist(3 * N + 1, 3691), LONG = 80;
  const ADJ = all.map((s) => all.filter((x) => x !== s && Math.abs(((x / 6) | 0) - ((s / 6) | 0)) < 2 && Math.abs(x % 6 - s % 6) < 2));
  /** 線 a と 5-a を角の輪でつないだ、ひとまわり24点の道。6点ごとに角の輪を1つ通る */
  const ring = (a) => { const o = [], e = 5 - a; for (let i = 0; i < 6; i++) o.push(a * 6 + i); for (let i = 0; i < 6; i++) o.push(i * 6 + e); for (let i = 5; i >= 0; i--) o.push(e * 6 + i); for (let i = 5; i >= 0; i--) o.push(i * 6 + a); return o; };
  const RING = [ring(1), ring(2)], WAY = all.map((s) => { const o = []; for (const g of RING) g.forEach((x, i) => { if (x === s) for (const d of [1, -1]) o.push(Array.from({ length: 24 }, (_, k) => [g[(i + d * (k + 1) + 48) % 24], loops(i, d, k + 1)])); }); return o; });
  function loops(i, d, k) { let n = 0; for (let j = 0; j < k; j++) { const a = (i + d * j + 48) % 24, b = (a + d + 24) % 24; if (((a / 6) | 0) !== ((b / 6) | 0)) n++; } return n; }
  const start = () => all.map((s) => (s < 12 ? 2 : s > 23 ? 1 : 0)).concat([0, 0]);
  /** s の駒が取れる相手。角の輪を1つ以上通り、はじめに当たった駒が敵なら取れる。自分のいた点は空いているとみる */
  function hits(b, s, out) { const me = b[s], o = []; for (const w of WAY[s]) for (let k = 0; k < 24; k++) { const x = w[k][0]; if (x === s || !b[x]) continue; if (b[x] !== me && w[k][1] > 0 && !o.includes(x)) { o.push(x); if (out) out.push([x, w.slice(0, k + 1).map((z) => z[0]), w[k][1]]); } break; } return o; }
  function gen(b, t, caps) { const o = []; for (let s = 0; s < N; s++) if (b[s] === t + 1) { if (WAY[s].length) for (const x of hits(b, s)) o.push(s | x << 6 | 4096); if (!caps) for (const x of ADJ[s]) if (!b[x]) o.push(s | x << 6); } return o; }
  const legal = (S) => gen(S, S[36], false);
  function apply(S, m) { const T = S.slice(); T[m >> 6 & 63] = T[m & 63]; T[m & 63] = 0; T[36] ^= 1; T[37] = m >> 12 ? 0 : S[37] + 1; return T; }
  const count = (S, c) => { let n = 0; for (let s = 0; s < N; s++) if (S[s] === c) n++; return n; };
  function result(H) {
    const S = H[H.length - 1], a = count(S, 1), b = count(S, 2); if (!a || !b) return { w: a ? 0 : 1, why: 'all' }; if (!legal(S).length) return { w: S[36] ^ 1, why: 'stuck' }; const w = a === b ? -1 : a > b ? 0 : 1; if (S[37] >= LONG) return { w, why: 'long' };
    if (S[37] >= 8) { const k = S.slice(0, 37).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[37]; i -= 2) if (H[i].slice(0, 37).join() === k) n++; if (n >= 3) return { w, why: 'rep' }; } return null;
  }
  const threat = (S, t) => new Set(gen(S, t, true).map((m) => m >> 6 & 63)).size;
  const LINE = all.map((s) => (WAY[s].length ? (WAY[s].length / 2) : 0));                 // 0=角の4点（線に乗らない）、1、2=2本の道が交わる点
  function board(S, w) {
    w = w || WT; const b = new Int8Array(N), st = [], n = [0, 0, 0]; let t = S[36]; for (const i of all) { b[i] = S[i]; n[b[i]]++; }
    const P = {
      k1: 0, k2: 0, gen: (c) => gen(b, t, c), order: (m) => (m >> 12 ? 5000 : 0), check: () => false, stuck: (ply) => -G.MATE + ply, over: (ply) => (!n[t + 1] ? -G.MATE + ply : !n[2 - t] ? G.MATE - ply : null), draw: () => 0,
      make(m) { const f = m & 63, x = m >> 6 & 63, p = b[f], c = b[x]; st.push([m, c, P.k1, P.k2]); const h = (q, s) => { P.k1 ^= Z1[q * N + s]; P.k2 ^= Z2[q * N + s]; }; h(p, f); h(p, x); if (c) { h(c, x); n[c]--; } b[x] = p; b[f] = 0; t ^= 1; P.k1 ^= Z1[3 * N]; P.k2 ^= Z2[3 * N]; return true; },
      undo() { const [m, c, u, v] = st.pop(), f = m & 63, x = m >> 6 & 63; t ^= 1; b[f] = b[x]; b[x] = c; if (c) n[c]++; P.k1 = u; P.k2 = v; },
      value() { const me = t + 1; let v = (n[me] - n[3 - me]) * 100; for (let s = 0; s < N; s++) if (b[s]) { let q = w.line * LINE[s]; if (w.reach && LINE[s]) for (const x of WAY[s]) { let k = 0; while (k < 24 && (x[k][0] === s || !b[x[k][0]])) k++; const L = k < 24 ? x[k][1] : 4; q += w.reach * Math.min(L, 2); if (k < 24 && L && b[x[k][0]] !== b[s]) q += w.aim; } v += b[s] === me ? q : -q; } return Math.round(v); },
    };
    for (const s of all) if (b[s]) { P.k1 ^= Z1[b[s] * N + s]; P.k2 ^= Z2[b[s] * N + s]; } if (t) { P.k1 ^= Z1[3 * N]; P.k2 ^= Z2[3 * N]; } return P;
  }
  const WT = { line: 6, reach: 3, aim: 4 };
  const LV = [null, { depth: 1, noise: 200, ms: 300 }, { depth: 2, noise: 50, ms: 500 }, { ms: 700, depth: 5 }, { ms: 2200 }];
  const run = (H, o) => G.search(board(H[H.length - 1], o.w), { ...o, past: H.slice(-60, -1).map((S) => board(S).k1) });
  function think(H, opt, level, o) { const p = { ...LV[level], ...o }; if (level > 2 && H.length < 5) Object.assign(p, { noise: 14, depth: 3 }); return run(H, p).m; }
  root.Surakarta = { start, turn: (S) => S[36], legal, apply, result, think, run, board, hits, count, threat, RING, WAY, LINE, ADJ, LV, WT, LONG, steps: (m) => [m & 63, m >> 6 & 63], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
