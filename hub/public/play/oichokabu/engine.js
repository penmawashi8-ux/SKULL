// おいちょかぶ（株札・花札の1〜10で遊ぶ）のルールとCPU。4人で、親は1回ごとに回る。点だけで競う
// 札 c = 0〜39（花札の1月〜10月、4枚ずつ）。数は月と同じ
(function (root) {
  'use strict';
  const N = 4, num = (c) => (c >> 2) + 1, sum = (h) => h.reduce((a, c) => a + num(c), 0) % 10, clone = (S) => JSON.parse(JSON.stringify(S)), rounds = (o) => (o.long ? 24 : 12);
  const two = (h, n) => h.length === 2 && ((num(h[0]) === n && num(h[1]) === 1) || (num(h[1]) === n && num(h[0]) === 1)), kuppin = (h) => two(h, 9), shippin = (h) => two(h, 4), storm = (h) => h.length === 3 && num(h[0]) === num(h[1]) && num(h[1]) === num(h[2]);
  const shuffle = (seed) => { const r = root.BGRand(seed), a = Array.from({ length: 40 }, (_, i) => i); for (let i = 39; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function deal(S, opt) {
    const a = shuffle(opt.seed + S.deal * 7919); S.d = (opt.seed + S.deal) % N; S.h = [0, 1, 2, 3].map((p) => a.slice(p * 2, p * 2 + 2)); S.pile = a.slice(8); S.done = [0, 0, 0, 0]; S.sum = null; S.act = null; S.ph = 'play'; S.turn = (S.d + 1) % N;
    if (kuppin(S.h[S.d])) return settle(S); for (let p = 0; p < N; p++) if (p !== S.d && shippin(S.h[p])) S.done[p] = 2; return next(S);
  }
  function next(S) { for (let i = 1; i <= N; i++) { const p = (S.d + i) % N; if (!S.done[p]) { if (p === S.d && S.done.every((x, q) => q === p || x === 2)) break; S.turn = p; return S; } } return settle(S); }
  const start = (opt) => { const S = { deal: 0, sc: [0, 0, 0, 0], opt0: opt }; return deal(S, opt); };
  /** 引くか止めるかが決まりで決まっているとき。3以下は必ず引き、7以上は引けない */
  const forced = (h) => { const v = sum(h); return v <= 3 ? 'h' : v >= 7 ? 's' : null; };
  const actors = (S) => (S.ph !== 'play' || forced(S.h[S.turn]) ? [] : [S.turn]), ok = (S, p, m) => S.ph === 'play' && p === S.turn && !forced(S.h[p]) && (m === 'h' || m === 's');
  /** 手札 a と b の勝ち負け。勝てば正、引き分けは0 */
  const cmp = (a, b) => { const x = storm(a) ? 100 + num(a[0]) : sum(a), y = storm(b) ? 100 + num(b[0]) : sum(b); return Math.sign(x - y); }, times = (h) => (storm(h) ? (num(h[0]) === 3 ? 5 : 3) : 1);
  /** 子 h が親 d から受け取る点（負なら払う） */
  const pay = (h, d) => { if (kuppin(d)) return -2; if (shippin(h)) return 2; const c = cmp(h, d); return c > 0 ? times(h) : c < 0 ? -times(d) : 0; };
  function settle(S) { S.ph = 'end'; const add = [0, 0, 0, 0]; for (let p = 0; p < N; p++) if (p !== S.d) { const v = pay(S.h[p], S.h[S.d]); add[p] = v; add[S.d] -= v; } S.sum = { add }; S.sc = S.sc.map((v, p) => v + add[p]); return S; }
  function apply(S0, p, m) { const S = clone(S0); if (S.ph === 'end') { S.deal++; return deal(S, S.opt0); } const t = S.turn; if (m === 'h') S.h[t].push(S.pile.pop()); S.done[t] = 1; S.act = [t, m]; return next(S); }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null);
  const auto = (S) => (S.ph === 'end' ? (over(S) ? null : { m: 'next', ms: 60 }) : forced(S.h[S.turn]) ? { m: forced(S.h[S.turn]), ms: 900 } : null);

  /* ── CPU。見えていない札を配ってみて、引いたときと止めたときの平均の点をくらべる ── */
  const DEALER = 5, CHILD = 5;                                // 相手は「この数以下なら引く」とみる
  function deck(S, p) { const g = new Set(S.h[p]); for (let q = 0; q < N; q++) if (S.h[q][2] !== undefined) g.add(S.h[q][2]); for (let q = 0; q < N; q++) if (S.done[q] === 2) for (const c of S.h[q]) g.add(c); const a = []; for (let c = 0; c < 40; c++) if (!g.has(c)) a.push(c); return a; }
  function value(S, p, m, n, rnd) {
    const A = deck(S, p), h = S.h[p]; let v = 0, k = 0;
    for (let i = 0, t = 0; i < n && t < n * 12; t++) {
      const used = new Set(), take = () => { for (;;) { const c = A[Math.floor(rnd() * A.length)]; if (!used.has(c)) { used.add(c); return c; } } };
      if (p !== S.d) { const d = [take(), take()]; if (kuppin(d)) continue; const me = m === 'h' ? h.concat([take()]) : h; if (sum(d) <= DEALER) d.push(take()); v += pay(me, d); } else {
        const H = [], bad = [0, 1, 2, 3].some((q) => { if (q === p || S.done[q] === 2) return false; const x = [take(), take()], s = sum(x); if (shippin(x)) return true; if (S.h[q].length === 3 ? s > CHILD : s <= CHILD) return true; H[q] = S.h[q].length === 3 ? x.concat([S.h[q][2]]) : x; return false; }); if (bad) continue;
        const me = m === 'h' ? h.concat([take()]) : h; for (let q = 0; q < N; q++) if (H[q]) v -= pay(H[q], me);
      } i++; k++;
    } return k ? v / k : 0;
  }
  function think(S, p, lv, opt, o) { const v = sum(S.h[p]), rnd = (o && o.rnd) || Math.random; if (lv === 1 || (lv === 2 && rnd() < 0.5)) return rnd() < 0.5 ? 'h' : 's'; if (lv === 2) return v <= 5 ? 'h' : 's'; const n = (o && o.w) || 1500; return value(S, p, 'h', n, rnd) >= value(S, p, 's', n, rnd) ? 'h' : 's'; }
  root.OichoKabu = { n: N, start, actors, ok, apply, auto, over, think, num, sum, kuppin, shippin, storm, forced, pay, cmp, times, rounds, value };
})(typeof window !== 'undefined' ? window : globalThis);
