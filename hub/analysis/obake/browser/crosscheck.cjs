// cpu.js の決まりと読みを、別に書いたものと照らし合わせるための棋譜と問題を出す。
// 使い方: node crosscheck.cjs > log.json && python3 compare.py log.json
require('../../../public/play/obake/cpu.js');
const R = globalThis.ObakeRules;
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const out = { games: [], plans: [], leak: { n: 0, ng: 0 } };
for (const size of ['t', 's', 'l']) for (let k = 0; k < 60; k++) {
  const S = R.create(size, k % 2); R.shuffle(S, 0, rnd); R.shuffle(S, 1, rnd);
  const g = { W: S.W, H: S.H, peek: k % 2, start: S.g.map(x => [x.o, x.c, x.good]), log: [] };
  for (;;) {
    const l = R.legal(S, S.cur), pk = R.peeks(S, S.cur);
    const e = { cur: S.cur, legal: l.map(m => [m.id, m.exit ? -1 : m.to]), pk };
    g.log.push(e);
    if (pk.length && rnd() < .3) { e.do = ['p', pk[0]]; R.applyPeek(S, pk[0]); if (S.quiet >= R.LIMIT) { e.end = [-1, 'draw']; break; } continue; }
    // 出口があってもたまに出ない。出口の判定そのものを照合するため
    const m = l[Math.floor(rnd() * l.length)]; e.do = [m.id, m.exit ? -1 : m.to];
    const r = R.apply(S, m); if (r.end) { e.end = [r.end.w, r.end.why]; break; }
  }
  out.games.push(g);
}
globalThis.ObakePlanLeaf(0);
for (const [W, H, T] of [[4, 4, 4], [5, 5, 4], [6, 6, 4]]) for (let k = 0; k < 60; k++) {
  const c = []; while (c.length < 4) { const x = Math.floor(rnd() * W * H); if (!c.includes(x)) c.push(x); }
  const p = Math.floor(rnd() * 13), q = Math.floor(rnd() * 13);
  const me = c.slice(0, 2).sort((a, b) => a - b), op = c.slice(2).sort((a, b) => a - b);
  // 手番を1の人（下へ攻める）にすると obake.c の向きと同じになる
  out.plans.push({ W, H, T, me, op, p, q, v: ObakePlan(W, H, me, op, 1, p / 12, q / 12, T).v });
}
globalThis.ObakePlanLeaf(0.02);
// CPU が見えないはずの色を使っていないか。相手の色だけ入れかえ、同じ乱数で同じ手になるかを見る
const real = Math.random, now = Date.now;
for (const lv of [1, 2, 3]) for (const size of ['t', 's', 'l']) for (let k = 0; k < 4; k++) {
  const A = R.create(size, 1); R.shuffle(A, 0, rnd); R.shuffle(A, 1, rnd);
  const B = JSON.parse(JSON.stringify(A)); const foe = B.g.filter(g => g.o === 0); foe.forEach(g => { g.good = !g.good; });
  const ca = new ObakeCpu(1), cb = new ObakeCpu(1);
  Date.now = () => 0; let n24 = 0;
  for (let t = 0; t < 14; t++) {
    let ma, mb;
    if (A.cur === 1) {
      const s0 = Math.floor(rnd() * 1e9);
      const run = (c, S) => { let s = s0; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
        const m = c.pick(R.viewOf(S, 1), lv); Math.random = real; return m; };
      ma = run(ca, A); mb = run(cb, B); out.leak.n++;
      if (JSON.stringify(ma) !== JSON.stringify(mb)) { out.leak.ng++; break; }
      if (ma.peek !== undefined) break;
    } else {
      const l = R.legal(A, 0).filter(m => !m.exit); ma = mb = l[Math.floor(rnd() * l.length)];
    }
    if (ma.cap >= 0 && A.cur === 1) break;      // 取れば色が分かるので、ここから先は違って当然
    ca.see(A, ma); cb.see(B, mb);
    if (R.apply(A, ma).end || R.apply(B, mb).end) break;
  }
}
Date.now = now;
console.log(JSON.stringify(out));
