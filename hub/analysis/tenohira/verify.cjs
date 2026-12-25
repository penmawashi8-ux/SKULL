// 検算：全局面を解いた答え（out.txt）を、ゲーム本体の読みで別に確かめる。詰みまで15手以内の並べ方だけを、読みの深さを1手ずつ増やして調べる。
const E = require('../lib/engine.cjs')('tenohira', 'Tenohira'), fs = require('fs'), O = [[4, 8, 7], [4, 7, 8], [7, 4, 8], [7, 8, 4], [8, 4, 7], [8, 7, 4]];
const setup = (v) => { const S = E.start({}).map(() => 0), o = O[Math.floor(v / 6)], w = Math.floor(v / 2) % 3, line = v & 1; for (let i = 0; i < 3; i++) { S[9 + i] = o[i]; S[line ? i : 2 - i] = o[i] + 16; } S[6 + w] = 1; S[line ? 3 + w : 5 - w] = 17; return S; };
// 「d手以内に勝てるか」を、受けを全部たどって調べる（証明）。同じ局面は覚えておく
const win = (S, d, memo) => { const k = d + ':' + S.join(); if (memo.has(k)) return memo.get(k); let ok = false; const r = E.result([S], {}); if (r) { memo.set(k, false); return false; }
  for (const m of E.legal(S)) { const T = E.apply(S, m), q = E.result([T], {}); if (q) { if (q.w === E.turn(S)) { ok = true; break; } continue; } if (d < 3) continue; let all = true; for (const n of E.legal(T)) { const U = E.apply(T, n), z = E.result([U], {}); if (z ? z.w !== E.turn(S) : !win(U, d - 2, memo)) { all = false; break; } } if (all) { ok = true; break; } } memo.set(k, ok); return ok; };
let ok = 0, ng = 0; for (const l of fs.readFileSync(__dirname + '/out.txt', 'utf8').split('\n')) { const m = l.match(/並べ方(\d+) \[.*?\] 先手の勝ち (\d+)手/); if (!m || +m[2] > (+process.argv[2] || 13)) continue; const S = setup(+m[1]), n = +m[2], a = win(S, n, new Map()), b = win(S, n - 2, new Map()); if (a && !b) ok++; else { ng++; console.log('食い違い', l.slice(0, 60), a, b); } }
console.log('先手の必勝を別の方法で確かめた並べ方', ok, '食い違い', ng);
