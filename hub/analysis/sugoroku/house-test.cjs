// みんなのルールの検算。node house-test.cjs 回数
// (1) 公開しているページのプログラムと、house.js の simulate が同じ割合になるか（ちがいを標準誤差で見る）
// (2) でたらめなルールの組でも、必ず30周までに終わるか・位置が盤の外に出ないか
// (3) おかしなデータを clean が捨てるか
const { g, H, drain, clear, seed } = require('./crosscheck.cjs');
const M = +process.argv[2] || 1500, FREE = { len: 32, dice: 'one', exact: 0, density: 'mid', custom: 0, back: 3, stage: 'field' };
const R = a => a[Math.floor(Math.random() * a.length)];
const any = () => { for (;;) { const c = H.clean([{ w: R(H.WHEN)[0], t: R(H.WHO)[0], e: R(H.WHAT)[0], n: 1 + Math.floor(Math.random() * 6), txt: 'お題' }]); if (c.length) return c[0]; } };
function real(n, house, free, dossun, sd) {
  Object.assign(g.settings, { mode: 'pvp', pvpPlayers: n, dossun }); g.house = house; g.free = free; seed(sd); clear(); g.startGame(); const first = g.cur; let c = 0;
  while (!g.over) { drain(); for (const p of g.pos) if (!(p >= 0 && p < free.len)) throw Error('盤の外 ' + p); if (++c > 2e5) throw Error('終わらない ' + JSON.stringify(house)); }
  if (g.round > H.LIMIT + 3) throw Error('30周をこえた ' + g.round); // 全員が休みの周は、だれも振らずに進む
  return { win: (g.winner - first + n) % n, late: g.late, round: g.round, events: g.events.slice(), rules: Object.assign({}, g.rules) };
}
let bad = 0; const mul = a => () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sets = [H.SAMPLES.slice(0, 5), [{ w: 'r1', t: 'all', e: 'reset' }, { w: 'even', t: 'last', e: 'fwd', n: 4 }], [{ w: 'meet', t: 'next', e: 'swap' }, { w: 'top', t: 'me', e: 'rest' }, { w: 'pass', t: 'rand', e: 'fwd', n: 2 }], [{ w: 'odd', t: 'others', e: 'back', n: 6 }, { w: 'even', t: 'others', e: 'back', n: 6 }], [{ w: 'blank', t: 'me', e: 'again' }, { w: 'last', t: 'top', e: 'swap' }]];
for (const [k, h] of sets.entries()) for (const [n, dice, dossun] of [[4, 'one', true], [3, 'sum', false]]) {
  const house = H.clean(h), w = Array(n).fill(0), v = Array(n).fill(0); let late = 0, rd = 0, l2 = 0, r2 = 0, sq = 0;
  for (let i = 0; i < M; i++) { const a = real(n, house, { ...FREE, dice }, dossun, 1 + i * 7919 + k * 131); w[a.win]++; late += a.late; rd += Math.min(a.round, H.LIMIT); const b = H.simulate({ n, events: a.events, rules: a.rules, house, games: 1, rnd: mul(i * 977 + k) }); b.wins.forEach((x, j) => { v[j] += x; }); l2 += b.late; r2 += b.rounds; sq += (Math.min(a.round, H.LIMIT) - b.rounds) ** 2; }
  const z = w.map((x, j) => { const p = (x + v[j]) / 2 / M; return p ? (x - v[j]) / Math.sqrt(2 * M * p * (1 - p)) : 0; }), big = Math.max(...z.map(Math.abs)); const zr = sq ? Math.abs(rd - r2) / Math.sqrt(sq) : 0; if (big > 3.6 || zr > 3.6) { bad++; console.log('だめ 組' + (k + 1), big, zr); }
  console.log(`組${k + 1} ${n}人 ${dice}  本体 ${w.map(x => (100 * x / M).toFixed(1)).join(' ')} 時間ぎれ ${(100 * late / M).toFixed(1)}% ${(rd / M).toFixed(2)}周 ｜ ためし ${v.map(x => (100 * x / M).toFixed(1)).join(' ')} ${(100 * l2 / M).toFixed(1)}% ${(r2 / M).toFixed(2)}周 ｜ ちがい最大 ${big.toFixed(1)}σ 周 ${zr.toFixed(1)}σ`);
}
let t = 0; for (let i = 0; i < M; i++) { const h = Array.from({ length: 1 + i % 5 }, any); t += real(2 + i % 5, H.clean(h), { ...FREE, len: R([20, 32, 48]), dice: R(['one', 'sum']), exact: R([0, 1]), back: R([3, 6, 99]), density: R(['few', 'mid', 'many']) }, i % 2 === 0, i + 5).late; }
console.log(`でたらめなルール ${M}組 すべて終わった（時間ぎれ ${(100 * t / M).toFixed(1)}%）`);
const junk = [null, 5, 'x', {}, [null, 1, 'a', {}, { w: 'r9', t: 'me', e: 'fwd', n: 1 }, { w: 'r1', t: 'me', e: 'fwd', n: 99 }, { w: 'r1', t: 'all', e: 'again' }, { w: 'r1', t: 'me', e: 'swap' }, { w: 'r1', t: 'me', e: 'text', txt: '  ' }, { w: 'r1', t: 'me', e: 'text', txt: 5 }]];
if (junk.some(j => H.clean(j).length)) { bad++; console.log('おかしなデータが通った'); } if (H.clean(Array(9).fill(0).map((_, i) => ({ w: 'r1', t: 'me', e: 'text', txt: 'あ'.repeat(40) + i })).concat(any(), any())).some(r => r.txt && r.txt.length > 16)) { bad++; console.log('長い文が通った'); }
console.log(bad ? `だめ ${bad}` : 'すべて合格'); process.exit(bad ? 1 : 0);
