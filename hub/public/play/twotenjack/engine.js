// ツーテンジャック（4人・ひとりずつ）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）
// 4枚ずつ持ち、1回取り合うごとに山から1枚ずつ補う。点の合計は、プラスとマイナスでちょうど0になる
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, rk = (c) => c % 13, st = (c) => (c % 13 + 12) % 13, clone = (S) => JSON.parse(JSON.stringify(S)), TR = [3, 2, 1], BAD = [0, 1, 9, 10, 11, 12];
  /** 札の点 */
  const pt = (c, tr) => { const r = rk(c), s = su(c), m = r === 1 || r === 9 || r === 10; if (s === 0) return r === 0 ? -15 : m ? -10 : r > 10 ? -5 : 0; if (s === tr) return m ? 10 : r === 0 || r > 10 ? 5 : 0; return r === 0 || r > 8 ? 1 : 0; };
  const str = (c, lead, tr) => (c === 0 ? 100 : su(c) === tr ? 50 + st(c) : su(c) === lead ? st(c) : -1);
  const by = (tr) => (a, b) => { const k = (c) => (su(c) === tr ? 0 : su(c) === 0 ? 3 : su(c) === 2 ? 1 : 2) * 20 - st(c); return k(a) - k(b); };
  const winner = (t, tr) => { const l = su(t[0][1]); let w = t[0]; for (const x of t) if (str(x[1], l, tr) > str(w[1], l, tr)) w = x; return w[0]; }, plays = (h, t) => { if (!t.length) return h; const f = h.filter((c) => su(c) === su(t[0][1])); return f.length ? f : h; };
  const rounds = (o) => (o.long ? 6 : 3), trump = (d) => TR[d % 3];
  function deal(S, opt) { const d = root.BGShuffle(opt.seed + S.deal * 7919), tr = trump(S.deal); return Object.assign(S, { tr, h: [0, 1, 2, 3].map((p) => d.slice(p * 4, p * 4 + 4).sort(by(tr))), pile: d.slice(16), turn: (opt.seed + S.deal) % N, t: [], last: null, seen: [], got: [[], [], [], []], ph: 'play', k: 0, no: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), sum: null }); }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0, 0, 0] }, opt); S.opt0 = opt; return S; }, actors = (S) => (S.ph === 'end' ? [] : [S.turn]), ok = (S, p, m) => S.ph === 'play' && p === S.turn && Number.isInteger(m) && plays(S.h[p], S.t).includes(m);
  /** 取った札の点。♠のマイナス札を6枚全部集めた人は、マイナス55点がプラス55点に変わる */
  const points = (g, tr, o) => { const v = g.reduce((a, c) => a + pt(c, tr), 0); return o.flip && BAD.every((c) => g.includes(c)) ? v + 110 : v; };
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.last = null; S.h[p] = S.h[p].filter((c) => c !== m); if (S.t.length && su(m) !== su(S.t[0][1])) S.no[p][su(S.t[0][1])] = 1; S.t.push([p, m]); S.seen.push(m); if (S.t.length < N) { S.turn = (p + 1) % N; return S; }
    const w = winner(S.t, S.tr); S.got[w].push(...S.t.map((x) => x[1])); S.last = { t: S.t, w, v: S.t.reduce((a, x) => a + pt(x[1], S.tr), 0) }; S.t = []; S.turn = w; S.k++;
    for (let i = 0; i < N && S.pile.length; i++) { const q = (w + i) % N; S.h[q].push(S.pile.pop()); S.h[q].sort(by(S.tr)); S.no[q] = [0, 0, 0, 0]; }
    if (S.k === 13) { const add = S.got.map((g) => points(g, S.tr, S.opt0)); S.sum = { add, flip: S.opt0.flip ? S.got.findIndex((g) => BAD.every((c) => g.includes(c))) : -1 }; S.sc = S.sc.map((v, q) => v + add[q]); S.ph = 'end'; } return S;
  }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], low = (a, f) => a.reduce((x, y) => (f(y) < f(x) ? y : x));
  function quick(h, t, tr) {
    const L = plays(h, t); if (L.length === 1) return L[0]; const cost = (c) => str(c, su(c), tr) * 0.12 + Math.max(0, pt(c, tr)) * 1.2;
    if (!t.length) return low(L, (c) => cost(c) + rnd() * 3 + (su(c) === 0 ? (st(c) > 7 ? 6 : -2) : 0)); const l = su(t[0][1]), pot = t.reduce((a, x) => a + pt(x[1], tr), 0), top = Math.max(...t.map((x) => str(x[1], l, tr))), end = t.length === N - 1;
    return low(L, (c) => { const win = str(c, l, tr) > top, v = pt(c, tr); return win ? -(pot + v) * (end ? 1 : 0.75) + str(c, l, tr) * 0.07 + rnd() : v * (end ? 1 : 0.8) + (su(c) === tr ? st(c) * 0.25 : st(c) * 0.05) + rnd(); });
  }
  function roll(S, G, pile, p, c) {
    const h = G.map((x) => x.slice()), got = S.got.map((x) => x.slice()), d = pile.slice(), tr = S.tr; let t = S.t.slice(), q = p, m = c, k = S.k;
    for (;;) { h[q].splice(h[q].indexOf(m), 1); t.push([q, m]); if (t.length === N) { q = winner(t, tr); for (const x of t) got[q].push(x[1]); t = []; for (let i = 0; i < N && d.length; i++) h[(q + i) % N].push(d.pop()); if (++k === 13) break; } else q = (q + 1) % N; m = quick(h[q], t, tr); }
    const v = got.map((g) => points(g, tr, S.opt0)), tot = S.sc.map((x, i) => x + v[i]); return v[p] + (S.deal + 1 >= rounds(S.opt0) ? (tot.every((x, i) => i === p || x < tot[p]) ? 12 : 0) : 0);
  }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const h = S.h[p], L = plays(h, S.t); if (L.length === 1) return L[0]; if (lv === 1) return rnd() < 0.5 ? pick(L) : quick(h, S.t, S.tr); if (lv === 2) return quick(h, S.t, S.tr);
    const w = (o && o.w) || 130, end = Date.now() + 420, v = L.map(() => 0), gone = new Set(S.seen.concat(h)), rest = []; for (let c = 0; c < 52; c++) if (!gone.has(c)) rest.push(c); const need = S.h.map((x, q) => (q === p ? 0 : x.length)).concat(S.pile.length); let i = 0;
    for (; i < w && ((o && o.w) || Date.now() < end); i++) { const G = root.BGGuess(rest, need, (q, c) => q > 3 || !S.no[q][su(c)], rnd) || [...S.h.map((x) => x.slice()), S.pile.slice()], d = G[4].sort(() => rnd() - 0.5); G.length = 4; G[p] = h; L.forEach((c, j) => { v[j] += roll(S, G, d, p, c); }); }
    if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i])); return L[v.indexOf(Math.max(...v))];
  }
  root.TwoTenJack = { n: N, start, actors, ok, apply, auto, over, think, plays, winner, pt, points, su, rk, st, rounds, trump, BAD, quick };
})(typeof window !== 'undefined' ? window : globalThis);
