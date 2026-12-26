// タブルート：攻めと守りは、つり合っているか。王のつかまえ方（はさむ／いつも4方）と、読みの深さを変えて対局する。
const vm = require('vm'), fs = require('fs'), path = require('path'), E = require('../lib/engine.cjs')('tablut', 'Tablut'), jobs = require('../lib/jobs.cjs'), rnd = (n) => Math.floor(Math.random() * n);
const src = fs.readFileSync(path.join(__dirname, '../../public/play/tablut/engine.js'), 'utf8'), from = 'else if (l[1] !== undefined && b[l[1]] === 1) out.push(e); continue; }', to = 'else if (RAY[e].every((r) => b[r[0]] === 1)) out.push(e); continue; }';
if (!src.includes(from)) throw Error('ルールの行が見つからない'); vm.runInThisContext(src.replace(from, to).replace('root.Tablut =', 'root.Tablut4 =')); const E4 = globalThis.Tablut4, list = [];
for (const [n, k] of [[400, 150], [2000, 150], [8000, 200], [30000, 100]]) for (const r of ['はさむ', '4方']) list.push({ name: r + '/' + n, n: k, nodes: n, four: r === '4方' });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; }, G = j.four ? E4 : E;
  for (let g = 0; g < (j.nodes > 4000 ? 2 : 4); g++) { const H = [G.start()]; let w, first = -1; while (!(w = G.result(H))) { const S = H[H.length - 1], L = G.legal(S); let m; if (H.length <= 4) { const Q = L.filter((x) => { const T = G.apply(S, x); return !G.ways(T) && !G.result([T]); }); m = (Q.length ? Q : L)[rnd((Q.length ? Q : L).length)]; } else m = G.run(H, { nodes: j.nodes, ms: 1e6 }).m; H.push(G.apply(S, m)); if (first < 0 && G.ways(H[H.length - 1])) first = H.length - 1; } add('n'); add('手数', H.length - 1); add(w.w < 0 ? '引き分け' : w.w ? '守り' : '攻め'); add('終わり_' + w.why); if (w.why === 'king') { const S = H[H.length - 2], k = S.indexOf(3); add(k === G.C ? 'つかまえた_玉座' : [31, 39, 41, 49].includes(k) ? 'つかまえた_となり' : 'つかまえた_外'); } if (first > 0) { add('道_回'); add('道_手', first); } }
  return r;
}, +process.env.PAR || 4);
