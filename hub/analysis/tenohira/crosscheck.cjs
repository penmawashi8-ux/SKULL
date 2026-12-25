// ゲーム本体（engine.js）と解析プログラム（solve.c）で、指せる手の数が同じかを確かめる。 node crosscheck.cjs <solveの場所>
const E = require('../lib/engine.cjs')('tenohira', 'Tenohira'), { execFileSync } = require('child_process'), O = [[4, 8, 7], [4, 7, 8], [7, 4, 8], [7, 8, 4], [8, 4, 7], [8, 7, 4]]; let ng = 0, tot = 0;
const setup = (v) => { const S = E.start({}).map(() => 0), o = O[Math.floor(v / 6)], w = Math.floor(v / 2) % 3, line = v & 1; for (let i = 0; i < 3; i++) { S[9 + i] = o[i]; S[line ? i : 2 - i] = o[i] + 16; } S[6 + w] = 1; S[line ? 3 + w : 5 - w] = 17; return S; };
const perft = (S, d) => { const L = E.result([S], {}) ? [] : E.legal(S); if (d === 1) return L.length; let n = 0; for (const m of L) n += perft(E.apply(S, m), d - 1); return n; };
for (let v = 0; v < 36; v++) { const S = setup(v); if (E.hit(S, E.king(S, 1), 0)) continue; const a = perft(S, 5), b = +execFileSync(process.argv[2], ['perft', 1, v, 5]); tot += a; if (a !== b) { ng++; console.log('食い違い', v, a, b); } }
console.log('並べ方36通り・5手先まで', tot, '通り 食い違い', ng);
