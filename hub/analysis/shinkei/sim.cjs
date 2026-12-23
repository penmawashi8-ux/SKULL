// 忘れる人どうし・CPU相手の対戦。CPU の打ちかたは public/play/shinkei/index.html の写し。
// node sim.cjs 回数 [種]
const N = +process.argv[2] || 100000; let S = +process.argv[3] || 1;
const rnd = () => { S |= 0; S = S + 0x6D2B79F5 | 0; let t = Math.imul(S ^ S >>> 15, 1 | S); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
// 記憶: めくられた札を、そのたびに確率 q で覚える（いちど覚えたら忘れない）。サイトのCPUと同じ。
class P {
  constructor(q, mode, wait7) { this.q = q; this.mode = mode; this.wait7 = wait7; }
  reset() { this.mem = new Map(); }
  see(i, r) { if (rnd() <= this.q) this.mem.set(i, r); }
  pair(live, opp) { const at = {}; for (const i of live) { const r = this.mem.get(i); if (r === undefined) continue; if (at[r] !== undefined) { if (!(r === 7 && this.wait7 && !opp && live.some(x => !this.mem.has(x)))) return [at[r], i]; } else at[r] = i; } return null; }
  first(live, opp) {
    const p = this.pair(live, opp); if (p) return p;
    this.n = live.length / 2; this.k = new Set(live.filter(i => this.mem.has(i)).map(i => this.mem.get(i))).size;
    const un = live.filter(i => !this.mem.has(i)); return [pick(un.length ? un : live)];
  }
  second(i, r, live, opp) {
    const o = live.filter(x => x !== i), m = o.filter(x => this.mem.get(x) === r);
    if (m.length && !(r === 7 && this.wait7 && !opp && o.some(x => !this.mem.has(x)))) return m[0];
    const un = o.filter(x => !this.mem.has(x)), kn = o.filter(x => this.mem.has(x) && this.mem.get(x) !== r);
    const old = this.mode === 'old' || this.mode === 'parity' && (this.n + this.k) % 2 === 0;
    if (old && kn.length) return pick(kn);
    return pick(un.length ? un : o);
  }
}
function game(A, B, thief, turn) {
  const d = []; for (let r = 1; r <= 10; r++) d.push(r, r); for (let i = 19; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  let live = d.map((_, i) => i); const pl = [A, B], sc = [0, 0]; A.reset(); B.reset(); let turns = 0;
  while (live.length && turns < 5000) {
    const p = pl[turn], opp = sc[1 - turn]; let [i, j] = p.first(live, opp);
    A.see(i, d[i]); B.see(i, d[i]); if (j === undefined) j = p.second(i, d[i], live, opp); A.see(j, d[j]); B.see(j, d[j]); turns++;
    if (d[i] === d[j]) { live = live.filter(x => x !== i && x !== j); sc[turn]++; if (thief && d[i] === 7 && sc[1 - turn]) { sc[turn]++; sc[1 - turn]--; } } else turn = 1 - turn;
  }
  return [sc[0] - sc[1], turns];
}
const run = (na, A, nb, B, thief) => { let w = 0, l = 0, t = 0; for (let g = 0; g < N; g++) { const [d, u] = game(A, B, thief, g & 1); w += d > 0; l += d < 0; t += u; } console.log(thief ? '泥棒' : '普通', na, '対', nb, N + '局', '勝', (w / N * 100).toFixed(2), '分', ((N - w - l) / N * 100).toFixed(2), '負', (l / N * 100).toFixed(2), '平均', (t / N).toFixed(1) + '手'); };
if (require.main === module) {
  const M = { new: '新しい札', old: '知っている札', parity: '偶奇' }, J = [];
  // [見出し, 1人目, 2人目, 泥棒セブン]
  for (const thief of [false, true]) for (const q of [1, .9, .65, .35]) for (const [a, b] of [['old', 'new'], ['parity', 'new'], ['parity', 'old']]) J.push([`同じ記憶 記憶${q} ${M[a]}`, new P(q, a), M[b], new P(q, b), thief]);
  for (const c of [.35, .65, .9]) for (const q of [1, .65]) for (const m of ['new', 'old', 'parity']) J.push([`CPU相手 記憶${q} ${M[m]}`, new P(q, m), `CPU${c}`, new P(c, 'new'), true]);
  for (const q of [1, .65]) J.push([`7を待つ 記憶${q}`, new P(q, 'new', true), 'すぐ取る', new P(q, 'new'), true]);
  for (const q of [.7, .75, .8, .85, .95]) for (const a of ['old', 'parity']) J.push([`同じ記憶 記憶${q} ${M[a]}`, new P(q, a), M.new, new P(q, 'new'), false]);
  // 4つに分けて並べて動かす: node sim.cjs 回数 種 番号(0-3)
  const part = +process.argv[4] || 0;
  J.forEach((x, n) => { if (n % 4 === part) { S = (+process.argv[3] || 1) * 1000 + n; run(...x); } });
}
module.exports = { P, game };
