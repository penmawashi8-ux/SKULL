// ドボン（4人）のルールとCPU。札 c = マーク*13 + 数（0=A…12=K）
// 手：'p12' 出す、'st' 1枚引く、'no' 出さない／見のがす、'D' ドボン、'R' ドボン返し、'c2' マークを選ぶ
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, rk = (c) => c % 13, num = (c) => c % 13 + 1, clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => rk(a) - rk(b) || a - b, sum = (h) => h.reduce((a, c) => a + num(c), 0), BASE = 30;
  /** 手札で数 n が作れるか。作り方を返す（1枚はその数、2枚は + − × ÷、3枚からは全部たす） */
  function make(h, n) {
    const v = h.map(num).sort((a, b) => b - a); if (!v.length) return ''; if (v.length === 1) return v[0] === n ? String(n) : ''; if (v.length === 2) { const [a, b] = v; return a + b === n ? a + '＋' + b : a - b === n ? a + '−' + b : a * b === n ? a + '×' + b : a % b === 0 && a / b === n ? a + '÷' + b : ''; }
    return v.reduce((a, b) => a + b, 0) === n ? v.join('＋') : '';
  }
  function deal(S, opt) {
    const d = root.BGShuffle(opt.seed + S.deal * 7919), i = d.findIndex((c, k) => k >= 20 && ![0, 1, 7].includes(rk(c))), up = d[i]; d.splice(i, 1);
    return Object.assign(S, { h: [0, 1, 2, 3].map((p) => d.slice(p * 5, p * 5 + 5).sort(by)), pile: d.slice(20), disc: [up], suit: su(up), turn: (opt.seed + S.deal) % N, by: -1, ph: 'play', drew: -1, two: 0, ask: [], don: [], act: null, sum: null, tn: 0, mix: 0 });
  }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0, 0, 0] }, opt); S.opt0 = opt; return S; }, rounds = (o) => (o.long ? 10 : 5), top = (S) => S.disc[S.disc.length - 1];
  const actors = (S) => (S.ph === 'end' ? [] : S.ph === 'don' ? S.ask : [S.turn]);
  const fits = (S, c) => (S.two ? rk(c) === 1 : rk(c) === 7 || su(c) === S.suit || rk(c) === rk(top(S))), plays = (S, p) => S.h[p].filter((c) => fits(S, c));
  function ok(S, p, m) {
    if (!actors(S).includes(p) || typeof m !== 'string') return false; if (S.ph === 'don') return m === 'D' || m === 'no'; if (S.ph === 'ret') return m === 'R' || m === 'no'; if (S.ph === 'suit') return /^c[0-3]$/.test(m);
    if (m === 'st') return S.drew < 0; if (m === 'no') return S.drew >= 0; return /^p\d+$/.test(m) && S.h[p].includes(+m.slice(1)) && fits(S, +m.slice(1));
  }
  function draw(S, p, n) { for (let i = 0; i < n; i++) { if (!S.pile.length) { if (S.disc.length < 2) return i; const t = S.disc.pop(), o = root.BGShuffle(S.opt0.seed + 977 * ++S.mix + S.deal), d = new Set(S.disc); S.pile = o.filter((c) => d.has(c)); S.disc = [t]; } S.h[p].push(S.pile.pop()); } S.h[p].sort(by); return n; }
  function next(S, k) { S.turn = (S.turn + (k || 1)) % N; S.ph = 'play'; S.drew = -1; S.tn++; if (S.tn > 240) { S.ph = 'end'; S.sum = { void: true, add: [0, 0, 0, 0] }; } }
  function after(S) {                                             // 出した札について、だれもドボンしなかった
    const p = S.by, c = top(S); if (!S.h[p].length) return close(S, { kind: 'out', p, add: S.h.map(sum) }); if (rk(c) === 7) { S.ph = 'suit'; S.turn = p; return S; } S.turn = p; next(S, rk(c) === 0 ? 2 : 1); return S;
  }
  function close(S, x) { S.ph = 'end'; S.sum = x; S.sc = S.sc.map((v, p) => v + x.add[p]); return S; }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } if (S.ph !== 'don') S.act = [p, m];
    if (S.ph === 'don') {
      S.ask = S.ask.filter((q) => q !== p); if (m === 'D') S.don.push(p); if (S.ask.length) return S; if (!S.don.length) return after(S);
      if (make(S.h[S.by], num(top(S)))) { S.ph = 'ret'; S.turn = S.by; return S; } return lose(S);
    }
    if (S.ph === 'ret') { if (m === 'no') return lose(S); return close(S, { kind: 'ret', p, who: S.don, add: S.h.map((h, q) => (S.don.includes(q) ? sum(h) + BASE * 2 : 0)) }); }
    if (S.ph === 'suit') { S.suit = +m[1]; next(S); return S; }
    if (m === 'st') { if (S.two) { S.act.push(draw(S, p, S.two)); S.two = 0; next(S); return S; } const b = new Set(S.h[p]), n = draw(S, p, 1); S.act.push(n); if (!n) { next(S); return S; } S.drew = S.h[p].find((c) => !b.has(c)); if (!plays(S, p).length) next(S); return S; }
    if (m === 'no') { next(S); return S; }
    const c = +m.slice(1); S.h[p] = S.h[p].filter((x) => x !== c); S.disc.push(c); S.suit = su(c); S.by = p; S.drew = -1; if (rk(c) === 1) S.two += 2; S.don = []; S.ask = [1, 2, 3].map((i) => (p + i) % N).filter((q) => make(S.h[q], num(c))); if (S.ask.length) { S.ph = 'don'; return S; } return after(S);
  }
  const lose = (S) => close(S, { kind: 'don', p: S.by, who: S.don, add: S.h.map((h, q) => (q === S.by ? sum(h) + BASE * S.don.length : 0)) });
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x < v).length) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  /** 見えていない札から相手の手札を n 回作り、数 r を出したときにドボンされる割合（1〜13） */
  function danger(S, p, n) { const gone = new Set(S.h[p].concat(S.disc)), un = [], D = new Array(14).fill(0); for (let c = 0; c < 52; c++) if (!gone.has(c)) un.push(c); for (let i = 0; i < n; i++) { const hit = new Uint8Array(14); let k = un.length; for (let q = 0; q < N; q++) if (q !== p) { const h = []; for (let j = 0; j < S.h[q].length && k; j++) { const x = Math.floor(Math.random() * k--); h.push(un[x]); [un[x], un[k]] = [un[k], un[x]]; } if (h.length < 7) for (let r = 1; r < 14; r++) if (make(h, r)) hit[r]++; } for (let r = 1; r < 14; r++) D[r] += hit[r]; } return D.map((x) => x / n); }
  /** 手札で作れる数がいくつあるか（待ちの広さ） */
  const waits = (h) => { let n = 0; for (let r = 1; r < 14; r++) if (make(h, r)) n++; return n; };
  const W0 = { don: 1, wait: 2.2, low: 0.35, draw: -5 };
  function think(S, p, lv, opt, o) {
    if (S.ph === 'don') return lv === 1 && Math.random() < 0.3 ? 'no' : 'D'; if (S.ph === 'ret') return 'R'; const h = S.h[p];
    if (S.ph === 'suit') { const n = [0, 0, 0, 0]; h.forEach((c) => n[su(c)]++); return 'c' + n.indexOf(Math.max(...n)); }
    const L = plays(S, p); if (!L.length) return S.drew >= 0 ? 'no' : 'st'; if (lv === 1) return 'p' + L[Math.floor(Math.random() * L.length)];
    const W = (o && o.W) || W0, D = danger(S, p, lv > 2 ? (o && o.n) || 220 : 12); let b = null;
    for (const c of L) { const r = h.filter((x) => x !== c), t = sum(r); let v = -t * W.low + (r.length ? (r.length < 4 ? waits(r) * W.wait : 0) : 40); const back = lv > 2 && r.length && make(r, num(c)); v -= D[num(c)] * (BASE + t) * (lv > 2 ? W.don : 0.5) * (back ? -1 : 1); if (lv < 3) v += Math.random() * 4; if (rk(c) === 7 && r.length > 1) v -= 3; if (!b || v > b[0]) b = [v, c]; }
    if (lv > 2) { const stay = -sum(h) * W.low + (h.length < 4 ? waits(h) * W.wait : 0) + (S.two ? -8 * S.two : S.drew >= 0 ? 0 : W.draw); if (stay > b[0]) return S.drew >= 0 ? 'no' : 'st'; } return 'p' + b[1];
  }
  root.Dobon = { n: N, start, actors, ok, apply, auto, over, think, make, plays, fits, num, rk, su, sum, top, rounds, danger, waits, BASE, W0 };
})(typeof window !== 'undefined' ? window : globalThis);
