// 六百間（花札・2人）のルールとCPU。札は 0〜47（月 = c>>2、絵は lib/hana.js と同じ並び）
// 手：数字 札を出す／取る場札を選ぶ
(function (root) {
  'use strict';
  const N = 2, KIND = 'HSKKTSKKHSKKTSKKTSKKTSKKTSKKHTKKTSKKTSKKHTSKHKKK', ONI = 40, mon = (c) => c >> 2, pt = (c) => (c === 4 || KIND[c] === 'H' ? 50 : c === 45 || KIND[c] !== 'K' ? 10 : 0), clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => a - b, GOAL = 600, TAN = [1, 5, 9, 13, 17, 21, 25, 33, 37, 42], m4 = (m) => [0, 1, 2, 3].map((k) => m * 4 + k);
  // 名前、点、札（7＝短冊7枚）、これがあると数えない役
  const YAKU = [['四光', 600, [0, 8, 28, 44]], ['七短', 600, 7], ['猪鹿蝶', 300, [20, 24, 36]], ['鉄砲', 300, [8, 28, 32]], ['雨シマ', 200, m4(10)], ['松桐坊主', 150, [0, 28, 44], '四光'], ['大三', 150, [0, 4, 8]], ['小三', 100, [1, 5, 9]], ['青短', 100, [21, 33, 37]], ['草短', 100, [13, 17, 25]], ['花見で一杯', 100, [8, 32], '鉄砲'], ['月見で一杯', 100, [28, 32], '鉄砲'], ...[[0, '松'], [1, '梅'], [2, '桜'], [3, '藤'], [7, '芒'], [9, '紅葉'], [11, '桐']].map(([m, t]) => [t + 'のシマ', 50, m4(m)])];
  const DRINK = ['鉄砲', '花見で一杯', '月見で一杯'];
  function yaku(g, opt) { const o = [], s = new Set(g), wet = opt && opt.rain && m4(10).some((c) => s.has(c)); for (const [a, v, L, ex] of YAKU) { if (wet && DRINK.includes(a)) continue; if ((L === 7 ? TAN.filter((c) => s.has(c)).length > 6 : L.every((c) => s.has(c))) && !(ex && o.some((x) => x[0] === ex))) o.push([a, v]); } return o; }      // rain：柳を取っていると、酒の役は流れる
  const pts = (g) => g.reduce((a, c) => a + pt(c), 0), ysum = (g, opt) => yaku(g, opt).reduce((a, x) => a + x[1], 0), LAST = 12;
  function deal(S, opt) {
    for (let k = 0; ; k++) { const r = root.BGRand(opt.seed + S.deal * 7919 + k * 101 + 6); r(); const d = Array.from({ length: 48 }, (_, i) => i); for (let i = 47; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } const f = d.slice(16, 24), n = Array(12).fill(0); f.forEach((c) => n[mon(c)]++); if (n.includes(4)) continue;      // 場に同じ月が4枚なら、配り直し
      return Object.assign(S, { h: [d.slice(0, 8).sort(by), d.slice(8, 16).sort(by)], f, pile: d.slice(24), g: [[], []], turn: (opt.seed + S.deal) % N, ph: 'play', card: -1, act: null, sum: null, tn: 0, win: -1 }); }
  }
  const start = (opt) => deal({ deal: 0, sc: [0, 0], opt0: opt }, opt), actors = (S) => (S.ph === 'end' || S.ph === 'flip' ? [] : [S.turn]);
  /** 札 c で取れる場札。鬼札（柳に小野道風）は、場に柳が無ければ、点のある札をどれでも1枚取れる */
  function same(S, c) { const L = S.f.filter((x) => mon(x) === mon(c)); return c === ONI && !L.length ? S.f.filter((x) => pt(x) > 0) : L; }
  const free = (S, c) => c === ONI && !S.f.some((x) => mon(x) === 10), many = (S, c, L) => (free(S, c) ? L.length > 1 : L.length === 2);       // many：どれを取るか選んでもらう
  const ok = (S, p, m) => actors(S).includes(p) && Number.isInteger(m) && (S.ph === 'play' ? S.h[p].includes(m) : same(S, S.card).includes(m));
  function put(S, p, c, got) {
    const L = same(S, c), from = S.ph === 'flip' || S.ph === 'pick2' ? 1 : 0; if (got === undefined && many(S, c, L)) { S.card = c; S.ph = from ? 'pick2' : 'pick1'; return false; }
    const t = got !== undefined ? [got] : L; if (t.length) { S.f = S.f.filter((x) => !t.includes(x)); S.g[p].push(c, ...t); } else S.f.push(c); S.act = { p, c, t, from }; S.card = -1; return true;
  }
  const count = (S, win) => { S.ph = 'end'; S.win = win; const v = S.g.map(pts), y = S.g.map((g) => yaku(g, S.opt0)), tot = v.map((x, q) => x + y[q].reduce((a, z) => a + z[1], 0)), add = S.opt0.diff ? tot.map((x, q) => Math.max(0, x - tot[q ^ 1])) : tot; S.sum = { v, y, tot, add }; S.sc = S.sc.map((x, q) => x + add[q]); return S; };
  const great = (S, p) => S.act && S.act.t.length && ([0, 8, 28, 44].every((c) => S.g[p].includes(c)) || TAN.filter((c) => S.g[p].includes(c)).length > 6);     // 四光と七短は、できたところで勝ち
  function done(S, p) { S.tn++; if (S.tn < 16) { S.turn = p ^ 1; S.ph = 'play'; return S; } return count(S, -1); }
  function step(S, p, m) {
    if (p < 0) { const c = S.pile.pop(), q = S.turn; if (put(S, q, c)) return great(S, q) ? count(S, q) : done(S, q); return S; }
    if (S.ph === 'play') { S.h[p] = S.h[p].filter((c) => c !== m); if (put(S, p, m)) { if (great(S, p)) return count(S, p); S.ph = 'flip'; } return S; }
    const two = S.ph === 'pick2'; put(S, p, S.card, m); if (great(S, p)) return count(S, p); if (two) return done(S, p); S.ph = 'flip'; return S;
  }
  const apply = (S0, p, m) => { const S = clone(S0); if (p < 0 && m === 'next') { S.deal++; return deal(S, S.opt0); } return step(S, p, m); };
  function over(S) { if (S.ph !== 'end') return null; if (S.win >= 0) return { score: S.sc, rank: S.win ? [1, 0] : [0, 1] }; if (Math.max(...S.sc) < GOAL && S.deal + 1 < LAST) return null; const [a, b] = S.sc; return { score: S.sc, rank: a === b ? [0, 0] : a > b ? [0, 1] : [1, 0] }; }
  const auto = (S) => (S.ph === 'flip' ? { m: 'flip', ms: 750 } : S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const NEAR = [0, 0.75, 0.25, 0.09, 0.03];
  /** 札 c を取る値打ち：点＋自分の役の近さ＋相手の役をじゃまする値打ち */
  function worth(S, p, c, w) { let v = pt(c); if (!w) return v; for (const [, y, L] of YAKU) { if (L === 7) { if (TAN.includes(c)) for (let q = 0; q < 2; q++) { const n = TAN.filter((x) => S.g[q].includes(x)).length; v += n > 5 ? 300 : n > 3 ? 40 : 4; } continue; } if (!L.includes(c)) continue; for (let q = 0; q < 2; q++) { if (L.some((x) => S.g[q ^ 1].includes(x))) continue; const left = L.filter((x) => !S.g[q].includes(x)).length; v += y * NEAR[Math.min(4, left)] * (q === p ? 1 : 0.7) * (left === 1 ? 1 : w); } } return v; }
  const bestOf = (S, p, c, w) => { const L = same(S, c); if (!L.length) return null; const t = many(S, c, L) ? [L.reduce((a, b) => (worth(S, p, b, w) > worth(S, p, a, w) ? b : a))] : L; return { t, v: worth(S, p, c, w) + t.reduce((a, x) => a + worth(S, p, x, w), 0) }; };
  function quick(S, p, w) { if (S.ph !== 'play') return bestOf(S, p, S.card, w).t[0]; let b = null; for (const c of S.h[p]) { const z = bestOf(S, p, c, w), v = (z ? z.v - (c === ONI && z.v < 90 ? 60 : 0) : -worth(S, p, c, w) * 0.6 - 5 + (S.h[p].some((x) => x !== c && mon(x) === mon(c)) ? 6 : 0)) + rnd() * 0.5; if (!b || v > b[0]) b = [v, c]; } return b[1]; }
  const copy = (S) => ({ ...S, h: S.h.map((x) => x.slice()), f: S.f.slice(), pile: S.pile.slice(), g: S.g.map((x) => x.slice()), sc: S.sc.slice() });
  function guess(S, p) { const T = copy(S), gone = new Set(S.h[p].concat(S.f, S.g[0], S.g[1], S.card >= 0 ? [S.card] : [])), rest = []; for (let c = 0; c < 48; c++) if (!gone.has(c)) rest.push(c); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } const o = p ^ 1; T.h[o] = rest.splice(0, S.h[o].length); T.pile = rest; return T; }
  /* 想像の勝負を速く回すための部品。取った札は 48ビット（下24・上24）で持つ */
  const BIT = (L) => L.reduce(([a, b], c) => (c < 24 ? [a | 1 << c, b] : [a, b | 1 << (c - 24)]), [0, 0]), YB = YAKU.map(([a, v, L]) => [v, L === 7 ? null : BIT(L), a]), TB = BIT(TAN), WB = BIT(m4(10)), PV = Array.from({ length: 48 }, (_, c) => pt(c)), pop = (x) => { let n = 0; while (x) { x &= x - 1; n++; } return n; };
  function total(a, b, rain) { let v = 0, gun = false, four = false; const wet = rain && b & WB[1]; for (const [y, M, nm] of YB) { if (M ? (a & M[0]) !== M[0] || (b & M[1]) !== M[1] : pop(a & TB[0]) + pop(b & TB[1]) < 7) continue; if (nm === '四光') four = true; if (nm === '松桐坊主' && four) continue; if (wet && DRINK.includes(nm)) continue; if (nm === '鉄砲') gun = true; else if (gun && DRINK.includes(nm)) continue; v += y; } return v; }
  /** p が first を出した（取った）あと、2人とも点の高い取り方をまねて最後まで進める。返すのは p から見た点の差 */
  function sim(G, p, first, rain) {
    const h = [G.h[0].slice(), G.h[1].slice()], f = G.f.slice(), pile = G.pile.slice(), A = [0, 0], B = [0, 0], P = [0, 0]; for (let q = 0; q < 2; q++) for (const c of G.g[q]) { if (c < 24) A[q] |= 1 << c; else B[q] |= 1 << (c - 24); P[q] += PV[c]; }
    const get = (q, c) => { if (c < 24) A[q] |= 1 << c; else B[q] |= 1 << (c - 24); P[q] += PV[c]; };
    const lay = (q, c, pick) => { const m = c >> 2; let n = 0, bi = -1; for (let i = 0; i < f.length; i++) if (f[i] >> 2 === m) { n++; if (bi < 0 || PV[f[i]] > PV[f[bi]]) bi = i; } if (!n && c === ONI) for (let i = 0; i < f.length; i++) if (PV[f[i]] && (bi < 0 || PV[f[i]] > PV[f[bi]])) bi = i; if (pick !== undefined) { bi = f.indexOf(pick); if (n === 3) n = 1; } if (bi < 0) { f.push(c); return; } get(q, c); if (n === 3) { for (let i = f.length - 1; i >= 0; i--) if (f[i] >> 2 === m) { get(q, f[i]); f.splice(i, 1); } } else { get(q, f[bi]); f.splice(bi, 1); } };
    const four = (q) => (A[q] & 257) === 257 && (B[q] & 1048592) === 1048592, seven = (q) => pop(A[q] & TB[0]) + pop(B[q] & TB[1]) > 6; let q = p, tn = G.tn, ph = G.ph;
    for (;;) {
      if (ph === 'play') { let c = first; if (c === undefined) { let bv = -1e9; for (const x of h[q]) { let n = 0, b = -1; for (const y of f) if (y >> 2 === x >> 2) { n += PV[y]; if (PV[y] > b) b = PV[y]; } if (b < 0 && x === ONI) for (const y of f) if (PV[y] > b && PV[y]) b = PV[y]; const v = (b < 0 ? -PV[x] * 0.6 - 5 : PV[x] + b) + rnd(); if (v > bv) { bv = v; c = x; } } } h[q].splice(h[q].indexOf(c), 1); lay(q, c); } else if (ph === 'pick1') lay(q, G.card, first); else lay(q, G.card, first);
      if (four(q) || seven(q)) return q === p ? 900 : -900; if (ph !== 'pick2') { lay(q, pile.pop()); if (four(q) || seven(q)) return q === p ? 900 : -900; } first = undefined; ph = 'play'; if (++tn >= 16) break; q ^= 1;
    }
    const t = [0, 1].map((i) => P[i] + total(A[i], B[i], rain)); return t[p] - t[p ^ 1];
  }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const L = S.ph === 'play' ? S.h[p] : same(S, S.card); if (L.length === 1) return L[0]; if (lv === 1) return rnd() < 0.5 ? L[Math.floor(rnd() * L.length)] : quick(S, p, 0); if (lv === 2) return rnd() < 0.15 ? L[Math.floor(rnd() * L.length)] : quick(S, p, 0);
    const v = L.map(() => 0), end = Date.now() + ((o && o.ms) || 420), rain = !!(S.opt0 && S.opt0.rain); let i = 0; for (; i < ((o && o.w) || 6000) && (i < 40 || (i & 15) || Date.now() < end); i++) { const G = guess(S, p); for (let j = 0; j < L.length; j++) v[j] += sim(G, p, L[j], rain); } if (o && o.cnt) o.cnt.push(i); return L[v.indexOf(Math.max(...v))];
  }
  root.Roppyakken = { n: N, start, actors, ok, apply, auto, over, think, yaku, pts, ysum, pt, mon, same, free, many, YAKU, KIND, TAN, ONI, GOAL, LAST, quick, guess, step, worth, total, sim, BIT };
})(typeof window !== 'undefined' ? window : globalThis);
