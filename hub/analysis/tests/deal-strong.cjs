// 1席だけ「つよい」の読みにしたときの、1回の配りの点の差（ほかは「ふつう」。同じ配りで全部の席）。長い勝負の勝率より、少ない回数で差が分かる
// node deal-strong.cjs hearts|goninkan 秒 つよいの読み ふつうの読み      ハーツは失点なので、マイナスがよい
const [, , id, sec, w, w2 = 6] = process.argv, E = require('../lib/engine.cjs')(id, id[0].toUpperCase() + id.slice(1)), T = Date.now(); let s = 0, z = 0, n = 0;
while (Date.now() - T < sec * 1000) { const o = { seed: Math.floor(Math.random() * 2 ** 31) }; let d = 0; for (let me = 0; me < E.n; me++) { let S = E.start(o); while (S.ph !== 'end') { const p = E.actors(S)[0]; S = E.apply(S, p, E.think(S, p, p === me ? 3 : 2, o, { w: +(p === me ? w : w2) })); } d += (S.sc[me] - S.sc.reduce((a, x) => a + x, 0) / E.n) / E.n; } s += d; z += d * d; n++; }
const m = s / n; console.log(`${id} 読み${w}：平均より ${m.toFixed(2)}点±${(1.96 * Math.sqrt((z / n - m * m) / n)).toFixed(2)}（${n}組）`);
