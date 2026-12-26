// アサルト（要塞をめぐる、兵24人と将校2人の戦い）のルールとCPU。
// 点は十字の33点。局面 S：[0..32] 盤（1兵 2将校）、33 手番(0兵 1将校)、34 続けて取っている将校（-1=なし）、35 取られない手の数
// 手：from | to<<6
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, XY = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if ((r > 1 && r < 5) || (c > 1 && c < 5)) XY.push([r, c]);
  const N = 33, at = (r, c) => XY.findIndex(([a, b]) => a === r && b === c), all = XY.map((_, i) => i), Z1 = G.zobrist(3 * N + 1, 1804), Z2 = G.zobrist(3 * N + 1, 1857), LEAST = 9;
  const D = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], dirs = (i) => D.slice(0, (XY[i][0] + XY[i][1]) % 2 ? 4 : 8);
  const FORT = all.filter((i) => XY[i][0] < 3 && XY[i][1] > 1 && XY[i][1] < 5), INF = all.map((i) => FORT.includes(i));
  const ADJ = all.map((i) => dirs(i).map(([a, b]) => at(XY[i][0] + a, XY[i][1] + b)).filter((x) => x >= 0));
  // 兵が進める点。[0] 前とななめ前だけ（左右の腕の上の段は、前が無いので要塞のほうへ横に進む）、[1] 横にも動ける
  const UPS = [false, true].map((w) => all.map((i) => ADJ[i].filter((x) => { const [r, c] = XY[i], [a, b] = XY[x]; return a < r || (a === r && (w || (r === 2 && (c < 2 || c > 4) && Math.abs(b - 3) < Math.abs(c - 3)))); })));
  const up = (opt) => UPS[opt && opt.side ? 1 : 0];
  const JMP = all.map((i) => dirs(i).map(([a, b]) => [at(XY[i][0] + a, XY[i][1] + b), at(XY[i][0] + 2 * a, XY[i][1] + 2 * b)]).filter((x) => x[0] >= 0 && x[1] >= 0));
  const OFF = [at(2, 2), at(2, 4)], start = () => { const S = all.map((i) => (INF[i] ? 0 : 1)); for (const o of OFF) S[o] = 2; return S.concat([0, -1, 0]); };
  const jumps = (b, s) => { const o = []; for (const [m, x] of JMP[s]) if (b[m] === 1 && !b[x]) o.push(s | x << 6); return o; };
  const mid = (m) => { const e = JMP[m & 63].find((z) => z[1] === m >> 6); return e && !ADJ[m & 63].includes(m >> 6) ? e[0] : -1; };
  function legal(S, H, opt) {
    const o = [], UP = up(opt); if (!S[33]) { for (let s = 0; s < N; s++) if (S[s] === 1) for (const x of UP[s]) if (!S[x]) o.push(s | x << 6); return o; }
    if (S[34] >= 0) return jumps(S, S[34]); for (let s = 0; s < N; s++) if (S[s] === 2) o.push(...jumps(S, s)); if (o.length) return o; for (let s = 0; s < N; s++) if (S[s] === 2) for (const x of ADJ[s]) if (!S[x]) o.push(s | x << 6); return o;
  }
  function apply(S, m) { const T = S.slice(), j = mid(m), x = m >> 6; T[x] = T[m & 63]; T[m & 63] = 0; T[34] = -1; if (j >= 0) { T[j] = 0; T[35] = 0; if (jumps(T, x).length) { T[34] = x; return T; } } else T[35]++; T[33] ^= 1; return T; }
  const men = (S) => { let n = 0; for (let s = 0; s < N; s++) if (S[s] === 1) n++; return n; }, held = (S) => FORT.filter((s) => S[s] === 1).length;
  function result(H, opt) {
    const S = H[H.length - 1]; if (men(S) < LEAST) return { w: 1, why: 'few' }; if (held(S) === 9) return { w: 0, why: 'fort' }; if (!legal(S, H, opt).length) return S[33] ? { w: 0, why: 'shut' } : { w: 1, why: 'stuck' }; if (S[35] >= 120) return { w: 1, why: 'long' };
    if (S[35] >= 8) { const k = S.slice(0, 35).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[35]; i -= 2) if (H[i].slice(0, 35).join() === k) n++; if (n >= 3) return { w: 1, why: 'rep' }; } return null;
  }

  /* ── CPU。続けて取る手は、まとめて1手として読む ── */
  let ids = new Map(), CH = [], CN = []; const idOf = (h, n) => { const k = h.join(); let i = ids.get(k); if (i === undefined) { i = CH.length; ids.set(k, i); CH.push(h); CN.push(n); } return i + 1; };
  const DIST = all.map((i) => { const [r, c] = XY[i]; return Math.max(Math.max(0, r - 2), Math.max(0, 2 - c, c - 4)); });
  function board(S, w, opt) {
    w = w || WT; const UP = up(opt); const b = new Int8Array(N), st = []; let t = S[33], n = 0, chain = S[34]; for (const i of all) { b[i] = S[i]; if (b[i] === 1) n++; }
    const P = {
      k1: 0, k2: 0, check: () => false, stuck: (ply) => -G.MATE + ply, order: (m) => CN[m - 1] * 100 + (t ? 0 : CH[m - 1].length ? DIST[CH[m - 1][0] & 63] - DIST[CH[m - 1][0] >> 6] : 0), draw: () => (t ? 1 : -1) * 40000,
      over(ply) { let v = null; if (n < LEAST) v = -1; else { let k = 0; for (const s of FORT) if (b[s] === 1) k++; if (k === 9) v = 1; } return v === null ? null : (t ? -v : v) * (G.MATE - ply); },
      gen(caps) {
        const o = []; if (!t) { if (caps) return o; for (let s = 0; s < N; s++) if (b[s] === 1) for (const x of UP[s]) if (!b[x]) o.push(idOf([s | x << 6], 0)); return o; }
        const go = (s, h) => { const J = jumps(b, s); if (!J.length) { if (h.length) o.push(idOf(h, h.length)); return; } for (const m of J) { const x = m >> 6, j = mid(m); b[s] = 0; b[x] = 2; b[j] = 0; go(x, h.concat([m])); b[s] = 2; b[x] = 0; b[j] = 1; } };
        if (chain >= 0) { go(chain, []); return o; } for (let s = 0; s < N; s++) if (b[s] === 2) go(s, []); if (o.length || caps) return o; for (let s = 0; s < N; s++) if (b[s] === 2) for (const x of ADJ[s]) if (!b[x]) o.push(idOf([s | x << 6], 0)); return o;
      },
      make(m) { const h = CH[m - 1], u = [], x3 = (p, s) => { P.k1 ^= Z1[p * N + s]; P.k2 ^= Z2[p * N + s]; }, a = P.k1, c = P.k2; for (const y of h) { const f = y & 63, x = y >> 6, p = b[f], j = p === 2 ? mid(y) : -1; b[x] = p; b[f] = 0; x3(p, f); x3(p, x); if (j >= 0) { b[j] = 0; n--; x3(1, j); } u.push([f, x, j]); } st.push([u, a, c, chain]); chain = -1; t ^= 1; P.k1 ^= Z1[3 * N]; P.k2 ^= Z2[3 * N]; return true; },
      undo() { const [u, a, c, ch] = st.pop(); t ^= 1; for (let i = u.length - 1; i >= 0; i--) { const [f, x, j] = u[i]; b[f] = b[x]; b[x] = 0; if (j >= 0) { b[j] = 1; n++; } } chain = ch; P.k1 = a; P.k2 = c; },
      value() {                                                  // 兵から見た良さ：残りの人数・要塞に入った数・近さ・後ろがら空きの兵・将校の動ける広さ
        let v = (n - 16) * w.man, mob = 0; for (let s = 0; s < N; s++) if (b[s] === 1) v += INF[s] ? w.fort + w.deep * (2 - XY[s][0]) : -DIST[s] * w.near; else if (b[s] === 2) { for (const x of ADJ[s]) if (!b[x]) mob++; for (const [m, x] of JMP[s]) if (b[m] === 1 && !b[x]) { v -= t ? w.hang : w.hang * 0.2; mob++; } } v -= Math.min(mob, 10) * w.mob; return Math.round(t ? -v : v);
      },
    };
    for (const s of all) if (b[s]) { P.k1 ^= Z1[b[s] * N + s]; P.k2 ^= Z2[b[s] * N + s]; } if (t) { P.k1 ^= Z1[3 * N]; P.k2 ^= Z2[3 * N]; } return P;
  }
  const WT = { man: 100, fort: 60, deep: 10, near: 12, hang: 50, mob: 6 };
  const LV = [null, { depth: 1, noise: 200, ms: 300 }, { depth: 3, noise: 50, ms: 600 }, { ms: 700, depth: 7 }, { ms: 2200 }];
  function run(H, o, opt) { ids = new Map(); CH = []; CN = []; const S = H[H.length - 1], r = G.search(board(S, o.w, opt), { ...o, past: H.slice(-60, -1).filter((x) => x[34] < 0).map((x) => board(x).k1) }); r.hops = CH[r.m - 1]; return r; }
  let plan = null;
  function think(H, opt, level, o) { const S = H[H.length - 1], L = legal(S, H, opt); if (L.length === 1) return L[0]; const key = S.join(); if (S[34] >= 0 && plan && plan.key === key && plan.rest.length) { const m = plan.rest.shift(); plan.key = apply(S, m).join(); return m; } const p = { ...LV[level], ...o }; if (level > 2 && H.length < 4) Object.assign(p, { noise: 15, depth: 4 }); const h = run(H, p, opt).hops.slice(), m = h.shift(); plan = { key: apply(S, m).join(), rest: h }; return m; }
  root.Asalto = { start, turn: (S) => S[33], legal, apply, result, think, run, board, men, held, jumps, mid, XY, ADJ, UPS, FORT, LV, WT, LEAST, steps: (m) => [m & 63, m >> 6], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
