// ブラジル式チェッカー（8×8）のルールとCPU。王さまはどこまでも走り、いちばん多く取れる手しか選べない。
// 局面 S：[0..63] 盤（0=左上）、64 手番(0白＝下から上 1黒)、65 取らず歩兵も進まない手の数。駒：1 ふつう 2 王さま、黒は +4
// 手：from | to<<6 | k<<12。k=0 は取らない手、k≥1 はその駒の取り方の k 番め
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, Z1 = G.zobrist(8 * 64 + 1, 313), Z2 = G.zobrist(8 * 64 + 1, 5566), DR = [-1, -1, 1, 1], DC = [-1, 1, -1, 1];
  const RAY = Array.from({ length: 64 }, (_, s) => DR.map((a, d) => { const o = []; let r = (s >> 3) + a, c = (s & 7) + DC[d]; while (r >= 0 && r < 8 && c >= 0 && c < 8) { o.push(r * 8 + c); r += a; c += DC[d]; } return o; }));
  const start = () => { const S = new Array(66).fill(0); for (let s = 0; s < 64; s++) if (((s >> 3) + s) & 1) { if (s < 24) S[s] = 5; else if (s > 39) S[s] = 1; } return S; };
  /** s の駒の取り方を全部。{ path:[通る所], cap:[取る駒] }。取った駒は、動き終わるまで盤に残る（同じ駒は2度飛べない） */
  function jumps(b, s) {
    const p = b[s], t = p >> 2, king = (p & 3) === 2, out = [], seen = new Set(); b[s] = 0;
    (function go(x, path, cap) {
      let any = false;
      for (let d = 0; d < 4; d++) {
        const R = RAY[x][d]; let i = 0; if (king) while (i < R.length && !b[R[i]]) i++;
        if (i >= R.length - 1) continue; const e = R[i]; if (!b[e] || b[e] >> 2 === t || cap.includes(e)) continue;
        for (let j = i + 1; j < R.length && !b[R[j]]; j++) { any = true; go(R[j], path.concat(R[j]), cap.concat(e)); if (!king) break; }
      }
      if (!any && cap.length) { const k = x + ':' + cap.slice().sort((u, v) => u - v).join(); if (!seen.has(k)) { seen.add(k); out.push({ path, cap }); } }
    })(s, [s], []);
    b[s] = p; return out;
  }
  function caps(b, t, all) { const out = []; let best = 1; for (let s = 0; s < 64; s++) if (b[s] && b[s] >> 2 === t) { jumps(b, s).forEach((j, i) => { const n = j.cap.length; if (!all && n > best) { best = n; out.length = 0; } if (all || n === best) out.push([s | j.path[j.path.length - 1] << 6 | (i + 1) << 12, n]); }); } return out; }
  function gen(b, t, all) {
    const C = caps(b, t, all); if (C.length) return C.map((x) => x[0]); const out = [];
    for (let s = 0; s < 64; s++) { const p = b[s]; if (!p || p >> 2 !== t) continue; const king = (p & 3) === 2; for (let d = king || !t ? 0 : 2; d < (king || t ? 4 : 2); d++) for (const x of RAY[s][d]) { if (b[x]) break; out.push(s | x << 6); if (!king) break; } }
    return out;
  }
  function info(b, m) { const k = m >> 12; return k ? jumps(b, m & 63)[k - 1] : { path: [m & 63, m >> 6 & 63], cap: [] }; }
  function put(b, m, j) { const f = m & 63, x = m >> 6 & 63, p = b[f]; b[f] = 0; for (const c of j.cap) b[c] = 0; b[x] = (p & 3) === 1 && x >> 3 === (p >> 2 ? 7 : 0) ? p + 1 : p; }
  const legal = (S, H, opt) => gen(S.slice(0, 64), S[64], opt && opt.free);
  const steps = (m, S) => info(S.slice(0, 64), m).path;
  function apply(S, m) { const A = S.slice(), man = (S[m & 63] & 3) === 1, j = info(A, m); put(A, m, j); A[64] = S[64] ^ 1; A[65] = man || j.cap.length ? 0 : S[65] + 1; return A; }
  function result(H, opt) {
    const S = H[H.length - 1]; if (!legal(S, H, opt).length) return { w: S[64] ^ 1, why: S.slice(0, 64).some((x) => x && x >> 2 === S[64]) ? 'stuck' : 'all' };
    if (S[65] >= 40) return { w: -1, why: 'twenty' };
    if (S[65] >= 8) { const k = S.slice(0, 65).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[65]; i -= 2) if (H[i].slice(0, 65).join() === k) n++; if (n >= 3) return { w: -1, why: 'rep' }; }
    return null;
  }
  const KV = 270;
  function board(S, opt, kv) {
    const b = new Int8Array(64), st = [], all = opt && opt.free, KG = kv || KV; let t = S[64]; for (let i = 0; i < 64; i++) b[i] = S[i];
    const has = () => { for (let s = 0; s < 64; s++) { const p = b[s]; if (!p || p >> 2 !== t) continue; const king = (p & 3) === 2; for (let d = 0; d < 4; d++) { const R = RAY[s][d]; let i = 0; if (king) while (i < R.length && !b[R[i]]) i++; if (i < R.length - 1 && b[R[i]] && b[R[i]] >> 2 !== t && !b[R[i + 1]]) return true; } } return false; };
    const P = {
      k1: 0, k2: 0, qleft: 12, gen(c) { return c && !has() ? [] : gen(b, t, all); }, order: (m) => (m >> 12 ? 100 : 0),
      make(m) { const f = m & 63, x = m >> 6 & 63, p = b[f], j = info(b, m), c = j.cap.map((s) => [s, b[s]]); st.push([f, x, p, c, P.k1, P.k2]); put(b, m, j); const fix = (s, q) => { P.k1 ^= Z1[q * 64 + s]; P.k2 ^= Z2[q * 64 + s]; }; fix(f, p); fix(x, b[x]); for (const [s, q] of c) fix(s, q); P.k1 ^= Z1[512]; P.k2 ^= Z2[512]; t ^= 1; return true; },
      undo() { const [f, x, p, c, u, v] = st.pop(); b[x] = 0; b[f] = p; for (const [s, q] of c) b[s] = q; t ^= 1; P.k1 = u; P.k2 = v; },
      check: () => has(), stuck: (ply) => -G.MATE + ply,
      value() {
        const n = [0, 0], k = [0, 0]; let v = 0;
        for (let s = 0; s < 64; s++) { const p = b[s]; if (!p) continue; const c = p >> 2, f = s & 7, a = c ? s >> 3 : 7 - (s >> 3); let q; if ((p & 3) === 2) { k[c]++; q = KG + (Math.abs((s >> 3) + f - 7) < 1 ? 12 : 0); } else q = 100 + a * 3 + (a === 0 ? 6 : 0) + (f > 1 && f < 6 && a > 1 && a < 6 ? 5 : 0); n[c]++; v += c ? -q : q; }
        const d = n[0] - n[1]; if (d) v += Math.sign(d) * (24 - n[0] - n[1]) * 3; if (n[0] + n[1] < 7 && k[0] && k[1] && Math.abs(d) < 3) v = Math.round(v * 0.5);
        return Math.round(t ? -v : v) + 3;
      },
    };
    for (let s = 0; s < 64; s++) if (b[s]) { P.k1 ^= Z1[b[s] * 64 + s]; P.k2 ^= Z2[b[s] * 64 + s]; } if (t) { P.k1 ^= Z1[512]; P.k2 ^= Z2[512]; } return P;
  }
  const LV = [null, { depth: 1, noise: 60, ms: 400 }, { depth: 3, noise: 24, ms: 700 }, { depth: 7, ms: 900 }, { ms: 2200 }];
  const run = (H, o, opt) => G.search(board(H[H.length - 1], opt, o.kv), { ...o, past: H.slice(-30, -1).map((S) => board(S).k1) });
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 5) Object.assign(o, { noise: 14, depth: 5 }); return run(H, o, opt).m; }
  root.Brazilian = { start, turn: (S) => S[64], legal, apply, result, think, run, board, steps, info: (S, m) => info(S.slice(0, 64), m), most: (S) => { const C = caps(S.slice(0, 64), S[64], true); return C.reduce((a, x) => Math.max(a, x[1]), 0); }, LV, KV, validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
