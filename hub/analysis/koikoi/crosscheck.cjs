// ゲーム本体（index.html の ENGINE 部分）と koikoi.c が、同じ配りで同じ結果になるかを確かめる。
// JS 側で局を進め、手順を C に流し込む。毎手番の「ふつうの CPU が選ぶ札」・手札・取り札・場・点を比べる。
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const src = fs.readFileSync(path.join(__dirname, '../../public/play/koikoi/index.html'), 'utf8');
const E = new Function(src.split('/*ENGINE-START*/')[1].split('/*ENGINE-END*/')[0] + ';return Eng;')();
const N = +process.argv[2] || 1000;
let a = 12345; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const inp = [], want = []; const seen = {};
const big = (l, h) => (BigInt(l >>> 0) | (BigInt(h >>> 0) << 24n)).toString();
for (let i = 0; i < N; i++) {
  const d = [...Array(48).keys()]; for (let k = 47; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [d[k], d[j]] = [d[j], d[k]]; }
  const g = new Int32Array(16), set = (o, l) => { const m = E.mk(l); g[o] = m[0]; g[o + 1] = m[1]; };
  set(0, d.slice(0, 8)); set(2, d.slice(8, 16)); set(8, d.slice(16, 24)); g[E.T] = i & 1; const st = d.slice(24);
  inp.push('G ' + i + ' ' + (i & 1), d.join(' '));
  while (g[g[E.T] * 2] | g[g[E.T] * 2 + 1]) {
    const p = g[E.T], bc = E.pickN(g), bf = E.pf(); let c = bc, f = bf;
    if (rnd() < .5) { const hs = []; for (let x = 0; x < 48; x++) if (g[p * 2 + (x < 24 ? 0 : 1)] & (1 << (x % 24))) hs.push(x); c = hs[Math.floor(rnd() * hs.length)]; const m = E.fieldOf(g, c); f = m.length === 2 ? m[Math.floor(rnd() * 2)] : -1; }
    E.drop(g, c); E.put(g, c, f); const dr = st[g[E.SP]++]; const m = E.fieldOf(g, dr), f2 = m.length === 2 ? E.pickD(g, dr) : -1; E.put(g, dr, f2);
    const r = E.raw(g[4 + p * 2], g[5 + p * 2]); let k = -1, res = 0;
    if (E.yaku(g[4 + p * 2], g[5 + p * 2]).reduce((s, y) => s + y[1], 0) !== r) throw new Error('役の合計が合わない');
    if (r > g[E.BS + p]) { k = (g[p * 2] | g[p * 2 + 1]) && rnd() < .6 ? 1 : 0; if (k) { g[E.KO + p] = 1; g[E.BS + p] = r; } else { res = E.payoff(r, g[E.KO + (p ^ 1)]); if (p) res = -res; } E.yaku(g[4 + p * 2], g[5 + p * 2]).forEach((y) => { seen[y[0]] = (seen[y[0]] || 0) + 1; }); }
    inp.push(['M', c, f, f2, k].join(' '));
    want.push(['S', i, bc, bf, big(g[0], g[1]), big(g[2], g[3]), big(g[4], g[5]), big(g[6], g[7]), big(g[8], g[9]), res].join(' '));
    if (res) break; g[E.T] ^= 1;
  }
}
const r = spawnSync(path.join(__dirname, 'koikoi'), ['replay'], { input: inp.join('\n') + '\n', maxBuffer: 1 << 28 });
const got = r.stdout.toString().trim().split('\n'); let ng = 0;
for (let i = 0; i < Math.max(got.length, want.length); i++) if (got[i] !== want[i]) { if (ng++ < 3) console.log('ちがう', got[i], '|', want[i]); }
console.log(`局 ${N} 手番 ${want.length} 食い違い ${ng}`);
console.log('出てきた役', Object.entries(seen).map(([k, v]) => k + v).join(' '));
process.exit(ng ? 1 : 0);
