// ドミノ（4人・2人組・山なし）のルールとCPU。牌 0〜27、T[c] = [小さい目, 大きい目]
// 手：'5L' 'R' のように、牌の番号と、つなぐはし（L 左、R 右）。'no' はパス（つなげないときだけ、自動で進む）
(function (root) {
  'use strict';
  const N = 4, T = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) T.push([a, b]);
  const D6 = 27, pip = (c) => T[c][0] + T[c][1], sum = (h) => h.reduce((a, c) => a + pip(c), 0), dbl = (c) => T[c][0] === T[c][1], has = (c, x) => T[c][0] === x || T[c][1] === x, clone = (S) => JSON.parse(JSON.stringify(S)), goal = (o) => (o.long ? 200 : 100), by = (a, b) => a - b;
  function deal(S, opt) {
    const r = root.BGRand(opt.seed + S.deal * 7919 + 5), d = Array.from({ length: 28 }, (_, i) => i); for (let i = 27; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    const h = [0, 1, 2, 3].map((p) => d.slice(p * 7, p * 7 + 7).sort(by)); return Object.assign(S, { h, line: [], left: 0, ends: null, turn: S.win < 0 ? h.findIndex((x) => x.includes(D6)) : S.win, by0: 0, ph: 'play', no: h.map(() => []), pass: 0, act: null, sum: null, tn: 0 });
  }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0], win: -1 }, opt); S.by0 = S.turn; S.opt0 = opt; return S; };
  function plays(S, p) {
    const h = S.h[p]; if (!S.line.length) return S.win < 0 ? [D6 + 'R'] : h.map((c) => c + 'R'); const o = [], [l, r] = S.ends;
    for (const c of h) { if (has(c, l)) o.push(c + 'L'); if (has(c, r) && l !== r) o.push(c + 'R'); else if (has(c, r) && l === r) o.push(c + 'R'); } return o;
  }
  const actors = (S) => (S.ph === 'end' || !plays(S, S.turn).length ? [] : [S.turn]), ok = (S, p, m) => S.ph === 'play' && p === S.turn && typeof m === 'string' && plays(S, p).includes(m);
  function link(line, ends, m) {                                   // つないだあとの、列とはしの数
    const c = parseInt(m, 10), [a, b] = T[c]; if (!line.length) return [[[a, b, c]], [a, b]]; const [l, r] = ends; if (m.slice(-1) === 'L') return a === l ? [[[b, a, c]].concat(line), [b, r]] : [[[a, b, c]].concat(line), [a, r]]; return a === r ? [line.concat([[a, b, c]]), [l, b]] : [line.concat([[b, a, c]]), [l, a]];
  }
  function apply(S0, p, m) {
    const S = clone(S0); if (m === 'next') { S.deal++; deal(S, S.opt0); S.by0 = S.turn; return S; } const q = S.turn; S.act = [q, m]; S.tn++;
    if (m === 'no') { S.pass++; for (const e of S.ends) if (!S.no[q].includes(e)) S.no[q].push(e); if (S.pass === N) return close(S, -1); S.turn = (q + 1) % N; return S; }
    const c = parseInt(m, 10), L = S.line.length && m.slice(-1) === 'L'; [S.line, S.ends] = link(S.line, S.ends, m); if (L) S.left++; S.h[q] = S.h[q].filter((x) => x !== c); S.pass = 0; if (!S.h[q].length) return close(S, q); S.turn = (q + 1) % N; return S;
  }
  function close(S, q) {                                             // q が上がった。-1 なら、だれもつなげない
    S.ph = 'end'; const v = S.h.map(sum), t = [v[0] + v[2], v[1] + v[3]]; let a, w = q; if (q >= 0) a = q % 2; else { a = t[0] === t[1] ? S.by0 % 2 : t[0] < t[1] ? 0 : 1; w = v[a] <= v[a + 2] ? a : a + 2; }
    S.sum = { q, a, w, v, t, add: t[1 - a] }; S.sc[a] += t[1 - a]; S.win = w; return S;
  }
  const over = (S) => { if (S.ph !== 'end' || Math.max(...S.sc) < goal(S.opt0)) return null; const w = S.sc[0] > S.sc[1] ? 0 : 1; return { score: [0, 1, 2, 3].map((p) => S.sc[p % 2]), rank: [0, 1, 2, 3].map((p) => (p % 2 === w ? 0 : 1)), team: w }; };
  const auto = (S) => (over(S) ? null : S.ph === 'end' ? { m: 'next', ms: 60 } : plays(S, S.turn).length ? null : { m: 'no', ms: 900 });

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)];
  function quick(S, p) { const L = plays(S, p); let b = null; for (const m of L) { const c = parseInt(m, 10), h = S.h[p]; let v = pip(c) + (dbl(c) ? 5 : 0) + rnd() * 5; const e = S.line.length ? link(S.line, S.ends, m)[1] : T[c]; for (const x of h) if (x !== c) v += (has(x, e[0]) ? 2 : 0) + (has(x, e[1]) ? 2 : 0); if (!b || v > b[0]) b = [v, m]; } return b[1]; }
  /** 想像した手札 G で最後まで打ち、組 a から見た点 */
  function roll(S, G, m, a) {
    const X = { h: G.map((x) => x.slice()), line: S.line.slice(), ends: S.ends, win: S.win, by0: S.by0 }; let p = S.turn, k = 0; for (;;) {
      if (m === undefined) { const L = plays(X, p); if (L.length) m = quick(X, p); } if (m === undefined) { if (++k === N) break; } else { k = 0; const c = parseInt(m, 10); [X.line, X.ends] = link(X.line, X.ends, m); X.h[p].splice(X.h[p].indexOf(c), 1); m = undefined; if (!X.h[p].length) { const o = 1 - p % 2; return (p % 2 === a ? 1 : -1) * (sum(X.h[o]) + sum(X.h[o + 2])); } } p = (p + 1) % N;
    }
    const v = X.h.map(sum), t = [v[0] + v[2], v[1] + v[3]], w = t[0] === t[1] ? X.by0 % 2 : t[0] < t[1] ? 0 : 1; return (w === a ? 1 : -1) * t[1 - w];
  }
  function guess(S, p) { const gone = new Set(S.h[p].concat(S.line.map((x) => x[2]))), rest = []; for (let c = 0; c < 28; c++) if (!gone.has(c)) rest.push(c); const G = root.BGGuess(rest, S.h.map((h, q) => (q === p ? 0 : h.length)), (q, c) => !S.no[q].some((x) => has(c, x)), rnd) || S.h.map((x) => x.slice()); G[p] = S.h[p].slice(); return G; }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const L = plays(S, p).filter((m, i, a) => !(S.line.length && S.ends[0] === S.ends[1] && m.slice(-1) === 'L' && a.includes(m.slice(0, -1) + 'R'))); if (L.length === 1) return L[0]; if (lv === 1) return pick(L); if (lv === 2) return quick(S, p);
    const w = (o && o.w) || 160, end = Date.now() + 450, v = L.map(() => 0); let i = 0; for (; i < w && ((o && o.w) || Date.now() < end); i++) { const G = guess(S, p); L.forEach((m, j) => { v[j] += roll(S, G, m, p % 2); }); } if (o && o.val) o.val.push(...L.map((m, j) => [m, v[j] / i])); return L[v.indexOf(Math.max(...v))];
  }
  root.Dominoes = { n: N, start, actors, ok, apply, auto, over, think, plays, link, guess, quick, T, D6, pip, sum, dbl, has, goal };
})(typeof window !== 'undefined' ? window : globalThis);
