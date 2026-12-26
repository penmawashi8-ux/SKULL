// チャイニーズチェッカー（六角の星の盤、2人）のルールとCPU。
// 局面 S：[0..120] 穴（0空き 1先手 2後手）、121 手番、122 手数。手：from | to<<7（続けて飛んだときは、着いた所だけ）
// 画面の升目は 25×17（1つおきに使う）。GRID[i] が穴 i の升目
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, W = [1, 2, 3, 4, 13, 12, 11, 10, 9, 10, 11, 12, 13, 4, 3, 2, 1], GRID = [], AT = {}, Z1 = G.zobrist(2 * 121 + 1, 121), Z2 = G.zobrist(2 * 121 + 1, 7007), LIMIT = 300;
  W.forEach((w, r) => { for (let i = 0; i < w; i++) { const g = r * 25 + 12 - (w - 1) + 2 * i; AT[g] = GRID.length; GRID.push(g); } });
  const DIR = [[0, 2], [0, -2], [1, 1], [1, -1], [-1, 1], [-1, -1]], nb = (g, k) => DIR.map(([a, b]) => { const r = ((g / 25) | 0) + a * k, c = g % 25 + b * k, x = r * 25 + c; return r < 0 || r > 16 || c < 0 || c > 24 || AT[x] === undefined ? -1 : AT[x]; });
  const N1 = GRID.map((g) => nb(g, 1)), N2 = GRID.map((g) => nb(g, 2)), row = (i) => (GRID[i] / 25) | 0;
  const HOME = [GRID.map((_, i) => i).filter((i) => row(i) > 12), GRID.map((_, i) => i).filter((i) => row(i) < 4)], GOAL = [HOME[1], HOME[0]];
  /** 相手の陣の、いちばん奥の穴までの歩数 */
  const DIST = [0, 1].map((p) => GRID.map((g) => { const r = Math.abs(((g / 25) | 0) - (p ? 16 : 0)), c = Math.abs(g % 25 - 12); return r + Math.max(0, (c - r) / 2); }));
  const start = () => { const S = new Array(123).fill(0); for (const i of HOME[0]) S[i] = 1; for (const i of HOME[1]) S[i] = 2; return S; };
  const mark = new Int32Array(121); let tick = 0;
  function reach(b, s) {
    const out = [], p = b[s]; for (const x of N1[s]) if (x >= 0 && !b[x]) out.push(x); b[s] = 0; const q = [s], one = new Set(out); tick++; mark[s] = tick;
    for (let i = 0; i < q.length; i++) for (let d = 0; d < 6; d++) { const m = N1[q[i]][d], y = N2[q[i]][d]; if (y >= 0 && b[m] && !b[y] && mark[y] !== tick) { mark[y] = tick; q.push(y); if (!one.has(y)) out.push(y); } }
    b[s] = p; return out;
  }
  function gen(b, t) { const out = []; for (let s = 0; s < 121; s++) if (b[s] === t + 1) for (const x of reach(b, s)) out.push(s | x << 7); return out; }
  const legal = (S) => gen(S.slice(0, 121), S[121]);
  function apply(S, m) { const A = S.slice(); A[m >> 7] = A[m & 127]; A[m & 127] = 0; A[121] ^= 1; A[122]++; return A; }
  /** 相手の陣が全部うまり、その半分より多くが自分の駒なら勝ち（相手が駒を残して、じゃまをするのを防ぐ） */
  function done(b, p) { let n = 0; for (const i of GOAL[p]) { if (!b[i]) return false; if (b[i] === p + 1) n++; } return n > 5; }
  function result(H) { const S = H[H.length - 1], t = S[121]; if (H.length < 2) return null; for (const p of [t ^ 1, t]) if (done(S, p)) return { w: p, why: GOAL[p].every((i) => S[i] === p + 1) ? 'all' : 'block' }; if (!legal(S).length) return { w: t ^ 1, why: 'stuck' }; return S[122] >= LIMIT ? { w: -1, why: 'long' } : null; }
  /** 続けて飛ぶときの、とちゅうの穴（画面に道すじを出すため）。となりへ1歩なら [from, to] */
  function path(S, m) { const s = m & 127, e = m >> 7; if (N1[s].includes(e)) return [s, e]; const b = S.slice(0, 121), prev = { [s]: -1 }, q = [s]; b[s] = 0; for (let i = 0; i < q.length && prev[e] === undefined; i++) for (let d = 0; d < 6; d++) { const x = N1[q[i]][d], y = N2[q[i]][d]; if (y >= 0 && b[x] && !b[y] && prev[y] === undefined) { prev[y] = q[i]; q.push(y); } } const o = []; for (let x = e; x >= 0; x = prev[x]) o.unshift(x); return o; }
  const need = (S, p) => { let v = 0; for (let i = 0; i < 121; i++) if (S[i] === p + 1) v += DIST[p][i]; return v - 20; };       // 並び終わりは、0+1×2+2×3+3×4=20
  function board(S) {
    const b = new Int8Array(121), st = []; let t = S[121]; for (let i = 0; i < 121; i++) b[i] = S[i]; const C = DIST.map((D) => D.map((d, i) => Math.round(d * 10 + d * d * 0.55 + Math.abs(GRID[i] % 25 - 12) * 0.6))), sc = [0, 0];
    for (let i = 0; i < 121; i++) if (b[i]) sc[b[i] - 1] += C[b[i] - 1][i];
    const P = {
      k1: 0, k2: 0, check: () => false, stuck: (ply) => -G.MATE + ply, order(m) { const p = b[m & 127] - 1, d = DIST[p][m & 127] - DIST[p][m >> 7]; return d > 1 ? d * 10 : d - 2; },
      gen(c) { if (c) return []; const L = gen(b, t), D = DIST[t], f = L.filter((m) => D[m & 127] >= D[m >> 7]); return f.length > 3 ? f : L; },
      make(m) { const s = m & 127, x = m >> 7, p = b[s] - 1; st.push([m, P.k1, P.k2]); b[s] = 0; b[x] = p + 1; sc[p] += C[p][x] - C[p][s]; P.k1 ^= Z1[p * 121 + s] ^ Z1[p * 121 + x] ^ Z1[242]; P.k2 ^= Z2[p * 121 + s] ^ Z2[p * 121 + x] ^ Z2[242]; t ^= 1; return true; },
      undo() { const [m, u, v] = st.pop(), s = m & 127, x = m >> 7, p = b[x] - 1; t ^= 1; b[x] = 0; b[s] = p + 1; sc[p] += C[p][s] - C[p][x]; P.k1 = u; P.k2 = v; },
      over(ply) { return done(b, t ^ 1) ? -G.MATE + ply : null; }, value: () => sc[t ^ 1] - sc[t] + 12,
    };
    for (let s = 0; s < 121; s++) if (b[s]) { P.k1 ^= Z1[(b[s] - 1) * 121 + s]; P.k2 ^= Z2[(b[s] - 1) * 121 + s]; } if (t) { P.k1 ^= Z1[242]; P.k2 ^= Z2[242]; } return P;
  }
  const LV = [null, { depth: 1, noise: 70, ms: 300 }, { depth: 1, noise: 14, ms: 400 }, { depth: 3, ms: 700 }, { ms: 2200 }];
  const run = (H, o) => G.search(board(H[H.length - 1]), { ...o, past: H.slice(-20, -1).map((S) => board(S).k1) });
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 5) Object.assign(o, { noise: 10, depth: 2 }); return run(H, o).m; }
  root.ChineseCheckers = { start, turn: (S) => S[121], legal, apply, result, think, run, board, path, need, done, GRID, AT, HOME, GOAL, DIST, N1, N2, LIMIT, LV, steps: (m) => [GRID[m & 127], GRID[m >> 7]], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
