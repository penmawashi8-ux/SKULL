// カシノ（2人）のルールとCPU。札 c = マーク*13 + 数（0=A…12=K）。Aは1、10まで数どおり、絵札は同じ絵だけを取れる
// 場は [{ c:[札], v:0 か 積んだ数, by:積んだ人 }]。手：'t12' 場に置く、'c12:5,8' 12の札で取る（場の札の番号）、'b12:9:5' 積んで9にする
(function (root) {
  'use strict';
  const su = (c) => (c / 13) | 0, rk = (c) => c % 13, num = (c) => rk(c) + 1, clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => rk(a) - rk(b) || a - b, D10 = 35, S2 = 1, goal = (o) => (o.long ? 21 : 11);
  const fill = (S) => { for (let i = 0; i < 2; i++) { const p = i ? S.dealer : 1 - S.dealer; S.h[p] = S.deck.splice(0, 4).sort(by); } S.rd++; };
  function deal(S, opt) { Object.assign(S, { deck: root.BGShuffle(opt.seed + S.deal * 7919), dealer: (opt.seed + S.deal) % 2, h: [[], []], tb: [], got: [[], []], sw: [0, 0], taker: -1, rd: 0, ph: 'play', act: null, sum: null }); fill(S); S.tb = S.deck.splice(0, 4).map((c) => ({ c: [c], v: 0, by: -1 })); S.turn = 1 - S.dealer; return S; }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0] }, opt); S.opt0 = opt; return S; }, actors = (S) => (S.ph === 'end' ? [] : [S.turn]);
  /** 数の並び a を、合計がどれも n になる組に、余りなく分けられるか */
  function split(a, n) {
    if (!a.length) return true; if (n > 10) return a.every((x) => x === n); const s = a.slice().sort((x, y) => y - x), tot = s.reduce((x, y) => x + y, 0), used = s.map(() => false); if (s[0] > n || tot % n) return false;
    const next = (left) => { if (!left) return true; const i = used.indexOf(false); used[i] = true; if (rest(i + 1, n - s[i], left)) return true; used[i] = false; return false; };
    const rest = (i, rem, left) => { if (!rem) return next(left - 1); for (let j = i; j < s.length; j++) if (!used[j] && s[j] <= rem) { used[j] = true; if (rest(j + 1, rem - s[j], left)) return true; used[j] = false; } return false; }; return next(tot / n);
  }
  const item = (S, id) => S.tb.find((x) => x.c[0] === id), mine = (S, p) => S.tb.filter((x) => x.v && x.by === p), parse = (m) => { const x = typeof m === 'string' && (/^(t)(\d+)$/.exec(m) || /^(c)(\d+):([\d,]+)$/.exec(m) || /^(b)(\d+):(\d+):([\d,]+)$/.exec(m)); if (!x) return null; const l = x[1] === 't' ? [] : x[x.length - 1].split(',').map(Number); return { k: x[1], c: +x[2], v: x[1] === 'b' ? +x[3] : 0, ids: l }; };
  /** その手が指せない理由。指せるなら '' */
  function why(S, p, m) {
    const x = parse(m); if (!x || !S.h[p].includes(x.c)) return 'その手は指せません'; const n = num(x.c), my = mine(S, p); if (x.k === 't') return my.length ? '自分が積んだ札があるうちは、場に置けません' : ''; const it = x.ids.map((i) => item(S, i)); if (!it.length || it.some((y) => !y) || new Set(x.ids).size !== x.ids.length) return '場の札を選んでください';
    const keep = my.find((y) => y.v === n && !x.ids.includes(y.c[0])); if (keep && S.h[p].filter((c) => num(c) === n).length < 2) return '積んだ' + n + 'を取るために、その札は残しておきます';
    if (x.k === 'c') { if (it.some((y) => y.v && y.v !== n)) return '積んだ札は、' + it.find((y) => y.v && y.v !== n).v + 'でしか取れません'; return split(it.filter((y) => !y.v).map((y) => num(y.c[0])), n) ? '' : n > 10 ? '絵札は、同じ絵だけを取れます' : '合計が' + n + 'の組に、ちょうど分けられません'; }
    if (it.some((y) => y.v)) return '積んだ札には、重ねられません'; if (x.v > 10 || it.reduce((a, y) => a + num(y.c[0]), n) !== x.v) return '積めるのは、合計10までです'; return S.h[p].some((c) => c !== x.c && num(c) === x.v) ? '' : '手札に' + x.v + 'が無いので、積めません';
  }
  const ok = (S, p, m) => S.ph === 'play' && p === S.turn && why(S, p, m) === '';
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } const x = parse(m), q = S.turn; S.h[q] = S.h[q].filter((c) => c !== x.c); const it = x.ids.map((i) => item(S, i)), cs = it.flatMap((y) => y.c); S.act = { p: q, k: x.k, c: x.c, got: cs, v: x.v, sweep: false };
    if (x.k === 't') S.tb.push({ c: [x.c], v: 0, by: -1 }); else { S.tb = S.tb.filter((y) => !x.ids.includes(y.c[0])); if (x.k === 'b') S.tb.push({ c: cs.concat(x.c), v: x.v, by: q }); else { S.got[q].push(x.c, ...cs); S.taker = q; if (!S.tb.length) { S.sw[q]++; S.act.sweep = true; } } }
    S.turn = 1 - q; if (S.h[0].length || S.h[1].length) return S; if (S.deck.length) { fill(S); S.act.deal = true; return S; } if (S.tb.length && S.taker >= 0) { S.act.rest = S.tb.flatMap((y) => y.c); S.got[S.taker].push(...S.act.rest); S.tb = []; } const r = tally(S); S.sum = r; S.sc = S.sc.map((v, i) => v + r.add[i]); S.ph = 'end'; return S;
  }
  /** 点の数え方：多い枚数3、多いスペード1、♦10が2、♠2が1、Aが1つずつ、場を空にするごとに1 */
  function tally(S) { const n = S.got.map((g) => g.length), s = S.got.map((g) => g.filter((c) => !su(c)).length), rows = [0, 1].map((p) => { const g = S.got[p], o = [['枚数', n[p] + '枚', n[p] > n[1 - p] ? 3 : 0], ['スペード', s[p] + '枚', s[p] > s[1 - p] ? 1 : 0], ['ダイヤの10', '', g.includes(D10) ? 2 : 0], ['スペードの2', '', g.includes(S2) ? 1 : 0]], a = g.filter((c) => !rk(c)).length; o.push(['A', a + '枚', a], ['総取り', S.sw[p] + '回', S.sw[p]]); return o; }); return { rows, add: rows.map((r) => r.reduce((a, x) => a + x[2], 0)) }; }
  const over = (S) => { if (S.ph !== 'end' || Math.max(...S.sc) < goal(S.opt0) || S.sc[0] === S.sc[1]) return null; const w = S.sc[0] > S.sc[1] ? 0 : 1; return { score: S.sc, rank: [w, 1 - w] }; }, auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], cv = (c) => 0.12 + (su(c) ? 0 : 0.13) + (rk(c) ? 0 : 1) + (c === D10 ? 2 : c === S2 ? 1 : 0);
  /** 場の1枚札から、数 n で取れる組み合わせを全部（同じ札は1回だけ） */
  function takes(tb, n) {
    const L = tb.filter((y) => !y.v).map((y) => y.c[0]), B = tb.filter((y) => y.v === n).map((y) => y.c[0]), one = L.filter((c) => num(c) === n); if (n > 10) return one.length ? [one] : []; const O = L.filter((c) => num(c) < n), G = [];
    (function f(i, a, r) { if (!r) { if (a.length > 1) G.push(a); return; } for (let j = i; j < O.length && G.length < 60; j++) if (num(O[j]) <= r) f(j + 1, a.concat(O[j]), r - num(O[j])); })(0, [], n);
    const must = B.concat(one), out = []; (function f(i, a) { if (out.length > 120) return; let more = false; for (let j = i; j < G.length; j++) if (!G[j].some((c) => a.includes(c))) { more = true; f(j + 1, a.concat(G[j])); } if (!more && (a.length || must.length)) out.push(must.concat(a)); })(0, []); return out;
  }
  function moves(S, p) {
    const M = [], h = S.h[p]; for (const c of h) { const n = num(c); let T = takes(S.tb, n); if (T.length > 4) T = T.map((a) => [a.reduce((x, id) => x + item(S, id).c.reduce((y, z) => y + cv(z), 0), 0), a]).sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => x[1]); for (const a of T) M.push('c' + c + ':' + a.join()); }
    const L = S.tb.filter((y) => !y.v).map((y) => y.c[0]); for (const c of h) for (const v of new Set(h.filter((d) => d !== c && num(d) < 11 && num(d) > num(c)).map(num))) { const r = v - num(c); let k = 0; (function f(i, a, z) { if (!z) { M.push('b' + c + ':' + v + ':' + a.join()); k++; return; } for (let j = i; j < L.length && k < 3; j++) if (num(L[j]) <= z) f(j + 1, a.concat(L[j]), z - num(L[j])); })(0, [], r); }
    for (const c of h) M.push('t' + c); return M.filter((m) => !why(S, p, m));
  }
  /** 手の見た目の良さ。取った札の点と、相手に取られやすさ */
  function look(S, p, m) { const x = parse(m), s = x.ids.reduce((a, i) => a + item(S, i).c.reduce((b, c) => b + cv(c), 0), 0); if (x.k === 'c') return s + cv(x.c) + (x.ids.length === S.tb.length ? 1 : 0); if (x.k === 'b') return 0.35 + s * 0.45 + cv(x.c) * 0.4 + (S.h[p].filter((c) => num(c) === x.v).length > 1 ? 0.4 : 0); return -cv(x.c) * 0.9 - (S.tb.length < 1 ? 0.25 : 0) + (S.h[p].filter((c) => num(c) === num(x.c)).length > 1 ? 0.2 : 0); }
  const greedy = (S, p) => { let b = null; for (const m of moves(S, p)) { const v = look(S, p, m) + rnd() * 0.05; if (!b || v > b[0]) b = [v, m]; } return b[1]; };
  const bank = (S, p) => { let v = 0; for (const q of [0, 1]) { const g = q === p ? 1 : -1; for (const c of S.got[q]) v += g * cv(c); v += g * S.sw[q]; } return v; };
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd; const M = moves(S, p); if (M.length === 1) return M[0]; if (lv === 1) { const C = M.filter((m) => m[0] === 'c'); return C.length && rnd() < 0.6 ? pick(C) : pick(M); } if (lv === 2) return greedy(S, p);
    const w = (o && o.w) || 60, end = Date.now() + 450, v = M.map(() => 0), gone = new Set(S.h[p].concat(...S.got, ...S.tb.map((y) => y.c))), un = []; for (let c = 0; c < 52; c++) if (!gone.has(c)) un.push(c); const n = S.h[1 - p].length, ow = [...new Set(mine(S, 1 - p).map((y) => y.v))]; let i = 0;
    for (; i < w && ((o && o.w) || Date.now() < end); i++) {
      const r = un.slice().sort(() => rnd() - 0.5); ow.forEach((x, k) => { const j = r.findIndex((c, y) => y >= k && num(c) === x); if (j > k) [r[k], r[j]] = [r[j], r[k]]; }); const X = { ...S, h: p ? [r.slice(0, n), S.h[1]] : [S.h[0], r.slice(0, n)], deck: r.slice(n) };      // 積んだ人は、その数を必ず持っている
      M.forEach((m, j) => { let Y = apply(X, p, m); const rd = S.rd; let g = 0; while (Y.ph === 'play' && Y.rd === rd && g++ < 9) Y = apply(Y, Y.turn, greedy(Y, Y.turn)); let s = bank(Y, p); if (Y.ph === 'play' && Y.taker === p) s += 0.1; if (Y.ph === 'end') s = (Y.sum.add[p] - Y.sum.add[1 - p]) * 1; v[j] += s; });
    }
    if (o && o.val) o.val.push(...M.map((m, j) => [m, v[j] / i])); return M[v.indexOf(Math.max(...v))];
  }
  root.Casino = { n: 2, start, actors, ok, apply, auto, over, think, why, moves, takes, split, mine, parse, tally, num, rk, su, goal, greedy, look, item };
})(typeof window !== 'undefined' ? window : globalThis);
