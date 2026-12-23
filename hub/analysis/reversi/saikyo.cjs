// 「最強」の強さと、読みの正しさを確かめる。ゲーム画面の readPick をそのまま取り出して使う。
// node saikyo.cjs 局数 1手の制限ミリ秒 ["4:つよい" のように1組だけ]
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../public/play/reversi/index.html'), 'utf8');
const code = src.slice(src.indexOf('  function readPick'), src.indexOf('  // ── 「最強」の読み（ここまで）'));
const W = JSON.parse('[' + src.match(/const WEIGHTS = \[([^\]]*)\]/)[1].replace(/,\s*$/, '') + ']');
const DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const readPick = new Function('DIRS', 'WEIGHTS', 'performance', code + '; return readPick;')(DIRS, W, performance);
const fl = (b, i, me) => { if (b[i]) return []; const o = []; for (const [y, x] of DIRS) { let r = (i >> 3) + y, c = (i & 7) + x, t = []; while (r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === 3 - me) { t.push(r * 8 + c); r += y; c += x; } if (t.length && r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === me) o.push(...t); } return o; };
const mv = (b, p) => b.map((_, i) => i).filter(i => fl(b, i, p).length);
const put = (b, i, p) => { const n = b.slice(); fl(b, i, p).forEach(j => n[j] = p); n[i] = p; return n; };
const near = { 0: [1, 8, 9], 7: [6, 14, 15], 56: [48, 49, 57], 63: [54, 55, 62] };
const top = (ms, f) => { let q = ms[0], s = -1e9; for (const i of ms) { const v = f(i); if (v > s) s = v, q = i; } return q; };
const P = {
  'でたらめ': (b, S, p) => { const m = mv(b, p); return m[Math.random() * m.length | 0]; },
  'つよい': (b, S, p) => top(mv(b, p), i => W[i] + 2 * fl(b, i, p).length + (S.has(i) ? 18 : 0)),
  '記事の4つの決まり': (b, S, p) => top(mv(b, p), i => { let s = Math.random() * .5 - mv(put(b, i, p), 3 - p).length, bad = 0; for (const k in near) { if (+k === i) s += 1000; else if (!b[k] && near[k].includes(i)) bad = 1; } return s - bad * 1000 + (S.has(i) && !bad ? 100 : 0); }),
};
const N = +process.argv[2] || 40, MS = +process.argv[3] || 450, ONLY = process.argv[4];  let slow = 0;
function start(st) { const b = Array(64).fill(0); b[27] = b[36] = 2; b[28] = b[35] = 1; const S = new Set(); while (S.size < st) { const i = Math.random() * 64 | 0; if (![0, 7, 56, 63].includes(i) && !((i >> 3) > 1 && (i >> 3) < 6 && (i & 7) > 1 && (i & 7) < 6)) S.add(i); } return [b, S]; }
const step = (b, S, p, i) => { const n = put(b, i, p), again = S.has(i) && mv(n, p).length; const T = new Set(S); T.delete(i); return [n, T, again ? p : 3 - p]; };
// 検算: 残りわずかな局面で、枝を切らない素朴な読み切りと同じ値の手を選んでいるか
const full = (b, S, p) => { const m = mv(b, p); if (!m.length) return mv(b, 3 - p).length ? -full(b, S, 3 - p) : b.reduce((d, v) => d + (v ? v === p ? 1 : -1 : 0), 0); let s = -99; for (const i of m) { const [n, T, q] = step(b, S, p, i); s = Math.max(s, q === p ? full(n, T, p) : -full(n, T, 3 - p)); } return s; };
let bad = 0, chk = 0;
while (chk < 300) {
  let [b, S] = start(chk % 2 ? 12 : 0), p = 1, e;
  while ((e = b.filter(v => !v).length) > 7) { if (!mv(b, p).length) { p = 3 - p; if (!mv(b, p).length) break; } [b, S, p] = step(b, S, p, P['でたらめ'](b, S, p)); }
  if (e > 7 || mv(b, p).length < 2) continue;
  const [n, T, q] = step(b, S, p, readPick(b, S, p, 1e5)); if ((q === p ? full(n, T, p) : -full(n, T, 3 - p)) !== full(b, S, p)) bad++; chk++;
}
console.log(`読み切りの検算 ${chk} 局面 ちがい ${bad}`);
for (const st of [0, 4]) for (const name in P) {
  if (ONLY && ONLY !== st + ':' + name) continue;
  const ds = [];
  let w = 0, l = 0, df = 0;
  for (let g = 0; g < N; g++) {
    let [b, S] = start(st), p = 1;
    for (;;) { if (!mv(b, p).length) { p = 3 - p; if (!mv(b, p).length) break; } let i; if (p === 2) { const t = performance.now(); i = readPick(b, S, 2, MS); slow = Math.max(slow, performance.now() - t); if (!fl(b, i, 2).length) throw Error('置けない手'); } else i = P[name](b, S, 1); [b, S, p] = step(b, S, p, i); }
    const d = b.reduce((x, v) => x + (v === 2) - (v === 1), 0); w += d > 0; l += d < 0; df += d; ds.push(d);
  }
  console.log(`最強（後手） 対 ${name} 星${st} ${N}局 ${MS}ミリ秒 勝 ${(w / N * 100).toFixed(1)} 負 ${(l / N * 100).toFixed(1)} 石差 ${(df / N).toFixed(1)}`, process.env.DIFFS ? ds.sort((a, b) => a - b).join(' ') : '');
}
console.log('いちばん長い1手', Math.round(slow), 'ミリ秒');
