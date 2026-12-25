// ハーツ：スペードのQを持っているとき、渡すのと残すのと、どちらが得か。ほかの札の渡し方も比べる。1回の配りの失点で測る。
const E = require('../lib/engine.cjs')('hearts', 'Hearts'), jobs = require('../lib/jobs.cjs'), { su, st, QS } = E, list = [{ name: '全体', n: 400, all: true }];
for (let k = 0; k <= 6; k++) list.push({ name: 'Q/' + k, n: 120, k }); for (const w of ['高いハート', '高いクラブダイヤ', '1つのマークを空に', '低い札', '目安どおり']) list.push({ name: '渡し方/' + w, n: 240, w });
const play = (S, o) => { while (S.ph !== 'end') for (const p of E.actors(S)) { S = E.apply(S, p, E.think(S, p, 2, o, { w: 4 })); if (S.ph !== 'pass') break; } return S; };
let sd = 1; const deal = () => { sd = Math.floor(Math.random() * 2 ** 31); const o = { seed: sd, long: false }; return [E.start(o), o]; };
jobs(__filename, list, (j) => {
  const r = { n: 0 }, add = (k, v) => { r[k] = (r[k] || 0) + v; };
  if (j.all) { for (let i = 0; i < 25; i++) { const [S, o] = deal(), T = play(S, o); r.n++; T.got.forEach((g) => { if (g === 26) add('ムーン', 1); if (g === 0) add('0点の人', 1); }); add('Qを取った人の平均用', 1); add('Qを取った人の失点', Math.max(...T.got)); } return r; }
  for (let i = 0; i < 12; i++) {
    let S, o; for (;;) { [S, o] = deal(); const h = S.h[0]; if (j.k !== undefined ? h.includes(QS) && h.filter((c) => su(c) === 0 && st(c) < 10).length === j.k && !h.includes(0) && !h.includes(12) : !h.some((c) => su(c) === 0 && st(c) > 9)) break; }   // Qの実験は、AとKのスペードを持っていない手札だけ
    const h = S.h[0], base = E.think(S, 0, 2, o), go = (p) => { const T = play(E.apply(S, 0, p), o); return T.got[0] === 26 ? 0 : T.got.includes(26) ? 26 : T.got[0]; }; r.n++;
    if (j.k !== undefined) { const rest = h.filter((c) => c !== QS && su(c) !== 0), top = (n) => rest.slice().sort((a, b) => st(b) - st(a)).slice(0, n); if (rest.length < 3) { r.n--; continue; } add('渡す', go([QS, ...top(2)])); add('残す', go(top(3))); continue; }
    const by = (f) => h.slice().sort((a, b) => f(b) - f(a)).slice(0, 3), n = [0, 1, 2, 3].map((s) => h.filter((c) => su(c) === s).length); let p = base;
    if (j.w === '高いハート') p = by((c) => (su(c) === 1 ? 20 : 0) + st(c)); if (j.w === '高いクラブダイヤ') p = by((c) => (su(c) > 1 ? 20 : 0) + st(c)); if (j.w === '低い札') p = by((c) => -st(c)); if (j.w === '1つのマークを空に') { const s = n[2] <= n[3] ? 2 : 3; p = by((c) => (su(c) === s ? 20 : 0) + st(c)); } add('失点', go(p)); add('くらべる相手', go(base));
  } return r;
});
