// ゴーフィッシュ（4人）のルールとCPU。札 c = マーク*13 + 数
// 手：[相手, 数] 「この数の札をください」
(function (root) {
  'use strict';
  const N = 4, rk = (c) => c % 13, clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => rk(a) - rk(b) || a - b, cnt = (h, r) => h.reduce((a, c) => a + (rk(c) === r), 0);
  function start(opt) { const d = root.BGShuffle(opt.seed), S = { opt0: opt, h: [0, 1, 2, 3].map((p) => d.slice(p * 5, p * 5 + 5).sort(by)), pool: d.slice(20), bk: [[], [], [], []], turn: opt.seed % N, act: null, kn: [0, 1, 2, 3].map(() => new Array(13).fill(0)), no: [0, 1, 2, 3].map(() => new Array(13).fill(-1)), dr: [0, 0, 0, 0], tn: 0 }; for (let p = 0; p < N; p++) book(S, p); return S; }
  /** 4枚そろった数を場に出す。出した数を返す */
  function book(S, p) { const o = []; for (let r = 0; r < 13; r++) if (cnt(S.h[p], r) === 4) { S.h[p] = S.h[p].filter((c) => rk(c) !== r); S.bk[p].push(r); o.push(r); for (let q = 0; q < N; q++) S.kn[q][r] = 0; } return o; }
  const left = (S) => 13 - S.bk.reduce((a, b) => a + b.length, 0), over = (S) => (left(S) ? null : { score: S.bk.map((b) => b.length), rank: S.bk.map((b) => S.bk.filter((x) => x.length > b.length).length) });
  const idle = (S) => !S.h[S.turn].length || !targets(S, S.turn).length, actors = (S) => (over(S) || idle(S) ? [] : [S.turn]);
  const targets = (S, p) => [0, 1, 2, 3].filter((q) => q !== p && S.h[q].length);
  const ok = (S, p, m) => p === S.turn && !over(S) && Array.isArray(m) && m.length === 2 && m[0] !== p && m[0] >= 0 && m[0] < N && Number.isInteger(m[0]) && S.h[m[0]].length > 0 && Number.isInteger(m[1]) && cnt(S.h[p], m[1]) > 0;
  const pass = (S) => { for (let i = 0; i < N; i++) { S.turn = (S.turn + 1) % N; if (S.h[S.turn].length || S.pool.length) return; } };
  function apply(S0, p, m) {
    const S = clone(S0); S.tn++;
    if (p < 0) { const t = S.turn; if (S.pool.length) { const e = S.h[t].length; S.h[t].push(S.pool.pop()); S.h[t].sort(by); S.dr[t]++; S.act = { p: t, fill: 1, bk: book(S, t) }; if (e) pass(S); } else pass(S); return S; }   // 手札が無い人は1枚引いてから始める。聞く相手がいない人は1枚引いて終わる
    const [q, r] = m, g = S.h[q].filter((c) => rk(c) === r); S.act = { p, q, r, n: g.length }; S.kn[p][r] = Math.max(S.kn[p][r], 1); S.no[q][r] = S.dr[q];
    if (g.length) { S.h[q] = S.h[q].filter((c) => rk(c) !== r); S.h[p] = S.h[p].concat(g).sort(by); S.kn[q][r] = 0; S.kn[p][r] += g.length; S.act.bk = book(S, p); if (!S.h[p].length && !S.pool.length && left(S)) pass(S); return S; }
    S.kn[q][r] = 0; let again = false; if (S.pool.length) { const c = S.pool.pop(); S.h[p].push(c); S.h[p].sort(by); S.dr[p]++; S.act.drew = c; again = S.act.hit = rk(c) === r; if (again) S.kn[p][r]++; S.act.bk = book(S, p); } if (!again) pass(S); else if (!S.h[p].length && !S.pool.length && left(S)) pass(S); return S;
  }
  const auto = (S) => (!over(S) && idle(S) ? { m: 'fill', ms: 700 } : null);

  /* ── CPU：だれが何を持っていそうかを、これまでの会話から考える ── */
  function chance(S, p, q, r) { if (S.kn[q][r]) return 1; const mine = cnt(S.h[p], r), un = 4 - mine - [0, 1, 2, 3].reduce((a, x) => a + (x === p || x === q ? 0 : S.kn[x][r]), 0); if (un <= 0) return 0; const hid = S.pool.length + [0, 1, 2, 3].reduce((a, x) => a + (x === p ? 0 : S.h[x].length), 0), n = S.no[q][r] < 0 ? S.h[q].length : Math.min(S.h[q].length, S.dr[q] - S.no[q][r]); let z = 1; for (let i = 0; i < n; i++) z *= Math.max(0, hid - un - i) / Math.max(1, hid - i); return 1 - z; }
  function think(S, p, lv) {
    const T = targets(S, p), R = [...new Set(S.h[p].map(rk))], all = T.flatMap((q) => R.map((r) => [q, r])); if (lv === 1) return all[Math.floor(Math.random() * all.length)];
    let b = null; for (const [q, r] of all) { const m = cnt(S.h[p], r), sure = S.kn[q][r]; let v; if (lv === 2) v = (sure && Math.random() < 0.6 ? 1 : 0.3) + m * 0.1 + Math.random() * 0.35; else { const c = chance(S, p, q, r), k = Math.max(1, sure); v = c * (1 + (m + k > 3 ? 2 : (m + k) * 0.25)) + m * 0.02 - (S.kn[p][r] ? 0 : 0.12 * m * (1 - c)); v += Math.random() * 0.01; } if (!b || v > b[0]) b = [v, [q, r]]; } return b[1];
  }
  root.GoFish = { n: N, start, actors, ok, apply, auto, over, think, rk, cnt, targets, left, chance };
})(typeof window !== 'undefined' ? window : globalThis);
