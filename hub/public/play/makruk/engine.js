// マークルック（タイの将棋）のルールとCPU。
// 局面 S：[0..63] 盤（0=左上）、64 手番(0白 1黒)、65 駒を取らず貝も進まない手の数、66 数え方(0なし 1盤 2駒)、67 引き分けまでの残り（手番の数）
// 駒：1貝 2馬 3コーン 4舟 5メット 6王 7裏返った貝（メットと同じ動き）。黒は +8。手：from | to<<6
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, DG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], OR = [[-1, 0], [1, 0], [0, -1], [0, 1]], KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const ray = (ds, one) => Array.from({ length: 64 }, (_, s) => ds.map(([a, b]) => { const o = []; let r = s >> 3, c = s & 7; for (;;) { r += a; c += b; if (r < 0 || r > 7 || c < 0 || c > 7) break; o.push(r * 8 + c); if (one) break; } return o; }).filter((a) => a.length));
  const NT = ray(KN, true), KT = ray(DG.concat(OR), true), FT = ray(DG, true), CT = [-1, 1].map((d) => ray(DG.concat([[d, 0]]), true)), RR = ray(OR), PATHS = [0, 1].map((t) => [null, null, NT, CT[t], RR, FT, KT, FT]);
  const PC = [0, 1].map((t) => Array.from({ length: 64 }, (_, s) => { const r = (s >> 3) + (t ? 1 : -1), c = s & 7; return r < 0 || r > 7 ? [] : [c - 1, c + 1].filter((x) => x >= 0 && x < 8).map((x) => r * 8 + x); }));
  const Z1 = G.zobrist(16 * 64 + 1, 5353), Z2 = G.zobrist(16 * 64 + 1, 80808), VAL = [0, 90, 310, 250, 510, 160, 0, 150], WB = [4, 2, 3, 6, 5, 3, 2, 4], BB = [4, 2, 3, 5, 6, 3, 2, 4], GOALR = [2, 5];
  const start = () => { const S = new Array(68).fill(0); for (let i = 0; i < 8; i++) { S[i] = BB[i] + 8; S[16 + i] = 9; S[40 + i] = 1; S[56 + i] = WB[i]; } return S; };
  function hit(b, s, by) {
    const k = by << 3; for (const x of PC[by ^ 1][s]) if (b[x] === 1 + k) return true;
    for (const [x] of NT[s]) if (b[x] === 2 + k) return true; for (const [x] of KT[s]) if (b[x] === 6 + k) return true; for (const [x] of FT[s]) if (b[x] === 5 + k || b[x] === 7 + k) return true; for (const [x] of CT[by ^ 1][s]) if (b[x] === 3 + k) return true;
    for (const l of RR[s]) for (const x of l) { const p = b[x]; if (p) { if (p === 4 + k) return true; break; } } return false;
  }
  function gen(b, t, caps) {
    const out = [], up = t ? 8 : -8, end = GOALR[t], PA = PATHS[t];
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p >> 3 !== t) continue; const q = p & 7;
      if (q === 1) { for (const x of PC[t][s]) if (b[x] && b[x] >> 3 !== t) out.push(s | x << 6); if (!b[s + up] && (!caps || (s + up) >> 3 === end)) out.push(s | (s + up) << 6); continue; }
      for (const l of PA[q][s]) for (const x of l) { const y = b[x]; if (!y) { if (!caps) out.push(s | x << 6); } else { if (y >> 3 !== t) out.push(s | x << 6); break; } }
    }
    return out;
  }
  function put(b, t, m) { const f = m & 63, x = m >> 6, p = b[f], c = b[x]; b[f] = 0; b[x] = (p & 7) === 1 && x >> 3 === GOALR[t] ? 7 + t * 8 : p; return c; }
  const king = (S, t) => S.indexOf(6 + t * 8), inCheck = (S) => hit(S, king(S, S[64]), S[64] ^ 1), count = (S, t) => { let n = 0; for (let i = 0; i < 64; i++) if (S[i] && S[i] >> 3 === t) n++; return n - 1; };
  const legal = (S) => gen(S, S[64], false).filter((m) => { const N = S.slice(0, 64); put(N, S[64], m); return !hit(N, king(N, S[64]), S[64] ^ 1); });
  /** 王だけになった相手を、何手までに詰ませればよいか（残っている強い駒で決まる） */
  function limit(S, t) { const n = [0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < 64; i++) if (S[i] && S[i] >> 3 === t) n[S[i] & 7]++; return n[4] > 1 ? 8 : n[4] ? 16 : n[3] > 1 ? 22 : n[2] > 1 ? 32 : n[3] ? 44 : 64; }
  function apply(S, m) {
    const N = S.slice(), man = (S[m & 63] & 7) === 1, c = put(N, S[64], m); N[64] = S[64] ^ 1; N[65] = c || man ? 0 : S[65] + 1; if (N[66]) N[67]--;
    if (N[66] < 2 && (c || man)) { let pawn = 0, all = 0; for (let i = 0; i < 64; i++) if (N[i]) { all++; if ((N[i] & 7) === 1) pawn++; } if (!pawn) { const a = count(N, 0), b = count(N, 1); if (!a || !b) { N[66] = 2; N[67] = 2 * Math.max(1, limit(N, a ? 0 : 1) - all); } else if (!N[66]) { N[66] = 1; N[67] = 128; } } }
    return N;
  }
  function result(H) {
    const S = H[H.length - 1], t = S[64]; if (!legal(S).length) return inCheck(S) ? { w: t ^ 1, why: 'mate' } : { w: -1, why: 'stale' };
    if (!count(S, 0) && !count(S, 1)) return { w: -1, why: 'both' }; if (S[66] && S[67] <= 0) return { w: -1, why: S[66] === 1 ? 'board' : 'piece' }; if (S[65] >= 140) return { w: -1, why: 'long' };
    if (S[65] >= 8) { const k = S.slice(0, 65).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[65]; i -= 2) if (H[i].slice(0, 65).join() === k) n++; if (n >= 3) return { w: -1, why: 'rep' }; }
    return null;
  }
  const cen = Array.from({ length: 64 }, (_, s) => 7 - Math.max(Math.abs((s >> 3) * 2 - 7), Math.abs((s & 7) * 2 - 7)));
  function board(S, W) {
    const b = new Int8Array(64), st = [], V = W || VAL, n = [0, 0]; let t = S[64]; for (let i = 0; i < 64; i++) { b[i] = S[i]; if (b[i]) n[b[i] >> 3]++; } const kp = [king(S, 0), king(S, 1)];
    const P = {
      k1: 0, k2: 0, gen: (c) => gen(b, t, c), order(m) { const c = b[m >> 6] & 7; return c ? V[c] * 10 - V[b[m & 63] & 7] + 1500 : 0; },
      make(m) {
        const f = m & 63, x = m >> 6, p = b[f], c = put(b, t, m), g = b[x]; st.push([m, p, c, P.k1, P.k2, kp[t]]); if ((p & 7) === 6) kp[t] = x; if (c) n[t ^ 1]--;
        P.k1 ^= Z1[p * 64 + f] ^ Z1[g * 64 + x] ^ (c ? Z1[c * 64 + x] : 0) ^ Z1[1024]; P.k2 ^= Z2[p * 64 + f] ^ Z2[g * 64 + x] ^ (c ? Z2[c * 64 + x] : 0) ^ Z2[1024]; t ^= 1;
        if (hit(b, kp[t ^ 1], t)) { P.undo(); return false; } return true;
      },
      undo() { const [m, p, c, u, v, k] = st.pop(); t ^= 1; b[m & 63] = p; b[m >> 6] = c; kp[t] = k; if (c) n[t ^ 1]++; P.k1 = u; P.k2 = v; },
      pass() { st.push(P.k1, P.k2); t ^= 1; P.k1 ^= Z1[1024] ^ 0x55555; P.k2 ^= Z2[1024]; }, unpass() { P.k2 = st.pop(); P.k1 = st.pop(); t ^= 1; },
      check: () => hit(b, kp[t], t ^ 1), stuck: (ply) => (hit(b, kp[t], t ^ 1) ? -G.MATE + ply : 0),
      over() { return n[0] < 2 && n[1] < 2 ? 0 : null; },
      value() {
        let v = 0; const mt = [0, 0];
        for (let s = 0; s < 64; s++) { const p = b[s]; if (!p) continue; const c = p >> 3, q = p & 7, a = c ? s >> 3 : 7 - (s >> 3); let x = V[q]; mt[c] += V[q]; if (q === 1) x += a * 6 + (cen[s] > 3 ? 6 : 0) + (b[s + (c ? -9 : 9)] === 1 + c * 8 || b[s + (c ? -7 : 7)] === 1 + c * 8 ? 6 : 0); else if (q === 2) x += cen[s] * 5; else if (q === 3) x += cen[s] * 5 + Math.min(a, 4) * 3; else if (q === 5 || q === 7) x += cen[s] * 5 + Math.min(a, 4) * 2; else if (q === 4) { let o = 1; for (let r = s & 7; r < 64; r += 8) if (b[r] === 1 + c * 8) { o = 0; break; } x += o * 18 + (a === 6 ? 12 : 0); } else x += n[0] + n[1] > 14 ? (a < 2 ? 16 : a > 2 ? -16 : 0) : cen[s] * 3; v += c ? -x : x; }
        const d = mt[0] - mt[1]; if (Math.abs(d) > 200) { const w = d > 0 ? 0 : 1, l = kp[w ^ 1], k = kp[w], y = Math.max(Math.abs((k >> 3) - (l >> 3)), Math.abs((k & 7) - (l & 7))); v += (w ? -1 : 1) * ((32 - n[0] - n[1]) * 4 + (mt[w ^ 1] < 500 ? (7 - cen[l]) * 9 - y * 8 : 0)); }
        return (t ? -v : v) + 6;
      },
    };
    for (let s = 0; s < 64; s++) if (b[s]) { P.k1 ^= Z1[b[s] * 64 + s]; P.k2 ^= Z2[b[s] * 64 + s]; } if (t) { P.k1 ^= Z1[1024]; P.k2 ^= Z2[1024]; } return P;
  }
  const LV = [null, { depth: 1, noise: 150, ms: 400 }, { depth: 2, noise: 40, ms: 800 }, { ms: 700, depth: 6 }, { ms: 2600 }];
  const run = (H, o) => G.search(board(H[H.length - 1], o.W), { ...o, past: H.slice(-60, -1).map((S) => board(S).k1) });
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 7) Object.assign(o, { depth: 3, noise: 24 }); return run(H, o).m; }
  root.Makruk = { start, turn: (S) => S[64], legal, apply, result, think, run, board, inCheck, king, count, hit, limit, PATHS, VAL, LV, steps: (m) => [m & 63, m >> 6], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
