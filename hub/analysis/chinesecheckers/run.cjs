// チャイニーズチェッカー：先手の得、かかる手数、飛びの長さ、「置いていかれた玉」と勝ち負けの関係。
const E = require('../lib/engine.cjs')('chinesecheckers', 'ChineseCheckers'), jobs = require('../lib/jobs.cjs'), rnd = (n) => Math.floor(Math.random() * n);
const list = [{ name: '1200', n: 150, nodes: 1200 }, { name: '6000', n: 120, nodes: 6000 }], last = (S, p) => { let m = 0; for (let i = 0; i < 121; i++) if (S[i] === p + 1) m = Math.max(m, E.DIST[p][i]); return m; };
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; };
  for (let g = 0; g < 4; g++) {
    const H = [E.start()]; let w; const J = [];
    while (!(w = E.result(H))) { const S = H[H.length - 1]; let m; if (H.length <= 2) { const L = E.legal(S).filter((x) => E.DIST[S[121]][x & 127] > E.DIST[S[121]][x >> 7]); m = L[rnd(L.length)]; } else m = E.run(H, { nodes: j.nodes, ms: 1e6 }).m; const p = E.path(S, m), n = E.N1[p[0]].includes(p[p.length - 1]) ? 0 : p.length - 1; J.push(n); H.push(E.apply(S, m)); }
    const n = H.length - 1; add('n'); if (w.w < 0) { add('引き分け'); continue; } add(w.w ? '後手' : '先手'); add('手', Math.ceil(n / 2)); add('終わり_' + w.why); const lose = w.w ^ 1; add('負けの残り歩', E.need(H[n], lose)); let k = 0; { const s = H[n].slice(); add('負けの残り玉', E.GOAL[lose].filter((i) => s[i] !== lose + 1).length); }
    J.forEach((x, i) => { const z = i < n / 3 ? '前' : i < n * 2 / 3 ? '中' : '後'; add(z + '_回'); add(z + '_飛' + Math.min(x, 6)); const S = H[i], T = H[i + 1], p = S[121]; add(z + '_歩', E.need(S, p) - E.need(T, p)); });
    for (const t of [20, 30, 40]) if (n > t) { const S = H[t], a = E.need(S, 0), b = E.need(S, 1), la = last(S, 0), lb = last(S, 1); if (a !== b) { add('歩' + t + '_回'); if ((a < b ? 0 : 1) === w.w) add('歩' + t + '_当'); } if (la !== lb) { add('後' + t + '_回'); if ((la < lb ? 0 : 1) === w.w) add('後' + t + '_当'); } if (Math.abs(a - b) < 3 && la !== lb) { add('同' + t + '_回'); if ((la < lb ? 0 : 1) === w.w) add('同' + t + '_当'); } }
  }
  return r;
}, +process.env.PAR || 4);
