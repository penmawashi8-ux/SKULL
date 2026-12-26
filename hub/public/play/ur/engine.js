// ウルのゲーム（2人）のルールとCPU。
// 駒の位置：0 まだ出ていない、1〜4 自分だけのマス、5〜12 いっしょに通るマス、13・14 自分だけのマス、15 上がり。花のマスは 4・8・14
(function (root) {
  'use strict';
  const HOME = 15, PROB = [1, 4, 6, 4, 1].map((x) => x / 16), clone = (S) => JSON.parse(JSON.stringify(S)), flower = (t) => t === 4 || t === 8 || t === 14, both = (t) => t > 4 && t < 13, count = (o) => (o.few ? 4 : 7);
  const start = (opt) => ({ opt0: opt, pos: [0, 1].map(() => Array(count(opt)).fill(0)), turn: opt.seed % 2, ph: 'roll', k: 0, v: -1, sh: null, act: null });
  const actors = (S) => (over(S) || (S.ph === 'move' && !moves(S).length) ? [] : [S.turn]);
  /** p の i 番目の駒を v 進めた先（動けなければ -1） */
  function to(S, p, i, v) { const x = S.pos[p][i], t = x + v; if (x === HOME || !v || t > HOME) return -1; if (t < HOME && S.pos[p].includes(t)) return -1; if (t === 8 && S.pos[p ^ 1].includes(8)) return -1; return t; }   // 上がりはちょうどの目だけ。まん中の花にいる駒は、取られない
  function moves(S) { const o = [], seen = new Set(); S.pos[S.turn].forEach((x, i) => { if (!seen.has(x) && to(S, S.turn, i, S.v) >= 0) { seen.add(x); o.push(i); } }); return o; }
  const ok = (S, p, m) => p === S.turn && !over(S) && (S.ph === 'roll' ? m === 'r' : Number.isInteger(m) && moves(S).includes(m));
  function apply(S0, p, m) {
    const S = clone(S0), t = S.turn; if (m === 'r') { const r = root.BGRand(S.opt0.seed + S.k * 7919 + 17); r(); S.sh = Array.from({ length: 4 }, () => (r() < 0.5 ? 1 : 0)); S.v = S.sh.reduce((a, b) => a + b, 0); S.k++; S.ph = 'move'; S.act = [p, 'r']; return S; }
    S.act = [t, 'no']; let again = false; if (Number.isInteger(m)) { const y = to(S, t, m, S.v), from = S.pos[t][m]; S.pos[t][m] = y; let hit = 0; if (both(y)) S.pos[t ^ 1] = S.pos[t ^ 1].map((z) => { if (z === y) { hit++; return 0; } return z; }); again = flower(y); S.act = [t, 'm', from, y, hit]; }
    S.ph = 'roll'; if (!again) S.turn ^= 1; return S;
  }
  const home = (S, p) => S.pos[p].filter((x) => x === HOME).length;
  function over(S) { const w = [0, 1].find((p) => S.pos[p].every((x) => x === HOME)); return w === undefined ? null : { score: [home(S, 0), home(S, 1)], rank: [w, w ^ 1] }; }
  const auto = (S) => (!over(S) && S.ph === 'move' && !moves(S).length ? { m: 'no', ms: 1200 } : null);

  /* ── CPU ── */
  // 局面のよさ（勝ちやすさのもと）。全部の局面を解いた答えに合わせて、重みを決めた（analysis/ur/fit.py）
  const FIT = [0, 0.051, 0.076, 0.102, 0.068, 0.127, 0.137, 0.159, 0.357, 0.188, 0.189, 0.233, 0.282, 0.342, 0.302, 0.438], TURN = 0.077;
  const near = (x, L) => L.reduce((a, b) => a + (b < x && x <= b + 4 ? PROB[x - b] : 0), 0), danger = (a, b) => a.reduce((v, x) => v + (both(x) && x !== 8 ? x * near(x, b) : 0), 0);
  /** p から見た勝つ見込み。turn：次にふるのが p なら1 */
  function value(S, p) { if (S.pos[p].every((x) => x === HOME)) return 1; if (S.pos[p ^ 1].every((x) => x === HOME)) return 0; const a = S.pos[p], b = S.pos[p ^ 1], t = S.turn === p; let v = t ? TURN : -TURN; for (const x of a) v += FIT[x]; for (const x of b) v -= FIT[x]; v -= t ? 0.003 * danger(b, a) : 0.01 * danger(a, b); return 1 / (1 + Math.exp(-v)); }
  function step(S, m) { const t = S.turn, y = to(S, t, m, S.v), pos = [S.pos[0].slice(), S.pos[1].slice()]; pos[t][m] = y; if (both(y)) pos[t ^ 1] = pos[t ^ 1].map((z) => (z === y ? 0 : z)); return { opt0: S.opt0, pos, turn: flower(y) ? t : t ^ 1, ph: 'roll', k: S.k, v: -1 }; }
  function think(S, p, lv) {
    if (S.ph === 'roll') return 'r'; const M = moves(S); if (M.length < 2) return M[0]; const pick = (f) => M.map((m) => [f(m) + Math.random() * 1e-6, m]).sort((a, b) => b[0] - a[0])[0][1];
    if (lv === 1) return Math.random() < 0.5 ? M[Math.floor(Math.random() * M.length)] : pick((m) => S.pos[p][m]);
    if (lv === 2) return pick((m) => { const x = S.pos[p][m], y = to(S, p, m, S.v), hit = both(y) && S.pos[p ^ 1].includes(y); return (hit ? 6 + y * 0.4 : 0) + (flower(y) ? 5 : 0) + (y === HOME ? 3 : 0) + (x === 0 ? 2 : 0) + y * 0.1 + Math.random() * 2; });
    return pick((m) => value(step(S, m), p));
  }
  root.Ur = { n: 2, start, actors, ok, apply, auto, over, moves, to, flower, both, home, count, HOME, PROB, think, step, value };
})(typeof window !== 'undefined' ? window : globalThis);
