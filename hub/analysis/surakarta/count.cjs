// はじめの形と、駒を1つだけ置いた盤で、道のつながりを数える
const E = require('../lib/engine.cjs')('surakarta', 'Surakarta'), fs = require('fs'), out = { reach: [], first: E.legal(E.start()).length, firstCap: E.legal(E.start()).filter((m) => m >> 12).length };
for (let f = 0; f < 36; f++) { let n = 0; for (let x = 0; x < 36; x++) if (x !== f) { const S = E.start(); for (let i = 0; i < 36; i++) S[i] = 0; S[f] = 1; S[x] = 2; S[36] = 0; const o = []; E.hits(S, f, o); if (o.some((q) => q[0] === x)) n++; } out.reach.push(n); }
fs.writeFileSync(__dirname + '/count.json', JSON.stringify(out)); console.log(JSON.stringify(out));
