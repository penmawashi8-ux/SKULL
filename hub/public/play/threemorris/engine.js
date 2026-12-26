// スリーメンズモリス（3つの駒を動かす三目並べ）のルールとCPU。局面が少ないので、すべて計算してから打つ。
// 局面 S：[0..8] 盤（1先手 2後手）、9 手番、10 置いた数の合計、11 動かした手の数。手：置く 200+場所、動かす from | to<<4
(function (root) {
  'use strict';
  const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], all = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const ADJ = all.map((s) => all.filter((x) => x !== s && L.some((l) => l.includes(s) && l.includes(x) && Math.abs(l.indexOf(s) - l.indexOf(x)) === 1))), FREE = all.map((s) => all.filter((x) => x !== s));
  const start = () => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], win = (b, p) => L.some((l) => l.every((s) => b[s] === p));
  function legal(S, H, opt) {
    const o = [], me = S[9] + 1; if (S[10] < 6) { for (const s of all) if (!S[s] && !(opt.mid && S[10] === 0 && s === 4)) o.push(200 + s); return o; }
    const A = opt.free ? FREE : ADJ; for (const s of all) if (S[s] === me) for (const x of A[s]) if (!S[x]) o.push(s | x << 4); return o;
  }
  function apply(S, m) { const T = S.slice(); T[9] ^= 1; if (m >= 200) { T[m - 200] = S[9] + 1; T[10]++; } else { T[m >> 4] = T[m & 15]; T[m & 15] = 0; T[11]++; } return T; }
  function result(H, opt) {
    const S = H[H.length - 1], t = S[9]; if (win(S, 2 - t)) return { w: t ^ 1, why: 'line' }; if (!legal(S, H, opt).length) return { w: t ^ 1, why: 'stuck' }; if (S[11] >= 100) return { w: -1, why: 'long' };
    const k = S.slice(0, 11).join(); let n = 0; for (let i = H.length - 1; i >= 0; i -= 2) if (H[i].slice(0, 11).join() === k) n++; return n >= 3 ? { w: -1, why: 'rep' } : null;
  }
  /** すべての局面の勝ち負けを、終わりからさかのぼって求める。値は手番から見て、勝ち 1000-手数、負け -1000+手数、引き分け 0 */
  const memo = {};
  function solve(opt) {
    const key = (opt.free ? 'f' : 'a') + (opt.mid ? 'm' : ''); if (memo[key]) return memo[key]; const V = new Map(), nodes = [], id = (S) => S.slice(0, 11).join(''), st = [start()], next = new Map();
    while (st.length) { const S = st.pop(), k = id(S); if (next.has(k)) continue; let ms = null; if (win(S, 2 - S[9])) V.set(k, -1000); else { ms = legal(S, null, opt); if (!ms.length) { V.set(k, -1000); ms = null; } } next.set(k, null); nodes.push([k, S]); if (ms) next.set(k, ms.map((m) => { const T = apply(S, m); T[11] = 0; const q = id(T); if (!next.has(q)) st.push(T); return q; })); }
    for (let d = 1, ch = true; ch; d++) { ch = false; const add = []; for (const [k] of nodes) { if (V.has(k)) continue; const c = next.get(k).map((q) => V.get(q)); if (c.some((v) => v !== undefined && v < 0)) add.push([k, 1000 - d]); else if (c.every((v) => v !== undefined && v > 0)) add.push([k, -1000 + d]); } for (const [k, v] of add) { V.set(k, v); ch = true; } }
    return (memo[key] = { V, id, size: nodes.length, get: (S) => V.get(id(S)) || 0 });
  }
  const values = (S, opt) => { const T = solve(opt); return legal(S, null, opt).map((m) => [m, -T.get(apply(S, m))]); };
  function think(H, opt, level) {
    const S = H[H.length - 1], v = values(S, opt), rnd = (a) => a[Math.floor(Math.random() * a.length)]; if (level === 1) { const w = v.filter((x) => x[1] === 1000); return rnd(w.length && Math.random() < 0.7 ? w : v)[0]; }
    if (level === 2) { const w = v.filter((x) => x[1] >= 1000); if (w.length) return w[0][0]; const s = v.filter((x) => x[1] > -999); if (Math.random() < 0.35) return rnd(s.length ? s : v)[0]; }
    const best = Math.max(...v.map((x) => x[1])); let c = v.filter((x) => x[1] === best);
    if (best === 0 && c.length > 1) {                           // 引き分けの手がいくつもあるときは、相手がまちがえやすい手を選ぶ
      const past = new Set(H.map((x) => x.slice(0, 11).join())), sc = c.map(([m]) => { const T = apply(S, m), r = values(T, opt), bad = r.filter((x) => x[1] < 0).length / Math.max(1, r.length); return [m, bad - (past.has(T.slice(0, 11).join()) ? 0.5 : 0) + Math.random() * 0.1]; }), b = Math.max(...sc.map((x) => x[1])); c = sc.filter((x) => x[1] === b); }
    return rnd(c)[0];
  }
  root.ThreeMorris = { start, turn: (S) => S[9], legal, apply, result, think, solve, values, win, L, ADJ, steps: (m) => (m >= 200 ? [m - 200] : [m & 15, m >> 4]), validOpt: () => true };
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
