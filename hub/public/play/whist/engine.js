// ホイスト（2人ずつの組・13枚ずつ）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, st = (c) => (c % 13 + 12) % 13, clone = (S) => JSON.parse(JSON.stringify(S)), goal = (o) => (o.long ? 9 : 5);
  const by = (tr) => (a, b) => { const o = [0, 1, 3, 2], k = (c) => (su(c) === tr ? -1 : o[su(c)]) * 20 - st(c); return k(a) - k(b); };
  const plays = (h, t) => { if (!t.length) return h; const f = h.filter((c) => su(c) === su(t[0][1])); return f.length ? f : h; };
  const winner = (t, tr) => { let w = t[0]; for (const x of t) { const a = w[1], b = x[1]; if (su(b) === su(a) ? st(b) > st(a) : su(b) === tr) w = x; } return w[0]; };
  /** 親に最後に配られた札を見せて、そのマークを切り札にする。親の左どなりから始める */
  function deal(S, opt) { const d = root.BGShuffle(opt.seed + S.deal * 7919); S.d = (opt.seed + S.deal) % N; S.up = d[S.d * 13 + 12]; S.tr = su(S.up); S.h = [0, 1, 2, 3].map((p) => d.slice(p * 13, p * 13 + 13).sort(by(S.tr))); return Object.assign(S, { t: [], last: null, seen: [], won: [0, 0], no: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), turn: (S.d + 1) % N, k: 0, ph: 'play', sum: null }); }
  const start = (opt) => deal({ deal: 0, sc: [0, 0], opt0: opt }, opt), actors = (S) => (S.ph === 'end' ? [] : [S.turn]), ok = (S, p, m) => S.ph === 'play' && p === S.turn && Number.isInteger(m) && plays(S.h[p], S.t).includes(m);
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.last = null; S.h[p] = S.h[p].filter((c) => c !== m); if (S.t.length && su(m) !== su(S.t[0][1])) S.no[p][su(S.t[0][1])] = 1; S.t.push([p, m]); S.seen.push(m); if (S.t.length < N) { S.turn = (p + 1) % N; return S; }
    const w = winner(S.t, S.tr); S.won[w % 2]++; S.last = { t: S.t, w }; S.t = []; S.turn = w; S.k++; if (S.k === 13) { const add = S.won.map((x) => Math.max(0, x - 6)); S.sum = { add, won: S.won.slice() }; S.sc = S.sc.map((x, a) => x + add[a]); S.ph = 'end'; } return S;
  }
  function over(S) { if (S.ph !== 'end' || Math.max(...S.sc) < goal(S.opt0)) return null; const w = S.sc[0] > S.sc[1] ? 0 : 1; return { score: [0, 1, 2, 3].map((p) => S.sc[p % 2]), rank: [0, 1, 2, 3].map((p) => (p % 2 === w ? 0 : 1)), team: w }; }
  const auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], hi = (a) => a.reduce((x, y) => (st(y) > st(x) ? y : x)), lo = (a) => a.reduce((x, y) => (st(y) < st(x) ? y : x));
  /** 手早い打ち方（昔からの教え：2番手は低く、3番手は高く、味方が勝っていれば低く） */
  function quick(h, t, tr) {
    const L = plays(h, t); if (L.length === 1) return L[0]; const waste = (a) => { const z = a.filter((c) => su(c) !== tr); return lo(z.length ? z : a); };
    if (!t.length) { const n = [0, 1, 2, 3].map((s) => h.filter((c) => su(c) === s)), T = n[tr].length; if (T > 4 && rnd() < 0.7) return hi(n[tr]); const A = L.filter((c) => st(c) === 12 && su(c) !== tr); if (A.length && rnd() < 0.6) return pick(A); const s = n.map((x, i) => [x.length + (i === tr ? -3 : 0) + rnd(), i]).filter((x) => n[x[1]].length).sort((a, b) => b[0] - a[0])[0][1], x = n[s].slice().sort((a, b) => st(b) - st(a)); return x.length > 1 && st(x[0]) - st(x[1]) === 1 && st(x[0]) > 8 ? x[0] : x[Math.min(3, x.length - 1)]; }
    const w = winner(t, tr), wc = t.find((x) => x[0] === w)[1], mate = t.length > 1 && w === t[t.length - 2][0], win = L.filter((c) => (su(c) === su(wc) ? st(c) > st(wc) : su(c) === tr));
    if (t.length === 3) return mate || !win.length ? waste(L) : lo(win); if (t.length === 1) { if (su(L[0]) === su(wc)) { const a = win.filter((c) => st(c) === 12); return a.length ? a[0] : lo(L); } return win.length && rnd() < 0.8 ? lo(win) : waste(L); }
    if (mate && (st(wc) > 9 || !win.length)) return waste(L); if (!win.length) return waste(L); return su(win[0]) === tr && su(wc) !== tr ? lo(win) : hi(win);
  }
  function roll(S, G, p, c) { const h = G.map((x) => x.slice()), won = S.won.slice(), tr = S.tr; let t = S.t.slice(), q = p, m = c, k = S.k; for (;;) { h[q].splice(h[q].indexOf(m), 1); t.push([q, m]); if (t.length === N) { q = winner(t, tr); won[q % 2]++; t = []; if (++k === 13) break; } else q = (q + 1) % N; m = quick(h[q], t, tr); } const a = p % 2; return won[a] + (won[a] > 6 ? 0.8 : 0); }
  function guess(S, p) {                                      // 見えていない札を、分かっていることに合うように配ってみる。親が見せた札は親のもの
    const h = S.h[p], gone = new Set(S.seen.concat(h)), fix = S.d !== p && !gone.has(S.up); if (fix) gone.add(S.up); const rest = []; for (let c = 0; c < 52; c++) if (!gone.has(c)) rest.push(c); const need = S.h.map((x, q) => (q === p ? 0 : x.length - (fix && q === S.d ? 1 : 0))), G = root.BGGuess(rest, need, (q, c) => !S.no[q][su(c)], rnd); if (!G) return null; G[p] = h.slice(); if (fix) G[S.d].push(S.up); return G;
  }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const h = S.h[p], L = plays(h, S.t); if (L.length === 1) return L[0]; if (lv === 1) return rnd() < 0.5 ? pick(L) : quick(h, S.t, S.tr); if (lv === 2) return quick(h, S.t, S.tr);
    const w = (o && o.w) || 160, end = Date.now() + 420, v = L.map(() => 0); let i = 0; for (; i < w && ((o && o.w) || Date.now() < end); i++) { const G = guess(S, p) || S.h.map((x) => x.slice()); L.forEach((c, j) => { v[j] += roll(S, G, p, c); }); }
    if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i])); return L[v.indexOf(Math.max(...v))];
  }
  root.Whist = { n: N, start, actors, ok, apply, auto, over, think, plays, winner, su, st, goal, quick, guess, roll };
})(typeof window !== 'undefined' ? window : globalThis);
