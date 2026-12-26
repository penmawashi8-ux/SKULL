// チャンギ（韓国の将棋）のルールとCPU。
// 局面 S：[0..89] 9列×10段（0=左上）、90 手番(0楚＝下・先手 1漢)、91 駒を取らない手の数、92 続けて休んだ数
// 駒：1王 2士 3象 4馬 5車 6包 7兵（卒）、漢は +8。手：from | to<<7、休みは 'pass'（読みの中では 16383）
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, Z1 = G.zobrist(16 * 90 + 1, 91), Z2 = G.zobrist(16 * 90 + 1, 7717), VAL = [0, 0, 300, 300, 500, 1300, 700, 200], PT = [0, 0, 3, 3, 5, 13, 7, 2], PASS = 16383;
  const at = (r, c) => (r < 0 || r > 9 || c < 0 || c > 8 ? -1 : r * 9 + c), R = (s) => (s / 9) | 0, C = (s) => s % 9, all = Array.from({ length: 90 }, (_, s) => s), O4 = [[-1, 0], [1, 0], [0, -1], [0, 1]], D4 = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const inP = (s) => (s >= 0 && C(s) > 2 && C(s) < 6 ? (R(s) < 3 ? 1 : R(s) > 6 ? 0 : -1) : -1), node = (s) => inP(s) >= 0 && (C(s) + R(s) + (R(s) < 3 ? 1 : 0)) % 2 === 0;   // node：宮のななめの線がある所（四すみとまん中）
  const DG = all.map((s) => (node(s) ? D4.map(([a, b]) => at(R(s) + a, C(s) + b)).filter((x) => inP(x) === inP(s) && node(x)) : []));
  const KM = all.map((s) => O4.map(([a, b]) => at(R(s) + a, C(s) + b)).filter((x) => x >= 0 && inP(x) === inP(s) && inP(s) >= 0).concat(DG[s]));
  const HM = all.map((s) => { const o = []; for (const [a, b] of O4) { const leg = at(R(s) + a, C(s) + b); if (leg < 0) continue; for (const k of [-1, 1]) { const x = at(R(s) + 2 * a + (a ? 0 : k), C(s) + 2 * b + (b ? 0 : k)); if (x >= 0) o.push([x, leg]); } } return o; });
  const EM = all.map((s) => { const o = []; for (const [a, b] of O4) for (const k of [-1, 1]) { const p = at(R(s) + a, C(s) + b), q = at(R(s) + 2 * a + (a ? 0 : k), C(s) + 2 * b + (b ? 0 : k)), x = at(R(s) + 3 * a + (a ? 0 : 2 * k), C(s) + 3 * b + (b ? 0 : 2 * k)); if (x >= 0) o.push([x, p, q]); } return o; });
  const back = (T) => all.map((s) => { const o = []; for (const f of all) for (const y of T[f]) if (y[0] === s) o.push([f].concat(y.slice(1))); return o; }), HA = back(HM), EA = back(EM);
  const PM = [0, 1].map((t) => all.map((s) => { const d = t ? 1 : -1, o = [at(R(s) + d, C(s)), at(R(s), C(s) - 1), at(R(s), C(s) + 1)].filter((x) => x >= 0); if (inP(s) === (t ^ 1)) for (const x of DG[s]) if (R(x) === R(s) + d) o.push(x); return o; }));
  const PA = [0, 1].map((t) => all.map((s) => all.filter((f) => PM[t][f].includes(s))));
  const RAY = all.map((s) => { const o = O4.map(([a, b]) => { const l = []; let r = R(s) + a, c = C(s) + b; while (at(r, c) >= 0) { l.push(at(r, c)); r += a; c += b; } return l; }); for (const x of DG[s]) { const l = [x], y = at(2 * R(x) - R(s), 2 * C(x) - C(s)); if (y >= 0 && DG[x].includes(y)) l.push(y); o.push(l); } return o.filter((l) => l.length); });
  // 馬と象の並び。0 象馬象馬 1 馬象馬象 2 馬象象馬 3 象馬馬象（盤の左から）
  const SET = [[3, 4, 3, 4], [4, 3, 4, 3], [4, 3, 3, 4], [3, 4, 4, 3]];
  function start(opt) { const S = new Array(93).fill(0), o = opt || {}; for (const t of [0, 1]) { const k = t * 8, r = t ? 0 : 9, b = t ? 2 : 7, p = t ? 3 : 6, z = SET[(t ? o.hs : o.cs) || 0]; [[0, 5], [1, z[0]], [2, z[1]], [3, 2], [5, 2], [6, z[2]], [7, z[3]], [8, 5]].forEach(([c, q]) => { S[at(r, c)] = q + k; }); S[at(t ? 1 : 8, 4)] = 1 + k; S[at(b, 1)] = S[at(b, 7)] = 6 + k; for (const c of [0, 2, 4, 6, 8]) S[at(p, c)] = 7 + k; } return S; }
  const deal = (o) => ({ ...o, cs: o.mix ? Math.floor(Math.random() * 4) : 1, hs: o.mix ? Math.floor(Math.random() * 4) : 1 }), validOpt = (o) => [o.cs, o.hs].every((x) => Number.isInteger(x) && x >= 0 && x < 4);
  function gen(b, t, caps) {
    const out = [], add = (f, x) => { const q = b[x]; if (q ? q >> 3 !== t : !caps) out.push(f | x << 7); };
    for (let s = 0; s < 90; s++) {
      const p = b[s]; if (!p || p >> 3 !== t) continue;
      switch (p & 7) {
        case 1: case 2: for (const x of KM[s]) add(s, x); break;
        case 3: for (const [x, e, f] of EM[s]) if (!b[e] && !b[f]) add(s, x); break;
        case 4: for (const [x, e] of HM[s]) if (!b[e]) add(s, x); break;
        case 5: for (const ray of RAY[s]) for (const x of ray) { add(s, x); if (b[x]) break; } break;
        case 6: for (const ray of RAY[s]) { let n = 0; for (const x of ray) { const q = b[x]; if (!n) { if (q) { if ((q & 7) === 6) break; n = 1; } } else if (!q) { if (!caps) out.push(s | x << 7); } else { if ((q & 7) !== 6 && q >> 3 !== t) out.push(s | x << 7); break; } } } break;
        default: for (const x of PM[t][s]) add(s, x);
      }
    }
    return out;
  }
  /** t の王が取られる形か */
  function danger(b, t, k) {
    const e = (t ^ 1) << 3;
    for (const ray of RAY[k]) { let n = 0; for (const x of ray) { const q = b[x]; if (!q) continue; if (!n) { if (q === e + 5) return true; if ((q & 7) === 6) break; n = 1; } else { if (q === e + 6) return true; break; } } }
    for (const [f, leg] of HA[k]) if (b[f] === e + 4 && !b[leg]) return true; for (const [f, u, v] of EA[k]) if (b[f] === e + 3 && !b[u] && !b[v]) return true;
    for (const f of PA[t ^ 1][k]) if (b[f] === e + 7) return true; return false;
  }
  const king = (b, t) => b.indexOf(1 + t * 8), inCheck = (S) => danger(S, S[90], king(S, S[90]));
  /** 王どうしが、間に駒が無いまま向かい合っているか（ビッチャン） */
  function face(S) { const a = king(S, 1), b = king(S, 0); if (C(a) !== C(b)) return false; for (let s = a + 9; s < b; s += 9) if (S[s]) return false; return true; }
  const moves = (S) => { const t = S[90], N = S.slice(0, 90); return gen(N, t, false).filter((m) => { const f = m & 127, x = m >> 7, q = N[x], p = N[f]; N[x] = p; N[f] = 0; const bad = danger(N, t, king(N, t)); N[f] = p; N[x] = q; return !bad; }); };
  /** 向かい合いで決まる設定（bik）なら、向かい合ったままにする手は「休み」だけ（休むと、点で決まる） */
  function legal(S, H, opt) { let L = moves(S); if (opt && opt.bik && face(S)) L = L.filter((m) => !face(apply(S, m))); return inCheck(S) ? L : L.concat(['pass']); }
  function apply(S, m) { const N = S.slice(); N[90] ^= 1; if (m === 'pass') { N[91]++; N[92]++; return N; } const f = m & 127, x = m >> 7; N[92] = 0; N[91] = N[x] ? 0 : S[91] + 1; N[x] = N[f]; N[f] = 0; return N; }
  const pts = (S) => { const v = [0, 1.5]; for (let i = 0; i < 90; i++) if (S[i]) v[S[i] >> 3] += PT[S[i] & 7]; return v; }, key = (S) => S.slice(0, 91).join();
  function result(H, opt) {
    const S = H[H.length - 1], t = S[90], n = H.length, by = (why) => { const v = pts(S); return { w: v[0] > v[1] ? 0 : 1, why, v }; }; if (!legal(S, H, opt).length) return { w: t ^ 1, why: 'mate' };
    if (opt && opt.bik && n > 2 && face(S) && face(H[n - 2])) return by('bik'); if (S[92] >= 2) return by('pass'); if (S[91] >= 100) return by('fifty');
    if (S[91] >= 8) { const k = key(S); let c = 0; for (let i = n - 1; i >= 0 && i >= n - 1 - S[91]; i -= 2) if (key(H[i]) === k) c++; if (c >= 3) return by('rep'); }
    return null;
  }

  /* ── CPU ── */
  // 置き場所の点（楚から見た向き、上が敵陣）
  const T = Array.from({ length: 8 }, () => all.map(() => 0));
  for (const s of all) {
    const r = R(s), c = C(s), mid = 4 - Math.abs(c - 4), adv = 9 - r;
    T[1][s] = (r === 9 ? 24 : r === 8 ? 10 : -20) + (c === 4 ? 0 : 4); T[2][s] = r === 8 ? 8 : r === 9 ? 4 : -8; T[3][s] = (r < 9 ? 14 : 0) + mid * 4 + (r > 4 && r < 8 ? 10 : 0) - (c === 0 || c === 8 ? 8 : 0);
    T[4][s] = (r < 9 ? 14 : 0) + mid * 6 + Math.min(adv, 6) * 5 - (r === 0 ? 16 : 0); T[5][s] = mid * 4 + (r < 5 ? 16 : 0) + (r < 3 ? 10 : 0); T[6][s] = (c === 4 ? 24 : 0) + (r === 7 ? 8 : r === 9 || r === 8 ? 6 : 0);
    T[7][s] = mid * 6 + (r === 6 ? 0 : r > 2 ? 12 : r > 0 ? 34 : -40);
  }
  function board(S) {
    const b = new Int8Array(90), st = [], kp = [king(S, 0), king(S, 1)]; let t = S[90]; for (let i = 0; i < 90; i++) b[i] = S[i];
    let sc = 0; const w = (p, s) => { const c = p >> 3, q = p & 7, v = VAL[q] + T[q][c ? 89 - s : s]; return c ? -v : v; }; for (const s of all) if (b[s]) sc += w(b[s], s);
    const P = {
      k1: 0, k2: 0, qleft: 2, gen(c) { const L = gen(b, t, c); if (!c && !danger(b, t, kp[t])) L.push(PASS); return L; },
      order(m) { if (m === PASS) return -500; const q = b[m >> 7] & 7; return q ? VAL[q] * 10 - VAL[b[m & 127] & 7] + 1000 : 0; },
      make(m) {
        if (m === PASS) { P.pass(); return true; } const f = m & 127, x = m >> 7, p = b[f], q = b[x]; st.push([m, q, P.k1, P.k2, sc]); b[x] = p; b[f] = 0; if ((p & 7) === 1) kp[t] = x;
        if (danger(b, t, kp[t])) { t ^= 1; P.undo(); return false; }
        sc += w(p, x) - w(p, f) - (q ? w(q, x) : 0); P.k1 ^= Z1[p * 90 + f] ^ Z1[p * 90 + x] ^ (q ? Z1[q * 90 + x] : 0) ^ Z1[1440]; P.k2 ^= Z2[p * 90 + f] ^ Z2[p * 90 + x] ^ (q ? Z2[q * 90 + x] : 0) ^ Z2[1440]; t ^= 1; return true;
      },
      undo() { const [m, q, a, c, v] = st.pop(); t ^= 1; const f = m & 127, x = m >> 7; if (m) { b[f] = b[x]; b[x] = q; if ((b[f] & 7) === 1) kp[t] = f; } P.k1 = a; P.k2 = c; sc = v; },
      pass() { st.push([0, 0, P.k1, P.k2, sc]); t ^= 1; P.k1 ^= Z1[1440] ^ 0x5555; P.k2 ^= Z2[1440]; }, unpass() { P.undo(); },
      check: () => danger(b, t, kp[t]), stuck: (ply) => -G.MATE + ply,
      value() {                                      // 駒の点と置き場所。守りの駒が欠けた側は、敵の大駒が多いほど危ない
        const g = [0, 0], big = [0, 0]; let v = sc - 150, mob = 0;                                              // 150 は、漢がもらう1.5点
        for (let s = 0; s < 90; s++) { const p = b[s]; if (!p) continue; const c = p >> 3, q = p & 7; if (q === 2) g[c]++; else if (q > 3 && q < 7) { big[c] += q === 5 ? 2 : 1; if (q === 4) { let n = 0; for (const [, leg] of HM[s]) if (!b[leg]) n++; mob += (c ? -1 : 1) * n * 4; } else if (q === 5) { let n = 0; for (const ray of RAY[s]) for (const x of ray) { if (b[x]) break; n++; } mob += (c ? -1 : 1) * n * 4; } } else if (q === 3) { let n = 0; for (const [, e, f] of EM[s]) if (!b[e] && !b[f]) n++; mob += (c ? -1 : 1) * n * 4; } }
        v += mob - (2 - g[0]) * big[1] * 14 + (2 - g[1]) * big[0] * 14; return (t ? -v : v) + 6;
      },
    };
    for (const s of all) if (b[s]) { P.k1 ^= Z1[b[s] * 90 + s]; P.k2 ^= Z2[b[s] * 90 + s]; } if (t) { P.k1 ^= Z1[1440]; P.k2 ^= Z2[1440]; }
    return P;
  }
  const LV = [null, { depth: 1, noise: 200, ms: 400 }, { depth: 2, noise: 45, ms: 900 }, { ms: 800, depth: 6 }, { ms: 2800 }];
  function run(H, o, opt) {
    const S = H[H.length - 1], L = legal(S, H, opt), avoid = L.length < 9 || (opt && opt.bik) ? moves(S).filter((m) => !L.includes(m)) : [], win = []; for (const m of L) if (S[92] || S[91] > 5 || (opt && opt.bik)) { const q = result(H.concat([apply(S, m)]), opt); if (q) (q.w === S[90] ? win : avoid).push(m === 'pass' ? PASS : m); } if (L.length === 1) return { m: L[0], v: 0 };
    if (win.length) return { m: win[0] === PASS ? 'pass' : win[0], v: G.MATE - 1 }; if (!S[92] && !avoid.includes(PASS)) avoid.push(PASS); if (S[92] && !avoid.includes(PASS)) return { m: 'pass', v: 0 };
    const q = G.search(board(S), { ...o, avoid, past: H.slice(-40, -1).map((x) => board(x).k1) }); if (q.m === PASS || q.m === undefined) q.m = 'pass'; return q;
  }
  function think(H, opt, level) { const o = { ...LV[level] }; if (level > 2 && H.length < 5) Object.assign(o, { depth: 3, noise: 16 }); return run(H, o, opt).m; }
  root.Janggi = { start, turn: (S) => S[90], legal, apply, result, think, run, deal, validOpt, inCheck, king, face, pts, PT, SET, node, steps: (m) => (m === 'pass' ? ['pass'] : [m & 127, m >> 7]), LV, VAL };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
