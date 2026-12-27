// 点と箱のルールとCPU。横4×縦5の20箱、線は49本。
// 局面 S：{ e: [線を引いた人+1], b: [箱の持ち主+1], t: 手番 }。手：線の番号（横線を上から、つぎに縦線）
(function (root) {
  'use strict';
  /** 横 W・縦 H の盤。解析では小さい盤も使う */
  function make(W, H) {
    const HN = (H + 1) * W, NE = HN + H * (W + 1), NB = W * H, BE = [], EB = Array.from({ length: NE }, () => []);
    for (let b = 0; b < NB; b++) { const r = (b / W) | 0, c = b % W, l = [r * W + c, (r + 1) * W + c, HN + r * (W + 1) + c, HN + r * (W + 1) + c + 1]; BE.push(l); for (const e of l) EB[e].push(b); }
    const start = () => ({ e: Array(NE).fill(0), b: Array(NB).fill(0), t: 0 }), legal = (S) => { const o = []; for (let e = 0; e < NE; e++) if (!S.e[e]) o.push(e); return o; };
    function apply(S, m) { const T = { e: S.e.slice(), b: S.b.slice(), t: S.t }; T.e[m] = S.t + 1; let got = 0; for (const b of EB[m]) if (BE[b].every((e) => T.e[e])) { T.b[b] = S.t + 1; got++; } if (!got) T.t ^= 1; return T; }
    const score = (S) => [1, 2].map((p) => S.b.filter((x) => x === p).length);
    function result(H) { const S = H[H.length - 1], [a, b] = score(S); if (a * 2 > NB) return { w: 0, why: 'most' }; if (b * 2 > NB) return { w: 1, why: 'most' }; return a + b === NB ? { w: -1, why: 'even' } : null; }

    /* ── 読み。on[線]＝引いてあるか、n[箱]＝まわりの線の数 ── */
    const Z1 = new Int32Array(NE), Z2 = new Int32Array(NE); { let x = 0x2F6E2B1; const nx = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x; }; for (let i = 0; i < NE; i++) { Z1[i] = nx(); Z2[i] = nx(); } }
    const on = new Uint8Array(NE), n = new Uint8Array(NB); let k1 = 0, k2 = 0, left = 0;
    const load = (S) => { n.fill(0); k1 = k2 = left = 0; for (let e = 0; e < NE; e++) { on[e] = S.e[e] ? 1 : 0; if (on[e]) { k1 ^= Z1[e]; k2 ^= Z2[e]; for (const b of EB[e]) n[b]++; } else left++; } };
    const put = (e) => { on[e] = 1; left--; k1 ^= Z1[e]; k2 ^= Z2[e]; let g = 0; for (const b of EB[e]) if (++n[b] === 4) g++; return g; }, take = (e) => { on[e] = 0; left++; k1 ^= Z1[e]; k2 ^= Z2[e]; for (const b of EB[e]) n[b]--; };
    const open = (b, no) => { for (const e of BE[b]) if (!on[e] && e !== no) return e; return -1; }, over = (e, b) => { const x = EB[e]; return x.length < 2 ? -1 : x[0] === b ? x[1] : x[0]; };
    /** 箱 b から線 e を出て、線が2本の箱が続くかぎり進む。通った線と箱、行き止まりの先 */
    function walk(b, e) { const E = [], X = []; for (;;) { E.push(e); const y = over(e, b); if (y < 0 || n[y] !== 2 || X.includes(y)) return { E, X, end: y }; X.push(y); const f = open(y, e); if (f < 0) return { E, X, end: -1 }; b = y; e = f; } }
    /** 取れる箱があるとき、読むべき手だけを返す。無ければ null */
    function caps() {
      let two = null; for (let b = 0; b < NB; b++) {
        if (n[b] !== 3) continue; const e = open(b, -1), w = walk(b, e), L = w.X.length, hot = w.end >= 0 && n[w.end] === 3;   // hot：反対の端も取れる
        if (hot ? L === 2 : L === 1) { if (!two) two = hot ? [e, w.E[1]] : [e, w.E[1]]; } else return [e];                    // それ以外は、まず1つ取って損は無い
      }
      return two;
    }
    /** 取れる箱が無いときの手。ひとつながりの長い列は、どこを開けても同じなので1つにまとめる */
    function quiet() {
      const o = [], seen = new Uint8Array(NE); for (let e = 0; e < NE; e++) {
        if (on[e] || seen[e]) continue; const B = EB[e]; if (!B.some((b) => n[b] === 2)) { o.push(e); continue; }
        const s = B.find((b) => n[b] === 2), E = new Set([e]), X = new Set([s]); for (const f of BE[s]) if (!on[f]) { const w = walk(s, f); w.E.forEach((x) => E.add(x)); w.X.forEach((x) => X.add(x)); }
        const l = [...E]; if (X.size === 2 && l.length === 3) { const mid = l.find((x) => EB[x].length === 2 && EB[x].every((b) => X.has(b))); l.forEach((x) => { seen[x] = 1; }); o.push(mid, l.find((x) => x !== mid)); } else { l.forEach((x) => { seen[x] = 1; }); o.push(e); }
      }
      return o;
    }
    const TN = 1 << 19; let tk = null, tv, tf, tm, stop = false, nodes = 0, end = 0;
    /** これから取れる箱の差（手番から見て）。最後まで読む */
    function ab(a, b) {
      if (!left) return 0; if ((++nodes & 2047) === 0 && Date.now() > end) stop = true; if (stop) return 0;
      const i = (k1 >>> 0) & (TN - 1), hit = tk[i] === k2 && tf[i]; let tmv = -1; if (hit) { const v = tv[i]; if (tf[i] === 1 || (tf[i] === 2 && v >= b) || (tf[i] === 3 && v <= a)) return v; tmv = tm[i]; }
      const h1 = i, h2 = k2, a0 = a, c = caps(), L = c || quiet(); if (!c) L.sort((x, y) => (y === tmv) - (x === tmv) || EB[x].reduce((s, q) => s + (n[q] === 2 ? 1 : 0), 0) - EB[y].reduce((s, q) => s + (n[q] === 2 ? 1 : 0), 0));
      let best = -99, bm = -1; for (const e of L) { const g = put(e), v = g ? g + ab(a - g, b - g) : -ab(-b, -a); take(e); if (stop) return 0; if (v > best) { best = v; bm = e; if (v > a) a = v; if (a >= b) break; } }
      tk[h1] = h2; tv[h1] = best; tm[h1] = bm; tf[h1] = best <= a0 ? 3 : best >= b ? 2 : 1; return best;
    }
    /** 最後まで読んだ、それぞれの手の値。時間切れなら null */
    function exact(S, ms, all) {
      if (!tk) { tk = new Int32Array(TN); tv = new Int8Array(TN); tf = new Uint8Array(TN); tm = new Int8Array(TN); } tf.fill(0); load(S); stop = false; nodes = 0; end = Date.now() + ms; const L = all ? legal(S) : caps() || quiet(), o = [];
      for (const e of L) { const g = put(e), v = g ? g + ab(-99, 99) : -ab(-99, 99); take(e); if (stop) return null; o.push([e, v]); } return o;
    }
    const safe = () => { const o = []; for (let e = 0; e < NE; e++) if (!on[e] && EB[e].every((b) => n[b] < 2)) o.push(e); return o; };
    /** 開ける所しか残っていない形の、おおよその値。列の長さだけで数える */
    function chains() {
      const seen = new Uint8Array(NB), C = []; for (let b = 0; b < NB; b++) { if (n[b] !== 2 || seen[b]) continue; const X = new Set([b]); let loop = false; for (const f of BE[b]) if (!on[f]) { const w = walk(b, f); if (w.X.includes(b)) loop = true; w.X.forEach((x) => X.add(x)); } X.forEach((x) => { seen[x] = 1; }); C.push([X.size, loop]); }
      C.sort((x, y) => x[0] - y[0]); let v = 0; for (let i = C.length - 1; i >= 0; i--) { const [c, l] = C[i], k = l ? 8 : 4; v = -Math.max(c + v, c >= (l ? 4 : 3) ? c - k - v : -99); } return v;
    }
    /** 安全な線をでたらめに引いていき、尽きたところで列を数える */
    function guess() { const mv = []; let s = 1, v; for (;;) { const a = safe(); if (!a.length) { v = s * chains(); break; } const e = a[Math.floor(Math.random() * a.length)]; put(e); mv.push(e); s = -s; } while (mv.length) take(mv.pop()); return v; }
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    function think(H, opt, level, o) {
      const S = H[H.length - 1], ms = (o && o.ms) || [0, 0, 60, 500, 1500][level]; load(S); const c = caps(), L = legal(S), A = L.filter((e) => EB[e].some((b) => n[b] === 3));
      if (level === 1) return A.length && Math.random() < 0.7 ? pick(A) : pick(L); if (level === 2 && A.length) return pick(A); const s = safe();
      if (level === 2) { if (s.length) return pick(s); const q = quiet().map((e) => { put(e); let k = 0; const u = []; for (;;) { const x = L.find((f) => !on[f] && EB[f].some((b) => n[b] === 3)); if (x === undefined) break; k += put(x); u.push(x); } while (u.length) take(u.pop()); take(e); return [k, Math.random(), e]; }).sort((x, y) => x[0] - y[0] || x[1] - y[1]); return q[0][2]; }
      if (c && c.length === 1) return c[0]; const lim = level === 3 ? 16 : 26;
      if (left <= lim) { const x = exact(S, ms); if (x) { const b = Math.max(...x.map((y) => y[1])); return pick(x.filter((y) => y[1] === b))[0]; } load(S); }
      if (c) { const p = c.map((e) => { let v = 0; const g = put(e); for (let k = 0; k < 200; k++) v += g ? after(g) : -after(0); take(e); return [v, e]; }); return p.sort((x, y) => y[0] - x[0])[0][1]; }
      const M = s.length ? s : quiet(), w = M.map(() => 0), t = M.map(() => 0), stopAt = Date.now() + ms * 0.8; if (M.length === 1) return M[0];
      for (let k = 1; Date.now() < stopAt; k++) { let bi = 0, bv = -1e9; for (let i = 0; i < M.length; i++) { const u = t[i] ? w[i] / t[i] + 5 * Math.sqrt(Math.log(k) / t[i]) : 1e9; if (u > bv) { bv = u; bi = i; } } put(M[bi]); w[bi] -= after(0); t[bi]++; take(M[bi]); }
      return M[t.indexOf(Math.max(...t))];
    }
    /** 取れる箱があれば取りつくしてから、おおよその値を出す */
    function after(g0) { const mv = []; let g = g0; for (;;) { let e = -1; for (let b = 0; b < NB; b++) if (n[b] === 3) { e = open(b, -1); break; } if (e < 0) break; g += put(e); mv.push(e); } const v = left ? g + guess() : g; while (mv.length) take(mv.pop()); return v; }
    return { W, H, NE, NB, BE, EB, HN, start, legal, apply, result, score, think, exact, turn: (S) => S.t };
  }
  const E = make(4, 5), CW = 9;
  const cell = (e) => (e < E.HN ? ((e / 4) | 0) * 2 * CW + (e % 4) * 2 + 1 : (((e - E.HN) / 5 | 0) * 2 + 1) * CW + ((e - E.HN) % 5) * 2);   // 9列×11段のマス。点は両方とも偶数、箱は両方とも奇数
  root.Dots = { ...E, make, cell, steps: (m) => [cell(m)], validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: E.think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
