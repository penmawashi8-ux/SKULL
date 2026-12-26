// 51（4人）のルールとCPU。札 c = マーク*13 + 数（0=A…12=K）。A は11点、絵札と10は10点
// 手：'x手札-場札' 1枚交換、'all' 5枚とも交換、'nx' 流す、'no' パス、'S' ストップ
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, rk = (c) => c % 13, pt = (c) => (rk(c) === 0 ? 11 : Math.min(10, rk(c) + 1)), clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => su(a) - su(b) || (rk(b) || 13) - (rk(a) || 13), LAPS = 10;
  /** 5枚とも同じマークなら合計。ちがえば0 */
  const val = (h) => (h.every((c) => su(c) === su(h[0])) ? h.reduce((a, c) => a + pt(c), 0) : 0), rounds = (o) => (o.long ? 10 : 5);
  function deal(S, opt) { const d = root.BGShuffle(opt.seed + S.deal * 7919); return Object.assign(S, { h: [0, 1, 2, 3].map((p) => d.slice(p * 5, p * 5 + 5).sort(by)), f: d.slice(20, 25), pile: d.slice(25), out: [], turn: (opt.seed + S.deal) % N, tn: 0, ph: 'play', stop: -1, left: -1, fl: false, act: null, sum: null, mix: 0, seen: [[], [], [], []] }); }
  const start = (opt) => { const S = { deal: 0, sc: [0, 0, 0, 0], opt0: opt }; return deal(S, opt); }, actors = (S) => (S.ph === 'end' ? [] : [S.turn]), first = (S) => S.tn < N;
  function ok(S, p, m) {
    if (S.ph === 'end' || p !== S.turn || typeof m !== 'string') return false; const x = /^x(\d+)-(\d+)$/.exec(m); if (x) return S.h[p].includes(+x[1]) && S.f.includes(+x[2]);
    if (first(S)) return false; if (m === 'S') return S.stop < 0 && val(S.h[p]) > 0; if (m === 'nx') return !S.fl; return m === 'all' || m === 'no';                                      // 1周目は、1枚交換だけ
  }
  function draw(S) { if (!S.pile.length) { S.pile = root.BGShuffle(S.opt0.seed + 977 * ++S.mix + S.deal).filter((c) => S.out.includes(c)); S.out = []; } return S.pile.pop(); }
  function close(S) {                                             // ストップした人は、だれかに並ばれたら0点
    S.ph = 'end'; const v = S.h.map(val), s = S.stop, best = Math.max(...v), bad = s >= 0 && v.some((x, p) => p !== s && x >= v[s]), add = v.map((x, p) => (bad && p === s ? 0 : x)); S.sum = { v, add, stop: s, bad, best }; S.sc = S.sc.map((x, p) => x + add[p]); return S;
  }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.act = [p, m]; const x = /^x(\d+)-(\d+)$/.exec(m), took = []; const was = S.fl; S.fl = false;
    if (x) { const a = +x[1], b = +x[2]; S.h[p] = S.h[p].filter((c) => c !== a).concat(b).sort(by); S.f[S.f.indexOf(b)] = a; took.push(b); S.seen[p] = S.seen[p].filter((c) => c !== a); }
    else if (m === 'all') { const f = S.f; S.f = S.h[p]; S.h[p] = f.slice().sort(by); S.seen[p] = []; took.push(...f); }
    else if (m === 'nx') { S.out.push(...S.f); S.f = []; for (let i = 0; i < 5; i++) S.f.push(draw(S)); S.fl = true; } else if (m === 'no') S.fl = was; else if (m === 'S') { S.stop = p; S.left = N; }
    S.seen[p].push(...took); if (S.left > 0) S.left--; S.turn = (p + 1) % N; S.tn++; return S.left === 0 || S.tn >= N * LAPS ? close(S) : S;
  }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  const W0 = { cnt: 13, keep: 1, stop: 51, drop: 0, one: 12 };   // stop：この点以上でストップ。1周ごとに drop ずつ下げる
  /** 手札のよさ：いちばん集まっているマークの点＋枚数 */
  function worth(h, W) { let b = 0; for (let s = 0; s < 4; s++) { const a = h.filter((c) => su(c) === s); if (a.length) b = Math.max(b, a.reduce((x, c) => x + pt(c), 0) * W.keep + a.length * W.cnt + (a.length === 5 ? W.one : 0)); } return b; }
  function think(S, p, lv, opt, o) {
    const W = (o && o.W) || W0, h = S.h[p], v = val(h), end = S.stop >= 0; if (lv === 1 && Math.random() < 0.35) { const a = h[Math.floor(Math.random() * 5)], b = S.f[Math.floor(Math.random() * 5)]; if (!v) return 'x' + a + '-' + b; }
    const lap = (S.tn / N) | 0; if (!first(S) && !end && v && v >= (lv === 1 ? 32 : lv === 2 ? 38 : W.stop - W.drop * (lap - 1))) return 'S';
    const G = end ? (q) => val(q) * 100 + worth(q, W) : (q) => worth(q, W), L = []; for (const a of h) for (const b of S.f) L.push([G(h.filter((c) => c !== a).concat(b)), 'x' + a + '-' + b]);
    if (!first(S)) { L.push([G(S.f), 'all']); L.push([G(h) + (end ? 0 : 0.5), 'no']); if (!S.fl && !end) L.push([G(h) + (lv > 2 ? 1 : 0), 'nx']); }
    let b = null; for (const x of L) { const k = x[0] + Math.random() * 0.01; if (!b || k > b[0]) b = [k, x[1]]; } return b[1];
  }
  root.FiftyOne = { n: N, start, actors, ok, apply, auto, over, think, val, pt, su, rk, first, rounds, LAPS, W0, worth };
})(typeof window !== 'undefined' ? window : globalThis);
