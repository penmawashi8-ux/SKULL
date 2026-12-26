// 十六むさし（日本の古い盤ゲーム）のルールとCPU。
// 点は33。0〜24 が四角（5×5）、25〜27 が牛部屋の上の段、28〜32 が下の段。牛部屋は、四角の下の辺のまん中（22）につながる。
// 局面 S：[0..32] 盤（1親 2子）、33 手番(0親 1子)、34 子を取らない手の数。手：from | to<<6
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, N = 33, Z1 = G.zobrist(3 * N + 1, 1616), Z2 = G.zobrist(3 * N + 1, 6161), LOW = 4;
  const XY = Array.from({ length: N }, (_, i) => (i < 25 ? [i % 5, (i / 5) | 0] : i < 28 ? [i - 24, 5] : [i - 28, 6])), ID = {}; XY.forEach(([x, y], i) => { ID[x + ',' + y] = i; });
  const has = (x, y) => (ID[x + ',' + y] === undefined ? -1 : ID[x + ',' + y]);
  /** となりの点。線は、たて・よこと、1つおきの点のななめ。牛部屋へは 22 からしか行けない */
  function link(a, dx, dy) { const [x, y] = XY[a]; if (dx && dy && (x + y) % 2) return -1; const b = has(x + dx, y + dy); if (b < 0) return -1; if ((a < 25) !== (b < 25) && a !== 22 && b !== 22) return -1; return b; }
  const D8 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]], ADJ = XY.map((_, i) => D8.map(([a, b]) => link(i, a, b)).filter((x) => x >= 0));
  const PAIR = XY.map((_, i) => [[1, 0], [0, 1], [1, 1], [1, -1]].map(([a, b]) => [link(i, a, b), link(i, -a, -b)]).filter(([u, v]) => u >= 0 && v >= 0));   // まっすぐ向かい合う2点
  const DIST = new Int8Array(N * N).fill(99); for (let a = 0; a < N; a++) { const q = [a]; DIST[a * N + a] = 0; for (const s of q) for (const x of ADJ[s]) if (DIST[a * N + x] === 99) { DIST[a * N + x] = DIST[a * N + s] + 1; q.push(x); } }
  const W = { area: 16, thr: 1, ushi: 60, near: 6, mob: 3, far: 32 };
  const start = () => { const S = new Array(35).fill(0); for (let i = 0; i < 25; i++) if (i % 5 === 0 || i % 5 === 4 || i < 5 || i > 19) S[i] = 2; S[12] = 1; return S; };
  const gen = (b, t) => { const o = []; for (let s = 0; s < N; s++) if (b[s] === t + 1) for (const x of ADJ[s]) if (!b[x]) o.push(s | x << 6); return o; };
  const takes = (b, x) => { const o = []; for (const [u, v] of PAIR[x]) if (b[u] === 2 && b[v] === 2) o.push(u, v); return o; }, legal = (S) => gen(S, S[33]), kids = (S) => { let n = 0; for (let i = 0; i < N; i++) if (S[i] === 2) n++; return n; };
  function apply(S, m) { const M = S.slice(), x = m >> 6; M[x] = M[m & 63]; M[m & 63] = 0; M[34]++; M[33] ^= 1; if (!S[33]) for (const c of takes(M, x)) { M[c] = 0; M[34] = 0; } return M; }
  function result(H) {                                          // 引き分けは無い。追いこめなければ、親の勝ち
    const S = H[H.length - 1]; if (kids(S) <= LOW) return { w: 0, why: 'few' }; if (!legal(S).length) return S[33] ? { w: 0, why: 'stuck' } : { w: 1, why: 'shut' }; if (S[34] >= 120) return { w: 0, why: 'long' };
    if (S[34] >= 8) { const k = S.slice(0, 34).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[34]; i -= 2) if (H[i].slice(0, 34).join() === k) n++; if (n >= 3) return { w: 0, why: 'rep' }; } return null;
  }
  function board(S) {
    const b = new Int8Array(N), st = []; let t = S[33], k = 0, me = 0; for (let i = 0; i < N; i++) { b[i] = S[i]; if (b[i] === 2) k++; if (b[i] === 1) me = i; } const q = new Int8Array(N), qu = new Int8Array(N), wf = t ? W.far : 0;   // 子が考えるときは、親に近づくほどよいとみる（親が考えるときは見ない）
    const P = {
      k1: 0, k2: 0, gen: (c) => (c ? (t ? [] : gen(b, 0).filter((m) => takes(b, m >> 6).length)) : gen(b, t)), order: (m) => (t ? 0 : takes(b, m >> 6).length * 1000),
      make(m) { const f = m & 63, x = m >> 6, p = b[f], z = []; st.push([m, z, P.k1, P.k2]); b[f] = 0; b[x] = p; const h = (a, s) => { P.k1 ^= Z1[a * N + s]; P.k2 ^= Z2[a * N + s]; }; h(p, f); h(p, x); if (p === 1) { me = x; for (const c of takes(b, x)) { b[c] = 0; h(2, c); z.push(c); k--; } } t ^= 1; P.k1 ^= Z1[99]; P.k2 ^= Z2[99]; return true; },
      undo() { const [m, z, u, v] = st.pop(), f = m & 63, x = m >> 6; t ^= 1; b[f] = b[x]; b[x] = 0; if (b[f] === 1) me = f; for (const c of z) { b[c] = 2; k++; } P.k1 = u; P.k2 = v; },
      check: () => false, draw: () => (t ? -5000 : 5000), stuck: (ply) => -G.MATE + ply, over: (ply) => (k <= LOW ? (t ? -G.MATE + ply : G.MATE - ply) : null),
      value() {                                                  // 子から見た良さ：子の数・親が歩ける広さ・牛部屋へ追いこめているか・取られそうな組
        let v = (k - 9) * 130, h = 0, n = 1, thr = 0; q.fill(0); qu[0] = me; q[me] = 1; while (h < n) { const s = qu[h++]; for (const x of ADJ[s]) if (!q[x] && !b[x]) { q[x] = q[s] + 1; qu[n++] = x; if (q[s] < 3) { const c = takes(b, x).length; if (c) thr += c * (q[s] === 1 ? (t ? 14 : 60) : 7); } } } v -= Math.min(n, 14) * W.area + thr * W.thr; if (me > 24) v += W.ushi; let near = 0, far = 0; for (const x of ADJ[me]) if (b[x] === 2) near++; for (let i = 0; i < N; i++) if (b[i] === 2) far += DIST[me * N + i]; v += near * W.near - ADJ[me].length * W.mob - far * wf;
        return t ? v : -v;
      },
    };
    for (let s = 0; s < N; s++) if (b[s]) { P.k1 ^= Z1[b[s] * N + s]; P.k2 ^= Z2[b[s] * N + s]; } if (t) { P.k1 ^= Z1[99]; P.k2 ^= Z2[99]; } return P;
  }
  const LV = [null, { depth: 1, noise: 220, ms: 300 }, { depth: 3, noise: 50, ms: 700 }, { ms: 700, depth: 8 }, { ms: 2400 }];
  const run = (H, o) => G.search(board(H[H.length - 1]), { ...o, past: H.slice(-60, -1).map((S) => board(S).k1) });
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 4) Object.assign(o, { depth: 4, noise: 16 }); return run(H, o).m; }
  root.Musashi = { start, turn: (S) => S[33], legal, apply, result, think, run, board, takes, kids, ADJ, PAIR, XY, LOW, LV, W, steps: (m) => [m & 63, m >> 6], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
