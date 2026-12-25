// 闘獣棋（どうぶつの将棋）のルールとCPU。
// 局面 S：[0..62] 7列×9段（0=左上）、63 手番(0青＝下 1赤)、64 駒を取らない手の数
// 駒の強さ：1ねずみ 2ねこ 3いぬ 4おおかみ 5ひょう 6とら 7ライオン 8ぞう、赤は +8。手：from | to<<6
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, Z1 = G.zobrist(17 * 63 + 1, 63), Z2 = G.zobrist(17 * 63 + 1, 4242), VAL = [0, 500, 200, 300, 400, 500, 800, 900, 1000];
  const all = Array.from({ length: 63 }, (_, s) => s), R = (s) => (s / 7) | 0, C = (s) => s % 7, at = (r, c) => (r < 0 || r > 8 || c < 0 || c > 6 ? -1 : r * 7 + c), O4 = [[-1, 0], [0, -1], [0, 1], [1, 0]];
  const WATER = all.map((s) => R(s) > 2 && R(s) < 6 && [1, 2, 4, 5].includes(C(s))), DEN = [59, 3], TRAP = [[58, 60, 52], [2, 4, 10]], TR = new Int8Array(63).fill(-1); TRAP.forEach((a, t) => a.forEach((s) => { TR[s] = t; }));   // TR：だれの陣のわなか
  const N4 = all.map((s) => O4.map(([a, b]) => at(R(s) + a, C(s) + b)).filter((x) => x >= 0));
  const JUMP = all.map((s) => (WATER[s] ? [] : O4.map(([a, b]) => { const o = []; let r = R(s) + a, c = C(s) + b; while (at(r, c) >= 0 && WATER[at(r, c)]) { o.push(at(r, c)); r += a; c += b; } return o.length && at(r, c) >= 0 ? [at(r, c), o] : null; }).filter(Boolean)));   // [着く所, 間の水]
  function start() { const S = new Array(65).fill(0), top = [[0, 7], [6, 6], [8, 3], [12, 2], [14, 1], [16, 5], [18, 4], [20, 8]]; for (const [s, p] of top) { S[s] = p + 8; S[62 - s] = p; } return S; }
  /** f の駒 p が、x にいる敵 q を取れるか */
  const beats = (p, q, f, x) => { const a = (p - 1) & 7, d = (q - 1) & 7, t = p > 8 ? 1 : 0; if (WATER[f] !== WATER[x]) return false; if (TR[x] === t) return true; if (a === 0) return d === 0 || d === 7; if (a === 7 && d === 0) return false; return a >= d; };
  function gen(b, t, caps) {
    const out = [];
    for (let s = 0; s < 63; s++) {
      const p = b[s]; if (!p || (p > 8 ? 1 : 0) !== t) continue; const k = (p - 1) & 7;
      for (const x of N4[s]) { if (x === DEN[t] || (WATER[x] && k)) continue; const q = b[x]; if (!q ? !caps || x === DEN[t ^ 1] : (q > 8 ? 1 : 0) !== t && beats(p, q, s, x)) out.push(s | x << 6); }
      if (k === 5 || k === 6) for (const [x, w] of JUMP[s]) { if (w.some((y) => b[y])) continue; const q = b[x]; if (!q ? !caps : (q > 8 ? 1 : 0) !== t && beats(p, q, s, x)) out.push(s | x << 6); }
    }
    return out;
  }
  const legal = (S) => gen(S, S[63], false);
  function apply(S, m) { const N = S.slice(), f = m & 63, x = m >> 6; N[64] = N[x] ? 0 : S[64] + 1; N[x] = N[f]; N[f] = 0; N[63] ^= 1; return N; }
  const key = (S) => S.slice(0, 64).join();
  function result(H) {
    const S = H[H.length - 1], t = S[63]; if (S[DEN[t]]) return { w: t ^ 1, why: 'den' }; let n = 0; for (let s = 0; s < 63; s++) if (S[s] && (S[s] > 8 ? 1 : 0) === t) n++;
    if (!n) return { w: t ^ 1, why: 'all' }; if (!legal(S).length) return { w: t ^ 1, why: 'stuck' }; if (S[64] >= 100) return { w: -1, why: 'long' };
    if (S[64] >= 8) { const k = key(S); let c = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[64]; i -= 2) if (key(H[i]) === k) c++; if (c >= 3) return { w: -1, why: 'rep' }; }
    return null;
  }

  /* ── CPU ── */
  const DIST = [0, 1].map((t) => all.map((s) => Math.abs(R(s) - R(DEN[t])) + Math.abs(C(s) - 3)));      // 敵の巣までの近さ（t の巣から）
  function board(S) {
    const b = new Int8Array(63), st = []; let t = S[63], won = S[DEN[S[63]]] ? 1 : 0; for (let i = 0; i < 63; i++) b[i] = S[i];
    const P = {
      k1: 0, k2: 0, gen: (c) => gen(b, t, c), over: (ply) => (b[DEN[t]] ? -G.MATE + ply : null),
      order(m) { const x = m >> 6, q = b[x]; return x === DEN[t ^ 1] ? 1e5 : q ? VAL[((q - 1) & 7) + 1] * 10 - VAL[((b[m & 63] - 1) & 7) + 1] + 2000 : 0; },
      make(m) { const f = m & 63, x = m >> 6, p = b[f], q = b[x]; st.push([m, q, P.k1, P.k2]); b[x] = p; b[f] = 0; P.k1 ^= Z1[p * 63 + f] ^ Z1[p * 63 + x] ^ (q ? Z1[q * 63 + x] : 0) ^ Z1[1071]; P.k2 ^= Z2[p * 63 + f] ^ Z2[p * 63 + x] ^ (q ? Z2[q * 63 + x] : 0) ^ Z2[1071]; t ^= 1; return true; },
      undo() { const [m, q, a, c] = st.pop(); t ^= 1; const f = m & 63, x = m >> 6; b[f] = b[x]; b[x] = q; P.k1 = a; P.k2 = c; }, check: () => false, stuck: (ply) => -G.MATE + ply,
      value() {
        let v = 0; const has = [0, 0], max = [0, 0]; for (let s = 0; s < 63; s++) if (b[s]) { const c = b[s] > 8 ? 1 : 0, k = ((b[s] - 1) & 7) + 1; has[c] |= 1 << k; if (k > max[c]) max[c] = k; }
        for (let s = 0; s < 63; s++) {
          const p = b[s]; if (!p) continue; const c = p > 8 ? 1 : 0, k = ((p - 1) & 7) + 1, d = DIST[c ^ 1][s]; let x = VAL[k]; if (k === 1 && !(has[c ^ 1] >> 8 & 1)) x = 250; else if (k === 8 && !(has[c ^ 1] >> 1 & 1)) x = 1150;
          x += (12 - d) * (k > 5 ? 9 : k === 1 ? 6 : 4) + (d < 3 ? 25 : 0); if (TR[s] === (c ^ 1)) { let safe = true; for (const y of N4[s]) if (b[y] && (b[y] > 8 ? 1 : 0) !== c) safe = false; x += safe ? 260 : -x * 0.5; }
          if (DIST[c][s] < 3 && k < 6) x += 14; v += c ? -x : x;                       // 弱い駒は、巣の守りに残す
        }
        return Math.round(t ? -v : v) + 4;
      },
    };
    for (const s of all) if (b[s]) { P.k1 ^= Z1[b[s] * 63 + s]; P.k2 ^= Z2[b[s] * 63 + s]; } if (t) { P.k1 ^= Z1[1071]; P.k2 ^= Z2[1071]; } return P;
  }
  const LV = [null, { depth: 1, noise: 160, ms: 400 }, { depth: 3, noise: 50, ms: 700 }, { ms: 800, depth: 7 }, { ms: 2400 }];
  const run = (H, o) => G.search(board(H[H.length - 1]), { ...o, past: H.slice(-40, -1).map((x) => board(x).k1) });
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 5) Object.assign(o, { depth: 4, noise: 14 }); return run(H, o).m; }
  root.Jungle = { start, turn: (S) => S[63], legal, apply, result, think, run, steps: (m) => [m & 63, m >> 6], WATER, DEN, TR, LV, beats };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
