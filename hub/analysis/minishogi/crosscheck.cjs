// ゲーム本体の engine.js と C版（ms.h）で、指せる手が1つずつ同じかを見る。CPUの強さの順も確かめる
require('../../public/play/minishogi/engine.js');
const M = globalThis.MiniShogi, { execFileSync } = require('child_process');
const N = +process.argv[2] || 20000, G = +process.argv[3] || 20;
const L = execFileSync(__dirname + '/perft', ['gen', String(N), '7'], { maxBuffer: 1 << 28 }).toString().trim().split('\n'), K = ' PSGBRK';
let ng = 0, mv = 0;
const usi = (m) => { const f = m & 31, t = m >> 5 & 31, sq = (s) => 'abcde'[s % 5] + (5 - Math.floor(s / 5)); return (f >= 25 ? K[f - 25] + '@' : sq(f)) + sq(t) + (m >> 10 ? '+' : ''); };
for (const l of L) {
  const [f, ck, ms] = l.split('|'), [, b, h, t] = f.match(/^(\S+)\[(.*)\] (.)$/), p = new Uint8Array(40); let s = 0, pr = 0;
  for (const ch of b) { if (ch === '/') continue; if (ch === '+') { pr = 8; continue; } if (ch >= '1' && ch <= '5') { s += +ch; continue; } const k = K.indexOf(ch.toUpperCase()), c = ch > 'Z' ? 1 : 0; p[s] = k | pr | c << 4; if (k === 6) p[37 + c] = s; pr = 0; s++; }
  for (const ch of h) p[(ch > 'Z' ? 31 : 25) + K.indexOf(ch.toUpperCase())]++;
  p[39] = t === 'b' ? 1 : 0;
  const a = M.legal(p).map(usi).sort().join(' '), c = ms.trim().split(' ').filter(Boolean).sort().join(' '); mv += M.legal(p).length;
  if (a !== c || M.inCheck(p) !== !!+ck) { if (ng++ < 3) console.log(l, '\n', a); }
}
console.log(`JSとC 局面 ${L.length} 指せる手 ${mv} 食い違い ${ng}`);
for (const [a, b] of [[2, 1], [3, 2], [4, 3]]) {
  let w = 0, l = 0, e = 0, t = 0, n = 0; const T = Date.now();
  for (let g = 0; g < G && Date.now() - T < 25000; g++) {
    const H = [M.start()]; let r; while (!(r = M.result(H, 1)) && H.length < 300) { const me = (H.length + 1 + g) % 2 === 0 ? a : b, o = { ...M.LEVELS[me], rep: 1 }; if (o.ms) o.ms = 60; if (H.length < 5 && me === 4) { o.noise = 30; } const q = Date.now(), x = M.think(H, o); if (me === a) { t += Date.now() - q; n++; } H.push(M.apply(H[H.length - 1], x.m)); }
    if (!r || r.w < 0) e++; else if ((r.w + g) % 2 === 0) w++; else l++;
  }
  console.log(`強さ${a} 対 強さ${b}: ${w}勝${l}敗${e}分 平均${(t / n).toFixed(0)}ミリ秒`);
}
const q = Date.now(), r = M.think([M.start()], { ms: 1500, depth: 30, rep: 1 }); console.log('最強 1.5秒で深さ', r.d, '局面', M.nodes(), usi(r.m));
process.exit(ng ? 1 : 0);
