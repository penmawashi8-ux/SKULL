// ドゥラーク（4人・36枚・投げ足しあり）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A、5=6…12=K）
// 手：札の番号、'p' 出さない、'g' 引き取る
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, rk = (c) => c % 13, st = (c) => (c % 13 + 12) % 13, clone = (S) => JSON.parse(JSON.stringify(S)), DECK = Array.from({ length: 52 }, (_, c) => c).filter((c) => rk(c) === 0 || rk(c) > 4), rounds = (o) => (o.three ? 3 : 1), STALL = 12, PT = [3, 2, 1, 0];
  const by = (tr) => (a, b) => { const o = [0, 1, 3, 2], k = (c) => (su(c) === tr ? 9 : o[su(c)]) * 20 + st(c); return k(a) - k(b); }, beats = (d, a, tr) => (su(d) === su(a) ? st(d) > st(a) : su(d) === tr), live = (S, p) => S.out[p] < 0;
  const nextLive = (S, p) => { for (let k = 1; k <= N; k++) { const q = (p + k) % N; if (live(S, q)) return q; } return -1; };
  function deal(S, opt) {
    const d = root.BGShuffle(opt.seed + S.deal * 7919).filter((c) => DECK.includes(c)); S.pile = d.slice(24); S.up = S.pile[0]; S.tr = su(S.up); S.h = [0, 1, 2, 3].map((p) => d.slice(p * 6, p * 6 + 6).sort(by(S.tr)));
    let a = (opt.seed + S.deal) % N, b = 99; S.h.forEach((h, p) => h.forEach((c) => { if (su(c) === S.tr && st(c) < b) { b = st(c); a = p; } }));      // いちばん小さい切り札を持つ人から
    Object.assign(S, { a, tb: [], disc: 0, gone: [], kn: [[], [], [], []], out: [-1, -1, -1, -1], bout: 0, st: 0, last: null, sum: null, q: [], n: 0 }); return open(S, a);
  }
  /** 攻める人を決めて、新しい攻めを始める */
  function open(S, a) { S.a = a; S.d = nextLive(S, a); S.tb = []; S.lim = Math.min(6, S.h[S.d].length); S.ph = 'atk'; S.turn = a; return S; }
  const start = (opt) => deal({ deal: 0, sc: [0, 0, 0, 0], opt0: opt }, opt), actors = (S) => (S.ph === 'end' ? [] : [S.turn]), ranks = (S) => new Set(S.tb.flat().filter((c) => c >= 0).map(rk)), addable = (S, p) => { const R = ranks(S); return S.h[p].filter((c) => R.has(rk(c))); };
  function legal(S, p) { if (S.ph === 'atk') return S.h[p].slice(); if (S.ph === 'def') { const a = S.tb[S.tb.length - 1][0]; return S.h[p].filter((c) => beats(c, a, S.tr)).concat('g'); } return addable(S, p).concat('p'); }
  const ok = (S, p, m) => actors(S).includes(p) && legal(S, p).includes(m);
  const lose = (S, p, c) => { S.h[p].splice(S.h[p].indexOf(c), 1); const i = S.kn[p].indexOf(c); if (i >= 0) S.kn[p].splice(i, 1); };
  /** 投げ足せる人へ順に回す。だれもいなければ、この攻めは終わり */
  function ask(S) { while (S.q.length && !addable(S, S.q[0]).length) S.q.shift(); if (S.q.length && S.tb.length < S.lim) { S.turn = S.q[0]; return S; } return close(S); }
  const round = (S) => { const o = []; for (let k = 0; k < N; k++) { const q = (S.a + k) % N; if (q !== S.d && live(S, q)) o.push(q); } return o; };
  function close(S) {
    const took = S.ph === 'more', all = S.tb.flat().filter((c) => c >= 0), d = S.d, o = round(S); S.bout++; S.last = { tb: S.tb, d, took, n: all.length }; if (took) { S.h[d].push(...all); S.kn[d].push(...all); } else { S.disc += all.length; S.gone.push(...all); }
    for (const p of o.concat(d)) { while (S.h[p].length < 6 && S.pile.length) { const c = S.pile.pop(); if (!S.pile.length) S.kn[p].push(c); S.h[p].push(c); } S.h[p].sort(by(S.tr)); }                                   // 攻めた人から順に、守った人は最後に6枚まで引く
    if (!S.pile.length) for (let p = 0; p < N; p++) if (live(S, p) && !S.h[p].length) S.out[p] = S.bout; const L = [0, 1, 2, 3].filter((p) => live(S, p));
    // 山が無くなったあと、だれも守りきれずに札が回り続けることがある。12回続いたら終わりにして、札の多い人から負け（同じ枚数なら、あとで引き取った人）
    S.st = took && !S.pile.length && L.every((p) => S.out[p] < 0) && S.live === L.length ? S.st + 1 : 0; S.live = L.length; const stall = L.length > 1 && S.st >= STALL;
    if (L.length < 2 || stall) { const v = S.out.map((x, p) => (x < 0 ? 1e6 + S.h[p].length * 4 + ((p - d + 3) % 4) : x)), r = v.map((x) => v.filter((y) => y < x).length), add = r.map((k) => PT[k]); S.sum = { r, add, fool: stall ? r.indexOf(3) : L.length ? L[0] : -1, stall }; S.sc = S.sc.map((x, p) => x + add[p]); S.ph = 'end'; S.tb = []; return S; }
    return open(S, took || !live(S, d) ? nextLive(S, d) : d);
  }
  function step(S, p, m) {
    S.last = null; S.n++; if (S.ph === 'atk') { lose(S, p, m); S.tb.push([m, -1]); S.ph = 'def'; S.turn = S.d; return S; }
    if (S.ph === 'def') { if (m === 'g') { S.ph = 'more'; S.q = round(S); return ask(S); } lose(S, p, m); S.tb[S.tb.length - 1][1] = m; if (S.tb.length >= S.lim || !S.h[S.d].length) return close(S); S.ph = 'add'; S.q = round(S); return ask(S); }
    if (m === 'p') { S.q.shift(); return ask(S); } lose(S, p, m); S.tb.push([m, -1]); if (S.ph === 'add') { S.ph = 'def'; S.turn = S.d; return S; } return ask(S);
  }
  const apply = (S0, p, m) => { const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } return step(S, p, m); };
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: rounds(S.opt0) === 1 ? S.sum.r : S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], cost = (S, c) => st(c) + (su(c) === S.tr ? 13 : 0);
  /** 手早い打ち方：弱い札から攻め、いちばん安い札で守り、切り札は山があるうちは惜しむ */
  function quick(S, p) {
    const L = legal(S, p), cards = L.filter((m) => typeof m === 'number').sort((a, b) => cost(S, a) - cost(S, b)), late = S.pile.length < 3;
    if (S.ph === 'atk') { const v = cards.map((c) => cost(S, c) - (S.h[p].filter((x) => rk(x) === rk(c)).length - 1) * 2.5); return cards[v.indexOf(Math.min(...v))]; }
    if (S.ph === 'def') { if (!cards.length) return 'g'; const c = cards[0], k = cost(S, c); return !late && su(c) === S.tr && su(S.tb[S.tb.length - 1][0]) !== S.tr && (k > 21 || (S.tb.length < 2 && k > 18 && S.h[p].length < 7)) ? 'g' : c; }
    if (!cards.length) return 'p'; const c = cards[0], k = cost(S, c); return late ? (S.ph === 'more' && k > 18 && S.h[p].length > 2 ? 'p' : c) : k < (S.ph === 'more' ? 8 : 10) ? c : 'p';
  }
  const copy = (S) => ({ ...S, h: S.h.map((x) => x.slice()), pile: S.pile.slice(), gone: S.gone.slice(), kn: S.kn.map((x) => x.slice()), out: S.out.slice(), q: S.q.slice(), tb: S.tb.map((x) => x.slice()), sc: S.sc.slice() });
  function guess(S, p) {                                      // 見えていない札を、だれが引き取ったかの記録に合わせて配ってみる
    const T = copy(S), known = new Set(S.gone.concat(S.h[p], S.tb.flat())); if (S.pile.length) known.add(S.up); for (let q = 0; q < N; q++) if (q !== p) S.kn[q].forEach((c) => known.add(c)); const rest = DECK.filter((c) => !known.has(c)); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    for (let q = 0; q < N; q++) if (q !== p) { T.h[q] = S.kn[q].slice(); while (T.h[q].length < S.h[q].length) T.h[q].push(rest.pop()); } T.pile = S.pile.length ? [S.up, ...rest] : []; return T;
  }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const L = legal(S, p); if (L.length === 1) return L[0]; if (lv === 1) return rnd() < 0.45 ? pick(L) : quick(S, p); if (lv === 2) return quick(S, p);
    const v = L.map(() => 0), end = Date.now() + ((o && o.ms) || 420); for (let i = 0; i < ((o && o.w) || 400) && (i < 4 || Date.now() < end); i++) { const G = guess(S, p); for (let j = 0; j < L.length; j++) { const T = copy(G); step(T, p, L[j]); let g = 0; while (T.ph !== 'end' && ++g < 400) step(T, T.turn, quick(T, T.turn)); if (T.sum) v[j] += T.sum.add[p] + (T.sum.fool === p ? -2 : 0); } } return L[v.indexOf(Math.max(...v))];
  }
  root.Durak = { n: N, start, actors, ok, apply, auto, over, think, legal, beats, addable, STALL, su, rk, st, rounds, quick, guess, step, DECK, by, live };
})(typeof window !== 'undefined' ? window : globalThis);
