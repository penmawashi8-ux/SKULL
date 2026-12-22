// CPU の強さ。cpu.js をそのまま読み、段階どうしを先後を入れかえて戦わせる。
// 使い方: node bench.cjs 大きさ 段階A 段階B 局数 [のぞき見 0/1]（段階0 = でたらめに指す）
require('../../../public/play/obake/cpu.js');
const R = globalThis.ObakeRules, [, , size = 'l', A = 3, B = 2, N = 40, pk = 0] = process.argv;
const res = [0, 0, 0], why = {}; let ply = 0, slow = 0;
for (let k = 0; k < +N; k++) {
  const lv = k % 2 ? [+B, +A] : [+A, +B], S = R.create(size, +pk); R.shuffle(S, 0); R.shuffle(S, 1);
  const cpu = [new ObakeCpu(0), new ObakeCpu(1)]; let end = null;
  while (!end) {
    const w = S.cur, t = Date.now(); let m;
    if (lv[w] === 0) { const l = R.legal(S, w); m = l.find(x => x.exit) || l[Math.floor(Math.random() * l.length)]; }
    else m = cpu[w].pick(R.viewOf(S, w), lv[w]);
    slow = Math.max(slow, Date.now() - t); ply++;
    if (m.peek !== undefined) { if (!R.peeks(S, w).includes(m.peek)) throw new Error('反則'); R.applyPeek(S, m.peek); cpu[0].sawPeek(); cpu[1].sawPeek(); if (S.quiet >= R.LIMIT) end = { w: -1, why: 'draw' }; continue; }
    if (!R.legal(S, w).some(x => x.id === m.id && x.to === m.to && !!x.exit === !!m.exit)) throw new Error('反則');
    for (const c of cpu) c.see(S, m);
    end = R.apply(S, m).end;
  }
  why[end.why] = (why[end.why] || 0) + 1;
  res[end.w < 0 ? 1 : lv[end.w] === +A && (+A !== +B || end.w === k % 2) ? 0 : 2]++;
}
console.log(`${size} 段階${A}対${B}${+pk ? ' のぞき見' : ''}  ${N}局  ${res[0]}勝${res[2]}敗${res[1]}分  平均${(ply / N).toFixed(1)}手  最長${slow}ミリ秒  ${JSON.stringify(why)}`);
