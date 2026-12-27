// オー・ヘル（4人・取る回数をぴったり当てる）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, st = (c) => (c % 13 + 12) % 13, clone = (S) => JSON.parse(JSON.stringify(S)), TOP = 7, sizes = (o) => { const a = Array.from({ length: TOP }, (_, i) => TOP - i); return o.long ? a.concat(a.slice(0, -1).reverse()) : a; };
  const by = (tr) => (a, b) => { const o = [0, 1, 3, 2], k = (c) => (su(c) === tr ? -1 : o[su(c)]) * 20 - st(c); return k(a) - k(b); };
  const plays = (h, t) => { if (!t.length) return h; const f = h.filter((c) => su(c) === su(t[0][1])); return f.length ? f : h; };
  const winner = (t, tr) => { let w = t[0]; for (const x of t) { const a = w[1], b = x[1]; if (su(b) === su(a) ? st(b) > st(a) : su(b) === tr) w = x; } return w[0]; };
  function deal(S, opt) { const d = root.BGShuffle(opt.seed + S.deal * 7919), k = sizes(opt)[S.deal]; S.k = k; S.d = (opt.seed + S.deal) % N; S.up = d[k * N]; S.tr = su(S.up); S.h = [0, 1, 2, 3].map((p) => d.slice(p * k, p * k + k).sort(by(S.tr))); return Object.assign(S, { bid: [null, null, null, null], won: [0, 0, 0, 0], t: [], last: null, seen: [], no: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), turn: (S.d + 1) % N, ph: 'bid', sum: null }); }
  const start = (opt) => deal({ deal: 0, sc: [0, 0, 0, 0], opt0: opt }, opt), actors = (S) => (S.ph === 'end' ? [] : [S.turn]);
  /** 最後に宣言する人（親）は、合計が取る回数と同じになる数を言えない */
  const bids = (S) => { const o = []; const last = S.bid.filter((b) => b !== null).length === N - 1, sum = S.bid.reduce((a, b) => a + (b || 0), 0); for (let b = 0; b <= S.k; b++) if (S.opt0.free || !last || sum + b !== S.k) o.push(b); return o; };
  const ok = (S, p, m) => actors(S).includes(p) && Number.isInteger(m) && (S.ph === 'bid' ? bids(S).includes(m) : plays(S.h[p], S.t).includes(m)), point = (b, w) => (b === w ? 10 + w : 0);
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } if (S.ph === 'bid') { S.bid[p] = m; S.turn = (p + 1) % N; if (S.bid.every((b) => b !== null)) { S.ph = 'play'; S.turn = (S.d + 1) % N; } return S; }
    S.last = null; S.h[p] = S.h[p].filter((c) => c !== m); if (S.t.length && su(m) !== su(S.t[0][1])) S.no[p][su(S.t[0][1])] = 1; S.t.push([p, m]); S.seen.push(m); if (S.t.length < N) { S.turn = (p + 1) % N; return S; }
    const w = winner(S.t, S.tr); S.won[w]++; S.last = { t: S.t, w }; S.t = []; S.turn = w; if (!S.h[w].length) { const add = S.won.map((x, q) => point(S.bid[q], x)); S.sum = { add }; S.sc = S.sc.map((x, q) => x + add[q]); S.ph = 'end'; } return S;
  }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= sizes(S.opt0).length ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], hi = (a) => a.reduce((x, y) => (st(y) > st(x) ? y : x)), lo = (a) => a.reduce((x, y) => (st(y) < st(x) ? y : x));
  /** 手早い打ち方。need＝あと何回取りたいか。0なら、取らないように高い札から捨てる */
  function quick(h, t, tr, need) {
    const L = plays(h, t); if (L.length === 1) return L[0]; const side = (a) => { const z = a.filter((c) => su(c) !== tr); return z.length ? z : a; };
    if (!t.length) { if (need <= 0) return lo(side(L)); const A = L.filter((c) => st(c) === 12); if (A.length) return pick(A); const T = L.filter((c) => su(c) === tr); return need >= L.length || (T.length > 1 && rnd() < 0.5) ? hi(T.length ? T : L) : rnd() < 0.5 ? hi(side(L)) : lo(side(L)); }
    const w = winner(t, tr), wc = t.find((x) => x[0] === w)[1], win = L.filter((c) => (su(c) === su(wc) ? st(c) > st(wc) : su(c) === tr)), lose = L.filter((c) => !win.includes(c));
    if (need <= 0) { if (lose.length) { const z = lose.filter((c) => su(c) === tr); return z.length && su(t[0][1]) !== tr ? hi(z) : hi(lose); } return t.length === N - 1 ? hi(win) : lo(win); }
    if (!win.length) return lo(side(L)); if (t.length === N - 1) return lo(win); const s = win.filter((c) => su(c) !== tr); return s.length && su(s[0]) === su(t[0][1]) ? (st(hi(s)) > 10 || need >= h.length ? hi(s) : lose.length ? lo(side(lose)) : lo(s)) : lo(win);
  }
  /** 勝てそうな回数の見つもり */
  function count(h, tr, k) { let v = 0; const T = h.filter((c) => su(c) === tr).length; for (const c of h) { const s = st(c); if (su(c) === tr) v += 0.38 + s * 0.052; else { const n = h.filter((x) => su(x) === su(c)).length; v += s === 12 ? (k > 5 ? 0.8 : 0.72) : s === 11 ? (n > 1 ? 0.42 : 0.3) : s === 10 ? 0.16 : 0.04; } } if (T && k > 3) for (const s of [0, 1, 2, 3]) if (s !== tr && !h.some((c) => su(c) === s)) v += 0.15; return v; }
  function guess(S, p) { const gone = new Set(S.seen.concat(S.h[p], [S.up])), rest = []; for (let c = 0; c < 52; c++) if (!gone.has(c)) rest.push(c); const need = S.h.map((x, q) => (q === p ? 0 : x.length)), all = need.reduce((a, b) => a + b, 0); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } const G = [[], [], [], []]; G[p] = S.h[p].slice(); let left = rest; for (let q = 0; q < N; q++) { if (q === p) continue; const good = left.filter((c) => !S.no[q][su(c)]), g = (good.length >= need[q] ? good : left).slice(0, need[q]); G[q] = g; left = left.filter((c) => !g.includes(c)); } return all > rest.length ? null : G; }
  /** 手札 G と宣言 bid で最後まで打ってみて、取った回数を返す。first があれば p はまずそれを出す */
  function roll(S, G, bid, p, first) { const h = G.map((x) => x.slice()), won = S.won.slice(); let t = S.t.slice(), q = S.ph === 'bid' ? (S.d + 1) % N : S.turn, m = first; for (;;) { if (m === undefined) m = quick(h[q], t, S.tr, bid[q] - won[q]); h[q].splice(h[q].indexOf(m), 1); t.push([q, m]); m = undefined; if (t.length === N) { q = winner(t, S.tr); won[q]++; t = []; if (!h[q].length) return won; } else q = (q + 1) % N; } }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const h = S.h[p], end = Date.now() + ((o && o.ms) || 380);
    if (S.ph === 'bid') {
      const B = bids(S), e = count(h, S.tr, S.k), near = (v) => B.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)); if (lv === 1) return near(e + rnd() * 2.4 - 1.2); if (lv === 2) return near(e);
      const C = B.filter((b) => Math.abs(b - e) < 2.1), v = C.map(() => 0); let i = 0; for (; i < ((o && o.w) || 400) && (i < 8 || Date.now() < end); i++) { const G = guess(S, p); C.forEach((b, j) => { const bid = S.bid.map((x, q) => (q === p ? b : x === null ? Math.round(count(G[q], S.tr, S.k)) : x)), w = roll(S, G, bid, p); v[j] += point(b, w[p]); }); } if (o && o.val) o.val.push(...C.map((b, j) => [b, v[j] / i])); return C[v.indexOf(Math.max(...v))];
    }
    const L = plays(h, S.t); if (L.length === 1) return L[0]; if (lv === 1) return rnd() < 0.4 ? pick(L) : quick(h, S.t, S.tr, S.bid[p] - S.won[p]); if (lv === 2) return quick(h, S.t, S.tr, S.bid[p] - S.won[p]);
    const v = L.map(() => 0); for (let i = 0; i < ((o && o.w) || 300) && (i < 8 || Date.now() < end); i++) { const G = guess(S, p); L.forEach((c, j) => { const w = roll(S, G, S.bid, p, c); v[j] += point(S.bid[p], w[p]) * 3 - w.reduce((a, x, q) => a + (q === p ? 0 : point(S.bid[q], x)), 0); }); } return L[v.indexOf(Math.max(...v))];
  }
  root.OhHell = { n: N, start, actors, ok, apply, auto, over, think, plays, winner, su, st, sizes, bids, point, count, quick, guess, roll, TOP };
})(typeof window !== 'undefined' ? window : globalThis);
