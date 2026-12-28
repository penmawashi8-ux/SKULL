// ダウト（4〜6人）のルールとCPU。札 c = マーク*13 + 数（0=A…12=K）
// 手：'p12' 札を伏せて出す（数は順番で決まっている）、'D' ダウト、'no' 信じる。-1 の 'go' は、だれも言わないまま時間切れ
(function (root) {
  'use strict';
  const N = 4, LAPS = 30, MAX = LAPS * N, rk = (c) => c % 13, clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => rk(a) - rk(b) || a - b;
  function start(opt) { const n = opt.n || N, d = root.BGShuffle(opt.seed), t = opt.seed % n, z = () => Array(n).fill(0); let i = 0;   // 割り切れないときは、先に出す人から1枚ずつ多い
    return { opt0: opt, h: z().map((_, p) => d.slice(i, i += Math.floor(52 / n) + ((p - t + n) % n < 52 % n ? 1 : 0)).sort(by)), pile: [], num: 0, turn: t, ph: 'play', ask: [], tn: 0, sum: null, by: -1, miss: z(), hit: z(), kn: z().map(() => []) }; }
  const actors = (S) => (over(S) ? [] : S.ph === 'play' ? [S.turn] : S.ask);
  function ok(S, p, m) { if (!actors(S).includes(p) || typeof m !== 'string') return false; return S.ph === 'call' ? m === 'D' || m === 'no' : /^p\d+$/.test(m) && S.h[p].includes(+m.slice(1)); }
  function next(S) { S.ph = 'play'; S.ask = []; S.turn = (S.by + 1) % S.h.length; S.num = (S.num + 1) % 13; S.tn++; return S; }
  function apply(S0, p, m) {
    const S = clone(S0); if (m === 'go' || m === 'no') { S.ask = m === 'go' ? [] : S.ask.filter((q) => q !== p); return S.ask.length ? S : next(S); }
    if (m === 'D') {                                              // 最後の1枚を表にする。うそなら出した人、本当なら言った人が、山を全部引き取る
      const c = S.pile[S.pile.length - 1][1], lie = rk(c) !== S.num, w = lie ? S.by : p; S.sum = { by: S.by, who: p, c, num: S.num, lie, n: S.pile.length, w, tn: S.tn }; S.h[w] = S.h[w].concat(S.pile.map((x) => x[1])).sort(by); (lie ? S.hit : S.miss)[p]++;
      for (const [q, x] of S.pile) if (q !== w) S.kn[q].push([w, x]); S.pile = []; return next(S);
    }
    const c = +m.slice(1); S.h[p] = S.h[p].filter((x) => x !== c); S.pile.push([p, c]); S.by = p; S.ph = 'call'; S.ask = S.h.slice(1).map((_, i) => (p + i + 1) % S.h.length); for (const k of S.kn) for (let i = k.length; i--;) if (k[i][1] === c) k.splice(i, 1); return S;
  }
  function over(S) { if (S.ph !== 'play') return null; const w = S.h.findIndex((h) => !h.length); if (w < 0 && S.tn < LAPS * S.h.length) return null; const n = S.h.map((h) => h.length); return { score: n, rank: n.map((v) => n.filter((x) => x < v).length) }; }
  const auto = (S) => (S.ph === 'call' ? { m: 'go', ms: S.opt0.slow ? 20000 : 7000, key: S.tn } : null);

  /* ── CPU。自分の手札・自分が出した札・自分の札を引き取った人のことだけを使う ── */
  const C = (n, k) => { let v = 1; for (let i = 0; i < k; i++) v = v * (n - i) / (i + 1); return v; };
  /** 出した人が、その数を1枚は持っていた見込み */
  function has(S, me) {
    const r = S.num, q = S.by, out = S.pile.filter((x) => x[0] === me && rk(x[1]) === r).length, mine = S.h[me].filter((c) => rk(c) === r).length, k = S.kn[me].filter((x) => x[0] !== me && rk(x[1]) === r); if (k.some((x) => x[0] === q)) return 1;
    const left = 4 - out - mine - k.length, un = 52 - S.h[me].length - S.pile.filter((x) => x[0] === me).length - k.length, n = S.h[q].length + 1; if (left <= 0) return 0; if (n >= un) return 1; return 1 - C(un - left, n) / C(un, n);
  }
  const W0 = { th: 0.85, last: 0.9, big: 0, far: 1, bluff: 0 };   // th：これより「持っていない見込み」が高ければダウト。山1枚ごとに big だけ慎重に。相手があと少しなら last まで下げる
  // 「ふつう」は、最後の1枚を見のがすことがある（みんなが必ず言うと、いつまでも終わらない）
  function think(S, p, lv, opt, o) {
    const W = (o && o.W) || W0, h = S.h[p];
    if (S.ph === 'call') { const no = 1 - has(S, p), n = S.h[S.by].length; if (lv === 1) return (no === 1 && Math.random() < 0.8) || Math.random() < 0.05 ? 'D' : 'no'; if (n === 0) return lv > 2 || no === 1 || Math.random() < 0.25 ? 'D' : 'no'; if (lv === 2) return no > 0.92 - 0.3 * (Math.random() < 0.12) ? 'D' : 'no'; const th = n < 4 ? W.last + (W.th - W.last) * (n / 4) : W.th; return no > th + W.big * S.pile.length ? 'D' : 'no'; }
    const T = h.filter((c) => rk(c) === S.num), away = (c) => { let d = 0, r = S.num; while (r !== rk(c) && d < 13) { r = (r + S.h.length) % 13; d++; } return d; }; const lie = h.filter((c) => rk(c) !== S.num);
    if (T.length && !(lv > 2 && W.bluff && lie.length && h.length > 3 && Math.random() < W.bluff)) return 'p' + T[0]; if (lv === 1) return 'p' + lie[Math.floor(Math.random() * lie.length)];
    const cnt = (c) => h.filter((x) => rk(x) === rk(c)).length; return 'p' + lie.map((c) => [W.far * away(c) - 3 * (cnt(c) - 1) * (W.far ? 1 : 0) + Math.random() * 0.5, c]).sort((a, b) => b[0] - a[0])[0][1];   // うそは、本当に出せる番がいちばん遠い数の札で
  }
  root.Daut = { n: N, start, actors, ok, apply, auto, over, think, rk, has, W0, MAX, LAPS };
})(typeof window !== 'undefined' ? window : globalThis);
