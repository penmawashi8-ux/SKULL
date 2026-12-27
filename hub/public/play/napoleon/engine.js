// ナポレオン（5人）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）
// 手：'no' パス、'b52' 宣言（枚数*4 + マークの強さ）、'a10' 副官の札、[x,y] 捨てる2枚、数字は札を出す
(function (root) {
  'use strict';
  const N = 5, su = (c) => (c / 13) | 0, rk = (c) => c % 13, st = (c) => (c % 13 + 12) % 13, pt = (c) => (rk(c) === 0 || rk(c) > 8 ? 1 : 0), MIGHTY = 0, YORO = 24, MIN = 13, clone = (S) => JSON.parse(JSON.stringify(S));
  const J = (tr) => tr * 13 + 10, J2 = (tr) => (3 - tr) * 13 + 10, bid = (n, s) => n * 4 + 3 - s, num = (b) => b >> 2, suit = (b) => 3 - (b & 3), face = (c, tr) => c === MIGHTY || c === J(tr) || c === J2(tr);
  const str = (c, lead, tr) => (c === MIGHTY ? 100 : c === J(tr) ? 99 : c === J2(tr) ? 98 : su(c) === tr ? 50 + st(c) : su(c) === lead ? st(c) : -1);
  const by = (tr) => (a, b) => { const k = (c) => (c === MIGHTY ? 900 : c === J(tr) ? 800 : c === J2(tr) ? 700 : su(c) === tr ? 600 + st(c) : [3, 2, 0, 1][su(c)] * 20 + st(c)); return tr < 0 ? [0, 1, 3, 2][su(a)] - [0, 1, 3, 2][su(b)] || st(b) - st(a) : k(b) - k(a); };
  function winner(t, tr, k, o) {
    if (o.yoro) { const y = t.find((x) => x[1] === YORO); if (y && t.some((x) => x[1] === MIGHTY)) return y[0]; }
    const l = su(t[0][1]); if (o.same && k > 0 && t.length === N && t.every((x) => su(x[1]) === l && !face(x[1], tr))) { const two = t.find((x) => rk(x[1]) === 1); if (two) return two[0]; }
    let w = t[0]; for (const x of t) if (str(x[1], l, tr) > str(w[1], l, tr)) w = x; return w[0];
  }
  const plays = (h, t) => { if (!t.length) return h; const f = h.filter((c) => su(c) === su(t[0][1])); return f.length ? f : h; };
  function deal(S, opt) {
    const d = root.BGShuffle(opt.seed + S.deal * 7919), f = S.nap >= 0 ? (S.nap + 1) % N : (opt.seed + S.deal) % N;
    return Object.assign(S, { h: [0, 1, 2, 3, 4].map((p) => d.slice(p * 10, p * 10 + 10).sort(by(-1))), tal: d.slice(50), ph: 'bid', turn: f, bids: [null, null, null, null, null], hi: 0, nap: -1, tr: -1, adj: -1, adjP: -1, show: false, out: [], bury: [], t: [], last: null, got: [0, 0, 0, 0, 0], no: [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0]), seen: [], k: 0, sum: null, act: null });
  }
  const start = (opt) => { const S = deal({ deal: 0, rd: 0, sc: [0, 0, 0, 0, 0], nap: -1 }, opt); S.opt0 = opt; return S; };
  const rounds = (o) => (o.long ? 10 : 5), actors = (S) => (S.ph === 'end' ? [] : [S.turn]);
  function ok(S, p, m) {
    if (p !== S.turn || S.ph === 'end') return false;
    if (S.ph === 'bid') return m === 'no' || (typeof m === 'string' && /^b\d+$/.test(m) && +m.slice(1) > S.hi && +m.slice(1) >= MIN * 4 && +m.slice(1) < 84);
    if (S.ph === 'adj') return typeof m === 'string' && /^a\d+$/.test(m) && +m.slice(1) < 52;
    if (S.ph === 'swap') return Array.isArray(m) && m.length === 2 && m[0] !== m[1] && m.every((c) => S.h[p].includes(c));
    return Number.isInteger(m) && S.h[p].includes(m) && plays(S.h[p], S.t).includes(m);
  }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.act = [p, m]; S.last = null;
    if (S.ph === 'bid') {
      if (m === 'no') S.bids[p] = -1; else { S.bids[p] = S.hi = +m.slice(1); }
      const live = [0, 1, 2, 3, 4].filter((q) => S.bids[q] !== -1); if (!live.length) { S.ph = 'end'; S.sum = { void: true }; return S; }
      if (S.hi && live.length === 1) { S.nap = live[0]; S.tr = suit(S.hi); S.h[S.nap].sort(by(S.tr)); S.ph = 'adj'; S.turn = S.nap; return S; }
      do S.turn = (S.turn + 1) % N; while (S.bids[S.turn] === -1); return S;
    }
    if (S.ph === 'adj') { S.adj = +m.slice(1); S.h[p] = S.h[p].concat(S.tal).sort(by(S.tr)); S.adjP = S.h.findIndex((h) => h.includes(S.adj)); S.ph = 'swap'; return S; }
    if (S.ph === 'swap') { S.bury = m.slice(); S.out = m.filter(pt); S.h[p] = S.h[p].filter((c) => !m.includes(c)); S.h = S.h.map((h) => h.sort(by(S.tr))); S.ph = 'play'; return S; }
    S.h[p] = S.h[p].filter((c) => c !== m); if (S.t.length && su(m) !== su(S.t[0][1])) S.no[p][su(S.t[0][1])] = 1; S.t.push([p, m]); S.seen.push(m); if (m === S.adj) S.show = true;
    if (S.t.length < N) { S.turn = (p + 1) % N; return S; }
    const w = winner(S.t, S.tr, S.k, S.opt0); S.got[w] += S.t.reduce((a, x) => a + pt(x[1]), 0); S.last = { t: S.t, w }; S.t = []; S.turn = w; S.k++;
    if (S.k === 10) { const solo = S.adjP === S.nap, tot = army(S), win = tot >= num(S.hi), u = win ? 1 : -1, add = [0, 1, 2, 3, 4].map((q) => (q === S.nap ? (solo ? 4 : 2) * u : q === S.adjP ? u : -u)); S.sum = { add, tot, win, solo }; S.sc = S.sc.map((v, q) => v + add[q]); S.show = true; S.rd++; S.ph = 'end'; } return S;
  }
  const army = (S) => S.got[S.nap] + (S.adjP === S.nap ? 0 : S.got[S.adjP]);
  const over = (S) => (S.ph === 'end' && !S.sum.void && S.rd >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null);
  const auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], top = (a, f) => a.reduce((x, y) => (f(y) > f(x) ? y : x)), low = (a, f) => a.reduce((x, y) => (f(y) < f(x) ? y : x));
  /** p から見て q は味方か。副官が分からないうちは、ナポレオン以外をみんな味方と思う */
  const mate = (X, p, q) => { if (p === q) return true; const a = p === X.nap || p === X.adjP, known = X.show || p === X.adjP; if (!known) return p === X.nap ? false : q !== X.nap; return a === (q === X.nap || q === X.adjP); };
  function quick(h, t, p, X) {
    const L = plays(h, t); if (L.length === 1) return L[0]; const tr = X.tr, f = (c) => str(c, su(c), tr) + pt(c) * 0.5, army = p === X.nap || p === X.adjP;
    if (!t.length) { const T = L.filter((c) => str(c, -1, tr) > 0), O = L.filter((c) => str(c, -1, tr) < 0); if (army && T.length && (rnd() < 0.75 || !O.length)) return top(T, f); const A = O.filter((c) => !rk(c)); if (A.length && rnd() < 0.7) return pick(A); return O.length ? low(O, f) : low(T, f); }
    const l = su(t[0][1]), w = winner(t, tr, X.k, X.o), wc = t.find((x) => x[0] === w)[1], ws = str(wc, l, tr), n = t.length === N - 1, fr = mate(X, p, w), pot = t.reduce((a, x) => a + pt(x[1]), 0);
    const beat = L.filter((c) => str(c, l, tr) > ws), rest = L.filter((c) => str(c, l, tr) <= ws), weak = (c) => (face(c, tr) ? 90 : su(c) === tr ? 40 + st(c) : st(c)) + pt(c) * 6, feed = (c) => (pt(c) ? 0 : 30) + (face(c, tr) ? 90 : su(c) === tr ? 40 : 0) + st(c) * 0.3;
    if (fr && (n || ws > 97 || (ws > 50 && rnd() < 0.6))) return low(rest.length ? rest : L, feed);
    if (beat.length && (n ? pot + 1 > 0 && (pot || rnd() < 0.5) : pot || t.length < 3 || rnd() < 0.5)) { const b = low(beat, (c) => str(c, l, tr)); if (n || str(b, l, tr) >= 50) return b; return top(beat.filter((c) => str(c, l, tr) < 50), (c) => str(c, l, tr)); }
    return low(rest.length ? rest : L, weak);
  }
  function playout(G, X0, turn, m) {
    const h = G.map((x) => x.slice()), got = X0.got.slice(), X = { nap: X0.nap, adjP: X0.adjP, tr: X0.tr, show: X0.show, k: X0.k, o: X0.o || X0.opt0 }; let t = X0.t.slice(), p = turn;
    for (;;) { if (m === undefined) m = quick(h[p], t, p, X); h[p].splice(h[p].indexOf(m), 1); t.push([p, m]); if (m === X0.adj) X.show = true; m = undefined; if (t.length === N) { p = winner(t, X.tr, X.k, X.o); for (const x of t) got[p] += pt(x[1]); t = []; if (++X.k === 10) break; } else p = (p + 1) % N; }
    return got[X.nap] + (X.adjP === X.nap ? 0 : got[X.adjP]);
  }
  /** 捨てる2枚：切り札・役札・Aは残し、点の付く札は渡さないようにする */
  function swap(h, tr) { const n = [0, 0, 0, 0]; h.forEach((c) => n[su(c)]++); return h.slice().sort((a, b) => keep(a, tr, n) - keep(b, tr, n)).slice(0, 2); }
  const keep = (c, tr, n) => (face(c, tr) ? 300 : su(c) === tr ? 100 + st(c) : rk(c) === 0 ? 60 : (pt(c) ? 26 : 0) + st(c) + n[su(c)] * 3);
  const want = (h, tr) => { const o = [MIGHTY, J(tr), J2(tr), tr * 13, tr * 13 + 12, tr * 13 + 11, tr * 13 + 9]; const c = o.find((x) => !h.includes(x)); return c === undefined ? tr * 13 : c; };
  const ALL = Array.from({ length: 52 }, (_, c) => c);
  /** p が tr を切り札にしてナポレオンになったとき、取れる絵札の枚数を n 回ためす */
  function trial(h, p, tr, n, o) { const rest = ALL.filter((c) => !h.includes(c)), adj = want(h, tr), v = []; for (let i = 0; i < n; i++) { const G = root.BGGuess(rest, [0, 1, 2, 3, 4].map((q) => (q === p ? 0 : 10)).concat(2), () => true, rnd), me = h.concat(G[5]), b = swap(me, tr); G.length = 5; G[p] = me.filter((c) => !b.includes(c)); v.push(playout(G, { nap: p, tr, adj, adjP: G.findIndex((x) => x.includes(adj)), show: false, k: 0, o, t: [], got: [0, 0, 0, 0, 0] }, p)); } return v.sort((a, b) => b - a); }
  const force = (h, tr) => h.reduce((a, c) => a + (c === MIGHTY ? 5 : c === J(tr) ? 5 : c === J2(tr) ? 4 : su(c) === tr ? 1.6 + st(c) / 8 : rk(c) === 0 ? 1.5 : 0), 0);
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const h = S.h[p];
    if (S.ph === 'bid') {
      const c = [0, 1, 2, 3].sort((a, b) => force(h, b) - force(h, a)).slice(0, 2), n = (o && o.n) || [0, 15, 31, 61][lv], q = (o && o.q) || [0, 0.4, 0.4, 0.45][lv]; let b = null;
      for (const s of c) { const v = trial(h, p, s, n, S.opt0)[Math.floor(n * q)] + (lv === 1 ? Math.floor(rnd() * 5) - 2 : 0); if (!b || v > b[0]) b = [v, s]; }
      const next = Math.max(MIN, num(S.hi)); let x = bid(next, b[1]); if (x <= S.hi) x += 4; return num(x) <= b[0] && num(x) <= 20 ? 'b' + x : 'no';
    }
    if (S.ph === 'adj') return 'a' + want(h, S.tr);
    if (S.ph === 'swap') {
      const b = swap(h, S.tr); if (lv < 3) return b; const n = [0, 0, 0, 0]; h.forEach((c) => n[su(c)]++); const cs = h.slice().sort((x, y) => keep(x, S.tr, n) - keep(y, S.tr, n)).slice(0, 5), P = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) P.push([cs[i], cs[j], 0]);
      const rest = ALL.filter((c) => !h.includes(c)), end = Date.now() + 400; for (let i = 0; i < ((o && o.w) || 60) && ((o && o.w) || Date.now() < end); i++) { const G = root.BGGuess(rest, [0, 1, 2, 3, 4].map((q) => (q === p ? 0 : 10)), () => true, rnd), a = G.findIndex((x) => x.includes(S.adj)); for (const y of P) { G[p] = h.filter((c) => c !== y[0] && c !== y[1]); const v = playout(G, { ...S, adjP: a < 0 ? p : a, k: 0, t: [], got: S.got }, p); y[2] += v + (v >= num(S.hi) ? 8 : 0); } } return top(P, (y) => y[2]).slice(0, 2);
    }
    const L = plays(h, S.t); if (L.length === 1) return L[0]; if (lv === 1) return rnd() < 0.35 ? pick(L) : quick(h, S.t, p, { ...S, o: S.opt0 });
    const w = (o && o.w) || (lv === 2 ? 5 : 400), end = Date.now() + 450, v = L.map(() => 0), gone = new Set(S.seen.concat(h, S.out, p === S.nap ? S.bury : [])), hid = p === S.nap ? 0 : 2 - S.out.length, rest = ALL.filter((c) => !gone.has(c)), need = S.h.map((x, q) => (q === p ? 0 : x.length)).concat(hid), bd = num(S.hi); let i = 0;
    for (; i < w && ((o && o.w) || Date.now() < end); i++) {
      let G = root.BGGuess(rest, need, (q, c) => (q > 4 ? !pt(c) : !S.no[q][su(c)]), rnd); G = G ? G.slice(0, 5) : S.h.map((x) => x.slice()); G[p] = h; let a = S.show ? S.adjP : G.findIndex((x) => x.includes(S.adj)); if (a < 0) a = S.nap; const X = { nap: S.nap, tr: S.tr, adj: S.adj, adjP: a, show: S.show, k: S.k, o: S.opt0, t: S.t, got: S.got }, sg = p === S.nap || p === a ? 1 : -1;
      L.forEach((c, j) => { const y = playout(G, X, p, c); v[j] += sg * (y + (y >= bd ? 8 : 0)); });
    }
    if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i])); return L[v.indexOf(Math.max(...v))];
  }
  root.Napoleon = { n: N, start, actors, ok, apply, auto, over, think, plays, winner, su, rk, st, pt, J, J2, MIGHTY, YORO, MIN, bid, num, suit, army, rounds, face, want, trial, force, swap };
})(typeof window !== 'undefined' ? window : globalThis);
