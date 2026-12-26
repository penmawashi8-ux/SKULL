// ルドー：4つの作戦（追い返す・守る・先を急ぐ・でたらめ）と、最初にふる人の有利、6が出るまでの待ち時間
const E = require('../lib/engine.cjs')('ludo', 'Ludo'), jobs = require('../lib/jobs.cjs'), R = Math.random;
const rnd = (a) => a[Math.floor(R() * a.length)], best = (L, f) => { let b = -1e9, o = []; for (const m of L) { const v = f(m); if (v > b) { b = v; o = [m]; } else if (v === b) o.push(m); } return rnd(o); };
const hits = (S, p, m) => { const y = E.to(S, p, m, S.v), c = E.cell(p, y); if (c < 0 || c > 51) return 0; let n = 0; for (let r = 0; r < 4; r++) if (r !== p) for (const z of S.pos[r]) if (E.cell(r, z) === c) n += z + 1; return n; };
const PLAY = { でたらめ: (S, p, L) => rnd(L), 急ぐ: (S, p, L) => best(L, (m) => S.pos[p][m]), 追い返す: (S, p, L) => { const c = L.filter((m) => hits(S, p, m)); return c.length ? best(c, (m) => hits(S, p, m)) : rnd(L); }, 守る: (S, p, L) => best(L, (m) => { const y = E.to(S, p, m, S.v); return E.risk(S, p, S.pos[p][m]) * (S.pos[p][m] + 5) - (y > 50 ? 0 : E.risk(S, p, y) * (y + 5)); }), ぜんぶ見る: (S, p) => E.think(S, p, 3, {}) }, NM = Object.keys(PLAY);
const list = []; for (const four of [false, true]) { const t = four ? '4つ_' : '2つ_'; for (const k of NM.slice(1)) list.push({ name: t + k, n: 40, four, k }); list.push({ name: t + '同じ', n: 60, four }); } list.push({ name: '2つ_4作戦', n: 60, four: false, mix: 1 }, { name: '4つ_4作戦', n: 60, four: true, mix: 1 });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < (j.four ? 12 : 40); g++) {
    const o = { seed: Math.floor(R() * 2 ** 31), four: j.four }, f = o.seed % 4, a = Math.floor(R() * 4); let S = E.start(o), roll = 0; const who = (p) => (j.mix ? NM[1 + (p + a) % 4] : j.k ? (p === a ? j.k : 'でたらめ') : 'ぜんぶ見る'), out = [0, 0, 0, 0], tn = [0, 0, 0, 0];
    while (!E.over(S)) { const x = E.actors(S); if (!x.length) { S = E.apply(S, -1, 'no'); if (!j.k && !j.mix) add('動けない'); continue; } const p = x[0]; if (S.ph === 'roll') { roll++; if (!S.six) tn[p]++; S = E.apply(S, p, 'r'); } else { const L = E.moves(S), m = PLAY[who(p)](S, p, L); if (S.pos[p][m] < 0 && !out[p]) { out[p] = 1; add('出発', tn[p]); add('出発人'); } if (hits(S, p, m)) add('追い返し'); if (L.length > 1) add('選べた'); S = E.apply(S, p, m); } }
    const w = E.over(S).rank.indexOf(0); add('n'); add('ふった', roll); if (j.mix) { add('勝_' + who(w)); } else if (j.k) { if (w === a) add('勝ち'); } add('席_' + (w - f + 4) % 4);
  } return r;
}, +process.env.PAR || 4);
