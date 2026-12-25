// てのひら将棋（3×4）。王・金・銀・歩が1枚ずつ。ルールとCPUの本体は /play/lib/shogi-core.js にある
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js', '/play/lib/shogi-core.js');
  const E = root.BGShogi({
    w: 3, h: 4, zone: 1, kinds: [1, 4, 7], promote: [1], maxPly: 300, tryWin: true, simpleRep: true,
    value: [0, 100, 0, 0, 300, 0, 0, 380, 0, 330, 0, 0, 0, 0, 0],
    start(S) { const B = [4, 7, 8];   // 並べ方は、全局面を解いて選んだ（analysis/tenohira）
      for (let i = 0; i < 3; i++) { S[9 + i] = B[i]; S[2 - i] = B[i] + 16; } S[8] = 1; S[3] = 17; },
    pos: (t, c, s, a) => (t === 8 ? a * 25 : 0),
    levels: [null, { depth: 1, noise: 200, ms: 400 }, { depth: 3, noise: 50, ms: 700 }, { depth: 7, ms: 900 }, { ms: 2200 }],
  });
  root.Tenohira = E;
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: E.think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
