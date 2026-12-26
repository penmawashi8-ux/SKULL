// ファノロナ（マダガスカルの盤ゲーム）のルールとCPU。盤は9×5。
// 局面 S：[0..44] 盤（0=左上、1白 2黒）、45 手番(0白 1黒)、46 続けて取っている石（-1=なし）、47 直前の向き、48 その番に通った点、49 取らない手の数
// 手：from | to<<6 | 種類<<12（0 取らない、1 近づいて取る、2 離れて取る）、続けて取るのをやめる 'pass'
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js');
  const G = root.BGSearch, W = 9, R = 5, N = W * R, all = Array.from({ length: N }, (_, i) => i), Z1 = G.zobrist(3 * N + 1, 905), Z2 = G.zobrist(3 * N + 1, 2203);
  const D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]], strong = (s) => (((s / W) | 0) + s % W) % 2 === 0;      // 向き d の反対は 7-d
  const TO = all.map((s) => D.map(([a, b]) => { const r = ((s / W) | 0) + a, c = s % W + b; return (a && b && !strong(s)) || r < 0 || r >= R || c < 0 || c >= W ? -1 : r * W + c; }));
  const start = () => { const S = all.map((s) => (s < 18 ? 2 : s > 26 ? 1 : s === 22 ? 0 : [2, 1, 2, 1, 0, 2, 1, 2, 1][s - 18])); return S.concat([0, -1, -1, [], 0]); };
  /** 点 s から向き d に、とぎれず並ぶ敵の石 */
  function line(b, s, d, en) { const o = []; for (let x = s < 0 ? -1 : TO[s][d]; x >= 0 && b[x] === en; x = TO[x][d]) o.push(x); return o; }
  /** f を向き d に1つ動かして取れるもの [[手, 取る石の列], …] */
  function hit(b, f, d, en) { const x = TO[f][d], o = []; if (x < 0 || b[x]) return o; const a = line(b, x, d, en), w = line(b, f, 7 - d, en); if (a.length) o.push([f | x << 6 | 1 << 12, a]); if (w.length) o.push([f | x << 6 | 2 << 12, w]); return o; }
  function hits(b, f, en, ld, seen) { const o = []; for (let d = 0; d < 8; d++) { if (d === ld || (seen && seen.includes(TO[f][d]))) continue; for (const h of hit(b, f, d, en)) o.push([h[0], h[1], d]); } return o; }
  function legal(S) {
    const t = S[45], me = t + 1, en = 2 - t; if (S[46] >= 0) return hits(S, S[46], en, S[47], S[48]).map((x) => x[0]).concat(['pass']);
    const c = [], q = []; for (let s = 0; s < N; s++) if (S[s] === me) { for (const h of hits(S, s, en, -1, null)) c.push(h[0]); if (!c.length) for (let d = 0; d < 8; d++) if (TO[s][d] >= 0 && !S[TO[s][d]]) q.push(s | TO[s][d] << 6); } return c.length ? c : q;
  }
  const dirOf = (m) => TO[m & 63].indexOf(m >> 6 & 63);
  /** その手で取る石 */
  const taken = (S, m) => { if (m === 'pass' || !(m >> 12)) return []; const f = m & 63, d = dirOf(m), en = 3 - S[f]; return m >> 12 === 1 ? line(S, m >> 6 & 63, d, en) : line(S, f, 7 - d, en); };
  function apply(S, m) {
    const T = S.slice(), end = () => { T[45] = S[45] ^ 1; T[46] = -1; T[47] = -1; T[48] = []; return T; }; if (m === 'pass') return end();
    const f = m & 63, x = m >> 6 & 63, k = taken(S, m); T[x] = T[f]; T[f] = 0; for (const c of k) T[c] = 0; if (!k.length) { T[49]++; return end(); }
    T[49] = 0; T[46] = x; T[47] = dirOf(m); T[48] = (S[46] >= 0 ? S[48] : [f]).concat([x]); return hits(T, x, 2 - S[45], T[47], T[48]).length ? T : end();
  }
  const count = (S, c) => { let n = 0; for (let s = 0; s < N; s++) if (S[s] === c) n++; return n; };
  function result(H) {
    const S = H[H.length - 1], t = S[45]; if (S[46] >= 0) return count(S, 2 - t) ? null : { w: t, why: 'all' }; if (!count(S, t + 1)) return { w: t ^ 1, why: 'all' }; if (!count(S, 2 - t)) return { w: t, why: 'all' }; if (!legal(S).length) return { w: t ^ 1, why: 'stuck' }; if (S[49] >= 100) return { w: -1, why: 'long' };
    if (S[49] >= 8) { const k = S.slice(0, 46).join(); let n = 0; for (let i = H.length - 1; i >= 0 && i >= H.length - 1 - S[49]; i -= 2) if (H[i].slice(0, 46).join() === k) n++; if (n >= 3) return { w: -1, why: 'rep' }; } return null;
  }

  /* ── CPU。続けて取る手は、まとめて1手として読む ── */
  let ids = new Map(), CH = [], CN = [];                        // 手の列 → 番号
  const idOf = (hops, n) => { const k = hops.join(); let i = ids.get(k); if (i === undefined) { i = CH.length; ids.set(k, i); CH.push(hops); CN.push(n); } else CN[i] = n; return i + 1; };
  function board(S, w) {
    w = w || WT; const b = new Int8Array(N), st = []; let t = S[45], n = [0, 0, 0], root0 = S[46] >= 0 ? { f: S[46], d: S[47], v: S[48] } : null; for (let i = 0; i < N; i++) { b[i] = S[i]; n[S[i]]++; }
    const P = {
      k1: 0, k2: 0, check: () => false, stuck: (ply) => -G.MATE + ply, over: (ply) => (!n[t + 1] && !root0 ? -G.MATE + ply : !n[2 - t] ? G.MATE - ply : null), order: (m) => CN[m - 1] * 100,
      gen(caps) {
        const o = [], me = t + 1, en = 2 - t, seen = new Set(); let cnt = 0;
        const go = (f, d, v, hops, k, key) => {                 // 取り続ける道を全部ひろう。同じ結果になる道は1つだけ残す
          if (cnt > 160) return; for (const [m, a, dd] of hits(b, f, en, d, v)) {
            const x = m >> 6 & 63; b[x] = me; b[f] = 0; for (const c of a) b[c] = 0; const h2 = hops.concat([m]), k2 = key.concat(a).sort((p, q) => p - q), id = x + ':' + k2.join(); if (!seen.has(id)) { seen.add(id); cnt++; o.push(idOf(h2, k2.length)); go(x, dd, v.concat([x]), h2, 0, k2); } b[f] = me; b[x] = 0; for (const c of a) b[c] = en;
          }
        };
        if (root0) { go(root0.f, root0.d, root0.v, [], 0, []); o.push(idOf([], 0)); return o; }
        for (let s = 0; s < N; s++) if (b[s] === me) go(s, -1, [s], [], 0, []); if (o.length || caps) return o;
        for (let s = 0; s < N; s++) if (b[s] === me) for (let d = 0; d < 8; d++) { const x = TO[s][d]; if (x >= 0 && !b[x]) o.push(idOf([s | x << 6], 0)); } return o;
      },
      make(m) {
        const hops = CH[m - 1], u = [], me = t + 1, en = 2 - t, r0 = root0, k1 = P.k1, k2 = P.k2, x3 = (p, s) => { P.k1 ^= Z1[p * N + s]; P.k2 ^= Z2[p * N + s]; }; root0 = null;
        for (const h of hops) { const f = h & 63, x = h >> 6 & 63, k = h >> 12, d = k ? TO[f].indexOf(x) : 0, a = k === 1 ? line(b, x, d, en) : k === 2 ? line(b, f, 7 - d, en) : []; b[x] = me; b[f] = 0; x3(me, f); x3(me, x); for (const c of a) { b[c] = 0; x3(en, c); } n[en] -= a.length; u.push([f, x, a]); }
        st.push([u, k1, k2, r0]); t ^= 1; P.k1 ^= Z1[3 * N]; P.k2 ^= Z2[3 * N]; return true;
      },
      undo() { const [u, k1, k2, r0] = st.pop(); t ^= 1; const me = t + 1, en = 2 - t; for (let i = u.length - 1; i >= 0; i--) { const [f, x, a] = u[i]; b[x] = 0; b[f] = me; for (const c of a) b[c] = en; n[en] += a.length; } root0 = r0; P.k1 = k1; P.k2 = k2; },
      value() { const me = t + 1; let v = (n[me] - n[3 - me]) * 100, p = 0; for (let s = 0; s < N; s++) if (b[s]) { const q = strong(s) ? w.str : 0, c = s % W, e = c === 0 || c === 8 ? -w.edge : 0; p += b[s] === me ? q + e : -q - e; } return v + p + Math.round(w.adv * 100 * (n[me] - n[3 - me]) / (n[1] + n[2])); },
    };
    for (let s = 0; s < N; s++) if (b[s]) { P.k1 ^= Z1[b[s] * N + s]; P.k2 ^= Z2[b[s] * N + s]; } if (t) { P.k1 ^= Z1[3 * N]; P.k2 ^= Z2[3 * N]; } return P;
  }
  const WT = { str: 6, edge: 3, adv: 3 };
  const LV = [null, { depth: 1, noise: 260, ms: 300 }, { depth: 2, noise: 60, ms: 500 }, { ms: 700, depth: 6 }, { ms: 2200 }];
  function run(H, o) { ids = new Map(); CH = []; CN = []; const S = H[H.length - 1], r = G.search(board(S, o.w), { ...o, past: H.slice(-60, -1).filter((x) => x[46] < 0).map((x) => board(x).k1) }); r.hops = CH[r.m - 1]; return r; }
  let plan = null;                                              // 取り続ける途中は、はじめに読んだとおりに進める
  function think(H, opt, level, o) {
    const S = H[H.length - 1], L = legal(S); if (L.length === 1) return L[0]; const key = JSON.stringify(S); if (S[46] >= 0 && plan && plan.key === key) { const h = plan.rest.shift(), m = h === undefined ? 'pass' : h; plan.key = h === undefined ? '' : JSON.stringify(apply(S, m)); return m; }
    const p = { ...LV[level], ...o }; if (level > 2 && H.length < 3) p.noise = 12; if (p.noise && level > 2) p.depth = 4;
    const h = run(H, p).hops.slice(), m = h.length ? h.shift() : 'pass'; plan = m === 'pass' ? null : { key: JSON.stringify(apply(S, m)), rest: h }; return m;
  }
  root.Fanorona = { start, turn: (S) => S[45], legal, apply, result, think, run, board, taken, hits, count, strong, TO, LV, WT, W, steps: (m) => (m === 'pass' ? ['pass'] : [m & 63, m >> 6 & 63]), validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
