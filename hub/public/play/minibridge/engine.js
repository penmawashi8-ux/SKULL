// ミニブリッジ（4人・2人組）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）
// 手：'c40' 契約（1文字目 0〜3 切り札のマーク・4 切り札なし、2文字目 0 ふつう 1 ゲーム 2 スモールスラム 3 グランドスラム）、数字は札
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, rk = (c) => c % 13, st = (c) => (c % 13 + 12) % 13, hp = (c) => Math.max(0, st(c) - 8), clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => [0, 1, 3, 2][su(a)] - [0, 1, 3, 2][su(b)] || st(b) - st(a), pts = (h) => h.reduce((a, c) => a + hp(c), 0);
  const need = (d, g) => (g === 0 ? 7 : g === 2 ? 12 : g === 3 ? 13 : d === 4 ? 9 : d < 2 ? 10 : 11), rounds = (o) => (o.long ? 8 : 4);
  /** 取った回数 n のときの点。正なら宣言した組、負なら相手の組に入る */
  function points(d, g, n) { const q = need(d, g); if (n < q) return -50 * (q - n); const t = (n - 6) * (d === 2 || d === 3 ? 20 : 30) + (d === 4 ? 10 : 0); return t + (g === 0 ? 50 : 300) + (g === 2 ? 500 : g === 3 ? 1000 : 0); }
  const winner = (t, tr) => { let w = t[0]; for (const x of t) if (su(x[1]) === su(w[1]) ? st(x[1]) > st(w[1]) : su(x[1]) === tr) w = x; return w[0]; }, plays = (h, t) => { if (!t.length) return h; const f = h.filter((c) => su(c) === su(t[0][1])); return f.length ? f : h; };
  function deal(S, opt) {
    let h, v; for (let z = 0; ; z++) { const d = root.BGShuffle(opt.seed + S.deal * 7919 + z * 104729); h = [0, 1, 2, 3].map((p) => d.slice(p * 13, p * 13 + 13).sort(by)); v = h.map(pts); if (v[0] + v[2] !== 20) break; }      // 20点ずつなら配り直す
    const a = v[0] + v[2] > 20 ? 0 : 1, f = (opt.seed + S.deal) % N, first = (f - a + 4) % 2 ? (f + 1) % N : f; let d = v[a] === v[a + 2] ? first : v[a] > v[a + 2] ? a : a + 2; if (opt.mine) d = a;      // 同じ点なら、先に言った人
    return Object.assign(S, { h, hcp: v, decl: d, dum: (d + 2) % N, turn: d, ph: 'con', con: null, tr: 4, t: [], last: null, seen: [], won: [0, 0], k: 0, no: h.map(() => [0, 0, 0, 0]), sum: null });
  }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0] }, opt); S.opt0 = opt; return S; };
  /** いま札を選ぶ人。ダミー（宣言した人の味方）の番は、宣言した人が選ぶ */
  const ctrl = (S) => (S.ph === 'play' && S.turn === S.dum ? S.decl : S.turn), actors = (S) => (S.ph === 'end' ? [] : [ctrl(S)]);
  function ok(S, p, m) { if (S.ph === 'end' || p !== ctrl(S)) return false; if (S.ph === 'con') return typeof m === 'string' && /^c[0-4][0-3]$/.test(m); return Number.isInteger(m) && plays(S.h[S.turn], S.t).includes(m); }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.last = null; if (S.ph === 'con') { S.con = [+m[1], +m[2]]; S.tr = +m[1]; S.ph = 'play'; S.turn = (S.decl + 1) % N; return S; }
    const q = S.turn; S.h[q] = S.h[q].filter((c) => c !== m); if (S.t.length && su(m) !== su(S.t[0][1])) S.no[q][su(S.t[0][1])] = 1; S.t.push([q, m]); S.seen.push(m); if (S.t.length < N) { S.turn = (q + 1) % N; return S; }
    const w = winner(S.t, S.tr); S.won[w % 2]++; S.last = { t: S.t, w }; S.t = []; S.turn = w; S.k++; if (S.k === 13) { const a = S.decl % 2, n = S.won[a], v = points(S.con[0], S.con[1], n); S.sum = { a, n, v, need: need(...S.con) }; S.sc[v > 0 ? a : 1 - a] += Math.abs(v); S.ph = 'end'; } return S;
  }
  function over(S) { if (S.ph !== 'end' || S.deal + 1 < rounds(S.opt0)) return null; const e = S.sc[0] === S.sc[1], w = S.sc[0] > S.sc[1] ? 0 : 1; return { score: [0, 1, 2, 3].map((p) => S.sc[p % 2]), rank: [0, 1, 2, 3].map((p) => (e || p % 2 === w ? 0 : 1)), team: e ? -1 : w }; }
  const auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], low = (a) => a.reduce((x, y) => (st(y) < st(x) ? y : x)), hi = (a) => a.reduce((x, y) => (st(y) > st(x) ? y : x));
  /** 全員の手札が見えている想像の中での、手早い打ち方 */
  function quick(h, t, tr, p) {
    const L = plays(h[p], t); if (L.length === 1) return L[0]; const mate = (p + 2) % N, top = (c) => { for (let q = 0; q < N; q++) if (q !== p) for (const x of h[q]) if (su(x) === su(c) && st(x) > st(c)) return false; return true; };
    if (!t.length) {
      const n = [0, 0, 0, 0], m = [0, 0, 0, 0], e = [0, 0, 0, 0]; for (const c of h[p]) n[su(c)]++; for (const c of h[mate]) m[su(c)]++; for (const q of [(p + 1) % N, (p + 3) % N]) for (const c of h[q]) e[su(c)]++;
      if (tr < 4 && n[tr] && e[tr] && n[tr] + m[tr] > e[tr]) { const T = L.filter((c) => su(c) === tr), z = T.filter(top); if (z.length) return hi(z); if (rnd() < 0.7) return low(T); }
      const M = L.filter((c) => top(c) && !(tr < 4 && su(c) !== tr && e[tr] && [(p + 1) % N, (p + 3) % N].some((q) => h[q].some((x) => su(x) === tr) && !h[q].some((x) => su(x) === su(c))))); if (M.length) return M.reduce((a, b) => (n[su(b)] - m[su(b)] * 0.1 > n[su(a)] - m[su(a)] * 0.1 ? b : a));
      let b = null; for (let s = 0; s < 4; s++) if (n[s]) { let v = n[s] + m[s] - e[s] * 0.5 + rnd() * 2; if (s === tr) v -= 2; if (h[mate].some((c) => su(c) === s && st(c) > 9)) v += 2; if (!b || v > b[0]) b = [v, s]; } return low(L.filter((c) => su(c) === b[1]));
    }
    const w = winner(t, tr), wc = t.find((x) => x[0] === w)[1], ws = su(wc), beat = L.filter((c) => (su(c) === ws ? st(c) > st(wc) : su(c) === tr)), n = t.length, disc = () => { const R = L.filter((c) => su(c) !== tr); if (!R.length || su(L[0]) === su(t[0][1])) return low(L); const k = [0, 0, 0, 0]; for (const c of h[p]) k[su(c)]++; return R.reduce((a, b) => (st(b) - (top(b) ? -20 : 0) - k[su(b)] * 0.6 < st(a) - (top(a) ? -20 : 0) - k[su(a)] * 0.6 ? b : a)); };
    if (!beat.length) return disc(); if (n === 3) return w === mate ? disc() : low(beat); const nx = (p + 1) % N, can = (c) => { const f = h[nx].filter((x) => su(x) === su(t[0][1])); return f.length ? su(c) === su(t[0][1]) && f.some((x) => st(x) > st(c)) : tr < 4 && h[nx].some((x) => su(x) === tr && (su(c) !== tr || st(x) > st(c))); };
    if (w === mate && !can(wc)) return disc(); const S = beat.filter((c) => !can(c)); if (n === 2) return S.length ? low(S) : disc(); return S.length && (rnd() < 0.55 || top(low(S))) ? low(S) : disc();
  }
  /** 宣言した組の取る回数 */
  function roll(S, G, tr, turn, m) { const h = G.map((x) => x.slice()), a = S.decl % 2; let t = S.t.slice(), p = turn, k = S.k, n = S.won[a]; for (;;) { if (m === undefined) m = quick(h, t, tr, p); h[p].splice(h[p].indexOf(m), 1); t.push([p, m]); m = undefined; if (t.length === N) { p = winner(t, tr); if (p % 2 === a) n++; t = []; if (++k === 13) return n; } else p = (p + 1) % N; } }
  /** 見えない札を配ってみる。持ち点は最初に全員が言い、出た札も見えているので、残りの点に合う分け方を選ぶ */
  function guess(S, p) {
    const see = p === S.dum ? [p, S.decl] : [p, S.dum]; const gone = new Set(S.seen); for (const q of see) for (const c of S.h[q]) gone.add(c); const rest = []; for (let c = 0; c < 52; c++) if (!gone.has(c)) rest.push(c);
    const want = S.h.map((h) => pts(h)); let b = null;
    for (let i = 0; i < 14; i++) { const G = root.BGGuess(rest, S.h.map((h, q) => (see.includes(q) ? 0 : h.length)), (q, c) => !S.no[q][su(c)], rnd); if (!G) break; let e = 0; for (let q = 0; q < N; q++) if (!see.includes(q)) e += Math.abs(pts(G[q]) - want[q]); if (!b || e < b[0]) b = [e, G]; if (!e) break; }
    const G = b ? b[1] : S.h.map((x) => x.slice()); for (const q of see) G[q] = S.h[q]; return G;
  }
  const NAMES = [0, 1, 4, 3, 2];
  /** 契約ごとの、取れそうな回数の分かれかた */
  function outlook(S, n) { const o = {}; const p = S.decl, f = [0, 1, 2, 3].map((s) => S.h[p].concat(S.h[S.dum]).filter((c) => su(c) === s).length), D = NAMES.filter((d) => d === 4 || f[d] >= 7); for (const d of D) o[d] = []; for (let i = 0; i < n; i++) { const G = guess(S, p); for (const d of D) o[d].push(roll(S, G, d, (p + 1) % N)); } return o; }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd;
    if (S.ph === 'con') { if (lv === 1) { const f = [0, 1, 2, 3].map((s) => S.h[p].concat(S.h[S.dum]).filter((c) => su(c) === s).length), m = f.indexOf(Math.max(...f)); return 'c' + (f[m] > 7 ? m : 4) + (S.hcp[p] + S.hcp[S.dum] > 26 ? 1 : 0); } const O = outlook(S, (o && o.n) || (lv === 2 ? 12 : 60)); let b = null; for (const d in O) for (let g = 0; g < 4; g++) { const v = O[d].reduce((a, n) => a + points(+d, g, n), 0) / O[d].length; if (!b || v > b[0]) b = [v, 'c' + d + g]; } return b[1]; }
    const q = S.turn, L = plays(S.h[q], S.t); if (L.length === 1) return L[0]; if (lv === 1 && rnd() < 0.3) return pick(L); const w = (o && o.w) || [0, 1, 6, 70][lv], end = Date.now() + 450, v = L.map(() => 0), sg = p % 2 === S.decl % 2 ? 1 : -1; let i = 0;
    for (; i < w && ((o && o.w) || Date.now() < end); i++) { const G = guess(S, p); L.forEach((c, j) => { const n = roll(S, G, S.tr, q, c); v[j] += sg * (points(S.con[0], S.con[1], n) + n * 12); }); } if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i]));
    const top = Math.max(...v); return L.filter((c, j) => v[j] > top - 1e-9).reduce((a, b) => (st(b) < st(a) ? b : a));
  }
  root.MiniBridge = { n: N, start, actors, ok, apply, auto, over, think, plays, winner, points, need, su, rk, st, hp, pts, rounds, ctrl, outlook, guess, roll, quick, by };
})(typeof window !== 'undefined' ? window : globalThis);
