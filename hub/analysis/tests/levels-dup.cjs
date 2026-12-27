// CPUの強さの段階に差があるかを、同じ配り・同じ種で席だけ入れかえて測る（運がほとんど打ち消し合う）。
//   node levels-dup.cjs <ゲーム,…> [1組あたりの秒] [段階の組 例 32,21]    盤のゲーム（BGTable）は先手後手を入れかえる
// 時計を3倍速にして、考える時間が限られたスマホに近づける。組み分けのあるゲームは、味方も同じ強さにする
const L = require('../lib/engine.cjs'), fs = require('fs'), P = __dirname + '/../../public/play/', sec = +process.argv[3] || 25; L('whist', 'Whist');
const TEAM = new Set(['spades', 'euchre', 'minibridge', 'whist']); const now = Date.now.bind(Date), T0 = now(); Date.now = () => T0 + (now() - T0) * (+process.env.FAST || 3);
for (const id of process.argv[2].split(',')) {
  const html = fs.readFileSync(P + id + '/index.html', 'utf8'), nm = [(html.match(/engine: *(?:window\.)?([A-Z]\w+)/) || [])[1], (html.match(/\bE = (?:window\.)?([A-Z]\w+)/) || [])[1]], before = new Set(Object.keys(globalThis)); L(id, 'x');
  const name = [...nm, ...Object.keys(globalThis).filter((k) => !before.has(k))].find((k) => k && globalThis[k] && globalThis[k].think), E = globalThis[name], def = Object.fromEntries([...html.matchAll(/key: '(\w+)'[^}]*?def: (true|false)/g)].map((x) => [x[1], x[2] === 'true'])), lv = ((html.match(/levels: \[([^\]]*)\]/) || [, "'','',''"])[1].match(/'/g) || []).length / 2, table = !!E.result;
  const prs = process.argv[4] ? process.argv[4].split(',').map((x) => [+x[0], +x[1]]) : Array.from({ length: lv - 1 }, (_, i) => [lv - i, lv - i - 1]), out = [];
  for (const [hi, lo] of prs) {
    const t = now(); let n = 0, s = 0, q = 0, even = 0, mx = 0, base = Math.floor(Math.random() * 1e9);
    while (now() - t < sec * 1000) {
      const o = { ...def, seed: base + n * 7 }; let v = 0, g = 0, N = 2;
      if (table) { if (E.deal) Object.assign(o, E.deal(o)); for (let me = 0; me < 2; me++) { const H = [E.start(o)]; let r; while (!(r = E.result(H, o)) && H.length < 600) { const S = H[H.length - 1], p = E.turn(S), a = now(), m = E.think(H, o, p === me ? hi : lo); if (p === me) mx = Math.max(mx, now() - a); H.push(E.apply(S, m, o)); } v += !r || r.w < 0 ? 0.5 : r.w === me ? 1 : 0; g++; } even = 0.5; }
      else { const z = E.over(E.start(o)); N = E.n; let team = null; for (let me = 0; me < N; me++) { if (team && me >= N / 2) break; let S = E.start(o), k = 0, r; while (!(r = E.over(S)) && k++ < 20000) { const x = E.actors(S), a = E.auto(S); if (!x.length) { S = E.apply(S, -1, a.m); continue; } const p = x[0], mine = p === me || (E.n === 4 && TEAM.has(id) && p % 2 === me % 2), b = now(), m = E.think(S, p, mine ? hi : lo, o); if (mine) mx = Math.max(mx, now() - b); S = E.apply(S, p, m); } if (TEAM.has(id)) team = 1; const w = r.rank.filter((y) => y === 0).length; v += r.rank[me] === 0 ? (TEAM.has(id) ? (w > 2 ? 0.5 : 1) : 1 / w) : 0; g++; } even = TEAM.has(id) ? 0.5 : 1 / N; }
      const d = v / g - even; s += d; q += d * d; n++;
    }
    const m = s / n, se = Math.sqrt(Math.max(1e-9, q / n - m * m) / n); out.push(`${hi}対${lo} ${(100 * (even + m)).toFixed(1)}%±${(196 * se).toFixed(1)}（五分${(100 * even).toFixed(0)}、${n}組、z=${(m / se).toFixed(1)}、最長${mx}ms）${m / se < 2 ? '★' : ''}`);
  }
  console.log((out.some((x) => x.endsWith('★')) ? '△ ' : '○ ') + id, out.join(' / '));
}
