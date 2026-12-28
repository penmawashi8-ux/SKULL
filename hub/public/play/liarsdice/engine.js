// ライアーズダイス（4〜6人）のルールとCPU。1人5個のさいころを、かくしてふる
// 手：'b個数-目' 宣言する、'L' うそだ！
(function (root) {
  'use strict';
  const N = 4, clone = (S) => JSON.parse(JSON.stringify(S)), sum = (a) => a.reduce((x, y) => x + y, 0);
  function roll(S) { const r = root.BGRand(S.opt0.seed + S.deal * 7919 + 5); r(); S.d = S.n.map((k) => Array.from({ length: k }, () => 1 + Math.floor(r() * 6)).sort()); S.bid = null; S.who = -1; S.log = []; S.ph = 'play'; S.sum = null; return S; }
  const dice = (o) => (o.few ? 3 : 5), start = (opt) => roll({ deal: 0, n: Array(opt.n || N).fill(dice(opt)), out: [], turn: opt.seed % (opt.n || N), opt0: opt }), wild = (S, f) => f !== 1 && !S.opt0.plain;
  const actors = (S) => (S.ph === 'end' ? [] : [S.turn]), total = (S) => sum(S.n);
  /** 目 f（と、なんにでもなる1）が、いくつあるか */
  const count = (S, f) => S.d.reduce((a, h) => a + h.filter((x) => x === f || (wild(S, f) && x === 1)).length, 0);
  function ok(S, p, m) { if (S.ph === 'end' || p !== S.turn || typeof m !== 'string') return false; if (m === 'L') return !!S.bid; const x = /^b(\d+)-([1-6])$/.exec(m); if (!x) return false; const q = +x[1], f = +x[2]; if (q < 1 || q > total(S)) return false; return !S.bid || q > S.bid[0] || (q === S.bid[0] && f > S.bid[1]); }
  function next(S, p) { do p = (p + 1) % S.n.length; while (!S.n[p]); return p; }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return roll(S); }
    if (m !== 'L') { const x = m.slice(1).split('-').map(Number); S.bid = x; S.who = p; S.log.push([p, x[0], x[1]]); S.turn = next(S, p); return S; }
    const c = count(S, S.bid[1]), lie = c < S.bid[0], w = lie ? S.who : p; S.n[w]--; S.sum = { by: p, who: S.who, bid: S.bid, c, lie, w, gone: !S.n[w] }; if (!S.n[w]) S.out.push(w); S.ph = 'end'; S.turn = S.n[w] ? w : next(S, w); return S;                                     // 負けた人が、次の最初
  }
  const over = (S) => (S.ph === 'end' && S.n.filter((x) => x).length === 1 ? { score: S.n, rank: S.n.map((v, p) => (v ? 0 : S.n.length - 1 - S.out.indexOf(p))) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  /** n 個のうち k 個以上が当たる見込み（1個が当たる見込みは q） */
  function atleast(n, k, q) { if (k <= 0) return 1; if (k > n) return 0; let s = 0, c = 1; for (let i = 0; i <= n; i++) { if (i >= k) s += c * q ** i * (1 - q) ** (n - i); c = c * (n - i) / (i + 1); } return s; }
  /** p から見て、「目 f が q 個以上」が本当の見込み。trust：前に宣言した人の話を、どれだけ信じるか */
  function real(S, p, q, f, trust) {
    const mine = S.d[p].filter((x) => x === f || (wild(S, f) && x === 1)).length, base = wild(S, f) ? 1 / 3 : 1 / 6; let need = q - mine; const un = total(S) - S.n[p]; if (need <= 0) return 1; if (!trust) return atleast(un, need, base);
    let bonus = 0; const seen = {}; for (const [w, , g] of S.log) if (w !== p && g === f && S.n[w]) seen[w] = 1; for (const w in seen) bonus += Math.min(trust, S.n[w] * (1 - base)); return atleast(un, need, Math.min(0.9, base + bonus / un));
  }
  const W0 = { call: 0.42, trust: 1.2, bluff: 0.04, safe: 0.5 };
  function think(S, p, lv, opt, o) {
    const W = (o && o.W) || W0, T = total(S), tr = lv > 2 ? W.trust : lv === 2 ? 0.5 : 0, L = []; const now = S.bid ? real(S, p, S.bid[0], S.bid[1], tr) : 1;
    if (S.bid && now < (lv === 1 ? 0.35 : lv === 2 ? 0.4 : W.call)) return 'L';
    for (let q = S.bid ? S.bid[0] : 1; q <= Math.min(T, (S.bid ? S.bid[0] : Math.ceil(T / 3)) + 2); q++) for (let f = 1; f < 7; f++) if (ok(S, p, 'b' + q + '-' + f)) { const mine = S.d[p].filter((x) => x === f || (wild(S, f) && x === 1)).length; L.push({ q, f, r: real(S, p, q, f, tr), mine }); }
    if (!L.length) return 'L'; const z = (x) => { let v = x.r + x.mine * 0.03 + Math.random() * (lv === 1 ? 0.3 : 0.04); if (lv > 1) v -= Math.max(0, x.r - 0.8) * 0.9; if (lv > 2) v -= Math.abs(x.r - W.safe) * 0.25; return v; };   // 高すぎも低すぎもしない、もっともらしい宣言
    if (lv > 2 && Math.random() < W.bluff) { const B = L.filter((x) => x.r > 0.25 && x.r < 0.6); if (B.length) { const x = B[Math.floor(Math.random() * B.length)]; return 'b' + x.q + '-' + x.f; } }
    const b = L.map((x) => [z(x), x]).sort((x, y) => y[0] - x[0])[0][1]; if (S.bid && lv > 1 && b.r < 1 - now) return 'L'; return 'b' + b.q + '-' + b.f;
  }
  root.LiarsDice = { n: N, start, actors, ok, apply, auto, over, think, count, total, wild, real, atleast, next, dice, W0 };
})(typeof window !== 'undefined' ? window : globalThis);
