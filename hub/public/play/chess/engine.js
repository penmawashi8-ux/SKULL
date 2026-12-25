// チェスのルールとCPU。画面とは別スレッド（Worker）でも、Node の試験でも動く。
// 局面 S：[0..63] 盤（0=左上a8、63=右下h1）、64 手番(0白 1黒)、65 キャスリングの権利、66 アンパッサンのマス、67 50手ルールの数
// 駒：1歩 2ナイト 3ビショップ 4ルーク 5クイーン 6キング。黒は +8。手：from | to<<6 | 成る駒<<12
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch;
  const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], DG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], OR = [[-1, 0], [1, 0], [0, -1], [0, 1]], AL = DG.concat(OR);
  // 盤のはみ出しを毎回調べないよう、行き先を先に作っておく
  const ray = (ds, one) => Array.from({ length: 64 }, (_, s) => ds.map(([dr, dc]) => { const a = []; let r = s >> 3, c = s & 7; for (;;) { r += dr; c += dc; if (r < 0 || r > 7 || c < 0 || c > 7) break; a.push(r * 8 + c); if (one) break; } return a; }).filter((a) => a.length));
  const NT = ray(KN, true), KT = ray(AL, true), BR = ray(DG), RR = ray(OR), QR = ray(AL);
  const PATHS = [null, null, NT, BR, RR, QR, KT];
  const PC = [0, 1].map((t) => Array.from({ length: 64 }, (_, s) => { const r = (s >> 3) + (t ? 1 : -1), c = s & 7; return r < 0 || r > 7 ? [] : [c - 1, c + 1].filter((x) => x >= 0 && x < 8).map((x) => r * 8 + x); }));
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  // 位置の点（白から見た上下。Tomasz Michniewski の「単純な評価関数」をもとにした値）
  const T = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 22, 22, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -22, -22, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]];
  const KE = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];
  const Z1 = G.zobrist(16 * 64 + 100, 12345), Z2 = G.zobrist(16 * 64 + 100, 777777);
  const KEEP = new Uint8Array(64).fill(15); KEEP[63] = 14; KEEP[56] = 13; KEEP[60] = 12; KEEP[7] = 11; KEEP[0] = 7; KEEP[4] = 3;   // 動いたら消える権利 1白キング側 2白クイーン側 4黒キング側 8黒クイーン側

  const BACK = [4, 2, 3, 5, 6, 3, 2, 4];
  const start = () => { const S = new Array(68).fill(0); for (let i = 0; i < 8; i++) { S[i] = BACK[i] + 8; S[8 + i] = 9; S[48 + i] = 1; S[56 + i] = BACK[i]; } S[65] = 15; S[66] = -1; return S; };

  function hit(b, s, by) {                       // マス s に、by の駒が利いているか
    const k = by << 3;
    for (const x of PC[by ^ 1][s]) if (b[x] === 1 + k) return true;
    for (const [x] of NT[s]) if (b[x] === 2 + k) return true;
    for (const [x] of KT[s]) if (b[x] === 6 + k) return true;
    for (const l of BR[s]) for (const x of l) { const p = b[x]; if (p) { if (p === 3 + k || p === 5 + k) return true; break; } }
    for (const l of RR[s]) for (const x of l) { const p = b[x]; if (p) { if (p === 4 + k || p === 5 + k) return true; break; } }
    return false;
  }
  function gen(b, t, cr, ep, caps) {
    const out = [], k = t << 3, up = t ? 8 : -8, home = t ? 1 : 6, end = t ? 7 : 0;
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p >> 3 !== t) continue; const q = p & 7;
      if (q === 1) {
        const add = (to) => { if (to >> 3 === end) for (const x of [5, 2, 4, 3]) out.push(s | to << 6 | x << 12); else out.push(s | to << 6); };
        for (const x of PC[t][s]) if ((b[x] && b[x] >> 3 !== t) || x === ep) add(x);
        if (!b[s + up] && (!caps || (s + up) >> 3 === end)) { add(s + up); if (!caps && s >> 3 === home && !b[s + 2 * up]) out.push(s | (s + 2 * up) << 6); }
        continue;
      }
      for (const l of PATHS[q][s]) for (const x of l) { const y = b[x]; if (!y) { if (!caps) out.push(s | x << 6); } else { if (y >> 3 !== t) out.push(s | x << 6); break; } }
      if (q === 6 && !caps && cr >> (t * 2) & 3 && s === (t ? 4 : 60) && !hit(b, s, t ^ 1)) {
        if (cr >> (t * 2) & 1 && !b[s + 1] && !b[s + 2] && b[s + 3] === 4 + k && !hit(b, s + 1, t ^ 1)) out.push(s | (s + 2) << 6);
        if (cr >> (t * 2) & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && b[s - 4] === 4 + k && !hit(b, s - 1, t ^ 1)) out.push(s | (s - 2) << 6);
      }
    }
    return out;
  }
  /** b を直接書きかえて指す。戻り値は取った駒 */
  function put(b, t, ep, m) {
    const f = m & 63, to = m >> 6 & 63, pr = m >> 12, p = b[f]; let cap = b[to];
    b[to] = pr ? pr + (t << 3) : p; b[f] = 0;
    if ((p & 7) === 1 && to === ep && !cap) { const x = to + (t ? -8 : 8); cap = b[x]; b[x] = 0; }
    if ((p & 7) === 6 && Math.abs(to - f) === 2) { if (to > f) { b[to - 1] = b[to + 1]; b[to + 1] = 0; } else { b[to + 1] = b[to - 2]; b[to - 2] = 0; } }
    return cap;
  }
  function apply(S, m) {
    const N = S.slice(), t = S[64], f = m & 63, to = m >> 6 & 63, p = S[f], cap = put(N, t, S[66], m);
    N[64] = t ^ 1; N[65] = S[65] & KEEP[f] & KEEP[to]; N[67] = cap || (p & 7) === 1 ? 0 : S[67] + 1; N[66] = -1;
    // 実際に取れる歩がいるときだけ記録する（同じ局面のくり返しを正しく数えるため）
    if ((p & 7) === 1 && Math.abs(to - f) === 16) { const mid = (f + to) >> 1; if (PC[t][mid].some((x) => N[x] === 1 + (t ^ 1) * 8)) N[66] = mid; }
    return N;
  }
  const king = (S, t) => S.indexOf(6 + t * 8);
  const inCheck = (S) => hit(S, king(S, S[64]), S[64] ^ 1);
  const legal = (S) => gen(S, S[64], S[65], S[66], false).filter((m) => { const N = S.slice(0, 64); put(N, S[64], S[66], m); return !hit(N, king(N, S[64]), S[64] ^ 1); });
  const keyOf = (S) => S.slice(0, 67).join();
  function poor(S) {                              // 両方とも、どうやっても詰ませられない駒しかない
    const a = []; for (let s = 0; s < 64; s++) { const q = S[s] & 7; if (q === 1 || q === 4 || q === 5) return false; if (q === 2) a.push(9); if (q === 3) a.push(((s >> 3) + s) & 1); }
    return a.length < 2 || a.every((x) => x === a[0] && x < 9);
  }
  function result(H) {
    const S = H[H.length - 1];
    if (!legal(S).length) return inCheck(S) ? { w: S[64] ^ 1, why: 'mate' } : { w: -1, why: 'stale' };
    if (poor(S)) return { w: -1, why: 'poor' };
    if (S[67] >= 100) return { w: -1, why: 'fifty' };
    if (S[67] >= 8) { const k = keyOf(S); let n = 0; for (let i = H.length - 1; i >= H.length - 1 - S[67] && i >= 0; i -= 2) if (keyOf(H[i]) === k) n++; if (n >= 3) return { w: -1, why: 'rep' }; }
    return null;
  }

  /* ── CPU ── */
  function board(S) {
    const b = new Int8Array(64), st = []; let t = S[64], cr = S[65], ep = S[66]; for (let i = 0; i < 64; i++) b[i] = S[i];
    const kp = [king(S, 0), king(S, 1)];
    const P = {
      k1: 0, k2: 0,
      gen: (c) => gen(b, t, cr, ep, c),
      order(m) { const c = b[m >> 6 & 63] & 7, p = b[m & 63] & 7; return c ? VAL[c] * 10 - VAL[p] + (m >> 12 ? 800 : 0) + 1000 : m >> 12 ? VAL[m >> 12] * 8 : p === 1 && (m >> 6 & 63) === ep ? 900 : 0; },
      make(m) {
        const f = m & 63, to = m >> 6 & 63, p = b[f]; st.push([m, b.slice(), t, cr, ep, P.k1, P.k2, kp[0], kp[1]]);
        put(b, t, ep, m); if ((p & 7) === 6) kp[t] = to;
        if (hit(b, kp[t], t ^ 1)) { P.undo(); return false; }
        const e0 = ep, c0 = cr, o = st[st.length - 1][1]; cr &= KEEP[f] & KEEP[to]; ep = -1;
        if ((p & 7) === 1 && Math.abs(to - f) === 16) { const mid = (f + to) >> 1; for (const x of PC[t][mid]) if (b[x] === 1 + (t ^ 1) * 8) ep = mid; }
        // 変わったマスだけハッシュを直す
        const fix = (s) => { if (o[s] !== b[s]) { P.k1 ^= Z1[o[s] * 64 + s] ^ Z1[b[s] * 64 + s]; P.k2 ^= Z2[o[s] * 64 + s] ^ Z2[b[s] * 64 + s]; } };
        fix(f); fix(to); if ((p & 7) === 1 && to === e0) fix(to + (t ? -8 : 8)); if ((p & 7) === 6 && Math.abs(to - f) === 2) { fix(to > f ? to - 1 : to + 1); fix(to > f ? to + 1 : to - 2); }
        P.k1 ^= Z1[1024] ^ Z1[1030 + c0] ^ Z1[1030 + cr] ^ Z1[1050 + (e0 + 1) % 9] ^ Z1[1050 + (ep + 1) % 9]; P.k2 ^= Z2[1024] ^ Z2[1030 + c0] ^ Z2[1030 + cr] ^ Z2[1050 + (e0 + 1) % 9] ^ Z2[1050 + (ep + 1) % 9];
        t ^= 1; return true;
      },
      undo() { const x = st.pop(); b.set(x[1]); t = x[2]; cr = x[3]; ep = x[4]; P.k1 = x[5]; P.k2 = x[6]; kp[0] = x[7]; kp[1] = x[8]; },
      pass() { st.push([0, b.slice(), t, cr, ep, P.k1, P.k2, kp[0], kp[1]]); ep = -1; t ^= 1; P.k1 ^= Z1[1024] ^ 0x55555; P.k2 ^= Z2[1024]; }, unpass() { P.undo(); },
      check: () => hit(b, kp[t], t ^ 1),
      stuck: (ply) => (hit(b, kp[t], t ^ 1) ? -G.MATE + ply : 0),
      value() {
        let mg = 0, eg = 0, ph = 0; const bp = [0, 0], pf = [new Int8Array(10), new Int8Array(10)], ps = [];
        for (let s = 0; s < 64; s++) {
          const p = b[s]; if (!p) continue; const c = p >> 3, q = p & 7, i = c ? s ^ 56 : s, g = c ? -1 : 1;
          if (q === 6) { mg += g * T[6][i]; eg += g * KE[i]; continue; }
          let v = VAL[q] + T[q][i]; mg += g * v; eg += g * (q === 1 ? VAL[1] + T[1][i] + (6 - (i >> 3)) * 8 : v);
          if (q === 1) { pf[c][(s & 7) + 1]++; ps.push(s); } else { ph += q === 5 ? 4 : q === 4 ? 2 : 1; if (q === 3) bp[c]++; else if (q === 4) { const f = (s & 7); let o = 1; for (let r = f; r < 64; r += 8) if (b[r] === 1 + c * 8) { o = 0; break; } if (o) mg += g * 18; } }
        }
        for (const s of ps) {
          const c = b[s] >> 3, g = c ? -1 : 1, f = s & 7, r = s >> 3; let v = 0;
          if (pf[c][f + 1] > 1) v -= 12; if (!pf[c][f] && !pf[c][f + 2]) v -= 14;
          let free = true; for (const x of ps) if (b[x] >> 3 !== c && Math.abs((x & 7) - f) < 2 && (c ? x >> 3 > r : x >> 3 < r)) { free = false; break; }
          const adv = c ? r - 1 : 6 - r; mg += g * (v + (free ? adv * 6 : 0)); eg += g * (v + (free ? 15 + adv * adv * 6 : 0));
        }
        if (bp[0] > 1) { mg += 30; eg += 45; } if (bp[1] > 1) { mg -= 30; eg -= 45; }
        for (const c of [0, 1]) { const k = kp[c], f = k & 7, up = c ? 8 : -8; let v = 0; if (f !== 3 && f !== 4) for (const d of [-1, 0, 1]) { if (f + d < 0 || f + d > 7) continue; if (b[k + up + d] === 1 + c * 8) v += 11; else if (b[k + 2 * up + d] === 1 + c * 8) v += 5; } mg += c ? -v : v; }
        if (ph > 24) ph = 24; let v = Math.round((mg * ph + eg * (24 - ph)) / 24);
        if (ph <= 6 && Math.abs(v) > 200) { const w = v > 0 ? 0 : 1, l = kp[w ^ 1], k = kp[w], d = Math.max(Math.abs((k >> 3) - (l >> 3)), Math.abs((k & 7) - (l & 7))), e = Math.max(Math.abs((l >> 3) * 2 - 7), Math.abs((l & 7) * 2 - 7)); v += (w ? -1 : 1) * (e * 6 - d * 8); }   // 勝っている終盤は、相手の王を端に追い、自分の王を近づける
        return (t ? -v : v) + 8;
      },
    };
    for (let s = 0; s < 64; s++) { P.k1 ^= Z1[b[s] * 64 + s]; P.k2 ^= Z2[b[s] * 64 + s]; }
    if (t) { P.k1 ^= Z1[1024]; P.k2 ^= Z2[1024]; }
    return P;
  }
  // 序盤の定跡（白から見て自然な形だけ。a1 のような座標で書く）
  const BOOK = ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3', 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6', 'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6', 'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1'].map((l) => l.split(' ').map((x) => { const q = (i) => (56 - x.charCodeAt(i + 1)) * 8 + x.charCodeAt(i) - 97; return q(0) | q(2) << 6; }));
  const LV = [null, { depth: 1, noise: 180, ms: 400 }, { depth: 2, noise: 45, ms: 900 }, { ms: 700, depth: 6 }, { ms: 2800 }];
  function run(H, o) { const P = board(H[H.length - 1]), past = []; for (const S of H.slice(-60, -1)) past.push(board(S).k1); return G.search(P, { ...o, past }); }
  function think(H, opt, level) {
    if (level > 1 && H.length <= 9) {
      const mv = []; for (let i = 1; i < H.length; i++) mv.push(legal(H[i - 1]).find((m) => keyOf(apply(H[i - 1], m)) === keyOf(H[i])));
      const c = BOOK.filter((l) => l.length > mv.length && mv.every((m, i) => l[i] === m)); if (c.length) return c[Math.floor(Math.random() * c.length)][mv.length];
    }
    return run(H, LV[level]).m;
  }
  const E = { start, turn: (S) => S[64], legal, apply, result, think, run, inCheck, king, hit, steps: (m) => [m & 63, m >> 6 & 63], LV };
  root.Chess = E;
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
