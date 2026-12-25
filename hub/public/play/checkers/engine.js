// チェッカー（英米式ドラフツ、8×8）のルールとCPU。
// 局面 S：[0..63] 盤（0=左上）、64 手番(0黒＝下から上 1白)、65 取らず歩兵も進まない手の数
// 駒：1 ふつうの駒、2 王さま。白は +4。手：from | 飛んだ回数<<6 | 向き(2ビットずつ)<<10（回数0は1マス進むだけの手）
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, DR = [-1, -1, 1, 1], DC = [-1, 1, -1, 1], Z1 = G.zobrist(8 * 64 + 1, 31), Z2 = G.zobrist(8 * 64 + 1, 87654);
  const to = (s, d, n) => { const r = (s >> 3) + DR[d] * n, c = (s & 7) + DC[d] * n; return r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c; };
  const N1 = Array.from({ length: 64 }, (_, s) => [0, 1, 2, 3].map((d) => to(s, d, 1))), N2 = Array.from({ length: 64 }, (_, s) => [0, 1, 2, 3].map((d) => to(s, d, 2)));
  const start = () => { const S = new Array(66).fill(0); for (let s = 0; s < 64; s++) if (((s >> 3) + s) & 1) { if (s < 24) S[s] = 5; else if (s > 39) S[s] = 1; } return S; };
  function gen(b, t) {
    const caps = [], out = [];
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p >> 2 !== t) continue; const king = (p & 3) === 2, d0 = king || !t ? 0 : 2, d1 = king || t ? 4 : 2;
      b[s] = 0;
      (function jump(x, n, path) {
        let any = false;
        for (let d = d0; d < d1; d++) {
          const m = N1[x][d], y = N2[x][d]; if (y < 0 || !b[m] || b[m] >> 2 === t || b[y]) continue; any = true;
          const q = path | d << (2 * n);
          if (!king && (y >> 3) === (t ? 7 : 0)) { caps.push(s | (n + 1) << 6 | q << 10); continue; }   // 王さまになったら、そこで終わり
          const k = b[m]; b[m] = 0; jump(y, n + 1, q); b[m] = k;
        }
        if (!any && n) caps.push(s | n << 6 | path << 10);
      })(s, 0, 0);
      b[s] = p;
      if (!caps.length) for (let d = d0; d < d1; d++) { const y = N1[s][d]; if (y >= 0 && !b[y]) out.push(s | d << 10); }
    }
    return caps.length ? caps : out;                  // 取れるときは、必ず取る
  }
  const steps = (m) => { const a = [m & 63], n = m >> 6 & 15; let x = a[0]; if (!n) return [x, N1[x][m >> 10 & 3]]; for (let i = 0; i < n; i++) { x = N2[x][m >> (10 + 2 * i) & 3]; a.push(x); } return a; };
  function put(b, t, m) {
    const f = m & 63, n = m >> 6 & 15, p = b[f]; let x = f; b[f] = 0;
    if (!n) x = N1[f][m >> 10 & 3]; else for (let i = 0; i < n; i++) { const d = m >> (10 + 2 * i) & 3; b[N1[x][d]] = 0; x = N2[x][d]; }
    b[x] = (p & 3) === 1 && (x >> 3) === (t ? 7 : 0) ? p + 1 : p; return x;
  }
  const legal = (S) => gen(S.slice(0, 64), S[64]);
  function apply(S, m) { const A = S.slice(), man = (S[m & 63] & 3) === 1; put(A, S[64], m); A[64] = S[64] ^ 1; A[65] = man || m >> 6 & 15 ? 0 : S[65] + 1; return A; }
  function result(H) {
    const S = H[H.length - 1];
    if (!legal(S).length) return { w: S[64] ^ 1, why: S.slice(0, 64).some((x) => x && x >> 2 === S[64]) ? 'stuck' : 'all' };
    if (S[65] >= 80) return { w: -1, why: 'forty' };
    if (S[65] >= 8) { const k = S.slice(0, 65).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[65]; i -= 2) if (H[i].slice(0, 65).join() === k) n++; if (n >= 3) return { w: -1, why: 'rep' }; }
    return null;
  }
  function board(S) {
    const b = new Int8Array(64), st = []; let t = S[64]; for (let i = 0; i < 64; i++) b[i] = S[i];
    const P = {
      k1: 0, k2: 0, qleft: 12, gen(c) { const L = gen(b, t); return c && L.length && !(L[0] >> 6 & 15) ? [] : L; },
      order: (m) => (m >> 6 & 15) * 100,
      make(m) { st.push([b.slice(), t, P.k1, P.k2]); const o = st[st.length - 1][0]; put(b, t, m); for (const s of touched(m)) if (o[s] !== b[s]) { P.k1 ^= Z1[o[s] * 64 + s] ^ Z1[b[s] * 64 + s]; P.k2 ^= Z2[o[s] * 64 + s] ^ Z2[b[s] * 64 + s]; } P.k1 ^= Z1[512]; P.k2 ^= Z2[512]; t ^= 1; return true; },
      undo() { const x = st.pop(); b.set(x[0]); t = x[1]; P.k1 = x[2]; P.k2 = x[3]; },
      check() { const L = gen(b, t); return !L.length || (L[0] >> 6 & 15) > 0; },         // 取る手がある間は、静かになるまで読む
      stuck: (ply) => -G.MATE + ply,
      value() {
        const n = [0, 0], k = [0, 0]; let v = 0;
        for (let s = 0; s < 64; s++) {
          const p = b[s]; if (!p) continue; const c = p >> 2, r = s >> 3, f = s & 7, a = c ? r : 7 - r; let q;
          if ((p & 3) === 2) { k[c]++; q = 150 + (r > 1 && r < 6 && f > 1 && f < 6 ? 10 : 0); }
          else { q = 100 + a * a * 0.5 + (a === 0 ? (f === 2 || f === 6 || f === 1 || f === 5 ? 14 : 6) : 0) + (f > 1 && f < 6 && a > 1 && a < 6 ? 4 : 0); }
          n[c]++; v += c ? -q : q;
        }
        // 数で勝っているほうは、駒を減らすほど勝ちに近づく
        const d = n[0] - n[1]; if (d) v += Math.sign(d) * (24 - n[0] - n[1]) * 3;
        if (d && k[0] && k[1]) { let near = 0; const w = d > 0 ? 0 : 1; for (let s = 0; s < 64; s++) if (b[s] && b[s] >> 2 === w) for (let x = 0; x < 64; x++) if (b[x] && b[x] >> 2 !== w) near += Math.max(Math.abs((s >> 3) - (x >> 3)), Math.abs((s & 7) - (x & 7))); v -= (w ? -1 : 1) * near / (n[0] * n[1]) * 5; }
        return Math.round(t ? -v : v) + 3;
      },
    };
    const touched = (m) => { const a = steps(m); for (let i = a.length - 1; i > 0; i--) if (Math.abs((a[i] >> 3) - (a[i - 1] >> 3)) === 2) a.push((a[i] + a[i - 1]) >> 1); return new Set(a); };
    for (let s = 0; s < 64; s++) { P.k1 ^= Z1[b[s] * 64 + s]; P.k2 ^= Z2[b[s] * 64 + s]; } if (t) { P.k1 ^= Z1[512]; P.k2 ^= Z2[512]; }
    return P;
  }
  const LV = [null, { depth: 1, noise: 60, ms: 400 }, { depth: 3, noise: 24, ms: 700 }, { depth: 7, ms: 900 }, { ms: 2200 }];
  function run(H, o) { return G.search(board(H[H.length - 1]), { ...o, past: H.slice(-30, -1).map((S) => board(S).k1) }); }
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 5) Object.assign(o, { noise: 14, depth: 5 }); return run(H, o).m; }
  root.Checkers = { start, turn: (S) => S[64], legal, apply, result, think, run, steps };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
