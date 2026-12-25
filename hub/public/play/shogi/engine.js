// 本将棋（9×9）。ルールとCPUの本体は /play/lib/shogi-core.js にある
(function (root) {
  'use strict';
  if (typeof importScripts === 'function') importScripts('/play/lib/search.js', '/play/lib/shogi-core.js');
  const B = [2, 3, 4, 7, 8, 7, 4, 3, 2];
  const E = root.BGShogi({
    w: 9, h: 9, zone: 3, kinds: [1, 2, 3, 4, 5, 6, 7], maxPly: 500,
    value: [0, 100, 280, 310, 480, 780, 920, 540, 0, 420, 440, 450, 500, 1050, 1250], safe: true,
    start(S) { for (let i = 0; i < 9; i++) { S[i] = B[i] + 16; S[18 + i] = 17; S[54 + i] = 1; S[72 + i] = B[i]; } S[10] = 22; S[16] = 21; S[64] = 5; S[70] = 6; },
    // 位置の点。王は隅へ、飛車は自分の歩の前を、歩は前へ
    pos(t, c, s, a) {
      const f = c ? 8 - s % 9 : s % 9;
      if (t === 8) return a === 0 ? (f < 3 || f > 6 ? 45 : f === 3 ? 25 : 0) : a === 1 ? (f < 3 || f > 6 ? 40 : 5) : -35 * a;
      if (t === 1) return a * 4; if (t === 4) return a === 0 ? -14 : a < 5 ? a * 5 : 10; if (t === 7) return a === 0 ? -4 : a < 3 ? 5 : -8; if (t === 3) return a === 0 ? 0 : a < 3 ? 12 : 0; return 0;
    },
    levels: [null, { depth: 1, noise: 260, ms: 700 }, { depth: 2, noise: 60, ms: 1500 }, { ms: 1000, depth: 6 }, { ms: 3200 }],
  });
  root.Shogi = E;
  if (typeof importScripts === 'function') onmessage = (e) => { const d = e.data; postMessage({ id: d.id, m: E.think(d.H, d.opt, d.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
