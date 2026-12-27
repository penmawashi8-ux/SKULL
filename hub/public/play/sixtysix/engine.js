// シックスティシックス（2人・24枚）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A、8=9…12=K）
// 手：札の番号、'x' 切り札の9を見せ札と取りかえる、'c' 山を閉じる
(function (root) {
  'use strict';
  const su = (c) => (c / 13) | 0, rk = (c) => c % 13, ORD = { 0: 5, 9: 4, 12: 3, 11: 2, 10: 1, 8: 0 }, PT = { 0: 11, 9: 10, 12: 4, 11: 3, 10: 2, 8: 0 }, st = (c) => ORD[rk(c)], pt = (c) => PT[rk(c)], DECK = Array.from({ length: 52 }, (_, c) => c).filter((c) => rk(c) in ORD), clone = (S) => JSON.parse(JSON.stringify(S)), goal = (o) => (o.short ? 3 : 7);
  const by = (tr) => (a, b) => { const o = [0, 1, 3, 2], k = (c) => (su(c) === tr ? 9 : o[su(c)]) * 20 + st(c); return k(a) - k(b); }, wins = (b, a, tr) => (su(b) === su(a) ? st(b) > st(a) : su(b) === tr);       // あとから出した b が a に勝つか
  function deal(S, opt) { const d = root.BGShuffle(opt.seed + S.deal * 7919).filter((c) => DECK.includes(c)); S.d = (opt.seed + S.deal) & 1; S.pile = d.slice(12); S.up = S.pile[0]; S.tr = su(S.up); S.h = [d.slice(0, 6), d.slice(6, 12)].map((h) => h.sort(by(S.tr))); return Object.assign(S, { t: [], last: null, pt: [0, 0], mar: [0, 0], won: [0, 0], cl: -1, clw: 0, seen: [], kn: [[], []], turn: S.d ^ 1, act: null, ph: 'play', sum: null, n: 0 }); }
  const start = (opt) => deal({ deal: 0, sc: [0, 0], opt0: opt }, opt), actors = (S) => (S.ph === 'end' ? [] : [S.turn]), strict = (S) => S.cl >= 0 || !S.pile.length, eff = (S, p) => (S.won[p] ? S.pt[p] + S.mar[p] : 0);
  /** 山があるうちは何を出してもよい。山が無いか閉じたあとは、同じマークで勝つ → 同じマーク → 切り札 → 何でも */
  function plays(h, t, tr, hard) { if (!t.length || !hard) return h; const a = t[0][1], s = h.filter((c) => su(c) === su(a)); if (s.length) { const w = s.filter((c) => st(c) > st(a)); return w.length ? w : s; } const T = h.filter((c) => su(c) === tr); return T.length ? T : h; }
  const nine = (S) => S.tr * 13 + 8, canX = (S, p) => !S.t.length && !strict(S) && S.won[p] > 0 && S.h[p].includes(nine(S)) && S.up !== nine(S), canC = (S) => !S.t.length && !strict(S), mate = (c) => (rk(c) === 12 ? c - 1 : rk(c) === 11 ? c + 1 : -1), pair = (S, p, c) => (!S.t.length && !strict(S) && mate(c) >= 0 && S.h[p].includes(mate(c)) ? (su(c) === S.tr ? 40 : 20) : 0);
  const legal = (S, p) => { const o = plays(S.h[p], S.t, S.tr, strict(S)).slice(); if (canX(S, p)) o.push('x'); if (canC(S)) o.push('c'); return o; }, ok = (S, p, m) => actors(S).includes(p) && legal(S, p).includes(m);
  function finish(S, w, why) {                                  // w の勝ち。点は、負けた側がどれだけ取っていたかで決まる
    const l = w ^ 1; let v; if (S.cl === l) v = S.clw ? 2 : 3; else v = !S.won[l] ? 3 : eff(S, l) < 33 ? 2 : 1; S.sc[w] += v; S.sum = { w, v, why, pt: [eff(S, 0), eff(S, 1)] }; S.ph = 'end'; return S;
  }
  function step(S, p, m) {
    S.last = null; S.n++; S.act = null; if (m === 'x') { const c = nine(S), u = S.up; S.h[p][S.h[p].indexOf(c)] = u; S.pile[0] = S.up = c; S.kn[p].push(u); S.h[p].sort(by(S.tr)); S.act = { p, x: u }; return S; } if (m === 'c') { S.cl = p; S.clw = S.won[p ^ 1]; S.act = { p, c: 1 }; return S; }
    const b = pair(S, p, m); S.h[p].splice(S.h[p].indexOf(m), 1); const i = S.kn[p].indexOf(m); if (i >= 0) S.kn[p].splice(i, 1); S.seen.push(m); S.t.push([p, m]); if (b) { S.mar[p] += b; if (!S.kn[p].includes(mate(m))) S.kn[p].push(mate(m)); S.act = { p, b }; if (eff(S, p) > 65) return finish(S, p, '66'); }
    if (S.t.length < 2) { S.turn = p ^ 1; return S; }
    const [[q, a], [, c]] = S.t, w = wins(c, a, S.tr) ? p : q; S.won[w]++; S.pt[w] += pt(a) + pt(c); S.last = { t: S.t, w }; S.t = []; S.turn = w; const end = !S.h[0].length && !S.h[1].length; if (end && S.cl < 0) S.pt[w] += 10;
    if (eff(S, w) > 65) return finish(S, w, '66'); if (end) { if (S.cl >= 0) return finish(S, S.cl ^ 1, 'fail'); S.sum = { w: -1, v: 0, why: 'even', pt: [eff(S, 0), eff(S, 1)] }; S.ph = 'end'; return S; }
    if (!strict(S)) for (const r of [w, w ^ 1]) { const x = S.pile.pop(); S.h[r].push(x); if (!S.pile.length) { S.kn[r].push(x); } S.h[r].sort(by(S.tr)); } return S;
  }
  const apply = (S0, p, m) => { const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } return step(S, p, m); };
  const over = (S) => (S.ph === 'end' && Math.max(...S.sc) >= goal(S.opt0) ? { score: S.sc, rank: S.sc[0] > S.sc[1] ? [0, 1] : [1, 0] } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], cost = (S, c) => pt(c) + (su(c) === S.tr ? 9 + st(c) : 0);
  /** 手早い打ち方：20・40があれば言う、安い札から出す、10やAは取りに行く */
  function quick(S, p) {
    const h = S.h[p], L = plays(h, S.t, S.tr, strict(S)), low = (a) => a.reduce((x, y) => (cost(S, y) < cost(S, x) ? y : x)); if (L.length === 1) return L[0];
    if (!S.t.length) { if (canX(S, p)) return 'x'; const M = L.filter((c) => pair(S, p, c)); if (M.length) return M.reduce((x, y) => (pair(S, p, y) - pt(y) > pair(S, p, x) - pt(x) ? y : x)); if (strict(S)) { const T = L.filter((c) => su(c) === S.tr); const top = T.filter((c) => st(c) === 5); if (top.length) return top[0]; const A = L.filter((c) => st(c) === 5); if (A.length) return pick(A); } const z = L.filter((c) => mate(c) < 0 || S.seen.includes(mate(c))); return low(z.length ? z : L); }
    const a = S.t[0][1], W = L.filter((c) => wins(c, a, S.tr)); if (!W.length) return low(L); const side = W.filter((c) => su(c) !== S.tr), T = W.filter((c) => su(c) === S.tr); if (strict(S)) return side.length ? side.reduce((x, y) => (pt(y) > pt(x) ? y : x)) : low(W);
    if (side.length) return side.reduce((x, y) => (pt(y) > pt(x) ? y : x)); return pt(a) > 9 || eff(S, p) + pt(a) + pt(low(T)) > 65 ? low(T) : low(L);
  }
  const copy = (S) => ({ ...S, h: S.h.map((x) => x.slice()), pile: S.pile.slice(), t: S.t.slice(), pt: S.pt.slice(), mar: S.mar.slice(), won: S.won.slice(), kn: S.kn.map((x) => x.slice()), seen: S.seen.slice(), sc: S.sc.slice() });
  function guess(S, p) { const o = p ^ 1, T = copy(S), known = new Set(S.seen.concat(S.h[p], S.kn[o])); if (S.pile.length) known.add(S.up); const rest = DECK.filter((c) => !known.has(c)); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } T.h[o] = S.kn[o].slice(); while (T.h[o].length < S.h[o].length) T.h[o].push(rest.pop()); T.pile = S.pile.length ? [S.up, ...rest] : []; return T; }
  const value = (S, p) => (S.sum.w < 0 ? 0 : S.sum.w === p ? S.sum.v : -S.sum.v);
  /** 山が無くなったあとは、相手の札が全部分かる。最後まで読む */
  function solve(S, p, a, b) { if (S.ph === 'end') return value(S, p); const q = S.turn, mx = q === p; let v = mx ? -9 : 9; for (const c of plays(S.h[q], S.t, S.tr, true)) { const T = copy(S); step(T, q, c); const x = solve(T, p, a, b); if (mx) { if (x > v) v = x; if (v > a) a = v; } else { if (x < v) v = x; if (v < b) b = v; } if (a >= b) break; } return v; }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const L = legal(S, p); if (L.length === 1) return L[0]; if (lv === 1) { const c = L.filter((m) => typeof m === 'number'); return rnd() < 0.5 ? pick(c) : quick(S, p); }
    if (lv === 2) { const T = S.h[p].filter((c) => su(c) === S.tr); if (L.includes('c') && S.won[p] && eff(S, p) > 44 && T.length > 2 && T.some((c) => st(c) > 3)) return 'c'; return quick(S, p); }
    if (canX(S, p)) return 'x'; if (!S.pile.length && S.h[p].length < 6) { let b = -99, m = L[0]; const T0 = guess(S, p); for (const c of L) { const T = copy(T0); step(T, p, c); const v = solve(T, p, -9, 9) + rnd() * 0.01; if (v > b) { b = v; m = c; } } return m; }
    const v = L.map(() => 0), end = Date.now() + ((o && o.ms) || 400); let i = 0; for (; i < ((o && o.w) || 500) && (i < 6 || Date.now() < end); i++) { const G = guess(S, p); for (let j = 0; j < L.length; j++) { const T = copy(G); step(T, p, L[j]); let g = 0; while (T.ph !== 'end' && ++g < 60) step(T, T.turn, quick(T, T.turn)); v[j] += value(T, p); } } if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i])); return L[v.indexOf(Math.max(...v))];
  }
  root.SixtySix = { n: 2, start, actors, ok, apply, auto, over, think, legal, plays, strict, eff, pair, wins, su, rk, st, pt, goal, quick, guess, step, solve, DECK, mate, canX, canC };
})(typeof window !== 'undefined' ? window : globalThis);
