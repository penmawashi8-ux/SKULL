// バグチャル（ネパールのトラとヤギ）のルールとCPU。
// 局面 S：[0..24] 盤（0=左上、1ヤギ 2トラ）、25 手番(0ヤギ 1トラ)、26 手元のヤギ、27 取られたヤギ、28 くり返しを数え始めてからの手の数
// 手：ヤギを置く 1000+場所、動かす from | to<<5
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, Z1 = G.zobrist(3 * 25 + 60, 616), Z2 = G.zobrist(3 * 25 + 60, 2077), all = Array.from({ length: 25 }, (_, i) => i), D8 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], WIN = 5;
  const at = (r, c) => (r < 0 || r > 4 || c < 0 || c > 4 ? -1 : r * 5 + c), dirs = (s) => (s % 2 ? 4 : 8);        // ななめの線は、1つおきの点だけ
  const ADJ = all.map((s) => D8.slice(0, dirs(s)).map(([a, b]) => at(((s / 5) | 0) + a, s % 5 + b)).filter((x) => x >= 0));
  const JMP = all.map((s) => D8.slice(0, dirs(s)).map(([a, b]) => [at(((s / 5) | 0) + a, s % 5 + b), at(((s / 5) | 0) + 2 * a, s % 5 + 2 * b)]).filter((x) => x[1] >= 0));   // [飛びこえる点, 着く点]
  const start = () => { const S = new Array(29).fill(0); for (const c of [0, 4, 20, 24]) S[c] = 2; S[26] = 20; return S; };
  function gen(b, t, left, caps) {
    const o = [];
    if (!t) { if (caps) return o; if (left) { for (let s = 0; s < 25; s++) if (!b[s]) o.push(1000 + s); return o; } for (let s = 0; s < 25; s++) if (b[s] === 1) for (const x of ADJ[s]) if (!b[x]) o.push(s | x << 5); return o; }
    for (let s = 0; s < 25; s++) if (b[s] === 2) { for (const [m, x] of JMP[s]) if (b[m] === 1 && !b[x]) o.push(s | x << 5); if (!caps) for (const x of ADJ[s]) if (!b[x]) o.push(s | x << 5); } return o;
  }
  const over = (m) => { const f = m & 31, x = m >> 5; return m < 1000 && (Math.abs(((f / 5) | 0) - ((x / 5) | 0)) > 1 || Math.abs(f % 5 - x % 5) > 1) ? (f + x) >> 1 : -1; };   // 飛びこえた点（無ければ -1）
  const legal = (S) => gen(S, S[25], S[26], false);
  function apply(S, m) { const N = S.slice(); N[25] ^= 1; if (m >= 1000) { N[m - 1000] = 1; N[26]--; N[28] = 0; return N; } const j = over(m); N[m >> 5] = N[m & 31]; N[m & 31] = 0; if (j >= 0) { N[j] = 0; N[27]++; N[28] = 0; } else N[28] = S[26] ? 0 : S[28] + 1; return N; }
  function result(H) {
    const S = H[H.length - 1]; if (S[27] >= WIN) return { w: 1, why: 'five' }; if (!legal(S).length) return S[25] ? { w: 0, why: 'shut' } : { w: 1, why: 'stuck' }; if (S[28] >= 100) return { w: -1, why: 'long' };
    if (S[28] >= 8) { const k = S.slice(0, 26).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[28]; i -= 2) if (H[i].slice(0, 26).join() === k) n++; if (n >= 3) return { w: -1, why: 'rep' }; } return null;
  }
  /** 動けないトラの数 */
  const shut = (S) => { let n = 0; for (let s = 0; s < 25; s++) if (S[s] === 2 && !ADJ[s].some((x) => !S[x]) && !JMP[s].some(([m, x]) => S[m] === 1 && !S[x])) n++; return n; };
  /** いま食べられるヤギの数 */
  const threat = (S) => new Set(gen(S, 1, 0, true).map(over)).size;
  const EDGE = all.map((s) => { const r = (s / 5) | 0, c = s % 5; return r === 0 || r === 4 || c === 0 || c === 4 ? 1 : 0; });
  function board(S) {
    const b = new Int8Array(25), st = []; let t = S[25], left = S[26], cap = S[27]; for (const i of all) b[i] = S[i];
    const P = {
      k1: 0, k2: 0, gen: (c) => gen(b, t, left, c), order(m) { return t && over(m) >= 0 ? 5000 : m >= 1000 ? EDGE[m - 1000] * -1 : 0; },
      make(m) { st.push([m, P.k1, P.k2]); const x = (p, s) => { P.k1 ^= Z1[p * 25 + s]; P.k2 ^= Z2[p * 25 + s]; }; if (m >= 1000) { b[m - 1000] = 1; x(1, m - 1000); P.k1 ^= Z1[75 + left]; P.k2 ^= Z2[75 + left]; left--; P.k1 ^= Z1[75 + left]; P.k2 ^= Z2[75 + left]; } else { const f = m & 31, g = m >> 5, p = b[f], j = over(m); b[f] = 0; b[g] = p; x(p, f); x(p, g); if (j >= 0) { b[j] = 0; x(1, j); P.k1 ^= Z1[100 + cap]; P.k2 ^= Z2[100 + cap]; cap++; P.k1 ^= Z1[100 + cap]; P.k2 ^= Z2[100 + cap]; } } t ^= 1; P.k1 ^= Z1[120]; P.k2 ^= Z2[120]; return true; },
      undo() { const [m, u, v] = st.pop(); t ^= 1; if (m >= 1000) { b[m - 1000] = 0; left++; } else { const f = m & 31, g = m >> 5, j = over(m); b[f] = b[g]; b[g] = 0; if (j >= 0) { b[j] = 1; cap--; } } P.k1 = u; P.k2 = v; },
      check: () => false, stuck: (ply) => -G.MATE + ply, over: (ply) => (cap >= WIN ? (t ? G.MATE - ply : -G.MATE + ply) : null),
      value() {                                                  // トラから見た良さ：食べた数・動ける広さ・つかまっているトラ・今にも食べられるヤギ
        let v = cap * 300, mob = 0; for (let s = 0; s < 25; s++) if (b[s] === 2) { let n = 0; for (const x of ADJ[s]) if (!b[x]) n++; for (const [m, x] of JMP[s]) if (b[m] === 1 && !b[x]) { n++; v += t ? 60 : 12; } mob += n; if (!n) v -= 90; } else if (b[s] === 1) v -= EDGE[s] * 7;
        v += Math.min(mob, 14) * 6; return t ? v : -v;
      },
    };
    P.k1 ^= Z1[75 + left] ^ Z1[100 + cap] ^ (t ? Z1[120] : 0); P.k2 ^= Z2[75 + left] ^ Z2[100 + cap] ^ (t ? Z2[120] : 0); for (const s of all) if (b[s]) { P.k1 ^= Z1[b[s] * 25 + s]; P.k2 ^= Z2[b[s] * 25 + s]; } return P;
  }
  const LV = [null, { depth: 1, noise: 160, ms: 300 }, { depth: 3, noise: 40, ms: 700 }, { ms: 700, depth: 7 }, { ms: 2400 }];
  const run = (H, o) => G.search(board(H[H.length - 1]), { ...o, past: H.slice(-60, -1).map((S) => board(S).k1) });
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 4) Object.assign(o, { depth: 4, noise: 20 }); return run(H, o).m; }
  root.BaghChal = { start, turn: (S) => S[25], legal, apply, result, think, run, board, over, shut, threat, ADJ, JMP, LV, steps: (m) => (m >= 1000 ? [m - 1000] : [m & 31, m >> 5]), validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
