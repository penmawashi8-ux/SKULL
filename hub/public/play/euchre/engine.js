// ユーカーのルールとCPU。24枚（9〜A）、5枚ずつ。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）
// 手：'no' パス、'o' / 'oa' 表の札のマークを切り札に（a は1人で戦う）、's2' / 's2a' マークを選ぶ、'd12' 捨てる、数字は札を出す
(function (root) {
  'use strict';
  const su = (c) => (c / 13) | 0, rk = (c) => c % 13, st = (c) => (c % 13 + 12) % 13, clone = (S) => JSON.parse(JSON.stringify(S));
  const eff = (c, tr) => (rk(c) === 10 && su(c) === 3 - tr ? tr : su(c));                                   // 切り札と同じ色のJは、切り札のなかま
  const pw = (c, tr) => (rk(c) === 10 && su(c) === tr ? 40 : rk(c) === 10 && su(c) === 3 - tr ? 39 : su(c) === tr ? 20 + st(c) : st(c));
  const sort = (h, tr) => h.slice().sort((a, b) => (eff(a, tr) === eff(b, tr) ? pw(b, tr) - pw(a, tr) : (eff(b, tr) === tr) - (eff(a, tr) === tr) || [0, 1, 3, 2][eff(a, tr)] - [0, 1, 3, 2][eff(b, tr)]));
  const winner = (t, tr) => { let w = 0; for (let i = 1; i < t.length; i++) { const a = eff(t[w][1], tr), b = eff(t[i][1], tr); if (b === a ? pw(t[i][1], tr) > pw(t[w][1], tr) : b === tr) w = i; } return t[w][0]; };
  const plays = (h, t, tr) => { if (!t.length) return h; const f = h.filter((c) => eff(c, tr) === eff(t[0][1], tr)); return f.length ? f : h; };
  const nx = (S, p) => { let q = (p + 1) % 4; if (q === S.out) q = (q + 1) % 4; return q; };
  function deal(S, opt) {
    const d = root.BGShuffle(opt.seed + S.deal * 7919).filter((c) => !rk(c) || rk(c) > 7);
    return Object.assign(S, { dealer: (opt.seed + S.deal) % 4, h: [0, 1, 2, 3].map((p) => sort(d.slice(p * 5, p * 5 + 5), -1)), up: d[20], ph: 'r1', turn: ((opt.seed + S.deal) % 4 + 1) % 4, np: 0, tr: -1, mk: -1, out: -1, t: [], last: null, won: [0, 0, 0, 0], no: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), seen: [], k: 0, sum: null, act: null, bury: -1 });
  }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0] }, opt); S.opt0 = opt; return S; };
  const actors = (S) => (S.ph === 'end' ? [] : [S.turn]), goal = (o) => (o.long ? 10 : 5);
  function ok(S, p, m) {
    if (p !== S.turn || S.ph === 'end') return false;
    if (S.ph === 'r1') return m === 'no' || m === 'o' || m === 'oa';
    if (S.ph === 'r2') return m === 'no' ? !(S.opt0.stick && p === S.dealer) : typeof m === 'string' && /^s[0-3]a?$/.test(m) && +m[1] !== su(S.up);
    if (S.ph === 'disc') return typeof m === 'string' && /^d\d+$/.test(m) && S.h[p].includes(+m.slice(1));
    return Number.isInteger(m) && S.h[p].includes(m) && plays(S.h[p], S.t, S.tr).includes(m);
  }
  function begin(S) { S.ph = 'play'; S.h = S.h.map((h) => sort(h, S.tr)); S.turn = nx(S, S.dealer); }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.act = [p, m]; S.last = null;
    if (m === 'no') { S.np++; if (S.np === 8) { S.ph = 'end'; S.sum = { void: true }; return S; } if (S.np === 4) S.ph = 'r2'; S.turn = (p + 1) % 4; return S; }
    if (S.ph === 'r1' || S.ph === 'r2') {
      S.mk = p; S.tr = m[0] === 'o' ? su(S.up) : +m[1]; if (m[m.length - 1] === 'a') S.out = (p + 2) % 4;
      if (S.ph === 'r1' && S.out !== S.dealer) { S.h[S.dealer] = sort(S.h[S.dealer].concat(S.up), S.tr); S.ph = 'disc'; S.turn = S.dealer; return S; } begin(S); return S;
    }
    if (S.ph === 'disc') { S.bury = +m.slice(1); S.h[p] = S.h[p].filter((c) => c !== S.bury); begin(S); return S; }
    S.h[p] = S.h[p].filter((c) => c !== m); if (S.t.length && eff(m, S.tr) !== eff(S.t[0][1], S.tr)) S.no[p][eff(S.t[0][1], S.tr)] = 1; S.t.push([p, m]); S.seen.push(m);
    if (S.t.length < (S.out < 0 ? 4 : 3)) { S.turn = nx(S, p); return S; }
    const w = winner(S.t, S.tr); S.won[w]++; S.last = { t: S.t, w }; S.t = []; S.turn = w; S.k++;
    if (S.k === 5) { const a = S.mk % 2, g = S.won[a] + S.won[a + 2], v = points(g, S.out >= 0); S.sum = { a, g, add: v[0] ? [a, v[0]] : [1 - a, v[1]], alone: S.out >= 0 }; S.sc[S.sum.add[0]] += S.sum.add[1]; S.ph = 'end'; } return S;
  }
  /** 切り札を決めた組が g 回取ったときの [決めた組の点, 相手の点] */
  const points = (g, alone) => (g === 5 ? [alone ? 4 : 2, 0] : g > 2 ? [1, 0] : [0, 2]);
  function over(S) { if (S.ph !== 'end' || Math.max(...S.sc) < goal(S.opt0)) return null; const w = S.sc[0] > S.sc[1] ? 0 : 1; return { score: [0, 1, 2, 3].map((p) => S.sc[p % 2]), rank: [0, 1, 2, 3].map((p) => (p % 2 === w ? 0 : 1)), team: w }; }

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], top = (a, f) => a.reduce((x, y) => (f(y) > f(x) ? y : x)), low = (a, f) => a.reduce((x, y) => (f(y) < f(x) ? y : x));
  function quick(h, t, tr, p, mk, out) {
    const L = plays(h, t, tr), f = (c) => pw(c, tr); if (L.length === 1) return L[0]; const mine = p % 2 === mk % 2;
    if (!t.length) { const T = L.filter((c) => eff(c, tr) === tr), O = L.filter((c) => eff(c, tr) !== tr); if (mine && T.length && (T.length > 1 || f(T[0]) > 38)) return top(T, f); const A = O.filter((c) => !rk(c)); if (A.length) return pick(A); return O.length ? (rnd() < 0.5 ? low(O, f) : top(O, f)) : low(T, f); }
    const w = winner(t, tr), wc = t.find((x) => x[0] === w)[1], n = t.length + 1 === (out < 0 ? 4 : 3), beat = L.filter((c) => winner(t.concat([[p, c]]), tr) === p), rest = L.filter((c) => !beat.includes(c));
    if (w === (p + 2) % 4 && (n || f(wc) > 11)) return low(rest.length ? rest : beat, f); if (beat.length) return n ? low(beat, f) : eff(beat[0], tr) === tr && eff(t[0][1], tr) !== tr ? low(beat, f) : top(beat, f); return low(rest, f);
  }
  /** 捨てる1枚。切り札でなく、1枚だけのマークの弱い札から */
  function bury(h, tr) { const n = [0, 0, 0, 0]; h.forEach((c) => n[eff(c, tr)]++); return low(h, (c) => (eff(c, tr) === tr ? 50 + pw(c, tr) : pw(c, tr) + (rk(c) ? 0 : 20) - (n[eff(c, tr)] === 1 && rk(c) ? 8 : 0))); }
  function playout(G, X, turn, m) {                              // X: {t, tr, mk, out, won}
    const h = G.map((x) => x.slice()), won = X.won.slice(); let t = X.t.slice(), p = turn, k = won[0] + won[1] + won[2] + won[3]; const n = X.out < 0 ? 4 : 3;
    for (;;) { if (m === undefined) m = quick(h[p], t, X.tr, p, X.mk, X.out); h[p].splice(h[p].indexOf(m), 1); t.push([p, m]); m = undefined; if (t.length === n) { p = winner(t, X.tr); won[p]++; t = []; if (++k === 5) break; } else p = nx(X, p); }
    const v = points(won[X.mk % 2] + won[X.mk % 2 + 2], X.out >= 0); return v[0] - v[1];                       // 決めた組から見た点
  }
  const all24 = Array.from({ length: 52 }, (_, c) => c).filter((c) => !rk(c) || rk(c) > 7);
  /** p が tr を切り札にしたときの、平均の点 */
  function est(S, p, tr, alone, n) {
    const r1 = S.ph === 'r1', rest = all24.filter((c) => c !== S.up && !S.h[p].includes(c)), out = alone ? (p + 2) % 4 : -1, X = { t: [], tr, mk: p, out, won: [0, 0, 0, 0] }; let v = 0;
    for (let i = 0; i < n; i++) { const G = root.BGGuess(rest, [0, 1, 2, 3].map((q) => (q === p ? 0 : 5)).concat(3), () => true, rnd).slice(0, 4); G[p] = S.h[p].slice(); if (r1 && out !== S.dealer) { G[S.dealer].push(S.up); const b = bury(G[S.dealer], tr); G[S.dealer] = G[S.dealer].filter((c) => c !== b); } v += playout(G, X, nx(X, S.dealer)); } return v / n;
  }
  const W0 = { r1: 0.25, r2: 0.1 };
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const W = (o && o.W) || W0, h = S.h[p];
    if (S.ph === 'disc') return 'd' + (lv === 1 ? pick(h.filter((c) => eff(c, S.tr) !== S.tr).concat(h[h.length - 1])) : bury(h, S.tr));
    if (S.ph === 'r1' || S.ph === 'r2') {
      const n = (o && o.n) || [0, 12, 40, 160][lv], c = S.ph === 'r1' ? [su(S.up)] : [0, 1, 2, 3].filter((s) => s !== su(S.up)); let b = [-9, 0];
      for (const s of c) { const v = est(S, p, s, false, n) + (lv === 1 ? rnd() * 1.6 - 0.8 : 0); if (v > b[0]) b = [v, s]; } const must = S.ph === 'r2' && S.opt0.stick && p === S.dealer; if (b[0] < W[S.ph] && !must) return 'no';
      const a = lv > 1 && est(S, p, b[1], true, n) > b[0] + 0.1 ? 'a' : ''; return (S.ph === 'r1' ? 'o' : 's' + b[1]) + a;
    }
    const L = plays(h, S.t, S.tr); if (L.length === 1) return L[0]; if (lv === 1) return rnd() < 0.35 ? pick(L) : quick(h, S.t, S.tr, p, S.mk, S.out); const w = (o && o.w) || (lv === 2 ? 5 : 220), end = Date.now() + 400, v = L.map(() => 0);
    const gone = new Set(S.seen.concat(h, S.bury >= 0 && p === S.dealer ? S.bury : [])), known = S.bury >= 0 && S.up !== S.bury && !gone.has(S.up) ? S.up : -1; if (S.np >= 4 || (S.out >= 0 && S.out === S.dealer)) gone.add(S.up); const rest = all24.filter((c) => !gone.has(c) && c !== known);
    const need = S.h.map((x, q) => (q === p ? 0 : x.length - (known >= 0 && q === S.dealer ? 1 : 0))); need.push(rest.length - need.reduce((a, b) => a + b, 0)); const sg = p % 2 === S.mk % 2 ? 1 : -1; let i = 0;
    for (; i < w && ((o && o.w) || Date.now() < end); i++) { let G = root.BGGuess(rest, need, (q, c) => q > 3 || !S.no[q][eff(c, S.tr)], rnd); G = G ? G.slice(0, 4) : S.h.map((x) => x.slice()); G[p] = h; if (known >= 0) G[S.dealer].push(known); L.forEach((c, j) => { v[j] += sg * playout(G, S, p, c); }); }
    if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i])); return L[v.indexOf(Math.max(...v))];
  }
  const auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);
  root.Euchre = { n: 4, start, actors, ok, apply, auto, over, think, plays, eff, pw, su, rk, sort, est, winner, points, goal, playout, W0 };
})(typeof window !== 'undefined' ? window : globalThis);
