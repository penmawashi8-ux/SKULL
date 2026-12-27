// ミニブリッジ（4人・2人組）のルールとCPU。札 c = マーク*13 + 数（0♠1♥2♦3♣、0=A…12=K）
// 手：'c40' 契約（1文字目 0〜3 切り札のマーク・4 切り札なし、2文字目 0 ふつう 1 ゲーム 2 スモールスラム 3 グランドスラム）、数字は札
(function (root) {
  'use strict';
  const N = 4, su = (c) => (c / 13) | 0, rk = (c) => c % 13, st = (c) => (c % 13 + 12) % 13, hp = (c) => Math.max(0, st(c) - 8), clone = (S) => JSON.parse(JSON.stringify(S)), by = (a, b) => [0, 1, 3, 2][su(a)] - [0, 1, 3, 2][su(b)] || st(b) - st(a), pts = (h) => h.reduce((a, c) => a + hp(c), 0);
  const need = (d, g) => (g === 0 ? 7 : g === 2 ? 12 : g === 3 ? 13 : d === 4 ? 9 : d < 2 ? 10 : 11), rounds = (o) => (o.long ? 8 : 4);
  /** 取った回数 n のときの点。正なら宣言した組、負なら相手の組に入る */
  function points(d, g, n) { const q = need(d, g); if (n < q) return -50 * (q - n); const t = (n - 6) * (d === 2 || d === 3 ? 20 : 30) + (d === 4 ? 10 : 0); return t + (g === 0 ? 50 : 300) + (g === 2 ? 500 : g === 3 ? 1000 : 0); }
  const winner = (t, tr) => { let w = t[0]; for (const x of t) if (su(x[1]) === su(w[1]) ? st(x[1]) > st(w[1]) : su(x[1]) === tr) w = x; return w[0]; }, plays = (h, t) => { if (!t.length) return h; const f = h.filter((c) => su(c) === su(t[0][1])); return f.length ? f : h; };
  function deal(S, opt) {
    let h, v; for (let z = 0; ; z++) { const d = root.BGShuffle(opt.seed + S.deal * 7919 + z * 104729); h = [0, 1, 2, 3].map((p) => d.slice(p * 13, p * 13 + 13).sort(by)); v = h.map(pts); if (v[0] + v[2] !== 20) break; }      // 20点ずつなら配り直す
    const a = v[0] + v[2] > 20 ? 0 : 1, f = (opt.seed + S.deal) % N, first = (f - a + 4) % 2 ? (f + 1) % N : f; let d = v[a] === v[a + 2] ? first : v[a] > v[a + 2] ? a : a + 2; if (opt.mine) d = a;      // 同じ点なら、先に言った人
    return Object.assign(S, { h, hcp: v, decl: d, dum: (d + 2) % N, turn: d, ph: 'con', con: null, tr: 4, t: [], last: null, seen: [], won: [0, 0], k: 0, no: h.map(() => [0, 0, 0, 0]), sum: null });
  }
  const start = (opt) => { const S = deal({ deal: 0, sc: [0, 0] }, opt); S.opt0 = opt; return S; };
  /** いま札を選ぶ人。ダミー（宣言した人の味方）の番は、宣言した人が選ぶ */
  const ctrl = (S) => (S.ph === 'play' && S.turn === S.dum ? S.decl : S.turn), actors = (S) => (S.ph === 'end' ? [] : [ctrl(S)]);
  function ok(S, p, m) { if (S.ph === 'end' || p !== ctrl(S)) return false; if (S.ph === 'con') return typeof m === 'string' && /^c[0-4][0-3]$/.test(m); return Number.isInteger(m) && plays(S.h[S.turn], S.t).includes(m); }
  function apply(S0, p, m) {
    const S = clone(S0); if (p < 0) { S.deal++; return deal(S, S.opt0); } S.last = null; if (S.ph === 'con') { S.con = [+m[1], +m[2]]; S.tr = +m[1]; S.ph = 'play'; S.turn = (S.decl + 1) % N; return S; }
    const q = S.turn; S.h[q] = S.h[q].filter((c) => c !== m); if (S.t.length && su(m) !== su(S.t[0][1])) S.no[q][su(S.t[0][1])] = 1; S.t.push([q, m]); S.seen.push(m); if (S.t.length < N) { S.turn = (q + 1) % N; return S; }
    const w = winner(S.t, S.tr); S.won[w % 2]++; S.last = { t: S.t, w }; S.t = []; S.turn = w; S.k++; if (S.k === 13) { const a = S.decl % 2, n = S.won[a], v = points(S.con[0], S.con[1], n); S.sum = { a, n, v, need: need(...S.con) }; S.sc[v > 0 ? a : 1 - a] += Math.abs(v); S.ph = 'end'; } return S;
  }
  function over(S) { if (S.ph !== 'end' || S.deal + 1 < rounds(S.opt0)) return null; const e = S.sc[0] === S.sc[1], w = S.sc[0] > S.sc[1] ? 0 : 1; return { score: [0, 1, 2, 3].map((p) => S.sc[p % 2]), rank: [0, 1, 2, 3].map((p) => (e || p % 2 === w ? 0 : 1)), team: e ? -1 : w }; }
  const auto = (S) => (S.ph === 'end' && !over(S) ? { m: 'next', ms: 60 } : null);

  /* ── CPU ── */
  let rnd = Math.random; const pick = (a) => a[Math.floor(rnd() * a.length)], low = (a) => a.reduce((x, y) => (st(y) < st(x) ? y : x)), hi = (a) => a.reduce((x, y) => (st(y) > st(x) ? y : x));
  /** 全員の手札が見えている想像の中での、手早い打ち方 */
  function quick(h, t, tr, p) {
    const L = plays(h[p], t); if (L.length === 1) return L[0]; const mate = (p + 2) % N, top = (c) => { for (let q = 0; q < N; q++) if (q !== p) for (const x of h[q]) if (su(x) === su(c) && st(x) > st(c)) return false; return true; };
    if (!t.length) {
      const n = [0, 0, 0, 0], m = [0, 0, 0, 0], e = [0, 0, 0, 0]; for (const c of h[p]) n[su(c)]++; for (const c of h[mate]) m[su(c)]++; for (const q of [(p + 1) % N, (p + 3) % N]) for (const c of h[q]) e[su(c)]++;
      if (tr < 4 && n[tr] && e[tr] && n[tr] + m[tr] > e[tr]) { const T = L.filter((c) => su(c) === tr), z = T.filter(top); if (z.length) return hi(z); if (rnd() < 0.7) return low(T); }
      const M = L.filter((c) => top(c) && !(tr < 4 && su(c) !== tr && e[tr] && [(p + 1) % N, (p + 3) % N].some((q) => h[q].some((x) => su(x) === tr) && !h[q].some((x) => su(x) === su(c))))); if (M.length) return M.reduce((a, b) => (n[su(b)] - m[su(b)] * 0.1 > n[su(a)] - m[su(a)] * 0.1 ? b : a));
      let b = null; for (let s = 0; s < 4; s++) if (n[s]) { let v = n[s] + m[s] - e[s] * 0.5 + rnd() * 2; if (s === tr) v -= 2; if (h[mate].some((c) => su(c) === s && st(c) > 9)) v += 2; if (!b || v > b[0]) b = [v, s]; } return low(L.filter((c) => su(c) === b[1]));
    }
    const w = winner(t, tr), wc = t.find((x) => x[0] === w)[1], ws = su(wc), beat = L.filter((c) => (su(c) === ws ? st(c) > st(wc) : su(c) === tr)), n = t.length, disc = () => { const R = L.filter((c) => su(c) !== tr); if (!R.length || su(L[0]) === su(t[0][1])) return low(L); const k = [0, 0, 0, 0]; for (const c of h[p]) k[su(c)]++; return R.reduce((a, b) => (st(b) - (top(b) ? -20 : 0) - k[su(b)] * 0.6 < st(a) - (top(a) ? -20 : 0) - k[su(a)] * 0.6 ? b : a)); };
    if (!beat.length) return disc(); if (n === 3) return w === mate ? disc() : low(beat); const nx = (p + 1) % N, can = (c) => { const f = h[nx].filter((x) => su(x) === su(t[0][1])); return f.length ? su(c) === su(t[0][1]) && f.some((x) => st(x) > st(c)) : tr < 4 && h[nx].some((x) => su(x) === tr && (su(c) !== tr || st(x) > st(c))); };
    if (w === mate && !can(wc)) return disc(); const S = beat.filter((c) => !can(c)); if (n === 2) return S.length ? low(S) : disc(); return S.length && (rnd() < 0.55 || top(low(S))) ? low(S) : disc();
  }
  /** 宣言した組の取る回数 */
  function roll(S, G, tr, turn, m, tail) { const h = G.map((x) => x.slice()), a = S.decl % 2; let t = S.t.slice(), p = turn, k = S.k, n = S.won[a]; for (;;) { if (m === undefined) m = quick(h, t, tr, p); h[p].splice(h[p].indexOf(m), 1); t.push([p, m]); m = undefined; if (t.length === N) { p = winner(t, tr); if (p % 2 === a) n++; t = []; if (++k === 13) return n; if (13 - k === tail) { load(h, tr); const r = lead(tail, p, -1, 14); return n + (a ? tail - r : r); } } else p = (p + 1) % N; } }
  /** 見えない札を配ってみる。持ち点は最初に全員が言い、出た札も見えているので、残りの点に合う分け方を選ぶ */
  function guess(S, p) {
    const see = p === S.dum ? [p, S.decl] : [p, S.dum]; const gone = new Set(S.seen); for (const q of see) for (const c of S.h[q]) gone.add(c); const rest = []; for (let c = 0; c < 52; c++) if (!gone.has(c)) rest.push(c);
    const want = S.h.map((h) => pts(h)); let b = null;
    for (let i = 0; i < 14; i++) { const G = root.BGGuess(rest, S.h.map((h, q) => (see.includes(q) ? 0 : h.length)), (q, c) => !S.no[q][su(c)], rnd); if (!G) break; let e = 0; for (let q = 0; q < N; q++) if (!see.includes(q)) e += Math.abs(pts(G[q]) - want[q]); if (!b || e < b[0]) b = [e, G]; if (!e) break; }
    const G = b ? b[1] : S.h.map((x) => x.slice()); for (const q of see) G[q] = S.h[q]; return G;
  }
  /* 全員の手札が見えているとして、残りを最後まで読みきる。H[席*4+マーク] は強さのビット */
  const B = Array.from({ length: 13 }, (_, i) => 1 << i), hb = (x) => 31 - Math.clz32(x); let H = new Int32Array(16), TT = null, TRP = 4, nodes = 0;
  const load = (G, tr) => { H.fill(0); G.forEach((h, p) => { for (const c of h) H[p * 4 + su(c)] |= B[st(c)]; }); TRP = tr; TT = [new Map(), new Map(), new Map(), new Map()]; };
  /** 残り left 回で、席0と2の組が取れる回数（a と b のあいだで正確） */
  function lead(left, p, a, b) {
    if (!left) return 0; if (a >= left) return left; if (b <= 0) return 0; const key = ((H[0] | H[4] | H[8] | H[12]) + (H[1] | H[5] | H[9] | H[13]) * 8192) + ((H[2] | H[6] | H[10] | H[14]) + (H[3] | H[7] | H[11] | H[15]) * 8192) * 67108864, e = left > 1 ? TT[p].get(key) : undefined; let lo = 0, up = left;
    if (e !== undefined) { lo = e >> 4; up = e & 15; if (lo >= b || lo === up) return lo; if (up <= a) return up; } const v = card(left, p, 0, 0, 0, 0, 0, a, b, 0, 0, 0, 0);
    if (left > 1) { if (v <= a) up = Math.min(up, v); else if (v >= b) lo = Math.max(lo, v); else lo = up = v; TT[p].set(key, lo << 4 | up); } return v;
  }
  /** 場に pos 枚出ているところで、席 p が出す。w 勝っている席、ws・wr その札。x0〜x3 は場の札（マークごとのビット） */
  function card(left, p, pos, led, w, ws, wr, a, b, x0, x1, x2, x3) {
    nodes++; const o = p * 4, max = p % 2 === 0; let best = max ? -1 : 99, s0 = 0, s1 = 3; if (pos && H[o + led]) s0 = s1 = led;
    const mate = pos > 1 && (w ^ p) === 2, D = pos === 0 || s0 !== s1 || !(H[o + s0] & (H[o + s0] - 1));
    // 並べる順：1周目に勝てる札（味方が勝っているときは小さい札）、2周目に残り
    for (let pass = 0; pass < 2; pass++) for (let i = s0; i <= s1; i++) {
      const s = pos === 0 && TRP < 4 && s0 !== s1 ? (i === 0 ? TRP : i <= TRP ? i - 1 : i) : i; let m = H[o + s]; if (!m) continue; const x = s === 0 ? x0 : s === 1 ? x1 : s === 2 ? x2 : x3, all = H[s] | H[4 + s] | H[8 + s] | H[12 + s] | x; let prev = -1;
      const top = hb(all); while (m) {
        const r = pos === 0 ? hb(m) : 31 - Math.clz32(m & -m); m &= ~B[r]; if (prev >= 0) { const lo = Math.min(r, prev), hi = Math.max(r, prev); if (!(all & ~H[o + s] & (B[hi] - 1) & ~((B[lo] << 1) - 1))) { prev = r; continue; } } prev = r;
        const wins = !pos || (s === ws ? r > wr : s === TRP), first = pos === 0 ? r === top : mate ? !wins : wins; if (first === (pass === 1)) continue;
        H[o + s] ^= B[r]; const W = wins ? p : w, S1 = wins ? s : ws, R1 = wins ? r : wr; let v;
        if (pos === 3) { const g = W % 2 === 0 ? 1 : 0; v = g + lead(left - 1, W, a - g, b - g); }
        else v = card(left, (p + 1) & 3, pos + 1, pos ? led : s, W, S1, R1, a, b, s === 0 ? x0 | B[r] : x0, s === 1 ? x1 | B[r] : x1, s === 2 ? x2 | B[r] : x2, s === 3 ? x3 | B[r] : x3);
        H[o + s] |= B[r]; if (max) { if (v > best) best = v; if (best > a) a = best; } else { if (v < best) best = v; if (best < b) b = best; } if (a >= b) return best;
      }
    }
    return best;
  }
  /** 途中の場から。L の札ごとに、宣言した組が最後に取る回数 */
  function solve(S, G, tr, q, L) {
    load(G, tr); const left = 13 - S.k, A = S.decl % 2, base = S.won[0]; return L.map((c) => {
      const h = q * 4 + su(c), t = S.t.concat([[q, c]]), x = [0, 0, 0, 0]; H[h] ^= B[st(c)]; for (const [, d] of t) x[su(d)] |= B[st(d)]; const W = winner(t, tr), wc = t.find((y) => y[0] === W)[1]; let v;
      if (t.length === N) { const g = W % 2 === 0 ? 1 : 0; v = g + lead(left - 1, W, -1, 14); } else v = card(left, (q + 1) % N, t.length, su(t[0][1]), W, su(wc), st(wc), -1, 14, ...x); H[h] |= B[st(c)]; v += base; return A ? 13 - v : v;
    });
  }
  /** 想像した手札を、言った持ち点にぴったり合うまで、2人のあいだで札を入れかえて直す */
  function fit(S, p) {
    const see = p === S.dum ? [p, S.decl] : [p, S.dum], G = guess(S, p).map((h) => h.slice()), [x, y] = [0, 1, 2, 3].filter((q) => !see.includes(q)), want = pts(S.h[x]);
    for (let i = 0; i < 60; i++) { const e = want - pts(G[x]); if (!e) break; const a = Math.floor(rnd() * G[x].length), b = Math.floor(rnd() * G[y].length), c = G[x][a], d = G[y][b]; if (c === undefined || d === undefined || S.no[y][su(c)] || S.no[x][su(d)]) continue; const g = hp(d) - hp(c); if (Math.abs(e - g) < Math.abs(e) || (!g && rnd() < 0.3)) { G[x][a] = d; G[y][b] = c; } }
    return G;
  }
  const NAMES = [0, 1, 4, 3, 2];
  /** 契約ごとの、取れそうな回数の分かれかた */
  function outlook(S, n) { const o = {}; const p = S.decl, f = [0, 1, 2, 3].map((s) => S.h[p].concat(S.h[S.dum]).filter((c) => su(c) === s).length), D = NAMES.filter((d) => d === 4 || f[d] >= 7); for (const d of D) o[d] = []; for (let i = 0; i < n; i++) { const G = guess(S, p); for (const d of D) o[d].push(roll(S, G, d, (p + 1) % N)); } return o; }
  /** 「つよい」：見えない札を何通りも想像し、残りが少なければ最後まで読みきる。多いうちは途中まで手早く打ってから読みきる */
  function deep(S, p, q, L, o) {
    const X = Object.assign({ ms: 450, full: 8, tail: 6, fix: 1 }, o), end = Date.now() + X.ms, v = L.map(() => 0), sg = p % 2 === S.decl % 2 ? 1 : -1, f = 13 - S.k <= X.full; let i = 0;
    for (; i < 400 && (i < 1 || Date.now() < end); i++) { const G = X.fix ? fit(S, p) : guess(S, p), n = f ? solve(S, G, S.tr, q, L) : L.map((c) => roll(S, G, S.tr, q, c, X.tail)); n.forEach((x, j) => { v[j] += sg * (points(S.con[0], S.con[1], x) + x * 12); }); } if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i])); if (o) o.i = i;
    const top = Math.max(...v); return L.filter((c, j) => v[j] > top - 1e-9).reduce((a, b) => (st(b) < st(a) ? b : a));
  }
  function think(S, p, lv, opt, o) {
    if (o && o.rnd) rnd = o.rnd;
    if (S.ph === 'con') { if (lv === 1) { const f = [0, 1, 2, 3].map((s) => S.h[p].concat(S.h[S.dum]).filter((c) => su(c) === s).length), m = f.indexOf(Math.max(...f)); return 'c' + (f[m] > 7 ? m : 4) + (S.hcp[p] + S.hcp[S.dum] > 26 ? 1 : 0); } const O = outlook(S, (o && o.n) || (lv === 2 ? 12 : 60)); let b = null; for (const d in O) for (let g = 0; g < 4; g++) { const v = O[d].reduce((a, n) => a + points(+d, g, n), 0) / O[d].length; if (!b || v > b[0]) b = [v, 'c' + d + g]; } return b[1]; }
    const q = S.turn, L = plays(S.h[q], S.t); if (L.length === 1) return L[0]; if (lv === 1 && rnd() < 0.3) return pick(L); if (lv > 2 && !(o && o.w)) return deep(S, p, q, L, o); const w = (o && o.w) || [0, 1, 6, 70][lv], end = Date.now() + 450, v = L.map(() => 0), sg = p % 2 === S.decl % 2 ? 1 : -1; let i = 0;
    for (; i < w && ((o && o.w) || Date.now() < end); i++) { const G = guess(S, p); L.forEach((c, j) => { const n = roll(S, G, S.tr, q, c); v[j] += sg * (points(S.con[0], S.con[1], n) + n * 12); }); } if (o && o.val) o.val.push(...L.map((c, j) => [c, v[j] / i]));
    const top = Math.max(...v); return L.filter((c, j) => v[j] > top - 1e-9).reduce((a, b) => (st(b) < st(a) ? b : a));
  }
  root.MiniBridge = { n: N, start, actors, ok, apply, auto, over, think, plays, winner, points, need, su, rk, st, hp, pts, rounds, ctrl, outlook, guess, roll, quick, by, fit, solve, nodes: () => nodes };
})(typeof window !== 'undefined' ? window : globalThis);
