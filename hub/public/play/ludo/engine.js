// ルドー（4人で競うすごろく）のルールとCPU。
// 駒の位置：-1 待機、0〜50 外まわり（自分の出口から数えて）、51〜55 自分だけの道、56 上がり（ちょうどの目だけ）
(function (root) {
  'use strict';
  const HOME = 56, clone = (S) => JSON.parse(JSON.stringify(S));
  /** だれから見ても同じマスの番号。外まわりは 0〜51、自分だけの道は 100 から */
  const cell = (p, i) => (i < 0 || i >= HOME ? -1 : i < 51 ? (13 * p + i) % 52 : 100 + p * 10 + i - 51);
  const start = (opt) => ({ opt0: opt, pos: Array.from({ length: 4 }, () => Array(opt.four ? 4 : 2).fill(-1)), turn: opt.seed % 4, ph: 'roll', k: 0, v: 0, six: 0, act: null, tn: 0 });
  /** 2つ重なった敵の駒（とりで）は、通れない */
  const wall = (S, p, c) => { for (let r = 0; r < 4; r++) if (r !== p) { let n = 0; for (const z of S.pos[r]) if (cell(r, z) === c) n++; if (n > 1) return true; } return false; };
  function to(S, p, i, v) { const x = S.pos[p][i]; if (x === HOME) return -2; if (x < 0) return v === 6 && !wall(S, p, cell(p, 0)) ? 0 : -2; const y = x + v; if (y > HOME) return -2; for (let z = x + 1; z <= y && z < 51; z++) if (wall(S, p, cell(p, z))) return -2; return y; }
  function moves(S) { const o = [], seen = new Set(), p = S.turn; S.pos[p].forEach((x, i) => { if (!seen.has(x) && to(S, p, i, S.v) >= 0) { seen.add(x); o.push(i); } }); return o; }
  const lost = (S) => S.ph === 'move' && S.six > 2, stuck = (S) => S.ph === 'move' && (lost(S) || !moves(S).length);
  const actors = (S) => (over(S) || stuck(S) ? [] : [S.turn]);
  function ok(S, p, m) { return p === S.turn && (S.ph === 'roll' ? m === 'r' : Number.isInteger(m) && !lost(S) && moves(S).includes(m)); }
  function apply(S0, p, m) {
    const S = clone(S0); if (m === 'r') { const r = root.BGRand(S.opt0.seed + S.k * 7919 + 41); r(); S.v = 1 + Math.floor(r() * 6); S.k++; S.six = S.v === 6 ? S.six + 1 : 0; S.ph = 'move'; S.act = [p, 'r']; return S; }
    const t = S.turn, again = S.v === 6 && S.six < 3; S.act = [t, 'no'];
    if (Number.isInteger(m)) { const y = to(S, t, m, S.v), from = S.pos[t][m], c = cell(t, y); S.pos[t][m] = y; let hit = 0; if (c >= 0 && c < 52) for (let r = 0; r < 4; r++) if (r !== t) S.pos[r] = S.pos[r].map((z) => { if (cell(r, z) === c) { hit++; return -1; } return z; }); S.act = [t, 'm', t, m, from, y, hit]; }
    S.ph = 'roll'; if (!again) { S.turn = (t + 1) % 4; S.six = 0; S.tn++; } return S;
  }
  const prog = (S, p) => S.pos[p].reduce((a, x) => a + x + 1, 0), done = (S, p) => S.pos[p].every((x) => x === HOME);
  function over(S) { const w = [0, 1, 2, 3].find((p) => done(S, p)); if (w === undefined) return null; const pr = [0, 1, 2, 3].map((p) => S.pos[p].filter((x) => x === HOME).length * 1000 + prog(S, p));      // 上がった駒の数、同じなら進んだ数
    return { score: S.pos.map((a) => a.filter((x) => x === HOME).length), rank: pr.map((v, p) => (p === w ? 0 : 1 + pr.filter((x, q) => q !== w && x > v).length)) }; }
  const auto = (S) => (!over(S) && stuck(S) ? { m: 'no', ms: 1000 } : null);

  /* ── CPU ── */
  /** 位置 z にいる p の駒が、次の1周で取られる見込み */
  function risk(S, p, z) { if (z < 0 || z > 50) return 0; const c = cell(p, z); if (S.pos[p].filter((x) => x === z).length > 1) return 0; let safe = 1; for (let r = 0; r < 4; r++) if (r !== p) { let h = 0; const at = S.pos[r]; for (let v = 1; v < 7; v++) if (at.some((x) => x >= 0 && x + v < 51 && cell(r, x + v) === c) || (v === 6 && at.includes(-1) && cell(r, 0) === c)) h++; h /= 6; if (at.some((x) => x >= 0 && x + 6 < 51)) for (let v = 1; v < 7; v++) if (at.some((x) => x >= 0 && x + 6 + v < 51 && cell(r, x + 6 + v) === c)) h += 1 / 36; safe *= 1 - Math.min(1, h); } return 1 - safe; }
  const W0 = { out: 14, home: 14, lane: 8, wall: 3, risk: 1, foe: 0.4 };
  function worth(S, p, lv, W) { let v = 0; for (let r = 0; r < 4; r++) { const g = r === p ? 1 : -W.foe; for (const x of S.pos[r]) { if (x < 0) v -= g * W.out; else { v += g * (x + (x === HOME ? W.home : x > 50 ? W.lane : 0)); if (lv > 2 && r === p) v -= risk(S, r, x) * (x + W.out) * W.risk; } } } if (lv > 2) { const o = S.pos[p].filter((x) => x >= 0 && x < 51); if (new Set(o).size < o.length) v += W.wall; } return v; }
  function think(S, p, lv, opt, o) {
    if (S.ph === 'roll') return 'r'; const L = moves(S); if (!L.length) return null; if (L.length === 1) return L[0]; if (lv === 1) return L[Math.floor(Math.random() * L.length)]; if (lv === 2 && Math.random() < 0.6) lv = 3;
    const W = (o && o.W) || W0; let b = null; for (const m of L) { const v = worth(apply(S, p, m), p, lv, W) + Math.random() * 0.01; if (!b || v > b[0]) b = [v, m]; } return b[1];
  }
  root.Ludo = { n: 4, start, actors, ok, apply, auto, over, think, moves, cell, to, wall, lost, HOME, risk, prog, worth, W0 };
})(typeof window !== 'undefined' ? window : globalThis);
