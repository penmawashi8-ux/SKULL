// クレイジーエイト（2人）のルールとCPU。札 c = マーク*13 + 数（0=A…12=K）。8 はいつでも出せて、次のマークを決められる
// 手：'p12' 出す、'p7s2' 8を出してマーク2にする、'st' 山から引く（出せるまで引く）。'no' は、山が無くて出せないときに自動で進む
(function (root) {
  'use strict';
  const su = (c) => (c / 13) | 0, rk = (c) => c % 13, clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => (rk(a) === 7) - (rk(b) === 7) || [0, 1, 3, 2][su(a)] - [0, 1, 3, 2][su(b)] || a - b, val = (c) => (rk(c) === 7 ? 50 : rk(c) > 9 ? 10 : rk(c) + 1), sum = (h) => h.reduce((a, c) => a + val(c), 0), goal = (o) => (o.long ? 200 : 100);
  function deal(S, opt) { const d = root.BGShuffle(opt.seed + S.deal * 7919), i = d.findIndex((c, k) => k > 13 && rk(c) !== 7), up = d[i]; d.splice(i, 1); return Object.assign(S, { h: [d.slice(0, 7).sort(by), d.slice(7, 14).sort(by)], pile: d.slice(14), disc: [up], suit: su(up), turn: (opt.seed + S.deal) % 2, ph: 'play', act: null, pass: 0, sum: null, lack: [[], []] }); }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0] }, opt); S.opt0 = opt; return S; }, top = (S) => S.disc[S.disc.length - 1], fits = (S, c) => rk(c) === 7 || su(c) === S.suit || (rk(c) === rk(top(S)) && rk(top(S)) !== 7), plays = (S, p) => S.h[p].filter((c) => fits(S, c));
  const stuck = (S) => !S.pile.length && !plays(S, S.turn).length, actors = (S) => (S.ph === 'end' || stuck(S) ? [] : [S.turn]);
  function ok(S, p, m) { if (S.ph === 'end' || p !== S.turn || typeof m !== 'string') return false; const L = plays(S, p); if (m === 'st') return !L.length && S.pile.length > 0; const x = /^p(\d+)(?:s([0-3]))?$/.exec(m); return !!x && L.includes(+x[1]) && (rk(+x[1]) === 7) === (x[2] !== undefined); }
  function apply(S0, p, m) {
    const S = clone(S0); if (m === 'next') { S.deal++; return deal(S, S.opt0); } const q = S.turn; if (m === 'no') { S.act = [q, 'no']; S.lack[q] = [S.suit, rk(top(S))]; if (++S.pass > 1) return close(S, -1); S.turn = 1 - q; return S; }
    if (m === 'st') { S.lack[q] = [S.suit, rk(top(S))]; const c = S.pile.pop(); S.h[q].push(c); S.h[q].sort(by); S.act = [q, 'st', S.act && S.act[0] === q && S.act[1] === 'st' ? S.act[2] + 1 : 1]; return S; }
    const [, c0, s] = /^p(\d+)(?:s([0-3]))?$/.exec(m), c = +c0; S.act = [q, 'p', c]; S.pass = 0; S.h[q] = S.h[q].filter((x) => x !== c); S.disc.push(c); S.suit = s === undefined ? su(c) : +s; if (!S.h[q].length) return close(S, q); S.turn = 1 - q; return S;
  }
  function close(S, q) { S.ph = 'end'; const v = S.h.map(sum); let w = q; if (q < 0) w = v[0] === v[1] ? -1 : v[0] < v[1] ? 0 : 1; const add = w < 0 ? 0 : q < 0 ? v[1 - w] - v[w] : v[1 - w]; S.sum = { w, add, v, block: q < 0 }; if (w >= 0) S.sc[w] += add; return S; }
  const over = (S) => { if (S.ph !== 'end' || Math.max(...S.sc) < goal(S.opt0)) return null; const w = S.sc[0] > S.sc[1] ? 0 : 1; return { score: S.sc, rank: [w, 1 - w] }; }, auto = (S) => (over(S) ? null : S.ph === 'end' ? { m: 'next', ms: 60 } : stuck(S) ? { m: 'no', ms: 1000 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], many = (h) => { const n = [0, 0, 0, 0]; for (const c of h) if (rk(c) !== 7) n[su(c)]++; return n.indexOf(Math.max(...n)); };
  /** 手早い打ち方。8は、ほかに出せる札があるうちは取っておく（keep が偽なら早めに使う） */
  function quick(h, L, keep) { const A = L.filter((c) => rk(c) !== 7); if (!A.length || (!keep && A.length < L.length && rnd() < 0.5)) { const c = L.find((x) => rk(x) === 7); return [c, many(h.filter((x) => x !== c))]; } const n = [0, 0, 0, 0]; for (const c of h) if (rk(c) !== 7) n[su(c)]++; let b = null; for (const c of A) { const v = n[su(c)] * 2 + val(c) * 0.3 + rnd() * 1.5; if (!b || v > b[0]) b = [v, c]; } return [b[1], su(b[1])]; }
  function roll(S, G, pile, p, m) {
    const h = G.map((x) => x.slice()), d = pile.slice(); let t = top(S), s = S.suit, q = p, ps = 0; if (m) { const c = m[0]; h[q].splice(h[q].indexOf(c), 1); t = c; s = m[1]; if (!h[q].length) return sum(h[1 - q]); q = 1 - q; }
    for (let g = 0; g < 400; g++) { const f = (c) => rk(c) === 7 || su(c) === s || (rk(c) === rk(t) && rk(t) !== 7); let L = h[q].filter(f); while (!L.length && d.length) { const c = d.pop(); h[q].push(c); if (f(c)) L = [c]; } if (!L.length) { if (++ps > 1) break; q = 1 - q; continue; } ps = 0; const [c, z] = quick(h[q], L, true); h[q].splice(h[q].indexOf(c), 1); t = c; s = z; if (!h[q].length) return (q === p ? 1 : -1) * sum(h[1 - q]); q = 1 - q; }
    return sum(h[1 - p]) - sum(h[p]);
  }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const h = S.h[p], L = plays(S, p); if (!L.length) return 'st'; const enc = ([c, s]) => 'p' + c + (rk(c) === 7 ? 's' + s : ''); if (lv === 1) { const c = pick(L); return enc([c, Math.floor(rnd() * 4)]); } if (lv === 2) return enc(quick(h, L, true));
    const M = []; for (const c of L) { if (rk(c) !== 7) M.push([c, su(c)]); else for (let s = 0; s < 4; s++) if (h.some((x) => su(x) === s && x !== c) || h.length === 1) M.push([c, s]); } if (!M.length) M.push([L[0], many(h)]); if (M.length === 1) return enc(M[0]);
    const w = (o && o.w) || 260, end = Date.now() + 380, v = M.map(() => 0), gone = new Set(h.concat(S.disc)), un = []; for (let c = 0; c < 52; c++) if (!gone.has(c)) un.push(c); const n = S.h[1 - p].length, K = S.lack[1 - p]; let i = 0;
    for (; i < w && ((o && o.w) || Date.now() < end); i++) { const G = root.BGGuess(un, [n, un.length - n], (q, c) => q > 0 || !K.length || !(rk(c) === 7 || su(c) === K[0]) || rnd() < 0.45, rnd), a = G ? G[0] : S.h[1 - p], d = G ? G[1].sort(() => rnd() - 0.5) : S.pile, X = p ? [a, h] : [h, a]; M.forEach((m, j) => { v[j] += roll(S, X, d, p, m); }); }
    if (o && o.val) o.val.push(...M.map((m, j) => [enc(m), v[j] / i])); return enc(M[v.indexOf(Math.max(...v))]);
  }
  root.CrazyEights = { n: 2, start, actors, ok, apply, auto, over, think, plays, fits, top, su, rk, val, sum, goal, quick, many };
})(typeof window !== 'undefined' ? window : globalThis);
