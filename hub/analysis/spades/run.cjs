// スペード：目安より多め・少なめに宣言すると、勝率はどう変わるか。ニルはどんな手札で成功するか。
const E = require('../lib/engine.cjs')('spades', 'Spades'), jobs = require('../lib/jobs.cjs'), { su, st } = E, list = [];
for (const d of [-2, -1, 1, 2]) list.push({ name: 'ずらす/' + d, n: 300, d }); list.push({ name: 'ニルなし', n: 300, d: 0, nonil: true }, { name: '宣言と結果', n: 300, one: true }, { name: 'ニル', n: 400, nil: true });
const near = (S, p) => { let b = E.bidding(S, p, 3); if (b === 0) { const T = JSON.parse(JSON.stringify(S)); T.bid[(p + 2) % 4] = 0; b = Math.max(1, E.bidding(T, p, 3)); } return b; };
jobs(__filename, list, (j, i) => {
  const r = {}, add = (k, v) => { r[k] = (r[k] || 0) + v; };
  if (j.one || j.nil) { for (let g = 0; g < 10; g++) { const o = { seed: Math.floor(Math.random() * 2 ** 31), long: false, ally: false }; let S = E.start(o); const h0 = S.h.map((h) => h.slice()), hi = S.h.map((h) => Math.max(-1, ...h.filter((c) => su(c) === 0).map(st))), top = S.h.map((h) => h.filter((c) => st(c) >= 11).length), q = S.turn;
      while (S.ph !== 'end') { const p = S.turn, m = S.ph === 'bid' ? (j.nil && p === q ? 0 : E.bidding(S, p, 3)) : E.think(S, p, 2, o, { w: 4 }); S = E.apply(S, p, m); }
      if (j.nil) { const sp = h0[q].filter((c) => su(c) === 0).length, k = hi[q] >= 10 ? 'Q以上' : hi[q] >= 7 ? '9〜J' : hi[q] >= 0 ? '8以下' : 'なし'; for (const t of ['最強のスペード_' + k, 'スペード枚数_' + Math.min(5, sp), 'AK枚数_' + Math.min(4, top[q])]) { add(t + '_回', 1); if (!S.won[q]) add(t + '_成功', 1); } }
      else for (let p = 0; p < 4; p++) { const b = Math.min(7, S.bid[p]); add('宣言' + b + '_回', 1); add('宣言' + b + '_取った', S.won[p]); add('n', 1); } if (!j.nil) { const t = S.bid[0] + S.bid[1] + S.bid[2] + S.bid[3]; add('合計の宣言', t); add('配り', 1); } } return r; }
  const o = { seed: Math.floor(Math.random() * 2 ** 31), long: false, ally: false }, a = i & 1; let S = E.start(o), k = 0, ok = 0; for (;;) { const v = E.over(S); if (v) return { n: 1, 勝ち: v.team === a ? 1 : 0, 配り: S.deal + 1, 達成: ok, 回: k }; const x = E.auto(S); if (x) { S = E.apply(S, -1, x.m); continue; }
    const p = S.turn; let m; if (S.ph === 'bid') { m = j.nonil ? (p % 2 === a ? near(S, p) : E.bidding(S, p, 3)) : E.bidding(S, p, 3); if (p % 2 === a && m && j.d) m = Math.max(1, Math.min(13, m + (Math.abs(j.d) === 2 ? Math.sign(j.d) : (p >> 1) ? j.d : 0))); } else m = E.think(S, p, 2, o, { w: 4 }); S = E.apply(S, p, m); if (S.ph === 'end') { k++; if (S.sum.add[a] > 0) ok++; } }   // ±1 は組で1つ、±2 は2人が1つずつ
});
