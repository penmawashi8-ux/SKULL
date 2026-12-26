// セブンブリッジ（4人）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）。点が少ない人の勝ち
// 手：'d' 山から引く（自動）、'm1,2,3' 組を出す、'a5>0' 0番の組に付ける、'x5' 捨てる、'P' ポン、'C1,2' チー、'no' 鳴かない
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, rk = (c) => c % 13, clone = (S) => JSON.parse(JSON.stringify(S)), rounds = (o) => (o.long ? 8 : 4), pt = (c) => (rk(c) === 0 || rk(c) > 9 ? 10 : rk(c) + 1), by = (a, b) => su(a) - su(b) || rk(a) - rk(b), by2 = (a, b) => rk(a) - rk(b) || su(a) - su(b);
  /** 組になっているか。'set' 同じ数、'run' 同じマークの続き、'one' 7が1枚だけ。7が入っていれば、続きは2枚でもよい */
  function kind(a) {
    const n = a.length, s7 = a.some((c) => rk(c) === 6); if (n === 1) return s7 ? 'one' : null; if (a.every((c) => rk(c) === rk(a[0]))) return n >= 3 || s7 ? 'set' : null; if (!a.every((c) => su(c) === su(a[0])) || (n < 3 && !s7)) return null;
    const r = a.map(rk).sort((x, y) => x - y); if (r.every((x, i) => !i || x === r[i - 1] + 1)) return 'run'; if (r[0] === 0 && r[n - 1] === 12) { const q = r.slice(1).concat([13]); if (q.every((x, i) => !i || x === q[i - 1] + 1)) return 'run'; } return null;
  }
  const fits = (m, c) => { const k = kind(m.c.concat([c])); return !!k && (m.k === 'one' || k === m.k); };
  function deal(S, opt) { const a = root.BGShuffle(opt.seed + S.deal * 7919); return Object.assign(S, { h: [0, 1, 2, 3].map((p) => a.slice(p * 7, p * 7 + 7).sort(by)), pile: a.slice(29), disc: [a[28]], from: -1, tab: [], open: [0, 0, 0, 0], turn: (opt.seed + S.deal) % N, ph: 'draw', tn: 0, ask: [], ans: {}, act: null, sum: null, re: 0, got: -1 }); }
  const start = (opt) => deal({ deal: 0, sc: [0, 0, 0, 0], opt0: opt }, opt), top = (S) => S.disc[S.disc.length - 1];
  const actors = (S) => (S.ph === 'end' || S.ph === 'draw' ? [] : S.ph === 'claim' ? S.ask.filter((p) => S.ans[p] === undefined) : [S.turn]);
  const pon = (S, p) => p !== S.from && S.h[p].filter((c) => rk(c) === rk(top(S))).length >= 2;
  /** チーできる2枚の組み合わせ */
  function chis(S, p) { if (p !== (S.from + 1) % N) return []; const t = top(S), h = S.h[p].filter((c) => su(c) === su(t)), o = []; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) if (kind([h[i], h[j], t]) === 'run') o.push([h[i], h[j]]); return o; }
  const list = (s) => s.split(',').map(Number);
  function ok(S, p, m) {
    if (typeof m !== 'string' || !actors(S).includes(p)) return false; const h = S.h[p];
    if (S.ph === 'claim') return m === 'no' || (m === 'P' && pon(S, p)) || (/^C\d+,\d+$/.test(m) && chis(S, p).some((x) => x.join() === m.slice(1))); 
    if (/^x\d+$/.test(m)) return h.includes(+m.slice(1)); if (/^m\d+(,\d+)*$/.test(m)) { const a = list(m.slice(1)); return new Set(a).size === a.length && a.every((c) => h.includes(c)) && !!kind(a); }
    if (/^a\d+>\d+$/.test(m)) { const [c, i] = m.slice(1).split('>').map(Number); return !!S.open[p] && h.includes(c) && !!S.tab[i] && fits(S.tab[i], c); } return false;
  }
  function settle(S, w) {                                       // w が上がり（-1 は山が無くなって流れ）
    S.ph = 'end'; const v = S.h.map((h) => h.reduce((a, c) => a + pt(c), 0)), add = v.map((x, p) => (p === w ? 0 : x * (S.h[p].some((c) => rk(c) === 6) ? 2 : 1) * (w >= 0 && S.first ? 2 : 1))); S.sum = { w, v, add, sev: S.h.map((h) => h.some((c) => rk(c) === 6)), first: w >= 0 && !!S.first }; S.sc = S.sc.map((x, p) => x + add[p]); return S;
  }
  function next(S) { S.turn = (S.from + 1) % N; S.ph = 'draw'; S.tn++; S.ask = []; S.ans = {}; if (!S.pile.length) { if (S.re >= 1) return settle(S, -1); const t = S.disc.pop(), r = root.BGRand(S.opt0.seed + S.deal * 31 + 5); S.pile = S.disc.sort(() => r() - 0.5); S.disc = [t]; S.re++; if (!S.pile.length) return settle(S, -1); } return S; }
  /** 番のはじめに、まだ何も出していなかったか（いきなり上がると、ほかの人の点が2倍になる） */
  function apply(S0, p, m) {
    const S = clone(S0); if (S.ph === 'end') { S.deal++; return deal(S, S.opt0); } if (p < 0) p = S.turn; const h = S.h[p], out = (a) => { S.h[p] = S.h[p].filter((c) => !a.includes(c)); }; S.act = [p, m[0], m];
    if (S.ph === 'claim') {
      S.ans[p] = m; if (actors(S).length) { S.act = null; return S; } let w = -1, x = null; for (const q of S.ask) if (S.ans[q] === 'P') { w = q; x = 'P'; } if (w < 0) for (const q of S.ask) if (S.ans[q][0] === 'C') { w = q; x = S.ans[q]; } if (w < 0) { S.act = null; return next(S); }
      const t = S.disc.pop(), use = x === 'P' ? S.h[w].filter((c) => rk(c) === rk(t)).slice(0, 2) : list(x.slice(1)); S.h[w] = S.h[w].filter((c) => !use.includes(c)); const c = use.concat([t]); S.tab.push({ k: kind(c), c: sort(c), by: w }); S.first = S.open[w] ? 0 : 1; S.open[w] = 1; S.turn = w; S.ph = 'play'; S.tn++; S.ask = []; S.ans = {}; S.got = -1; S.act = [w, x[0], x, t]; return S.h[w].length ? S : settle(S, w);
    }
    if (m === 'd') { const c = S.pile.pop(); h.push(c); h.sort(by); S.got = c; S.ph = 'play'; S.first = S.open[p] ? 0 : 1; return S; }
    if (m[0] === 'm') { const a = list(m.slice(1)); out(a); S.tab.push({ k: kind(a), c: sort(a), by: p }); S.open[p] = 1; return S.h[p].length ? S : settle(S, p); }
    if (m[0] === 'a') { const [c, i] = m.slice(1).split('>').map(Number); out([c]); const t = S.tab[i], a = t.c.concat([c]); t.k = kind(a); t.c = sort(a); return S.h[p].length ? S : settle(S, p); }
    const c = +m.slice(1); out([c]); S.disc.push(c); S.from = p; S.act = [p, 'x', m, c]; if (!S.h[p].length) return settle(S, p); S.first = 0;
    S.ask = S.tn < N - 1 ? [] : [0, 1, 2, 3].filter((q) => q !== p && (pon(S, q) || chis(S, q).length)); if (S.ask.length) { S.ph = 'claim'; S.ans = {}; return S; } return next(S);
  }
  function sort(a) { const b = a.slice().sort(by); return kind(b) === 'run' && rk(b[0]) === 0 && rk(b[b.length - 1]) === 12 ? b.slice(1).concat([b[0]]) : b; }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x < v).length) } : null), auto = (S) => (S.ph === 'end' ? (over(S) ? null : { m: 'next', ms: 60 }) : S.ph === 'draw' ? { m: 'd', ms: 420 } : null);

  /* ── CPU ── */
  /** 手札 h から作れる組を全部 */
  function groups(h) {
    const o = [], R = {}; for (const c of h) (R[rk(c)] = R[rk(c)] || []).push(c); for (const r in R) { const a = R[r]; if (a.length >= 3) { o.push(a.slice()); if (a.length === 4) for (const c of a) o.push(a.filter((x) => x !== c)); } if (+r === 6 && a.length === 2) o.push(a.slice()); }
    for (let s = 0; s < 4; s++) { const a = new Set(h.filter((c) => su(c) === s).map(rk)); if (a.has(0)) a.add(13); for (let i = 0; i < 13; i++) for (let j = i; j < 14 && a.has(j); j++) { if (j === i || (i === 0 && j === 13)) continue; const c = []; for (let k = i; k <= j; k++) c.push(s * 13 + k % 13); if (kind(c)) o.push(c); } } for (const c of h) if (rk(c) === 6) o.push([c]); return o;
  }
  /** 組にできない札の点が、いちばん小さくなる分け方。tab があれば付け札も考える */
  function best(h, tab) {
    const G = groups(h); let r = null; const rest = (x) => { let l = x.slice(), lay = []; if (tab) { const T = tab.map((t) => ({ k: t.k, c: t.c.slice() })); for (let ch = true; ch;) { ch = false; for (const c of l) { const i = T.findIndex((t) => fits(t, c)); if (i >= 0 && rk(c) !== 6) { T[i].c.push(c); T[i].k = kind(T[i].c); lay.push([c, i]); l = l.filter((y) => y !== c); ch = true; break; } } } } return { l, lay, v: l.reduce((a, c) => a + pt(c), 0) }; };
    const go = (x, i, ms) => { const e = rest(x), v = e.v + e.l.length * 0.01 + ms.length * 0.001; if (!r || v < r.v) r = { v, ms: ms.slice(), left: e.l, lay: e.lay }; for (let j = i; j < G.length; j++) if (G[j].every((c) => x.includes(c))) { ms.push(G[j]); go(x.filter((c) => !G[j].includes(c)), j + 1, ms); ms.pop(); } }; go(h, 0, []); return r;
  }
  /** 札 c が、手札のほかの札とあとどれくらいで組になりそうか */
  function hope(c, h, gone) { let v = 0; const live = (x) => (gone.has(x) ? 0 : 1); const r = rk(c), s = su(c); const same = h.filter((x) => x !== c && rk(x) === r).length; if (same) { let l = 0; for (let q = 0; q < 4; q++) { const x = q * 13 + r; if (!h.includes(x)) l += live(x); } v += l * 2.2; } for (const [a, b] of [[-1, 1], [1, 2], [-2, -1]]) { const cs = [a, b].map((d) => { const k = r + d; return k < 0 || k > 13 || (k === 13 && r < 11) ? -1 : s * 13 + k % 13; }); if (cs.includes(-1)) continue; const have = cs.filter((x) => h.includes(x)).length; if (have === 1) v += live(cs.find((x) => !h.includes(x))) * 1.7; } if (r === 5 || r === 7) v += live(s * 13 + 6) * 1.2; return v; }
  const seenOf = (S, p) => { const g = new Set(S.disc); for (const t of S.tab) for (const c of t.c) g.add(c); for (const c of S.h[p]) g.add(c); return g; };
  const MISS = 0.35;                                                 // ふつうのCPUが、考えずに捨てる割合。出た札も数えない
  const W0 = { hold: 0, hope: 1, feed: 2.5, pon: 1 };
  function think(S, p, lv, opt, o) {
    const rnd = (o && o.rnd) || Math.random, W = { ...W0, ...((o && o.W) || {}) }, h = S.h[p]; 
    if (S.ph === 'claim') { if (lv === 1) return rnd() < 0.5 ? 'no' : pon(S, p) ? 'P' : 'C' + chis(S, p)[0].join(); const L = (pon(S, p) ? ['P'] : []).concat(chis(S, p).map((x) => 'C' + x.join())), now = best(h, S.open[p] ? S.tab : null).v; let b = ['no', now - 3]; for (const m of L) { const use = m === 'P' ? h.filter((c) => rk(c) === rk(top(S))).slice(0, 2) : list(m.slice(1)), left = h.filter((c) => !use.includes(c)), r = best(left, S.tab), v = r.v - Math.max(0, ...r.left.map(pt)) - W.pon; if (v < b[1]) b = [m, v]; } return b[0]; }
    const b = best(h, S.tab), canLay = S.open[p] || b.ms.length, r0 = canLay ? b : best(h, null), out = r0.left.length <= 1, low = Math.min(...S.h.map((x, q) => (q === p ? 99 : x.length)));
    if (!out && W.hold && !S.open[p] && low > W.hold && S.tn < 24) { /* いきなり上がるのをねらって、出さずに持っておく */ } else {
      if (r0.ms.length) { const a = r0.ms.slice().sort((x, y) => y.length - x.length); return 'm' + a[0].join(); }
      if (S.open[p]) for (const [c, i] of r0.lay) if (fits(S.tab[i], c)) return 'a' + c + '>' + i;
      if (S.open[p]) for (const c of h) if (h.length > 1) { const i = S.tab.findIndex((t) => fits(t, c)); if (i >= 0 && lv > 1) return 'a' + c + '>' + i; }
    }
    const L = r0.left.length ? r0.left : h; if (L.length === 1) return 'x' + L[0]; if (lv === 1) return 'x' + L[Math.floor(rnd() * L.length)]; if (lv === 2 && rnd() < MISS) return 'x' + L[Math.floor(rnd() * L.length)]; const gone = lv > 2 ? seenOf(S, p) : new Set(h), late = Math.max(0, 5 - low) * 0.5;
    const nx = (p + 1) % N, val = (c) => { let v = pt(c) * (1 + late * 0.4) - hope(c, h, gone) * W.hope * (lv > 2 ? 1 : 0.6); if (rk(c) === 6) v -= 40; if (lv > 2) { if (S.open[nx] && S.tab.some((t) => fits(t, c))) v -= W.feed; let k = 0; for (let q = 0; q < 4; q++) if (!gone.has(q * 13 + rk(c))) k++; if (k >= 2) v -= W.feed * 0.5; } return v + rnd() * 0.1; };
    return 'x' + L.map((c) => [val(c), c]).sort((x, y) => y[0] - x[0])[0][1];
  }
  root.SevenBridge = { n: N, start, actors, ok, apply, auto, over, think, kind, fits, pon, chis, best, groups, pt, su, rk, by, by2, top, rounds, W0 };
})(typeof window !== 'undefined' ? window : globalThis);
