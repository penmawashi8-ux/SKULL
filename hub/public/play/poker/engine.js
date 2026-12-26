// ドローポーカー（4人・5枚・取りかえ1回）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）
// お金もチップも使わない。「勝負」か「おりる」かを選んで、点だけで競う
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, st = (c) => (c % 13 + 12) % 13, clone = (S) => JSON.parse(JSON.stringify(S)), rounds = (o) => (o.long ? 16 : 8), NAME = ['役なし', 'ワンペア', 'ツーペア', 'スリーカード', 'ストレート', 'フラッシュ', 'フルハウス', 'フォーカード', 'ストレートフラッシュ', 'ロイヤルストレートフラッシュ'];
  /** 手札の強さを1つの数にする。同じ役・同じ数なら、いちばん大事な札のマーク（♠♥♦♣の順）で決める */
  function rank(h) {
    const c = new Array(13).fill(0); let fl = true; for (const x of h) { c[st(x)]++; if (su(x) !== su(h[0])) fl = false; } const g = []; for (let r = 12; r >= 0; r--) if (c[r]) g.push([c[r], r]); g.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    let run = -1; if (g.length === 5) { if (g[0][1] - g[4][1] === 4) run = g[0][1]; else if (g[0][1] === 12 && g[1][1] === 3) run = 3; }
    const k = run >= 0 && fl ? (run === 12 ? 9 : 8) : g[0][0] === 4 ? 7 : g[0][0] === 3 && g[1][0] === 2 ? 6 : fl ? 5 : run >= 0 ? 4 : g[0][0] === 3 ? 3 : g[0][0] === 2 && g[1][0] === 2 ? 2 : g[0][0] === 2 ? 1 : 0;
    let v = k; if (run >= 0) v = v * 371293 + run; else for (let i = 0; i < 5; i++) v = v * 13 + (g[i] ? g[i][1] : 0); const top = run >= 0 ? run : g[0][1]; return v * 4 + 3 - Math.min(...h.filter((x) => st(x) === top).map(su));
  }
  const UNIT = 371293 * 4, cat = (h) => Math.floor(rank(h) / UNIT), by = (a, b) => st(b) - st(a) || su(a) - su(b);
  function deal(S, opt) { const a = root.BGShuffle(opt.seed + S.deal * 7919); S.d = (opt.seed + S.deal) % N; S.h = [0, 1, 2, 3].map((p) => a.slice(p * 5, p * 5 + 5).sort(by)); S.pile = a.slice(20); S.ph = 'draw'; S.turn = (S.d + 1) % N; S.dr = [-1, -1, -1, -1]; S.go = [0, 0, 0, 0]; S.sum = null; S.act = null; return S; }
  const start = (opt) => deal({ deal: 0, sc: [0, 0, 0, 0], opt0: opt }, opt), actors = (S) => (S.ph === 'end' ? [] : [S.turn]);
  const parse = (m) => (typeof m === 'string' && /^d(\d+(,\d+)*)?$/.test(m) ? m.slice(1).split(',').filter(Boolean).map(Number) : null);
  function ok(S, p, m) { if (p !== S.turn || S.ph === 'end') return false; if (S.ph === 'call') return m === 'y' || m === 'n'; const a = parse(m); return !!a && new Set(a).size === a.length && a.every((c) => S.h[p].includes(c)); }
  function settle(S) { S.ph = 'end'; const yes = [0, 1, 2, 3].filter((p) => S.go[p] === 1), v = S.h.map(rank); let w = yes[0]; for (const p of yes) if (v[p] > v[w]) w = p; const add = S.go.map((g, p) => (p === w ? 0 : g === 1 ? -2 : -1)); add[w] = -add.reduce((a, b) => a + b, 0); S.sum = { add, w, alone: yes.length === 1 }; S.sc = S.sc.map((x, p) => x + add[p]); return S; }
  function apply(S0, p, m) {
    const S = clone(S0); if (S.ph === 'end') { S.deal++; return deal(S, S.opt0); } S.act = [p, m];
    if (S.ph === 'draw') { const a = parse(m); S.h[p] = S.h[p].filter((c) => !a.includes(c)); for (let i = 0; i < a.length; i++) S.h[p].push(S.pile.pop()); S.h[p].sort(by); S.dr[p] = a.length; S.act = [p, 'd', a.length]; if (p === S.d) S.ph = 'call'; S.turn = (p + 1) % N; return S; }
    S.go[p] = m === 'y' ? 1 : -1; if (p === S.d) return settle(S); S.turn = (p + 1) % N; if (S.turn === S.d && !S.go.includes(1)) { S.go[S.d] = 1; return settle(S); } return S;   // ほかの3人がおりたら、親の勝ち
  }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  /** 定石どおりに残す札。役はそのまま、あと1枚のフラッシュ・両側があいたストレートはねらい、何も無ければ高い札を残す */
  function keep(h) {
    const k = cat(h), c = {}; for (const x of h) (c[st(x)] = c[st(x)] || []).push(x); if (k >= 4 && k !== 7) return h; if (k === 7 || k === 3 || k === 2 || k === 1) { const g = Object.values(c).filter((a) => a.length > 1).flat(); if (k === 1) { const f = four(h); if (f && f.s) return f.a; } return g; }
    const f = four(h); if (f) return f.a; const a = h.slice().sort(by), hi = a.filter((x) => st(x) > 8); return st(a[0]) === 12 ? [a[0]] : hi.slice(0, 2);
  }
  function four(h) { for (let s = 0; s < 4; s++) { const a = h.filter((x) => su(x) === s); if (a.length === 4) return { a, s: true }; } for (const x of h) { const a = h.filter((y) => y !== x).sort(by), r = a.map(st); if (new Set(r).size === 4 && r[0] - r[3] === 3 && r[0] < 12) return { a, s: false }; } return null; }
  let Q = null;                                               // Q[何枚かえたか] = 仕上がりの強さの表（小さい順）
  function table() { if (Q) return Q; const r = root.BGRand(20261); Q = [[], [], [], [], [], []]; const a = Array.from({ length: 52 }, (_, i) => i); for (let t = 0; t < 9000; t++) { for (let i = 0; i < 10; i++) { const j = i + Math.floor(r() * (52 - i)); [a[i], a[j]] = [a[j], a[i]]; } const h = a.slice(0, 5), k = keep(h), n = 5 - k.length; Q[n].push(rank(k.concat(a.slice(5, 5 + n)))); } Q = Q.map((x) => x.sort((p, q) => p - q)); return Q; }
  /** 強さ v が、n 枚かえた相手1人に勝つ割合 */
  const beat = (v, n) => { const q = table()[Math.max(0, n)]; if (!q.length) return 0.5; let a = 0, b = q.length; while (a < b) { const m = (a + b) >> 1; if (q[m] < v) a = m + 1; else b = m; } return a / q.length; };
  const mean = (v) => [0, 1, 2, 3, 4].reduce((s, n) => s + beat(v, n) * table()[n].length, 0) / 9000;
  const TAU = [0.62, 0.62, 0.62, 0.55];                       // 言う順番ごとに、仕上がりが上から何割より強ければ「勝負」と言うか
  /** 勝負と言ったときの平均の点 */
  function call(S, p, v, n, rnd, tau) {
    const T = table(), t = tau || TAU; let s = 0; const pos = (q) => (q - S.d + 3) % 4; const all = S._cut || null;
    for (let i = 0; i < n; i++) { let win = true, pot = 0; for (let q = 0; q < N; q++) if (q !== p) { if (S.go[q] === -1) { pot++; continue; } const Tq = T[S.dr[q]].length ? T[S.dr[q]] : T[3], x = cut(t[pos(q)]); let y = Tq[Math.floor(rnd() * Tq.length)]; if (S.go[q] === 1) for (let k = 0; k < 30 && y < x; k++) y = Tq[Math.floor(rnd() * Tq.length)]; if (S.go[q] === 1 || y >= x) { pot += 2; if (y > v) win = false; } else pot++; } s += win ? pot : -2; } return s / n;
  }
  let flatQ = null; const cut = (f) => { if (!flatQ) flatQ = table().flat().sort((a, b) => a - b); return flatQ[Math.min(flatQ.length - 1, Math.floor(f * flatQ.length))]; };
  function draws(h, n, rnd) {                                  // どの札を残すか32通りをためして、仕上がりの良さの平均をくらべる
    const D = []; for (let c = 0; c < 52; c++) if (!h.includes(c)) D.push(c); const one = (k, m) => { let s = 0; const a = D.slice(), z = 5 - k.length; for (let t = 0; t < m; t++) { for (let i = 0; i < z; i++) { const j = i + Math.floor(rnd() * (a.length - i)); [a[i], a[j]] = [a[j], a[i]]; } const w = mean(rank(k.concat(a.slice(0, z)))); s += w * w; } return s / m; };
    let L = Array.from({ length: 32 }, (_, b) => h.filter((_, i) => b >> i & 1)).map((k) => [one(k, k.length === 5 ? 1 : 40), k]).sort((x, y) => y[0] - x[0]).slice(0, 5).map(([, k]) => [one(k, k.length === 5 ? 1 : n), k]).sort((x, y) => y[0] - x[0]); return L;
  }
  function think(S, p, lv, opt, o) {
    const h = S.h[p], rnd = (o && o.rnd) || Math.random, toss = (k) => 'd' + h.filter((c) => !k.includes(c)).join(','); if (S.ph === 'draw') { if (lv === 1) return toss(rnd() < 0.5 ? h.filter(() => rnd() < 0.5) : keep(h)); if (lv === 2) return toss(keep(h)); return toss(draws(h, 260, rnd)[0][1]); }
    const v = rank(h); if (lv === 1) return rnd() < 0.55 ? 'y' : 'n'; if (lv === 2) return mean(v) > 0.55 ? 'y' : 'n'; return call(S, p, v, 1200, rnd, o && o.tau) > -1 ? 'y' : 'n';
  }
  root.Poker = { n: N, start, actors, ok, apply, auto, over, think, rank, cat, keep, four, mean, beat, call, cut, draws, table, su, st, NAME, UNIT, TAU, rounds, parse };
})(typeof window !== 'undefined' ? window : globalThis);
