// 花合わせ（3人）のルールとCPU。札は 0〜47（月 = c>>2、絵は lib/hana.js と同じ並び）
// 手：数字 札を出す／取る場札を選ぶ
(function (root) {
  'use strict';
  const N = 3, KIND = 'HSKKTSKKHSKKTSKKTSKKTSKKTSKKHTKKTSKKTSKKHTSKHKKK', PT = { H: 20, T: 10, S: 5, K: 1 }, pt = (c) => PT[KIND[c]], mon = (c) => c >> 2, clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => a - b, BASE = 88;
  const has = (g, L) => L.every((c) => g.includes(c)), TAN = [1, 5, 9, 13, 17, 21, 25, 33, 37];               // 雨のほかの短冊9枚
  // 名前、点、札、これがあると数えない役
  const YAKU = [['五光', 200, [0, 8, 28, 40, 44]], ['四光', 60, [0, 8, 28, 44], ['五光']], ['赤短', 40, [1, 5, 9]], ['青短', 40, [21, 33, 37]], ['七短', 40, 7], ['六短', 30, 6, ['七短']], ['表菅原', 30, [0, 4, 8]], ['のみ', 30, [8, 28, 32]], ['松桐坊主', 20, [0, 28, 44], ['五光', '四光']], ['猪鹿蝶', 20, [20, 24, 36]], ['花見で一杯', 20, [8, 32], ['のみ']], ['月見で一杯', 20, [28, 32], ['のみ']], ['草短', 20, [13, 17, 25]], ['藤島', 20, [12, 13, 14, 15]], ['雨島', 20, [40, 41, 42, 43]], ['桐島', 20, [44, 45, 46, 47]]];
  function yaku(g) { const o = [], nm = new Set(), n = g.filter((c) => TAN.includes(c)).length; for (const [a, v, L, ex] of YAKU) if ((typeof L === 'number' ? n >= L : has(g, L)) && !(ex || []).some((x) => nm.has(x))) { nm.add(a); o.push([a, v]); } return o; }
  const pts = (g) => g.reduce((a, c) => a + pt(c), 0), ysum = (g) => yaku(g).reduce((a, x) => a + x[1], 0), rounds = (o) => (o.long ? 6 : 3);
  function deal(S, opt) {
    for (let k = 0; ; k++) { const r = root.BGRand(opt.seed + S.deal * 7919 + k * 101 + 3); r(); const d = Array.from({ length: 48 }, (_, i) => i); for (let i = 47; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } const f = d.slice(21, 27), n = Array(12).fill(0); f.forEach((c) => n[mon(c)]++); if (n.includes(4)) continue;   // 場に同じ月が4枚なら、配り直し
      return Object.assign(S, { h: [0, 1, 2].map((p) => d.slice(p * 7, p * 7 + 7).sort(by)), f, pile: d.slice(27), g: [[], [], []], turn: (opt.seed + S.deal) % N, ph: 'play', card: -1, act: null, sum: null, tn: 0 }); }
  }
  const start = (opt) => { const S = { deal: 0, sc: [0, 0, 0], opt0: opt }; return deal(S, opt); }, actors = (S) => (S.ph === 'end' || S.ph === 'flip' ? [] : [S.turn]), same = (S, c) => S.f.filter((x) => mon(x) === mon(c));
  const ok = (S, p, m) => actors(S).includes(p) && Number.isInteger(m) && (S.ph === 'play' ? S.h[p].includes(m) : same(S, S.card).includes(m));   // ph：play 手札から、pick1・pick2 どちらを取るか、flip 山からめくる
  /** 札 c を場に出したときに取れる札。2枚あるときだけ、選んでもらう */
  function put(S, p, c, got) {
    const L = same(S, c), from = S.ph === 'flip' || S.ph === 'pick2' ? 1 : 0; if (L.length === 2 && got === undefined) { S.card = c; S.ph = from ? 'pick2' : 'pick1'; return false; }
    const t = got !== undefined ? [got] : L; S.f = S.f.filter((x) => !t.includes(x)); if (t.length) S.g[p].push(c, ...t); else S.f.push(c); S.act = { p, c, t, from }; S.card = -1; return true;
  }
  function done(S, p) { S.tn++; if (S.tn < 21) { S.turn = (p + 1) % N; S.ph = 'play'; return S; } S.ph = 'end'; const v = S.g.map(pts), y = S.g.map(yaku), ys = S.g.map(ysum), add = v.map((x, q) => x - BASE + ys[q] * N - ys.reduce((a, b) => a + b, 0)); S.sum = { v, y, ys, add }; S.sc = S.sc.map((x, q) => x + add[q]); return S; }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { if (m === 'next') { S.deal++; return deal(S, S.opt0); } const c = S.pile.pop(), q = S.turn; if (put(S, q, c)) done(S, q); return S; }      // 'flip'
    if (S.ph === 'play') { S.h[p] = S.h[p].filter((c) => c !== m); if (put(S, p, m)) S.ph = 'flip'; return S; }
    const two = S.ph === 'pick2'; put(S, p, S.card, m); if (two) return done(S, p); S.ph = 'flip'; return S;
  }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null), auto = (S) => (S.ph === 'flip' ? { m: 'flip', ms: 750 } : S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  const W0 = { yaku: 1, block: 0.6, give: 0.5, risk: 1 };
  /** 札 c の値打ち：札の点＋自分の役の近さ＋相手の役をじゃまする値打ち */
  function worth(S, p, c, W) {
    let v = pt(c); if (!W.yaku && !W.block) return v; for (const [, y, L] of YAKU) { if (typeof L === 'number') { if (L === 6 && TAN.includes(c)) for (let q = 0; q < N; q++) { const n = S.g[q].filter((x) => TAN.includes(x)).length; v += (q === p ? W.yaku : W.block * 0.5) * (n > 3 ? 15 : n * 1.5); } continue; } if (!L.includes(c)) continue;
      for (let q = 0; q < N; q++) { const mine = L.filter((x) => S.g[q].includes(x)).length, dead = L.some((x) => S.g.some((g, r) => r !== q && g.includes(x))); if (dead) continue; const left = L.length - mine; v += (q === p ? W.yaku * 2 : W.block) * y * (left === 1 ? 0.8 : left === 2 ? 0.25 : left === 3 ? 0.08 : 0.03); } }
    return v;
  }
  function think(S, p, lv, opt, o) {
    const W = (o && o.W) || (lv > 2 ? W0 : { yaku: 0, block: 0, give: 0, risk: 0 }), w = (c) => worth(S, p, c, W); if (S.ph !== 'play') { const L = same(S, S.card); return L.sort((a, b) => w(b) - w(a))[0]; }
    if (lv === 1 && Math.random() < 0.3) return S.h[p][Math.floor(Math.random() * S.h[p].length)]; const seen = new Set(S.h[p].concat(S.f, ...S.g)); let b = null;
    for (const c of S.h[p]) { const L = same(S, c); let v; if (L.length) { const t = L.length === 2 ? [L.slice().sort((x, y) => w(y) - w(x))[0]] : L; v = w(c) + t.reduce((a, x) => a + w(x), 0); if (W.risk && L.length === 1 && S.h[p].filter((x) => mon(x) === mon(c)).length === 3) v -= 6; } else { let un = 0; for (let k = 0; k < 4; k++) if (!seen.has(mon(c) * 4 + k)) un++; v = -w(c) * W.give * (un ? 0.6 + un * 0.2 : 0) - 2 + (S.h[p].some((x) => x !== c && mon(x) === mon(c)) ? 5 : 0); } v += Math.random() * 0.01; if (!b || v > b[0]) b = [v, c]; }
    return b[1];
  }
  root.HanaAwase = { n: N, start, actors, ok, apply, auto, over, think, yaku, pts, ysum, pt, mon, same, rounds, YAKU, KIND, TAN, BASE, W0, worth };
})(typeof window !== 'undefined' ? window : globalThis);
