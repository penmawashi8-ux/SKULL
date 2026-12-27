// トリックを取り合う4人用トランプ（ハーツ・スペード）のルールとCPU。
// 札 c = マーク*13 + 数（マーク 0♠1♥2♦3♣、数 0=A…12=K）。強さは A がいちばん上。
(function (root) {
  'use strict';
  const su = (c) => (c / 13) | 0, st = (c) => (c % 13 + 12) % 13, QS = 11, C2 = 40;
  const by = (a, b) => [0, 1, 3, 2][su(a)] - [0, 1, 3, 2][su(b)] || st(b) - st(a);      // 手札の並べ方（黒赤黒赤）
  const clone = (S) => JSON.parse(JSON.stringify(S));
  const winner = (t, tr) => { let w = 0; for (let i = 1; i < t.length; i++) { const a = t[w][1], b = t[i][1]; if (su(b) === su(a) ? st(b) > st(a) : su(b) === tr) w = i; } return t[w][0]; };
  const pts = (c) => (su(c) === 1 ? 1 : c === QS ? 13 : 0);

  /** 見えていない札 rest を、need[席] 枚ずつ配ってみる。allow(席, 札) が偽なら、その席には行かない */
  root.BGGuess = function (rest, need, allow, rnd) {
    rnd = rnd || Math.random; const N = need.length;
    for (let t = 0; t < 14; t++) {
      const free = t > 11, n = need.slice(), G = n.map(() => []), can = (q, c) => n[q] > 0 && (free || allow(q, c)); let bad = false;
      const a = rest.map((c) => { let k = rnd(); for (let q = 0; q < N; q++) if (n[q] && allow(q, c)) k++; return [c, k]; }).sort((x, y) => x[1] - y[1]);
      for (const [c] of a) { let tot = 0; for (let q = 0; q < N; q++) if (can(q, c)) tot += n[q]; if (!tot) { bad = true; break; } let r = rnd() * tot; for (let q = 0; q < N; q++) if (can(q, c)) { r -= n[q]; if (r < 0) { G[q].push(c); n[q]--; break; } } }
      if (!bad) return G;
    }
    return null;
  };

  root.BGTrick = function (kind) {
    const HE = kind === 'hearts', TR = HE ? -1 : 0, limit = (o) => (HE ? (o.long ? 100 : 50) : o.long ? 500 : 200);
    function deal(S, opt) {
      const d = root.BGShuffle(opt.seed + S.deal * 7919); S.h = [0, 1, 2, 3].map((p) => d.slice(p * 13, p * 13 + 13).sort(by));
      Object.assign(S, { t: [], last: null, br: false, k: 0, won: [0, 0, 0, 0], got: [0, 0, 0, 0], seen: [], no: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), sum: null });
      if (HE) { S.dir = [1, 3, 2, 0][S.deal % 4]; S.ps = [null, null, null, null]; S.in = null; S.ph = S.dir ? 'pass' : 'play'; if (!S.dir) S.turn = S.h.findIndex((h) => h.includes(C2)); }
      else { S.ph = 'bid'; S.bid = [null, null, null, null]; S.turn = (S.deal + 1) % 4; }
      return S;
    }
    const start = (opt) => deal({ deal: 0, sc: HE ? [0, 0, 0, 0] : [0, 0], bag: [0, 0] }, opt);
    const actors = (S) => (S.ph === 'pass' ? [0, 1, 2, 3].filter((p) => !S.ps[p]) : S.ph === 'end' ? [] : [S.turn]);
    /** 出せる札。h 手札、t 場、br そのマークで始めてよくなったか、k 何トリック目か */
    function plays(h, t, br, k) {
      if (t.length) { const f = h.filter((c) => su(c) === su(t[0][1])); if (f.length) return f; if (HE && k === 0) { const g = h.filter((c) => !pts(c)); return g.length ? g : h; } return h; }
      if (HE && k === 0) return h.includes(C2) ? [C2] : h; if (br) return h; const g = h.filter((c) => su(c) !== (HE ? 1 : 0)); return g.length ? g : h;
    }
    function ok(S, p, m) {
      if (S.ph === 'pass') return Array.isArray(m) && m.length === 3 && new Set(m).size === 3 && m.every((c) => S.h[p].includes(c)) && !S.ps[p];
      if (S.ph === 'bid') return Number.isInteger(m) && m >= 0 && m <= 13 && S.bid[p] === null && S.turn === p;
      return S.ph === 'play' && S.turn === p && plays(S.h[p], S.t, S.br, S.k).includes(m);
    }
    function apply(S0, p, m) {
      const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); }
      if (S.ph === 'pass') {
        S.ps[p] = m.slice(); if (S.ps.every(Boolean)) { for (let q = 0; q < 4; q++) S.h[q] = S.h[q].filter((c) => !S.ps[q].includes(c)); S.in = [0, 1, 2, 3].map((q) => S.ps[(q + 4 - S.dir) % 4]); for (let q = 0; q < 4; q++) S.h[q] = S.h[q].concat(S.in[q]).sort(by); S.ph = 'play'; S.turn = S.h.findIndex((h) => h.includes(C2)); }
        return S;
      }
      if (S.ph === 'bid') { S.bid[p] = m; S.turn = (p + 1) % 4; if (S.bid.every((b) => b !== null)) { S.ph = 'play'; S.turn = (S.deal + 1) % 4; } return S; }
      S.h[p] = S.h[p].filter((c) => c !== m); if (S.t.length && su(m) !== su(S.t[0][1])) S.no[p][su(S.t[0][1])] = 1; S.last = null; S.t.push([p, m]); S.seen.push(m); if (su(m) === (HE ? 1 : 0)) S.br = true;
      if (S.t.length < 4) { S.turn = (p + 1) % 4; return S; }
      const w = winner(S.t, TR); S.won[w]++; S.got[w] += S.t.reduce((a, x) => a + pts(x[1]), 0); S.last = { t: S.t, w }; S.t = []; S.turn = w; S.k++; if (S.k === 13) settle(S); return S;
    }
    function points(S) {                                    // この配りの点
      if (HE) { const m = S.got.indexOf(26); return m < 0 ? S.got.slice() : S.got.map((_, p) => (p === m ? 0 : 26)); }
      return [0, 1].map((a) => { let v = 0, need = 0, got = 0, bags = 0; for (const p of [a, a + 2]) { if (S.bid[p] === 0) { v += S.won[p] ? -100 : 100; bags += S.won[p]; } else { need += S.bid[p]; got += S.won[p]; } } if (need) { if (got >= need) { v += need * 10; bags += got - need; } else v -= need * 10; } else bags += got; return { v, bags }; });
    }
    function settle(S) {
      S.ph = 'end'; const x = points(S);
      if (HE) { S.sum = { add: x, moon: S.got.indexOf(26) }; S.sc = S.sc.map((v, p) => v + x[p]); return; }
      S.sum = { add: [], bags: x.map((y) => y.bags), pen: [0, 0] }; for (const a of [0, 1]) { let v = x[a].v + x[a].bags; S.bag[a] += x[a].bags; if (S.bag[a] >= 10) { S.bag[a] -= 10; v -= 100; S.sum.pen[a] = 1; } S.sum.add[a] = v; S.sc[a] += v; }
    }
    function over(S) {
      if (S.ph !== 'end') return null; const L = limit(S.opt0);
      if (HE) { if (Math.max(...S.sc) < L) return null; return { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x < v).length) }; }
      if (S.sc[0] === S.sc[1] || (Math.max(...S.sc) < L && Math.min(...S.sc) > -L)) return null; const w = S.sc[0] > S.sc[1] ? 0 : 1; return { score: [0, 1, 2, 3].map((p) => S.sc[p % 2]), rank: [0, 1, 2, 3].map((p) => (p % 2 === w ? 0 : 1)), team: w };
    }

    /* ── CPU ── */
    let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)];
    const hi = (a) => a.reduce((x, y) => (st(y) > st(x) ? y : x)), lo = (a) => a.reduce((x, y) => (st(y) < st(x) ? y : x));
    /** 手早い打ち方。先のことを想像するときにも、これで最後まで打ってみる */
    function quick(h, t, br, k, p, X) {
      const L = plays(h, t, br, k); if (L.length === 1) return L[0];
      if (HE) {
        if (!t.length) { const g = L.filter((c) => !(su(c) === 0 && st(c) >= 10 && !X.q)); const a = g.length ? g : L; return rnd() < 0.7 ? lo(a) : pick(a); }
        const s = su(t[0][1]), top = st(t.filter((x) => su(x[1]) === s).map((x) => x[1]).reduce((a, b) => (st(b) > st(a) ? b : a)));
        if (su(L[0]) === s) { const u = L.filter((c) => st(c) < top); if (s === 0 && L.includes(QS) && top > 10) return QS; if (t.length === 3 && !t.some((x) => pts(x[1])) ) { const z = L.filter((c) => c !== QS); return z.length ? hi(z) : L[0]; } if (u.length) return hi(u); const z = L.filter((c) => c !== QS); return z.length ? (t.length === 3 ? hi(z) : lo(z)) : L[0]; }
        if (L.includes(QS)) return QS; if (!X.q) { const z = L.filter((c) => su(c) === 0 && st(c) > 10); if (z.length) return hi(z); } const q = L.filter((c) => su(c) === 1); return q.length ? hi(q) : hi(L);
      }
      const nil = X.bid[p] === 0, mate = (p + 2) % 4, need = nil ? false : X.bid[mate] === 0 ? X.won[p] < X.bid[p] : X.won[p] + X.won[mate] < X.bid[p] + X.bid[mate];
      if (!t.length) return nil ? lo(L) : need ? (rnd() < 0.6 ? hi(L) : pick(L)) : lo(L);
      const w = winner(t, 0), wc = t.find((x) => x[0] === w)[1], beat = L.filter((c) => (su(c) === su(wc) ? st(c) > st(wc) : su(c) === 0)), rest = L.filter((c) => !beat.includes(c));
      if (nil) return rest.length ? hi(rest) : lo(beat);
      if (w === mate && X.bid[mate] !== 0 && (st(wc) > 8 || t.length === 3)) return rest.length ? lo(rest) : lo(beat);
      if (beat.length && (need || (w === mate && X.bid[mate] === 0))) { const n = beat.filter((c) => su(c) !== 0); return n.length ? (t.length === 3 ? lo(n) : hi(n)) : lo(beat); }
      return rest.length ? (need ? lo(rest) : hi(rest)) : lo(beat);
    }
    /** 見えていない札を、分かっていることに合うように配ってみる */
    function guess(S, p) {
      const seen = new Set(S.seen.concat(S.h[p])), H = [0, 1, 2, 3].map((q) => (q === p ? S.h[p].slice() : [])), need = S.h.map((h, q) => (q === p ? 0 : h.length));
      if (HE && S.in && S.dir) { const to = (p + S.dir) % 4; for (const c of S.ps[p]) if (!seen.has(c)) { H[to].push(c); need[to]--; seen.add(c); } }
      const rest = []; for (let c = 0; c < 52; c++) if (!seen.has(c)) rest.push(c);
      for (let t = 0; t < 12; t++) {
        const n = need.slice(), G = H.map((h) => h.slice()); let bad = false; const a = rest.map((c) => [c, [0, 1, 2, 3].filter((q) => q !== p && (t > 9 || !S.no[q][su(c)])).length + rnd()]).sort((x, y) => x[1] - y[1]);
        for (const [c] of a) { let tot = 0; for (let q = 0; q < 4; q++) if (n[q] && (t > 9 || !S.no[q][su(c)])) tot += n[q]; if (!tot) { bad = true; break; } let r = rnd() * tot; for (let q = 0; q < 4; q++) if (n[q] && (t > 9 || !S.no[q][su(c)])) { r -= n[q]; if (r < 0) { G[q].push(c); n[q]--; break; } } }
        if (!bad) return G;
      }
      return S.h.map((h) => h.slice());
    }
    function rollout(S, G, p, c) {
      const h = G.map((x) => x.slice()), X = { q: S.seen.includes(QS), won: S.won.slice(), bid: S.bid }, got = S.got.slice(); let t = S.t.map((x) => x), br = S.br, k = S.k, cur = p, m = c;
      for (;;) {
        h[cur].splice(h[cur].indexOf(m), 1); t.push([cur, m]); if (m === QS) X.q = true; if (su(m) === (HE ? 1 : 0)) br = true;
        if (t.length === 4) { const w = winner(t, TR); X.won[w]++; for (const x of t) got[w] += pts(x[1]); t = []; k++; cur = w; if (k === 13) break; } else cur = (cur + 1) % 4;
        m = quick(h[cur], t, br, k, cur, X);
      }
      if (HE) { const o = got.indexOf(26); if (o === p) return 24; if (o >= 0) return -26; return -got[p]; }
      const y = points({ bid: S.bid, won: X.won }), a = p % 2; return y[a].v - y[a].bags * 7 - y[a ^ 1].v * 0.6;
    }
    function passing(h, lv) {
      if (lv === 1) return h.slice().sort(() => rnd() - 0.5).slice(0, 3); const n = [0, 1, 2, 3].map((s) => h.filter((c) => su(c) === s).length), low = h.filter((c) => su(c) === 0 && st(c) < 10).length;
      return h.map((c) => { const s = su(c); let v = st(c); if (s === 0) v = c === QS ? (low < 4 ? 40 : 3) : st(c) > 10 ? (low < 4 ? 30 : 2) : -5; else if (s === 1) v = st(c) + 3; else v = st(c) + (n[s] <= 3 ? 5 : 0); return [v, c]; }).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
    }
    /** 何回勝てそうか（スペードの宣言） */
    function bidding(S, p, lv) {
      const h = S.h[p]; let v = 0; const n = [0, 1, 2, 3].map((s) => h.filter((c) => su(c) === s));
      for (const s of [1, 2, 3]) { const r = n[s].map(st), l = r.length; if (r.includes(12)) v += l < 7 ? 0.95 : 0.6; if (r.includes(11) && l > 1) v += l < 6 ? 0.7 : 0.35; if (r.includes(10) && l > 2 && l < 6) v += 0.25; }
      const t = n[0].map(st), l = t.length; if (t.includes(12)) v += 1; if (t.includes(11)) v += l > 1 ? 0.95 : 0.5; if (t.includes(10)) v += l > 2 ? 0.8 : 0.3; if (t.includes(9)) v += l > 3 ? 0.5 : 0.1; v += Math.max(0, l - 3) * 0.75; for (const s of [1, 2, 3]) if (n[s].length < 2 && l > 1 && l < 5) v += n[s].length ? 0.3 : 0.6;
      if (lv === 1) v += rnd() * 2 - 1; const mate = S.bid[(p + 2) % 4];
      if (lv > 1 && v < 1.15 && l < 4 && !t.some((x) => x > 8) && mate !== 0 && n.every((x, s) => !s || !x.length || Math.min(...x.map(st)) < 4)) return 0;
      return Math.max(1, Math.min(13, Math.round(v * 0.96)));
    }
    function think(S, p, lv, opt, o) {
      if (o && o.rnd) rnd = o.rnd; if (S.ph === 'pass') return passing(S.h[p], lv); if (S.ph === 'bid') return bidding(S, p, lv);
      const L = plays(S.h[p], S.t, S.br, S.k), X = { q: S.seen.includes(QS), won: S.won, bid: S.bid }; if (L.length === 1) return L[0];
      if (lv === 1) return rnd() < 0.35 ? pick(L) : quick(S.h[p], S.t, S.br, S.k, p, X); if (lv === 2 && !(o && o.w)) o = { w: 6 };
      const W = (o && o.w) || 400, end = Date.now() + 450, v = L.map(() => 0); let i = 0; for (; i < W && ((o && o.w) || Date.now() < end); i++) { const G = guess(S, p); L.forEach((c, j) => { v[j] += rollout(S, G, p, c); }); }
      if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i])); return L[v.indexOf(Math.max(...v))];
    }
    const wrap = (opt) => { const S = start(opt); S.opt0 = opt; return S; };
    return { n: 4, start: wrap, actors, ok, apply, auto: (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null), over, think, plays, limit, su, st, QS, pts, points, bidding, winner };
  };
})(typeof window !== 'undefined' ? window : globalThis);
