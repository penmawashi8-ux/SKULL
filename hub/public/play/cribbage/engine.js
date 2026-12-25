// クリベッジ（2人）のルールとCPU。札 c = マーク*13 + 数（0=A…12=K）
// 手：[x,y] クリブに入れる2枚、数字は場に出す札
(function (root) {
  'use strict';
  const su = (c) => (c / 13) | 0, rk = (c) => c % 13, val = (c) => Math.min(10, rk(c) + 1), by = (a, b) => rk(a) - rk(b) || a - b, clone = (S) => JSON.parse(JSON.stringify(S)), goal = (o) => (o.long ? 121 : 61);
  /** 手札4枚と表の札の点。{ tot, parts: [[名前, 点]] } */
  function show(h, up, crib) {
    const a = h.concat(up), o = []; let f = 0, pr = 0; for (let m = 1; m < 32; m++) { let s = 0; for (let i = 0; i < 5; i++) if (m >> i & 1) s += val(a[i]); if (s === 15) f++; }
    const n = new Array(14).fill(0); a.forEach((c) => n[rk(c)]++); for (const x of n) pr += x * (x - 1) / 2; let run = 0, len = 0, mul = 1; for (let r = 0; r < 14; r++) { if (n[r]) { len++; mul *= n[r]; } else { if (len > 2) run = len * mul; len = 0; mul = 1; } }
    const s = h.every((c) => su(c) === su(h[0])), fl = s ? (su(up) === su(h[0]) ? 5 : crib ? 0 : 4) : 0, nob = h.some((c) => rk(c) === 10 && su(c) === su(up)) ? 1 : 0;
    if (f) o.push(['合計15 ×' + f, f * 2]); if (pr) o.push([pr === 1 ? '同じ数2枚' : pr === 2 ? '同じ数2枚 ×2' : pr === 3 ? '同じ数3枚' : pr === 4 ? '同じ数3枚と2枚' : '同じ数4枚', pr * 2]); if (run) o.push(['続き数字', run]); if (fl) o.push(['同じマーク', fl]); if (nob) o.push(['表と同じマークのJ', 1]);
    return { tot: f * 2 + pr * 2 + run + fl + nob, parts: o };
  }
  /** 場に出した列の、最後の1枚でつく点 */
  function peg(pile, cnt) {
    const o = []; if (cnt === 15) o.push(['合計15', 2]); if (cnt === 31) o.push(['ちょうど31', 2]); const r = pile.map(rk), l = r.length; let k = 1; while (k < l && r[l - 1 - k] === r[l - 1]) k++; if (k > 1) o.push(['同じ数' + k + '枚', k * (k - 1)]);
    for (let n = l; n > 2; n--) { const x = r.slice(l - n).sort((a, b) => a - b); if (x.every((v, i) => !i || v === x[i - 1] + 1)) { o.push(['続き数字' + n + '枚', n]); break; } } return o;
  }
  function deal(S, opt) { const d = root.BGShuffle(opt.seed + S.deal * 7919); return Object.assign(S, { dealer: (opt.seed + S.deal) % 2, h: [d.slice(0, 6).sort(by), d.slice(6, 12).sort(by)], up: d[12], ph: 'disc', out: [null, null], crib: [], keep: null, pile: [], who: [], cnt: 0, old: [], turn: 0, ev: null, last: null, go: -1, sum: null, n: 0 }); }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0], pre: [0, 0] }, opt); S.opt0 = opt; return S; }, end = (S) => Math.max(...S.sc) >= goal(S.opt0);
  const actors = (S) => (S.ph === 'end' ? [] : S.ph === 'disc' ? [0, 1].filter((p) => !S.out[p]) : [S.turn]), plays = (h, cnt) => h.filter((c) => cnt + val(c) < 32);
  function ok(S, p, m) { if (S.ph === 'disc') return !S.out[p] && Array.isArray(m) && m.length === 2 && m[0] !== m[1] && m.every((c) => S.h[p].includes(c)); return S.ph === 'peg' && S.turn === p && Number.isInteger(m) && S.h[p].includes(m) && S.cnt + val(m) < 32; }
  function give(S, p, v) { S.pre[p] = S.sc[p]; S.sc[p] = Math.min(goal(S.opt0), S.sc[p] + v); }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.ev = null; S.last = null; S.go = -1; S.n++;
    if (S.ph === 'disc') {
      S.out[p] = m.slice(); if (!S.out[0] || !S.out[1]) return S; S.h = S.h.map((h, q) => h.filter((c) => !S.out[q].includes(c))); S.keep = S.h.map((h) => h.slice()); S.crib = S.out[0].concat(S.out[1]).sort(by); S.ph = 'peg'; S.turn = 1 - S.dealer;
      if (rk(S.up) === 10) { give(S, S.dealer, 2); S.ev = { p: S.dealer, a: [['表の札がJ', 2]] }; if (end(S)) return fin(S, []); } return S;
    }
    S.h[p] = S.h[p].filter((c) => c !== m); S.pile.push(m); S.who.push(p); S.cnt += val(m); const a = peg(S.pile, S.cnt), q = 1 - p, more = [p, q].some((x) => plays(S.h[x], S.cnt).length);
    if (!more && S.cnt < 31) a.push([S.h[0].length + S.h[1].length ? '最後に出した' : '最後の札', 1]); if (a.length) { give(S, p, a.reduce((x, y) => x + y[1], 0)); S.ev = { p, a }; }
    if (!more) { S.last = { pile: S.pile, who: S.who, cnt: S.cnt }; S.old = S.old.concat(S.pile); S.pile = []; S.who = []; S.cnt = 0; } if (end(S)) return fin(S, []);
    if (!S.h[0].length && !S.h[1].length) { const o = []; for (const [w, h, c] of [[1 - S.dealer, S.keep[1 - S.dealer], 0], [S.dealer, S.keep[S.dealer], 0], [S.dealer, S.crib, 1]]) { const r = show(h, S.up, c); o.push({ p: w, h, crib: c, tot: r.tot, parts: r.parts }); give(S, w, r.tot); if (end(S)) break; } return fin(S, o); }
    if (!more) S.turn = S.h[q].length ? q : p; else if (plays(S.h[q], S.cnt).length) S.turn = q; else { S.turn = p; if (S.h[q].length) S.go = q; } return S;
  }
  function fin(S, o) { S.ph = 'end'; S.sum = { rows: o }; return S; }
  const over = (S) => (S.ph === 'end' && end(S) ? { score: S.sc, rank: S.sc.map((v) => (v >= goal(S.opt0) ? 0 : 1)) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], pairs = (h) => { const o = []; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) o.push([h[i], h[j]]); return o; };
  /** 残す4枚の、表の札46通りの平均の点 */
  function mean(k, h) { let s = 0, n = 0; for (let c = 0; c < 52; c++) if (!h.includes(c)) { s += show(k, c, 0).tot; n++; } return s / n; }
  /** 捨てた2枚で、クリブが平均何点になるか（相手の2枚と表の札を n 回ためす） */
  function cribAvg(d, h, n, T) { if (T) return T[rk(d[0])][rk(d[1])]; let s = 0; for (let i = 0; i < n; i++) { const x = []; while (x.length < 3) { const c = Math.floor(rnd() * 52); if (!h.includes(c) && !x.includes(c)) x.push(c); } s += show([d[0], d[1], x[0], x[1]], x[2], 1).tot; } return s / n; }
  function discards(h, dealer, n) { return pairs(h).map((d) => { const k = h.filter((c) => !d.includes(c)), a = mean(k, h), b = n ? cribAvg(d, h, n) : 0; return { d, hand: a, crib: b, v: a + (dealer ? b : -b) }; }).sort((x, y) => y.v - x.v); }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; if (S.ph === 'disc') { if (lv === 1) return rnd() < 0.5 ? pick(pairs(S.h[p])) : discards(S.h[p], false, 0)[Math.floor(rnd() * 4)].d; return discards(S.h[p], S.dealer === p, lv === 2 ? 0 : (o && o.c) || 300)[0].d; }
    const L = plays(S.h[p], S.cnt); if (L.length === 1) return L[0]; if (lv === 1 && rnd() < 0.6) return pick(L); const gone = new Set(S.h[p].concat(S.old, S.pile, S.up, S.out[p])), un = []; for (let c = 0; c < 52; c++) if (!gone.has(c)) un.push(c); const m = S.h[1 - p].length;
    return L.map((c) => {
      const pl = S.pile.concat(c), n = S.cnt + val(c); let v = peg(pl, n).reduce((a, x) => a + x[1], 0); if (lv > 2 && m) { let b = 0, no = 0; for (const x of un) { if (n + val(x) > 31) { no++; continue; } b += peg(pl.concat(x), n + val(x)).reduce((a, y) => a + y[1], 0); } v -= 0.9 * m * b / un.length * (m > 2 ? 0.75 : 1); v += Math.pow(no / un.length, m) * 0.9; const r = S.h[p].filter((x) => x !== c); for (const x of r) if (n + val(x) === 31) v += 0.5; if (!S.pile.length && val(c) === 5) v -= 0.4; if (!S.pile.length && r.some((x) => rk(x) === rk(c))) v += 0.3; }
      return [v + rnd() * 0.01 - (lv > 2 ? 0 : val(c) * -0.02), c];
    }).sort((a, b) => b[0] - a[0])[0][1];
  }
  root.Cribbage = { n: 2, start, actors, ok, apply, auto, over, think, show, peg, plays, val, su, rk, by, goal, mean, cribAvg, discards };
})(typeof window !== 'undefined' ? window : globalThis);
