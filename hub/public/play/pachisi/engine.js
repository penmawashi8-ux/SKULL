// パチーシ（インドの古いすごろく）のルールとCPU。4人・向かいどうしが組
// 駒の位置：-1 まん中（まだ出ていない）、0〜6 自分の道を下る、7 先の城、8〜74 外まわり、75 先の城にもどる、76〜82 自分の道を上る、83 上がり（大きすぎる目でもよい）
(function (root) {
  'use strict';
  const VAL = [25, 10, 2, 3, 4, 5, 6], PROB = [1, 6, 15, 20, 15, 6, 1].map((x) => x / 64), HOME = 83, grace = (v) => v === 6 || v > 9, clone = (S) => JSON.parse(JSON.stringify(S));
  /** だれから見ても同じマスの番号。外まわりは 0〜67、自分だけの道は 100 から */
  const cell = (p, i) => (i < 0 || i >= HOME ? -1 : i > 6 && i < 76 ? (17 * p + i - 7) % 68 : 100 + p * 10 + (i < 7 ? i : 82 - i));
  const castle = (c) => c < 68 && [0, 4, 13].includes(c % 17), mates = (S, p, q) => p === q || (!S.opt0.solo && (p + q) % 2 === 0);
  const done = (S, p) => S.pos[p].every((x) => x === HOME);
  const start = (opt) => ({ opt0: opt, pos: Array.from({ length: 4 }, () => [0].concat(Array(opt.four ? 3 : 1).fill(-1))), turn: opt.seed % 4, ph: 'roll', k: 0, v: 0, up: -1, act: null, tn: 0 });
  /** だれの駒を動かすか。自分が全部上がったら、味方を手伝う */
  const owner = (S, p) => (!S.opt0.solo && done(S, p) ? (p + 2) % 4 : p);
  const actors = (S) => (over(S) || (S.ph === 'move' && !moves(S).length) ? [] : [S.turn]);
  function to(S, q, i, v) {                                   // q の i 番目の駒を v 進めた先（動けなければ -2）
    const x = S.pos[q][i]; if (x === HOME) return -2; let y; if (x < 0) { if (!grace(v) && S.pos[q].some((z) => z >= 0 && z < HOME)) return -2; y = 0; } else y = Math.min(HOME, x + v);                       // 大きすぎる目でも上がれる
   
    const c = cell(q, y); if (c >= 0 && castle(c)) for (let r = 0; r < 4; r++) if (!mates(S, r, q) && S.pos[r].some((z) => cell(r, z) === c)) return -2;   // 敵のいる城には止まれない
    return y;
  }
  function moves(S) { const q = owner(S, S.turn), o = [], seen = new Set(); S.pos[q].forEach((x, i) => { if (!seen.has(x) && to(S, q, i, S.v) >= 0) { seen.add(x); o.push(i); } }); return o; }
  function ok(S, p, m) { if (p !== S.turn) return false; return S.ph === 'roll' ? m === 'r' : m === 'no' || (Number.isInteger(m) && moves(S).includes(m)); }
  function apply(S0, p, m) {
    const S = clone(S0); if (m === 'r') { const r = root.BGRand(S.opt0.seed + S.k * 7919 + 17); r(); S.sh = Array.from({ length: 6 }, () => (r() < 0.5 ? 1 : 0)); S.up = S.sh.reduce((a, b) => a + b, 0); S.v = VAL[S.up]; S.k++; S.ph = 'move'; S.act = [p, 'r']; return S; }
    const t = S.turn; let again = grace(S.v); S.act = [t, 'no'];
    if (Number.isInteger(m)) {
      const q = owner(S, t), y = to(S, q, m, S.v), from = S.pos[q][m], c = cell(q, y); S.pos[q][m] = y; let hit = 0;
      if (c >= 0 && c < 68) for (let r = 0; r < 4; r++) if (!mates(S, r, q)) S.pos[r] = S.pos[r].map((z) => { if (cell(r, z) === c) { hit++; return -1; } return z; });
      if (hit) again = true; S.act = [t, 'm', q, m, from, y, hit];
    }
    S.ph = 'roll'; if (!again) { S.turn = (t + 1) % 4; S.tn++; } return S;
  }
  const prog = (S, p) => S.pos[p].reduce((a, x) => a + x + 1, 0);
  function over(S) {
    const w = S.opt0.solo ? [0, 1, 2, 3].find((p) => done(S, p)) : [0, 1].find((p) => done(S, p) && done(S, p + 2)); if (w === undefined) return null;
    const pr = [0, 1, 2, 3].map((p) => prog(S, p)), score = S.pos.map((a) => a.filter((x) => x === HOME).length);
    return S.opt0.solo ? { score, rank: pr.map((v, p) => (p === w ? 0 : 1 + pr.filter((x, q) => q !== w && x > v).length)) } : { score, rank: [0, 1, 2, 3].map((p) => (p % 2 === w ? 0 : 1)), team: w };
  }
  const auto = (S) => (!over(S) && S.ph === 'move' && !moves(S).length ? { m: 'no', ms: 1100 } : null);

  /* ── CPU ── */
  /** 位置 c にいる q の駒が、次に取られる見込み */
  function risk(S, q, c) { if (c < 0 || c > 67 || castle(c)) return 0; let safe = 1; for (let r = 0; r < 4; r++) if (!mates(S, r, q)) { let h = 0; for (let u = 0; u < 7; u++) if (S.pos[r].some((x) => x >= 0 && x + VAL[u] < HOME && cell(r, x + VAL[u]) === c)) h += PROB[u]; safe *= 1 - h; } return 1 - safe; }
  function worth(S, q, lv, W) {                                // q の組から見た良さ
    let v = 0; for (let r = 0; r < 4; r++) { const g = mates(S, r, q) ? 1 : S.opt0.solo ? -0.45 : -0.8; for (const x of S.pos[r]) { if (x < 0) v -= g * W.out; else if (x === HOME) v += g * (HOME + W.home); else { const c = cell(r, x); v += g * x; if (c < 68 && castle(c)) v += g * W.castle; if (lv > 2 && g > 0) v -= risk(S, r, c) * (x + W.out) * W.risk; } } } return v;
  }
  const W0 = { out: 18, home: 8, castle: 2, risk: 1 };
  function think(S, p, lv, opt, o) {
    if (S.ph === 'roll') return 'r'; const L = moves(S); if (!L.length) return 'no'; if (lv === 1 && Math.random() < 0.6) return L[Math.floor(Math.random() * L.length)];
    const q = owner(S, p), W = (o && o.W) || W0; let b = null; for (const m of L.concat(lv > 2 ? ['no'] : [])) { const N = apply(S, p, m), v = worth(N, q, lv, W) + (N.turn === p ? 4 : 0) + Math.random() * 0.01; if (!b || v > b[0]) b = [v, m]; } return b[1];
  }
  root.Pachisi = { n: 4, start, actors, ok, apply, auto, over, think, moves, owner, cell, castle, to, VAL, PROB, HOME, grace, risk, prog, mates, W0 };
})(typeof window !== 'undefined' ? window : globalThis);
