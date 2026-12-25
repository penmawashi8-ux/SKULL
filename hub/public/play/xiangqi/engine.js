// 中国象棋（シャンチー）のルールとCPU。
// 局面 S：[0..89] 9列×10段（0=左上）、90 手番(0紅＝下 1黒)、91 駒を取らない手の数
// 駒：1帥 2仕 3相 4馬 5車 6砲 7兵、黒は +8。手：from | to<<7
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, Z1 = G.zobrist(16 * 90 + 1, 91), Z2 = G.zobrist(16 * 90 + 1, 7717), VAL = [0, 0, 200, 200, 400, 900, 450, 100];
  const at = (r, c) => (r < 0 || r > 9 || c < 0 || c > 8 ? -1 : r * 9 + c), R = (s) => (s / 9) | 0, C = (s) => s % 9;
  const all = Array.from({ length: 90 }, (_, s) => s), O4 = [[-1, 0], [1, 0], [0, -1], [0, 1]], D4 = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const home = (r, t) => (t ? r < 5 : r > 4), palace = (r, c, t) => c > 2 && c < 6 && (t ? r >= 0 && r < 3 : r > 6 && r < 10);
  const KM = [0, 1].map((t) => all.map((s) => O4.map(([a, b]) => [R(s) + a, C(s) + b]).filter(([r, c]) => palace(r, c, t)).map(([r, c]) => at(r, c))));
  const AM = [0, 1].map((t) => all.map((s) => D4.map(([a, b]) => [R(s) + a, C(s) + b]).filter(([r, c]) => palace(r, c, t)).map(([r, c]) => at(r, c))));
  const EM = [0, 1].map((t) => all.map((s) => D4.map(([a, b]) => [at(R(s) + 2 * a, C(s) + 2 * b), at(R(s) + a, C(s) + b)]).filter(([x]) => x >= 0 && home(R(x), t))));   // [行き先, 目]
  const HM = all.map((s) => { const o = []; for (const [a, b] of O4) { const leg = at(R(s) + a, C(s) + b); if (leg < 0) continue; for (const k of [-1, 1]) { const x = at(R(s) + 2 * a + (a ? 0 : k), C(s) + 2 * b + (b ? 0 : k)); if (x >= 0) o.push([x, leg]); } } return o; });   // [行き先, 足]
  const HA = all.map((s) => { const o = []; for (const f of all) for (const [x, leg] of HM[f]) if (x === s) o.push([f, leg]); return o; });
  const PM = [0, 1].map((t) => all.map((s) => { const o = [at(R(s) + (t ? 1 : -1), C(s))]; if (!home(R(s), t)) o.push(at(R(s), C(s) - 1), at(R(s), C(s) + 1)); return o.filter((x) => x >= 0); }));
  const PA = [0, 1].map((t) => all.map((s) => all.filter((f) => PM[t][f].includes(s))));
  const RAY = all.map((s) => O4.map(([a, b]) => { const o = []; let r = R(s) + a, c = C(s) + b; while (at(r, c) >= 0) { o.push(at(r, c)); r += a; c += b; } return o; }));

  function start() {
    const S = new Array(92).fill(0); [5, 4, 3, 2, 1, 2, 3, 4, 5].forEach((p, c) => { S[c] = p + 8; S[81 + c] = p; });
    for (const c of [1, 7]) { S[18 + c] = 14; S[63 + c] = 6; } for (const c of [0, 2, 4, 6, 8]) { S[27 + c] = 15; S[54 + c] = 7; } return S;
  }
  function gen(b, t, caps) {
    const out = [], add = (f, x) => { const q = b[x]; if (q ? q >> 3 !== t : !caps) out.push(f | x << 7); };
    for (let s = 0; s < 90; s++) {
      const p = b[s]; if (!p || p >> 3 !== t) continue;
      switch (p & 7) {
        case 1: for (const x of KM[t][s]) add(s, x); break;
        case 2: for (const x of AM[t][s]) add(s, x); break;
        case 3: for (const [x, e] of EM[t][s]) if (!b[e]) add(s, x); break;
        case 4: for (const [x, e] of HM[s]) if (!b[e]) add(s, x); break;
        case 5: for (const ray of RAY[s]) for (const x of ray) { add(s, x); if (b[x]) break; } break;
        case 6: for (const ray of RAY[s]) { let n = 0; for (const x of ray) { if (!n) { if (b[x]) n = 1; else if (!caps) out.push(s | x << 7); } else if (b[x]) { if (b[x] >> 3 !== t) out.push(s | x << 7); break; } } } break;
        default: for (const x of PM[t][s]) add(s, x);
      }
    }
    return out;
  }
  /** t の帥が取られる形か（向かい合わせもふくむ） */
  function danger(b, t, k) {
    const e = (t ^ 1) << 3;
    for (const ray of RAY[k]) { let n = 0; for (const x of ray) { const q = b[x]; if (!q) continue; if (!n) { if (q === e + 5) return true; if (q === e + 1 && C(x) === C(k)) return true; n = 1; } else { if (q === e + 6) return true; break; } } }
    for (const [f, leg] of HA[k]) if (b[f] === e + 4 && !b[leg]) return true;
    for (const f of PA[t ^ 1][k]) if (b[f] === e + 7) return true;
    return false;
  }
  const king = (b, t) => b.indexOf(1 + t * 8), inCheck = (S) => danger(S, S[90], king(S, S[90]));
  const legal = (S) => { const t = S[90], N = S.slice(0, 90); return gen(N, t, false).filter((m) => { const f = m & 127, x = m >> 7, q = N[x], p = N[f]; N[x] = p; N[f] = 0; const k = king(N, t), bad = danger(N, t, k); N[f] = p; N[x] = q; return !bad; }); };
  function apply(S, m) { const N = S.slice(), f = m & 127, x = m >> 7; N[91] = N[x] ? 0 : S[91] + 1; N[x] = N[f]; N[f] = 0; N[90] ^= 1; return N; }
  const key = (S) => S.slice(0, 91).join();
  function result(H) {
    const S = H[H.length - 1], t = S[90];
    if (!legal(S).length) return { w: t ^ 1, why: inCheck(S) ? 'mate' : 'stuck' };                 // 動かせないのも負け
    if (!S.slice(0, 90).some((p) => (p & 7) > 3)) return { w: -1, why: 'poor' };                    // 川を渡れる駒が残っていない
    if (S[91] >= 120) return { w: -1, why: 'sixty' };
    if (S[91] >= 8) {
      const k = key(S), at = []; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[91]; i -= 2) if (key(H[i]) === k) at.push(i);
      if (at.length >= 3) {                                                                           // くり返し。王手をかけ続けた側の負け
        const a = [true, true]; for (let i = at[at.length - 1] + 1; i < H.length; i++) if (!inCheck(H[i])) a[H[i][90] ^ 1] = false;
        return a[0] !== a[1] ? { w: a[0] ? 1 : 0, why: 'chase' } : { w: -1, why: 'rep' };
      }
    }
    return null;
  }

  /* ── CPU ── */
  // 置き場所の点（紅から見た向き、上が敵陣）
  const POS = all.map(() => 0); const T = [null, null, null, null, null, null, null, null].map(() => POS.slice());
  for (const s of all) {
    const r = R(s), c = C(s), mid = 4 - Math.abs(c - 4), adv = 9 - r;
    T[1][s] = (r === 9 ? 10 : r === 8 ? -10 : -30) + (c === 4 ? 6 : 0); T[2][s] = r === 8 ? 6 : r === 7 ? -6 : 0; T[3][s] = c === 4 ? 12 : c === 0 || c === 8 ? -8 : 0;
    T[4][s] = (adv > 1 ? 14 : 0) + mid * 5 + Math.min(adv, 7) * 7 - (r === 0 ? 20 : 0) - (r === 9 ? 18 : 0) - (r === 8 && c === 4 ? 30 : 0);
    T[5][s] = mid * 3 + (r === 9 ? -6 : 0) + (r < 5 ? 12 : 0) + (r === 1 || r === 2 ? 8 : 0); T[6][s] = (c === 4 ? 18 : 0) + (r === 7 ? 6 : 0) + (r === 0 ? 8 : 0) - (r > 2 && r < 5 ? 4 : 0);
    T[7][s] = r > 4 ? (c === 4 ? 8 : 0) + (r < 6 ? 6 : 0) : 60 + mid * 14 + (r === 0 ? -50 : r < 4 ? 22 : 0);
  }
  function board(S) {
    const b = new Int8Array(90), st = [], kp = [king(S, 0), king(S, 1)]; let t = S[90]; for (let i = 0; i < 90; i++) b[i] = S[i];
    let sc = 0; const w = (p, s) => { const c = p >> 3, q = p & 7, v = VAL[q] + T[q][c ? 89 - s : s]; return c ? -v : v; }; for (const s of all) if (b[s]) sc += w(b[s], s);
    const P = {
      k1: 0, k2: 0, gen: (c) => gen(b, t, c),
      order(m) { const q = b[m >> 7] & 7; return q ? VAL[q] * 10 - VAL[b[m & 127] & 7] + 1000 : 0; },
      make(m) {
        const f = m & 127, x = m >> 7, p = b[f], q = b[x]; st.push([m, q, P.k1, P.k2, sc]); b[x] = p; b[f] = 0; if ((p & 7) === 1) kp[t] = x;
        if (danger(b, t, kp[t])) { t ^= 1; P.undo(); return false; }
        sc += w(p, x) - w(p, f) - (q ? w(q, x) : 0); P.k1 ^= Z1[p * 90 + f] ^ Z1[p * 90 + x] ^ (q ? Z1[q * 90 + x] : 0) ^ Z1[1440]; P.k2 ^= Z2[p * 90 + f] ^ Z2[p * 90 + x] ^ (q ? Z2[q * 90 + x] : 0) ^ Z2[1440]; t ^= 1; return true;
      },
      undo() { const [m, q, a, c, v] = st.pop(); t ^= 1; const f = m & 127, x = m >> 7; if (m) { b[f] = b[x]; b[x] = q; if ((b[f] & 7) === 1) kp[t] = f; } P.k1 = a; P.k2 = c; sc = v; },
      pass() { st.push([0, 0, P.k1, P.k2, sc]); t ^= 1; P.k1 ^= Z1[1440] ^ 0x5555; P.k2 ^= Z2[1440]; }, unpass() { P.undo(); },
      check: () => danger(b, t, kp[t]), stuck: (ply) => -G.MATE + ply,
      value() {                                      // 駒の点と置き場所。守りの駒が欠けた側は、敵の大駒が多いほど危ない
        const g = [0, 0], big = [0, 0]; let v = sc, mob = 0;
        for (let s = 0; s < 90; s++) { const p = b[s]; if (!p) continue; const c = p >> 3, q = p & 7; if (q === 2 || q === 3) g[c]++; else if (q > 3 && q < 7) { big[c] += q === 5 ? 2 : 1; if (q === 4) { let n = 0; for (const [, leg] of HM[s]) if (!b[leg]) n++; mob += (c ? -1 : 1) * n * 5; } else if (q === 5) { let n = 0; for (const ray of RAY[s]) for (const x of ray) { if (b[x]) break; n++; } mob += (c ? -1 : 1) * n * 3; } } }
        v += mob - (4 - g[0]) * big[1] * 9 + (4 - g[1]) * big[0] * 9; return (t ? -v : v) + 6;
      },
    };
    for (const s of all) if (b[s]) { P.k1 ^= Z1[b[s] * 90 + s]; P.k2 ^= Z2[b[s] * 90 + s]; } if (t) { P.k1 ^= Z1[1440]; P.k2 ^= Z2[1440]; }
    return P;
  }
  const LV = [null, { depth: 1, noise: 200, ms: 400 }, { depth: 2, noise: 45, ms: 900 }, { ms: 800, depth: 6 }, { ms: 2800 }];
  function run(H, o) {
    const S = H[H.length - 1], avoid = []; if (H.length > 6) for (const m of legal(S)) { const r = result(H.concat([apply(S, m)])); if (r && r.w === (S[90] ^ 1)) avoid.push(m); }     // 王手のくり返しで負ける手は、さける
    return G.search(board(S), { ...o, avoid, past: H.slice(-40, -1).map((x) => board(x).k1) });
  }
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 5) Object.assign(o, { depth: 3, noise: 16 }); return run(H, o).m; }
  root.Xiangqi = { start, turn: (S) => S[90], legal, apply, result, think, run, inCheck, king, steps: (m) => [m & 127, m >> 7], LV, VAL };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
