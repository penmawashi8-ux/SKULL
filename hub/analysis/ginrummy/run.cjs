// ジンラミー：余りが何点以下になったらノックするのが得か。100点先取の勝率で比べる。
const E = require('../lib/engine.cjs')('ginrummy', 'GinRummy'), jobs = require('../lib/jobs.cjs'), list = [];
for (const k of [0, 2, 4, 5, 6, 7, 8, 9]) list.push({ name: 'ノック/' + k, n: 1500, k }); list.push({ name: 'ふつう', n: 1000, k: 10 }, { name: '最初のうちだけ', n: 1500, k: 'mix' });
jobs(__filename, list, (j, i) => {
  const o = { seed: Math.floor(Math.random() * 2 ** 31), one: false }, a = i & 1, r = { n: 1 }, add = (k, v) => { r[k] = (r[k] || 0) + v; }; let S = E.start(o);
  for (;;) { const v = E.over(S), x = E.auto(S); if (S.ph === 'end') { const e = S.end; add('回', 1); if (e.w < 0) add('流れ', 1); else { const s = e.p === a ? '比べる側' : '10点側'; add(s + (e.gin ? 'のジン' : e.under ? 'のアンダーカット負け' : 'のノック勝ち'), 1); add('点の合計', e.add); add('決着', 1); add('捨てた回数', S.tn); if (!e.gin) add('ノック' + Math.min(6, Math.ceil(S.tn / 6)) + '_回', 1), e.under && add('ノック' + Math.min(6, Math.ceil(S.tn / 6)) + '_負け', 1); } } if (v) { add('勝ち', v.rank[a] === 0 ? 1 : 0); return r; } if (x) { S = E.apply(S, -1, x.m); continue; }
    const p = S.turn, k = p === a ? (j.k === 'mix' ? undefined : j.k) : 10; S = E.apply(S, p, E.think(S, p, 3, o, k === undefined ? null : { knock: k })); }
});
