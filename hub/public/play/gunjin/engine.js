// 軍人将棋（23枚・8段×6列）のルールとCPU。
// マス c = 段*6 + 列。0〜3段が後手（席1）、4〜7段が先手（席0）の陣。いちばん奥のまん中2マスは、つながった1つの総司令部（列2で表す）
// 手：ならべるときは 23枚の種類の列、動かすときは from*48 + to
(function (root) {
  'use strict';
  const NAME = ['大将', '中将', '少将', '大佐', '中佐', '少佐', '大尉', '中尉', '少尉', '飛行機', 'タンク', '騎兵', '工兵', 'スパイ', '地雷', '軍旗'], COUNT = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 1, 2, 1, 2, 1], PLANE = 9, TANK = 10, HORSE = 11, SAPPER = 12, SPY = 13, MINE = 14, FLAG = 15, NP = 23;
  const clone = (S) => JSON.parse(JSON.stringify(S)), cid = (r, c) => r * 6 + ((r === 0 || r === 7) && c === 3 ? 2 : c), HQ = [cid(7, 2), cid(0, 2)], gate = (c) => c === 1 || c === 4, BAG = COUNT.flatMap((n, t) => Array(n).fill(t));
  /** 攻めた側から見た勝ち負け（1 勝ち、-1 負け、0 相打ち）。軍旗は、すぐうしろの味方の強さで計算してから呼ぶ */
  function beat(a, d) {
    if (a === d) return 0; if (d === MINE) return a === PLANE || a === SAPPER ? 1 : 0; if (a === MINE) return -beat(d, a);
    if (a === SPY) return d === 0 ? 1 : -1; if (d === SPY) return a === 0 ? -1 : 1; if (a === PLANE) return d < 3 ? -1 : 1; if (d === PLANE) return a < 3 ? 1 : -1;
    if (a === TANK) return d < 3 || d === SAPPER ? -1 : 1; if (d === TANK) return a < 3 || a === SAPPER ? 1 : -1; if (a === SAPPER) return -1; if (d === SAPPER) return 1; return a < d ? 1 : -1;      // 残りは、位の高いほうが勝ち。騎兵は少尉の下、工兵の上
  }
  // 自分から見た並び順：手前の列（突入口のある列）から奥へ、左から右へ。23番めまで
  const HOME = [0, 1].map((p) => { const o = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if (!(r === 3 && c === 3)) o.push(p ? cid(3 - r, 5 - c) : cid(4 + r, c)); return o; });
  const good = (a) => Array.isArray(a) && a.length === NP && a.every((t) => Number.isInteger(t) && t >= 0 && t < 16) && COUNT.every((n, t) => a.filter((x) => x === t).length === n) && a[1] < MINE && a[4] < MINE && a.indexOf(FLAG) < 18;    // 突入口に地雷・軍旗は置けない。軍旗は最後列に置けない
  const start = (opt) => ({ ph: 'set', ty: Array(NP * 2).fill(-1), at: Array(NP * 2).fill(-1), b: Array(48).fill(-1), set: [0, 0], cand: Array(NP * 2).fill(65535), mv: Array(NP * 2).fill(0), turn: opt.seed & 1, q: 0, n: 0, last: null, end: null });
  /** そのマスの上下のマス。総司令部は2マス分の広さなので、前に2つある */
  function up(c, d) { const r = (c / 6) | 0, k = c % 6, z = r + d; if (z < 0 || z > 7) return []; const cols = (r === 0 || r === 7) && k === 2 ? [2, 3] : [k]; return cols.map((x) => [z, x]); }
  const wide = (c, d) => { const r = (c / 6) | 0; let k = c % 6 + d; if ((r === 0 || r === 7) && c % 6 === 2 && d > 0) k = 4; return k < 0 || k > 5 ? -1 : cid(r, k); };
  /** 種類 t の駒が、マス c から行けるマス */
  function reach(b, t, c, p) {
    const o = [], own = (x) => b[x] >= 0 && ((b[x] / NP) | 0) === p, add = (x) => { if (!own(x) && !o.includes(x)) o.push(x); }; if (t >= MINE) return o; const f = p ? 1 : -1;
    for (const d of [-1, 1]) { let x = wide(c, d); if (x >= 0) add(x); if (t === SAPPER) while (x >= 0 && b[x] < 0) { x = wide(x, d); if (x >= 0) add(x); } }
    for (const d of [-1, 1]) for (const [r0, k] of up(c, d)) {
      const far = t === SAPPER || t === PLANE ? 7 : (t === TANK || t === HORSE) && d === f ? 2 : 1; let r = r0;
      for (let i = 1; i <= far && r >= 0 && r < 8; i++, r += d) { if (t !== PLANE && (d < 0 ? r === 3 : r === 4) && !gate(k)) break; const x = cid(r, k); add(x); if (t !== PLANE && b[x] >= 0) break; }
    }
    return o;
  }
  const behind = (b, c, p) => { const [z] = up(c, p ? -1 : 1); if (!z) return -1; const x = b[cid(z[0], z[1])]; return x >= 0 && ((x / NP) | 0) === p ? x : -1; };
  /** 守る駒 d の強さ。軍旗は、すぐうしろの味方と同じ。うしろがいなければ、だれにも負ける（-1） */
  const force = (S, d) => { if (S.ty[d] !== FLAG) return S.ty[d]; const k = behind(S.b, S.at[d], (d / NP) | 0); return k < 0 ? -1 : S.ty[k]; }, fight = (a, f) => (f < 0 ? 1 : beat(a, f));
  const pieces = (S, p) => { const o = []; for (let i = p * NP; i < p * NP + NP; i++) if (S.at[i] >= 0) o.push(i); return o; };
  const moves = (S, p) => { const o = []; for (const i of pieces(S, p)) for (const x of reach(S.b, S.ty[i], S.at[i], p)) o.push(S.at[i] * 48 + x); return o; };
  const actors = (S) => (S.end ? [] : S.ph === 'set' ? [0, 1].filter((p) => !S.set[p]) : [S.turn]);
  function ok(S, p, m) { if (!actors(S).includes(p)) return false; if (S.ph === 'set') return good(m); if (!Number.isInteger(m) || m < 0 || m >= 48 * 48) return false; const a = S.b[(m / 48) | 0]; return a >= 0 && ((a / NP) | 0) === p && reach(S.b, S.ty[a], (m / 48) | 0, p).includes(m % 48); }
  const live = (S, p) => pieces(S, p).some((i) => S.ty[i] < MINE), QUIET = 80, LONG = 500;
  function apply(S0, p, m) {
    const S = clone(S0); if (S.ph === 'set') { m.forEach((t, i) => { const q = p * NP + i, c = HOME[p][i]; S.ty[q] = t; S.at[q] = c; S.b[c] = q; }); S.set[p] = 1; if (S.set[0] && S.set[1]) S.ph = 'play'; return S; }
    const f = (m / 48) | 0, to = m % 48, a = S.b[f], d = S.b[to], t = S.ty[a]; let can = 0; for (let k = 0; k < MINE; k++) if (S.cand[a] >> k & 1 && reach(S.b, k, f, p).includes(to)) can |= 1 << k; S.cand[a] = can; S.mv[a] = 1; S.n++; let r = null;      // 動き方で、相手に分かること
    if (d < 0) { S.b[f] = -1; S.b[to] = a; S.at[a] = to; S.q++; } else {
      const F = force(S, d); r = fight(t, F); let ca = 0, cd = 0; for (let k = 0; k < MINE; k++) if (S.cand[a] >> k & 1 && fight(k, F) === r) ca |= 1 << k; for (let k = 0; k < FLAG; k++) if (S.cand[d] >> k & 1 && beat(t, k) === r) cd |= 1 << k;
      if (S.cand[d] >> FLAG & 1) { const z = behind(S.b, to, p ^ 1); if (z < 0 ? r === 1 : NAME.some((_, k) => S.cand[z] >> k & 1 && beat(t, k) === r)) cd |= 1 << FLAG; }
      S.cand[a] = ca; S.cand[d] = cd; S.b[f] = -1; S.q = 0; if (r > 0) { S.at[d] = -1; S.b[to] = a; S.at[a] = to; } else { S.at[a] = -1; if (!r) { S.at[d] = -1; S.b[to] = -1; } }
    }
    S.last = { p, f, to, a, d, r }; S.turn = p ^ 1;
    if (S.at[a] === HQ[p ^ 1] && t < 6) S.end = { w: p, why: 'hq' }; else { const x = live(S, 0), y = live(S, 1); if (!x || !y) S.end = { w: x === y ? -1 : x ? 0 : 1, why: 'dead' }; else if (!moves(S, S.turn).length) S.end = { w: p, why: 'stuck' }; else if (S.q >= QUIET || S.n >= LONG) S.end = { w: -1, why: 'long' }; }
    return S;
  }
  const over = (S) => (S.end ? { score: [0, 1].map((p) => pieces(S, p).length), rank: S.end.w < 0 ? [0, 0] : [0, 1].map((p) => (p === S.end.w ? 0 : 1)) } : null), auto = () => null;

  /* ── ならべ方。昔からよく言われる形（総司令部に佐官、軍旗のうしろに強い駒、地雷は守りのかなめ）を、左右とこまかい所を変えて使う ── */
  const PLAN = [[[8, 10, 7, 6, 10, 8], [11, 3, 6, 2, 0, 7], [12, 9, 14, 15, 4, 13], [9, 14, 5, 1, 12]], [[7, 6, 8, 11, 10, 8], [0, 10, 6, 7, 2, 4], [15, 13, 14, 14, 9, 12], [1, 9, 5, 3, 12]], [[6, 10, 8, 7, 4, 8], [2, 7, 11, 6, 10, 13], [14, 0, 15, 9, 14, 12], [9, 12, 1, 3, 5]], [[8, 3, 7, 6, 10, 11], [6, 10, 8, 7, 1, 13], [9, 0, 14, 9, 15, 14], [12, 5, 4, 2, 12]]];
  function layout(rnd) {
    rnd = rnd || Math.random; const g = PLAN[Math.floor(rnd() * PLAN.length)], a = (rnd() < 0.5 ? g : g.map((r) => r.slice().reverse())).flat();
    for (let k = 0; k < 14; k++) { const i = Math.floor(rnd() * NP), j = Math.floor(rnd() * NP), x = a[i], y = a[j], soft = (t) => (t > 5 && t < 9) || t === HORSE; if (i !== 20 && j !== 20 && ((soft(x) && soft(y)) || (Math.abs(i - j) === 1 && x < FLAG && y < FLAG && a.indexOf(FLAG) + 6 !== i && a.indexOf(FLAG) + 6 !== j))) { [a[i], a[j]] = [y, x]; if (!good(a)) [a[i], a[j]] = [x, y]; } }
    if (rnd() < 0.4) { const j = a.indexOf(MINE); [a[20], a[j]] = [a[j], a[20]]; if (!good(a)) [a[20], a[j]] = [a[j], a[20]]; }          // 総司令部に地雷を置く形もまぜる。入れるのは少佐以上だけで、地雷に勝てる飛行機と工兵は入っても占領にならない
    return good(a) ? a : BAG.slice();
  }

  /* ── CPU。相手の駒の種類は見ない。分かっていること（cand）に合うように、ありそうな種類を何通りも当てはめて考える ── */
  const VAL = [92, 95, 72, 46, 41, 38, 15, 13, 11, 62, 40, 12, 32, 26, 22, 14], DIST = [0, 1].map((p) => { const d = Array(48).fill(99), q = [HQ[p ^ 1]]; d[q[0]] = 0; const e = Array(48).fill(-1); while (q.length) { const c = q.shift(); for (let x = 0; x < 48; x++) if (d[x] === 99 && !(((x / 6) | 0) % 7 === 0 && x % 6 === 3) && reach(e, 0, x, p).includes(c)) { d[x] = d[c] + 1; q.push(x); } } return d; });
  function sample(S, p, rnd) {                                 // 相手の23枚に種類を当てはめる。候補の少ない駒から
    const q = (p ^ 1) * NP, ids = Array.from({ length: NP }, (_, i) => q + i), bits = (m) => { let n = 0; for (let k = 0; k < 16; k++) n += m >> k & 1; return n; };
    for (let t = 0; t < 12; t++) { const left = COUNT.slice(), o = {}; let bad = false; for (const [, i] of ids.map((i) => [bits(S.cand[i]) + rnd() * (t < 6 ? 1.5 : 5), i]).sort((a, b) => a[0] - b[0])) { let tot = 0; const w = left.map((n, k) => { if (!n || !(S.cand[i] >> k & 1)) return 0; let v = n; const r = (HOME[p ^ 1].indexOf(S.at[i]) / 6) | 0; if (!S.mv[i] && S.at[i] >= 0) { if (k === FLAG) v *= r === 3 || (r === 0 && gate(S.at[i] % 6)) ? 0 : 1.5; if (k === MINE) v *= r === 0 ? 0.3 : 2; if (S.at[i] === HQ[p ^ 1]) v *= k < 6 ? 3 : k === MINE ? 2 : 0.4; } tot += v; return v; }); if (!tot) { bad = true; break; } let r = rnd() * tot, k = 0; for (; k < 15; k++) { r -= w[k]; if (r < 0) break; } while (!w[k]) k--; o[i] = k; left[k]--; } if (!bad) return o; }
    const left = BAG.slice(); return Object.fromEntries(ids.map((i) => [i, left.splice(Math.floor(rnd() * left.length), 1)[0]]));
  }
  function gain(T, a, to, p) { const d = T.b[to]; if (d < 0) return T.ty[a] < 6 && to === HQ[p ^ 1] ? 900 : 0; const r = fight(T.ty[a], force(T, d)); return r > 0 ? VAL[T.ty[d]] + (T.ty[a] < 6 && to === HQ[p ^ 1] ? 900 : 0) : r < 0 ? -VAL[T.ty[a]] : VAL[T.ty[d]] - VAL[T.ty[a]]; }
  /** 手 m を指したあとの良さ。取り合いの損得、つぎの相手の攻め、進みぐあいを足す */
  function judge(T, p, m, lv) {
    const f = (m / 48) | 0, to = m % 48, a = T.b[f], d = T.b[to], t = T.ty[a], g = gain(T, a, to, p); if (g > 800 || lv < 3) return g + (t < 6 || lv < 3 ? DIST[p][f] - DIST[p][to] : 0);
    const r = d < 0 ? 1 : fight(t, force(T, d)), sa = T.at[a], sd = d < 0 ? 0 : T.at[d]; T.b[f] = -1; if (r > 0) { T.b[to] = a; T.at[a] = to; if (d >= 0) T.at[d] = -1; } else { T.at[a] = -1; if (!r) { T.b[to] = -1; T.at[d] = -1; } }
    let worst = 0, next = 0; for (const e of pieces(T, p ^ 1)) for (const x of reach(T.b, T.ty[e], T.at[e], p ^ 1)) if (T.b[x] >= 0 || x === HQ[p]) { const v = gain(T, e, x, p ^ 1); if (v > worst) worst = v; } if (r > 0) for (const x of reach(T.b, t, to, p)) if (T.b[x] >= 0) next = Math.max(next, gain(T, a, x, p));
    T.b[f] = a; T.b[to] = d; T.at[a] = sa; if (d >= 0) T.at[d] = sd;
    const step = DIST[p][f] - DIST[p][to]; return g - worst * (worst > 800 ? 1 : 0.55) + next * 0.22 + step * (t < 6 ? 1.6 : t === SPY || t === SAPPER ? 0.4 : 1) - (f === HQ[p] ? 6 : 0);
  }
  function think(S, p, lv, opt, o) {
    const rnd = (o && o.rnd) || Math.random; if (S.ph === 'set') return layout(rnd); const M = moves(S, p); if (lv === 1) { const A = M.filter((m) => S.b[m % 48] >= 0); return A.length && rnd() < 0.5 ? A[Math.floor(rnd() * A.length)] : M[Math.floor(rnd() * M.length)]; }
    const v = M.map(() => 0), end = Date.now() + ((o && o.ms) || 380), W = (o && o.w) || (lv === 2 ? 6 : 70); let k = 0; for (; k < W && (k < 3 || Date.now() < end); k++) { const G = sample(S, p, rnd), T = { ty: S.ty.map((t, i) => (i in G ? G[i] : t)), at: S.at.slice(), b: S.b.slice() }; for (let i = 0; i < M.length; i++) v[i] += judge(T, p, M[i], lv); }
    const z = v.map((x, i) => x / k + rnd() * (lv === 2 ? 6 : 1.5) - (S.q > 6 && S.mv[S.b[(M[i] / 48) | 0]] && S.b[M[i] % 48] < 0 && DIST[p][M[i] % 48] >= DIST[p][(M[i] / 48) | 0] ? Math.min(S.q, 40) * 0.12 : 0)); return M[z.indexOf(Math.max(...z))];
  }
  root.Gunjin = { n: 2, start, actors, ok, apply, auto, over, think, beat, fight, force, reach, moves, layout, good, sample, pieces, NAME, COUNT, HOME, HQ, NP, VAL, DIST, MINE, FLAG, cid, gate, QUIET };
})(typeof window !== 'undefined' ? window : globalThis);
