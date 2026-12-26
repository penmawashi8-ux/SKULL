// ドローポーカーの正確な確率：259万8960通りの配りと、取りかえ方ごとの仕上がり（全部の引き方を数える）
const E = require('../lib/engine.cjs')('poker', 'Poker'), fs = require('fs'), out = { deal: Array(10).fill(0), draw: {} }, C = (s, r) => s * 13 + (r + 1) % 13;             // r: 0=2 … 12=A
for (let a = 0; a < 48; a++) for (let b = a + 1; b < 49; b++) for (let c = b + 1; c < 50; c++) for (let d = c + 1; d < 51; d++) for (let e = d + 1; e < 52; e++) out.deal[E.cat([a, b, c, d, e])]++;
function draw(name, hand, keep) { const D = []; for (let c = 0; c < 52; c++) if (!hand.includes(c)) D.push(c); const n = 5 - keep.length, r = Array(10).fill(0); let t = 0; const go = (i, h) => { if (h.length === 5) { r[E.cat(h)]++; t++; return; } for (let k = i; k < D.length; k++) go(k + 1, h.concat([D[k]])); }; go(0, keep); out.draw[name] = { n: t, r }; }
const P = [C(0, 6), C(1, 6), C(2, 12), C(3, 9), C(0, 3)];       // 8のペアと A・J・5
draw('ペア_3枚', P, P.slice(0, 2)); draw('ペア_Aを残す', P, P.slice(0, 3));
const TP = [C(0, 6), C(1, 6), C(2, 11), C(3, 11), C(0, 3)]; draw('ツーペア_1枚', TP, TP.slice(0, 4)); const T3 = [C(0, 6), C(1, 6), C(2, 6), C(3, 11), C(0, 3)]; draw('スリー_2枚', T3, T3.slice(0, 3)); draw('スリー_1枚', T3, T3.slice(0, 4));
const F4 = [C(1, 12), C(1, 9), C(1, 6), C(1, 2), C(0, 4)]; draw('フラッシュ待ち', F4, F4.slice(0, 4)); const S4 = [C(1, 7), C(0, 6), C(3, 5), C(1, 4), C(0, 11)]; draw('ストレート両側', S4, S4.slice(0, 4)); const G4 = [C(1, 8), C(0, 6), C(3, 5), C(1, 4), C(0, 11)]; draw('ストレート間', G4, G4.slice(0, 4));
const N = [C(0, 12), C(1, 10), C(2, 7), C(3, 5), C(0, 2)]; draw('役なし_Aだけ', N, N.slice(0, 1)); draw('役なし_AとQ', N, N.slice(0, 2)); draw('役なし_全部', N, []);
fs.writeFileSync(__dirname + '/exact.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
