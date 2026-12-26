// ミニブリッジ：「2人で25点ならゲーム」「8枚あれば切り札」は本当か。
const E = require('../lib/engine.cjs')('minibridge', 'MiniBridge'), jobs = require('../lib/jobs.cjs'), { su, pts, points, need } = E, list = [{ name: '早い計算', n: 400 }]; for (const h of [20, 22, 24, 25, 26, 28]) list.push({ name: 'なし/' + h, n: 60, h, d: 4 }); for (const h of [20, 22, 24, 25, 26, 28]) for (const f of [8, 9]) list.push({ name: f + '枚/' + h, n: 50, h, f });
const deal = () => { const d = BGShuffle(Math.floor(Math.random() * 2 ** 31)), h = [0, 1, 2, 3].map((p) => d.slice(p * 13, p * 13 + 13).sort(E.by)); return h; }, len = (h, s) => h[0].concat(h[2]).filter((c) => su(c) === s).length;
const st = (h, d) => ({ h: h.map((x) => x.slice()), hcp: h.map(pts), decl: 0, dum: 2, turn: 1, ph: 'play', con: [d, 1], tr: d, t: [], last: null, seen: [], won: [0, 0], k: 0, no: h.map(() => [0, 0, 0, 0]), sum: null, sc: [0, 0], deal: 0, opt0: {} });
const bal = (h) => [0, 2].every((p) => { const n = [0, 1, 2, 3].map((s) => h[p].filter((c) => su(c) === s).length).sort(); return n[0] > 1 && n[1] > 2 - (n[0] > 2 ? 0 : 0); });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  if (!j.h) {                                        // 全員の手札が見えているときの手早い打ち方で、たくさんの配りを数える
    for (let g = 0; g < 1500; g++) {
      const h = deal(), H = pts(h[0]) + pts(h[2]); if (H < 20) { const t = h[0]; h[0] = h[1]; h[1] = h[2]; h[2] = h[3]; h[3] = t; } const P = pts(h[0]) + pts(h[2]), a = len(h, 0), b = len(h, 1), M = a >= b ? 0 : 1, f = Math.max(a, b), avg = (d) => { const o = []; for (let i = 0; i < 4; i++) o.push(E.roll(st(h, d), h, d, 1)); return o; }, N = avg(4), T = avg(M), B = bal(h);
      for (const n of N) { add('なし_' + P + '_回'); add('なし_' + P + '_成', n >= 9 ? 1 : 0); add('なし_' + P + '_取', n); if (B) { add('平_' + P + '_回'); add('平_' + P + '_成', n >= 9 ? 1 : 0); } }
      for (const n of T) { const z = Math.min(10, f) + '_' + P; add('高_' + z + '_回'); add('高_' + z + '_成', n >= 10 ? 1 : 0); add('高_' + z + '_取', n); } add('配り');
      if (P >= 21 && P <= 26) { const k = 'くらべ_' + Math.min(10, f); add(k + '_回'); add(k + '_切', T.reduce((x, y) => x + y, 0) / 4); add(k + '_無', N.reduce((x, y) => x + y, 0) / 4); }
    } return r;
  }
  for (let g = 0; g < 4; g++) { let h, d = 4; for (;;) { h = deal(); if (pts(h[0]) + pts(h[2]) !== j.h) continue; if (j.f) { const a = len(h, 0), b = len(h, 1); if (Math.max(a, b) !== j.f) continue; d = a >= b ? 0 : 1; } else if (!bal(h)) continue; break; } let S = st(h, d); while (S.ph !== 'end') S = E.apply(S, E.actors(S)[0], E.think(S, E.actors(S)[0], 3, {}, { w: 24 })); add('n'); add('取', S.sum.n); add('成', S.sum.n >= need(d, 1) ? 1 : 0); add('点G', points(d, 1, S.sum.n)); add('点P', points(d, 0, S.sum.n)); }
  return r;
}, +process.env.PAR || 4);
