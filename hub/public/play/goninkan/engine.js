// ゴニンカン（津軽の5人トランプ）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）、52 ジョーカー
// 手：'iku' 自分から出す、'koi' 味方から出す、数字は札、'j2' ジョーカーを最初に出してマークを指定する
(function (root) {
  'use strict';
  const N = 5, JK = 52, su = (c) => (c === JK ? 4 : (c / 13) | 0), rk = (c) => c % 13, st = (c) => (c % 13 + 12) % 13, pt = (c) => (c !== JK && (rk(c) === 0 || rk(c) > 9) ? 1 : 0), clone = (S) => JSON.parse(JSON.stringify(S)), NEED = 9, TR = [3, 2, 1, 0];
  const DECK = Array.from({ length: 53 }, (_, c) => c).filter((c) => c !== 14 && c !== 27 && c !== 40);     // スペードの2だけ残し、ほかの2をぬく
  const str = (c, lead, tr) => (c === JK ? 100 : su(c) === tr ? 50 + st(c) : su(c) === lead ? st(c) : -1), rounds = (o) => (o.long ? 8 : 4), trump = (d) => TR[d % 4];
  const by = (tr) => (a, b) => { const k = (c) => (c === JK ? 0 : su(c) === tr ? 20 : [40, 60, 80, 100][[0, 1, 3, 2].indexOf(su(c))]) - (c === JK ? 0 : st(c)); return k(a) - k(b); };
  const winner = (t, lead, tr) => { let w = t[0]; for (const x of t) if (str(x[1], lead, tr) > str(w[1], lead, tr)) w = x; return w[0]; };
  function deal(S, opt) {
    const tr = trump(S.deal), A = tr * 13; let h; for (let z = 0; ; z++) { const r = root.BGRand(opt.seed + S.deal * 7919 + z * 104729), d = DECK.slice(); for (let i = 49; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } h = [0, 1, 2, 3, 4].map((p) => d.slice(p * 10, p * 10 + 10).sort(by(tr))); if (!h.some((x) => x.includes(A) && x.includes(JK))) break; }   // 1人が両方持ったら配り直す
    const a = h.findIndex((x) => x.includes(A)), j = h.findIndex((x) => x.includes(JK)); return Object.assign(S, { tr, h, a, j, ph: 'lead', turn: a, t: [], lead: -1, last: null, seen: [], won: [0, 0, 0, 0, 0], k: 0, no: h.map(() => [0, 0, 0, 0]), act: null, sum: null });
  }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0, 0, 0, 0] }, opt); S.opt0 = opt; return S; }, inn = (S, p) => p === S.a || p === S.j, actors = (S) => (S.ph === 'end' ? [] : [S.turn]);
  /** 出せる札。ジョーカーは、最初と最後の回には出せず、手札が2枚になったら必ず出す */
  function plays(h, t, lead, k) { if (h.includes(JK) && h.length === 2) return [JK]; const g = h.filter((c) => c !== JK), f = t.length ? g.filter((c) => su(c) === lead) : [], o = f.length ? f : g; return h.includes(JK) && ((k > 0 && k < 9) || !o.length) ? o.concat(JK) : o; }
  function ok(S, p, m) { if (p !== S.turn || S.ph === 'end') return false; if (S.ph === 'lead') return m === 'iku' || m === 'koi'; const L = plays(S.h[p], S.t, S.lead, S.k); if (typeof m === 'string') return /^j[0-3]$/.test(m) && !S.t.length && L.includes(JK); return Number.isInteger(m) && L.includes(m) && !(m === JK && !S.t.length); }
  const pics = (S) => S.won[S.a] + S.won[S.j];
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.act = [p, m]; S.last = null; if (S.ph === 'lead') { S.turn = m === 'iku' ? S.a : S.j; S.ph = 'play'; return S; }
    const c = typeof m === 'string' ? JK : m; if (!S.t.length) S.lead = c === JK ? +m[1] : su(c); else if (c !== JK && su(c) !== S.lead) S.no[p][S.lead] = 1; S.h[p] = S.h[p].filter((x) => x !== c); S.t.push([p, c]); S.seen.push(c); if (S.t.length < N) { S.turn = (p + 1) % N; return S; }
    const w = winner(S.t, S.lead, S.tr), v = S.t.reduce((a, x) => a + pt(x[1]), 0); S.won[w] += v; S.last = { t: S.t, w, v, lead: S.lead }; S.t = []; S.lead = -1; S.turn = w; S.k++;
    if (S.k === 10) { const n = pics(S), win = n >= NEED, x = n === 16 || n === 0 ? 2 : 1, add = S.sc.map((_, q) => (inn(S, q) ? 3 : -2) * (win ? 1 : -1) * x); S.sum = { n, win, x, add }; S.sc = S.sc.map((y, q) => y + add[q]); S.ph = 'end'; } return S;
  }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], low = (a, f) => a.reduce((x, y) => (f(y) < f(x) ? y : x)), high = (a, f) => low(a, (x) => -f(x));
  /** 手早い打ち方。best[マーク] は、まだ出ていない、いちばん強い札の強さ */
  function quick(h, t, lead, k, p, X) {
    const L = plays(h, t, lead, k); if (L.length === 1) return L[0]; const tr = X.tr, me = p === X.a || p === X.j, wt = (c) => (c === JK ? 70 : (su(c) === tr ? 18 : 0) + st(c) * 0.6 + pt(c) * 7);
    if (!t.length) { const O = L.filter((c) => c !== JK), M = O.filter((c) => !X.h.some((x, q) => q !== p && x.some((d) => su(d) === su(c) && st(d) > st(c)))), T = O.filter((c) => su(c) === tr); if (M.length && rnd() < 0.8) return high(M, (c) => pt(c) * 5 + (su(c) === tr ? (me ? 4 : 0) : 2) + rnd()); if (me && T.length > 2 && rnd() < 0.5) return high(T, st); if (L.includes(JK) && k > 4 && rnd() < 0.3) return JK; return low(O, wt); }
    const w = winner(t, lead, tr), fr = (w === X.a || w === X.j) === me, wc = t.find((x) => x[0] === w)[1], ws = str(wc, lead, tr), pot = t.reduce((a, x) => a + pt(x[1]), 0), end = t.length === N - 1, beat = L.filter((c) => str(c, lead, tr) > ws), rest = L.filter((c) => c !== JK && !beat.includes(c));
    if (fr && (end || ws >= 60 || (ws === 12 && rnd() < 0.7))) return low(rest.length ? rest : L, (c) => wt(c) - pt(c) * 30);
    const B = beat.filter((c) => c !== JK); if (B.length && (pot || !end)) { const n = B.filter((c) => su(c) !== tr || lead === tr); if (end) return low(B, (c) => wt(c) - pt(c) * 16); if (n.length && (st(high(n, st)) > 10 || !pot)) return high(n, st); if (pot || rnd() < 0.3) return pot > 1 || n.length ? low(B, wt) : low(B, wt); }
    if (beat.includes(JK) && (pot > 2 || (k > 6 && pot > 0))) return JK; return low(rest.length ? rest : L, wt);
  }
  /** 関係の組が取る絵札の枚数。m が文字なら、ジョーカーを最初に出してマークを指定した手 */
  function roll(S, G, turn, m) {
    const h = G.map((x) => x.slice()), X = { tr: S.tr, a: S.a, j: S.j, h }; let t = S.t.slice(), lead = S.lead, k = S.k, p = turn, n = pics(S);
    for (;;) {
      if (m === undefined) m = quick(h[p], t, lead, k, p, X); let c = m; if (typeof m === 'string') { c = JK; lead = +m[1]; } else if (!t.length) { if (c === JK) { const q = [0, 0, 0, 0]; h[p].forEach((x) => { if (x !== JK) q[su(x)]++; }); lead = q.indexOf(Math.max(...q)); } else lead = su(c); }
      h[p].splice(h[p].indexOf(c), 1); t.push([p, c]); m = undefined; if (t.length === N) { p = winner(t, lead, S.tr); if (p === S.a || p === S.j) for (const x of t) n += pt(x[1]); t = []; if (++k === 10) return n; } else p = (p + 1) % N;
    }
  }
  const worth = (n) => n + (n >= NEED ? 5 : 0) + (n === 16 ? 3 : 0);
  function guess(S, p) { const gone = new Set(S.seen.concat(S.h[p])), rest = DECK.filter((c) => !gone.has(c)), A = S.tr * 13; const G = root.BGGuess(rest, S.h.map((h, q) => (q === p ? 0 : h.length)), (q, c) => (c === JK ? q === S.j : c === A ? q === S.a : !S.no[q][su(c)]), rnd) || S.h.map((x) => x.slice()); G[p] = S.h[p]; return G; }   // だれが切り札のAとジョーカーを持つかは、みんな知っている
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const w = (o && o.w) || (lv === 3 ? 400 : 6), end = Date.now() + 450; let L; const quit = (i) => i >= w || (!(o && o.w) && Date.now() > end);
    if (S.ph === 'lead') { if (lv === 1) return pick(['iku', 'koi']); const v = [0, 0]; for (let i = 0; !quit(i); i++) { const G = guess(S, p); v[0] += worth(roll(S, G, S.a)); v[1] += worth(roll(S, G, S.j)); } return v[0] >= v[1] ? 'iku' : 'koi'; }
    L = plays(S.h[p], S.t, S.lead, S.k); if (!S.t.length && L.includes(JK)) L = L.filter((c) => c !== JK).concat(['j0', 'j1', 'j2', 'j3']); if (L.length === 1) return L[0]; if (lv === 1 && rnd() < 0.4) return pick(L);
    if (lv === 1) { const c = quick(S.h[p], S.t, S.lead, S.k, p, { tr: S.tr, a: S.a, j: S.j, h: [[], [], [], [], []] }); return c === JK && !S.t.length ? 'j' + S.tr : c; }
    const v = L.map(() => 0), sg = inn(S, p) ? 1 : -1; let i = 0; for (; !quit(i); i++) { const G = guess(S, p); L.forEach((c, j) => { v[j] += sg * worth(roll(S, G, p, c)); }); } if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i])); return L[v.indexOf(Math.max(...v))];
  }
  root.Goninkan = { n: N, start, actors, ok, apply, auto, over, think, plays, winner, su, rk, st, pt, JK, DECK, NEED, inn, pics, rounds, trump };
})(typeof window !== 'undefined' ? window : globalThis);
