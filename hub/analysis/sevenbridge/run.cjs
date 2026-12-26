// セブンブリッジ：組をすぐ出すか持っておくか、鳴くか鳴かないか、7をどうするか
const E = require('../lib/engine.cjs')('sevenbridge', 'SevenBridge'), jobs = require('../lib/jobs.cjs');
const list = [{ name: '同じ', n: 200, stat: 1 }, { name: '鳴かない', n: 200, no: 1 }, { name: 'なるべく鳴く', n: 200, W: { pon: -8 } }, { name: '持っておく3', n: 200, W: { hold: 3 } }, { name: '持っておく5', n: 200, W: { hold: 5 } }, { name: '7を残す', n: 200, keep: 1 }, { name: '大きい札を気にしない', n: 200, W: { hope: 4 } }, { name: 'つながりを見ない', n: 200, W: { hope: 0 } }];
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 10; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g & 3; let S = E.start(o), called = [0, 0, 0, 0], had = null; const me = (p) => p === a && !j.stat;
    while (!E.over(S)) {
      if (S.tn === 0 && S.ph === 'draw' && !had) { had = S.h.map((h) => h.filter((c) => E.rk(c) === 6).length); called = [0, 0, 0, 0]; }
      const x = E.actors(S); let p = -1, m; if (!x.length) m = E.auto(S).m; else { p = x[Math.floor(Math.random() * x.length)]; m = E.think(S, p, 3, o, me(p) && j.W ? { W: j.W } : undefined); if (me(p)) { if (j.no && S.ph === 'claim') m = 'no'; if (j.keep && m[0] === 'm') { const c = m.slice(1).split(',').map(Number); if (c.length < 3 && S.h[p].length > 3) { const T = { ...S, h: S.h.map((h, q) => (q === p ? h.filter((y) => E.rk(y) !== 6) : h)) }; m = E.think(T, p, 3, o); if (!E.ok(S, p, m)) m = 'x' + T.h[p][0]; } } } if (/^[PC]/.test(m)) { called[p]++; if (j.stat) add(m[0] === 'P' ? 'ポン' : 'チー'); } }
      S = E.apply(S, p, m);
      if (S.ph === 'end') { const z = S.sum; add('回'); if (z.w < 0) add('流れ'); else { if (z.w === a) add('上がり'); if (j.stat) { add('周', Math.floor(S.tn / 4) + 1); add('上がり回'); if (z.first) add('いきなり'); for (let p = 0; p < 4; p++) { const k = Math.min(3, had[p]); add('7枚' + k); if (z.w === p) add('7上' + k); add('7点' + k, z.add[p]); if (z.w !== p && z.sev[p]) add('7持ち負け'); if (z.w !== p) add('負け人'); const c = Math.min(2, called[p]); add('鳴き' + c); if (z.w === p) add('鳴上' + c); add('鳴点' + c, z.add[p]); } } } add('点', z.add[a]); had = null; }
    }
    const z = E.over(S); add('n'); if (!z.rank[a]) add('勝ち', 1 / z.rank.filter((x) => !x).length);
  } return r;
}, +process.env.PAR || 4);
