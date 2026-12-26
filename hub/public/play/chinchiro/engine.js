// チンチロリン（さいころ3つ）のルールとCPU。4人で、親は1回ごとに回る。点だけで競う
(function (root) {
  'use strict';
  const N = 4, clone = (S) => JSON.parse(JSON.stringify(S)), rounds = (o) => (o.long ? 16 : 8);
  /** 出た目の意味。k: storm アラシ、sigo 4・5・6、hifu 1・2・3、pt ふつうの目、none 目なし。s は強さ、x は点の倍率 */
  function read(d) { const a = d.slice().sort(); if (a[0] === a[2]) return { k: 'storm', v: a[0], s: 100 + (a[0] === 1 ? 7 : a[0]), x: 3 }; const j = a.join(''); if (j === '456') return { k: 'sigo', v: 0, s: 50, x: 2 }; if (j === '123') return { k: 'hifu', v: 0, s: -10, x: 2 }; if (a[0] === a[1]) return { k: 'pt', v: a[2], s: a[2], x: 1 }; if (a[1] === a[2]) return { k: 'pt', v: a[0], s: a[0], x: 1 }; return { k: 'none', v: 0, s: 0, x: 1 }; }
  /** 子の結果 c が親の結果 d から受け取る点（負なら払う） */
  function pay(c, d) { if (d.k === 'storm' || d.k === 'sigo') return -d.x; if (d.k === 'hifu') return 2; if (d.k === 'none' || (d.k === 'pt' && d.v === 1)) return 1; if (d.k === 'pt' && d.v === 6) return -1; if (c.k === 'hifu') return -2; if (c.s === d.s) return 0; return c.s > d.s ? c.x : -1; }
  /** 親の結果だけで、全員の勝ち負けが決まるか */
  const flat = (d) => d.k !== 'pt' || d.v === 1 || d.v === 6;
  function deal(S, opt) { S.d = (opt.seed + S.deal) % N; S.turn = S.d; S.ph = 'roll'; S.n = 0; S.dice = null; S.res = [null, null, null, null]; S.all = [null, null, null, null]; S.sum = null; S.act = null; return S; }
  const start = (opt) => deal({ deal: 0, sc: [0, 0, 0, 0], k: 0, opt0: opt }, opt), actors = (S) => (S.ph === 'end' ? [] : [S.turn]);
  const ok = (S, p, m) => p === S.turn && (S.ph === 'roll' ? m === 'r' : S.ph === 'pick' && (m === 'r' || m === 'k'));
  function settle(S) { S.ph = 'end'; const add = [0, 0, 0, 0], d = S.res[S.d]; for (let p = 0; p < N; p++) if (p !== S.d) { const v = pay(S.res[p] || { k: 'pt', v: 0, s: 0, x: 1 }, d); add[p] = v; add[S.d] -= v; } S.sum = { add, flat: flat(d) }; S.sc = S.sc.map((v, p) => v + add[p]); return S; }
  function fix(S) { const p = S.turn; S.res[p] = read(S.dice); if (p === S.d && flat(S.res[p])) return settle(S); const q = (p + 1) % N; if (q === S.d) return settle(S); S.turn = q; S.n = 0; S.ph = 'roll'; return S; }
  function apply(S0, p, m) {
    const S = clone(S0); if (S.ph === 'end') { S.deal++; return deal(S, S.opt0); } const t = S.turn; S.act = [t, m]; if (m === 'k') return fix(S);
    const r = root.BGRand(S.opt0.seed + S.k * 7919 + 77); r(); S.k++; S.n++; S.dice = [0, 0, 0].map(() => 1 + Math.floor(r() * 6)); S.all[t] = S.dice; const v = read(S.dice); if (S.n >= 3) return fix(S); if (v.k === 'none') { S.ph = 'roll'; return S; } if (v.k !== 'pt' || S.opt0.pure) return fix(S); S.ph = 'pick'; return S;
  }
  const over = (S) => (S.ph === 'end' && S.deal + 1 >= rounds(S.opt0) ? { score: S.sc, rank: S.sc.map((v) => S.sc.filter((x) => x > v).length) } : null), auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── 平均の点を、216通りの目から正確に計算する ── */
  const ONE = (() => { const m = new Map(); for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) for (let c = 1; c < 7; c++) { const r = read([a, b, c]), k = r.k + r.v; if (!m.has(k)) m.set(k, { r, n: 0 }); m.get(k).n++; } return [...m.values()]; })(), NONE = { k: 'none', v: 0, s: 0, x: 1 };
  /** 親の結果 d に対して、子があと n 回ふれるときの平均の点。pure ならふり直さない */
  function child(d, n, pure) { if (!n) return pay(NONE, d); const nx = child(d, n - 1, pure); let v = 0; for (const { r, n: w } of ONE) { const now = pay(r, d); v += w * (r.k === 'none' ? nx : r.k === 'pt' && !pure && n > 1 ? Math.max(now, nx) : now); } return v / 216; }
  const kid = {}, vs = (d, pure) => { const k = d.k + d.v + pure; return k in kid ? kid[k] : (kid[k] = child(d, 3, pure)); };
  /** 親が、あと n 回ふれるときの、子1人あたりの平均の点 */
  function boss(n, pure) { if (!n) return -vs(NONE, pure); const nx = boss(n - 1, pure); let v = 0; for (const { r, n: w } of ONE) { const now = -vs(r, pure); v += w * (r.k === 'none' ? nx : r.k === 'pt' && !pure && n > 1 ? Math.max(now, nx) : now); } return v / 216; }
  function think(S, p, lv, opt, o) { if (S.ph === 'roll') return 'r'; const r = read(S.dice), rnd = (o && o.rnd) || Math.random; if (lv === 1 || (lv === 2 && rnd() < 0.5)) return rnd() < 0.5 ? 'k' : 'r'; if (lv === 2) return r.v >= 4 ? 'k' : 'r'; const n = 3 - S.n; return p === S.d ? (-vs(r, false) >= boss(n, false) ? 'k' : 'r') : pay(r, S.res[S.d]) >= child(S.res[S.d], n, false) ? 'k' : 'r'; }
  root.Chinchiro = { n: N, start, actors, ok, apply, auto, over, think, read, pay, flat, child, boss, vs, ONE, NONE, rounds };
})(typeof window !== 'undefined' ? window : globalThis);
