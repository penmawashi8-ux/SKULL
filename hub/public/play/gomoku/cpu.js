// 五目並べのCPU「最強」。連珠の読み（play/renju/engine.js）を、禁じ手なし・11×11で使う。
// 15×15の盤のまん中11×11だけを使い、まわりは「壁」（3）で埋める。
// ★（クラッシュマス）は、置いて石を取ったあとの形をそれぞれ読んで、ふつうの手とくらべる。
(function (root) {
  'use strict';
  const inWorker = typeof importScripts === 'function';
  if (inWorker) importScripts('/play/lib/search.js', '/play/renju/engine.js');
  const R = root.Renju, W = 11, OFF = 2, at = (i) => (((i / W) | 0) + OFF) * 15 + i % W + OFF, back = (p) => (((p / 15) | 0) - OFF) * W + p % 15 - OFF, IN = new Set(Array.from({ length: 121 }, (_, i) => at(i)));
  const big = (b, me) => { const S = new Array(227).fill(3); for (let i = 0; i < 121; i++) S[at(i)] = b[i]; S[225] = me - 1; S[226] = -1; return S; };
  /** b の形で me の番。いちばんよい手 m と点 v（me から見た点） */
  function look(b, me, ms) { const r = R.run([big(b, me)], { ms, width: 14, score: true }); return { m: IN.has(r.m) ? back(r.m) : -1, v: r.v === undefined ? r.score : r.v, d: r.depth }; }
  const DIR = [[0, 1], [1, 0], [1, 1], [1, -1]];
  function five(b, i, c) { const y = (i / W) | 0, x = i % W; return DIR.some(([dy, dx]) => { let n = 1; for (const s of [1, -1]) for (let Y = y + dy * s, X = x + dx * s; Y >= 0 && X >= 0 && Y < W && X < W && b[Y * W + X] === c; Y += dy * s, X += dx * s) n++; return n > 4; }); }
  /** 盤 b（0空 1黒 2白）、自分の色 me、残りの★ stars。返り値 { m 置くマス, x 取る石（★のときだけ） } */
  function think(b0, me, stars, ms) {
    R.RULE.free = R.RULE.both = true; const b = b0.slice(), opp = 3 - me, empty = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0), n = 121 - empty.length; ms = ms || 1400;
    for (const i of empty) if (five(b, i, me)) return { m: i, x: -1 };
    if (!n) return { m: 60, x: -1 }; const st = stars.filter((i) => !b[i]), has = b.includes(opp);
    if (n === 1 && !st.length) { const c = b.findIndex((v) => v), o = [-12, -10, 10, 12].map((d) => c + d).filter((i) => i >= 0 && i < 121 && Math.abs(i % W - c % W) === 1).sort((p, q) => mid(p) - mid(q)); return { m: o[0], x: -1 }; }
    const share = st.length && has ? 0.5 : 1, base = look(b, me, ms * share); if (base.m < 0 || b[base.m]) base.m = empty.reduce((a, i) => (mid(i) < mid(a) ? i : a)); let best = { m: base.m, x: -1, v: base.v };
    if (st.length && has) {                               // ★に置き、相手の石を1つ取る手
      const C = [], P = R.board(big(b, me))._; for (const s of st) { b[s] = me; const T = []; for (let i = 0; i < 121; i++) if (b[i] === opp) { b[i] = 0; const Q = R.board(big(b, opp))._.tot; T.push([Q[opp - 1] - Q[me - 1], i]); b[i] = opp; } b[s] = 0; T.sort((p, q) => p[0] - q[0]); for (const t of T.slice(0, 3)) C.push([s, t[1], t[0]]); }
      C.sort((p, q) => p[2] - q[2]); const K = C.slice(0, 5); for (const [s, x] of K) { b[s] = me; b[x] = 0; const r = look(b, opp, ms * 0.5 / K.length); b[s] = 0; b[x] = opp; const v = -r.v + (Math.abs(r.v) < 5000 ? 60 : 0); if (v > best.v) best = { m: s, x, v }; }
    }
    if (st.includes(best.m) && best.x < 0 && has) best.x = drop(b, best.m, me); return best;
  }
  const mid = (i) => Math.max(Math.abs(i % W - 5), Math.abs(((i / W) | 0) - 5));
  function drop(b, s, me) { const c = b.slice(), opp = 3 - me; c[s] = me; let o = [-1, 1e9]; for (let i = 0; i < 121; i++) if (c[i] === opp) { c[i] = 0; const Q = R.board(big(c, opp))._.tot; if (Q[opp - 1] - Q[me - 1] < o[1]) o = [i, Q[opp - 1] - Q[me - 1]]; c[i] = opp; } return o[0]; }
  root.GomokuCpu = { think, look, five };
  if (inWorker) onmessage = (e) => { const d = e.data; postMessage({ id: d.id, r: think(d.b, d.me, d.stars, d.ms) }); };
})(typeof self !== 'undefined' ? self : globalThis);
