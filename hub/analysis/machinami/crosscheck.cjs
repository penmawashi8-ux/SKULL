// C版の対局をゲーム本体でなぞり、置ける場所の数・点・終わりの形が同じかを見る。CPUの強さの順も確かめる
require('../../public/play/machinami/engine.js'); const M = globalThis.Machi, { execFileSync } = require('child_process');
const L = execFileSync(__dirname + '/dump', [process.argv[2] || '3000'], { maxBuffer: 1 << 28 }).toString().trim().split('\n'); let S, ng = 0, g = 0, mv = 0;
for (const l of L) { const [c, ...a] = l.split(' '), v = a.map(Number);
  if (c === 'G') { S = M.create(v[0], v[1], v.slice(2)); g++; }
  else if (c === 'M') { const r = M.ready(S), n = M.moves(S).length, x = { m: v[1], s: v[2], t: v[3] }; mv++; if (!r.ok || n !== v[0] || !M.valid(S, x) || M.gain(S, x.s, x.t) !== v[4]) ng++; M.put(S, x); }
  else if (M.ready(S).ok || S.left !== v[0] || S.score.join() !== v.slice(1).join()) ng++; }
console.log(`局 ${g} 手 ${mv} 食い違い ${ng}`);
for (const [a, b] of [[1, 0], [2, 1]]) { let w = 0, l = 0, d = 0, t = 0, n = 0; const T = Date.now(); for (let k = 0; Date.now() - T < 12000 && k < 300; k++) { const S = M.create(6, 2, M.shuffledDeck(), k & 1); while (M.ready(S).ok) { const q = Date.now(), lv = S.turn ? b : a; const x = M.pick(S, lv); if (!S.turn) { t = Math.max(t, Date.now() - q); n++; } M.put(S, x); } S.score[0] > S.score[1] ? w++ : S.score[0] < S.score[1] ? l++ : d++; } console.log(`強さ${a} 対 強さ${b}: ${w}勝${l}敗${d}分 1手の最長 ${t}ミリ秒`); }
process.exit(ng ? 1 : 0);
