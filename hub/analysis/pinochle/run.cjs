// ピノクル：点はどこから来るか。役の出やすさ。切り札をどれだけ惜しむか、役をどれだけ追うか。
const E = require('../lib/engine.cjs')('pinochle', 'Pinochle'), jobs = require('../lib/jobs.cjs'), list = [{ name: 'ふつう', n: 400 }];
for (const [k, w] of [['切り札を惜しまない', { tr: 0 }], ['切り札をとても惜しむ', { tr: 40 }], ['役を気にしない', { meld: 0 }], ['役を2倍追う', { meld: 2 }], ['札の点を気にしない', { pts: 0 }]]) list.push({ name: k, n: 400, w });
jobs(__filename, list, (j) => {
  const r = {}, add = (k, v = 1) => { r[k] = (r[k] || 0) + v; }, X = { ...E.W0, ...j.w };
  for (let g = 0; g < 4; g++) {
    const o = { seed: Math.floor(Math.random() * 2 ** 31) }, a = g & 1; let S = E.start(o); while (S.ph !== 'end') { const x = E.auto(S); if (x) { S = E.apply(S, -1, x.m); continue; } const p = S.turn; S = E.apply(S, p, E.think(S, p, 3, o, { W: p === a ? X : E.W0 })); if (S.act[1][0] === 'm' && !j.w) { add('役_' + S.act[2]); add('役点_' + S.act[2], S.act[3]); } }
    const m = S.sum; add('n'); const d = m.add[a] - m.add[a ^ 1]; add('差', d); add('差2', d * d); add(d > 0 ? '勝ち' : d < 0 ? '負け' : '同点'); add('役', m.ml[0] + m.ml[1]); add('自分の役', m.ml[a]); add('自分の札', m.got[a]); const w = m.add[0] > m.add[1] ? 0 : 1; if (m.add[0] !== m.add[1]) { add('決着'); if (m.ml[w] > m.ml[w ^ 1]) add('役が多い側の勝ち'); if (m.got[w] > m.got[w ^ 1]) add('札が多い側の勝ち'); if (w !== S.dealer) add('先に出す側の勝ち'); }
  }
  return r;
}, +process.env.PAR || 4);
