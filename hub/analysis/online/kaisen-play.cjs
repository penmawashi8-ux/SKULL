// 海戦ゲームを、つないだ2画面で最後まで撃たせる。撃つ側に見える盤と、撃たれる側の本当の盤が同じかを毎手見る
module.exports = async (pages) => {
  let n = 0; const T = Date.now(); for (const p of pages) await p.click('#go-btn');
  for (;;) {
    let s; for (let i = 0; ; i++) { s = await Promise.all(pages.map((p) => p.evaluate(() => __kaisen.state()))); if (s.every((x) => x.phase !== 'place' && !x.wait) && s[0].phase === s[1].phase && s[0].S.turn === s[1].S.turn && [0, 1].every((q) => JSON.stringify([s[0].S.sides[q].view, s[0].S.sides[q].marks, s[0].S.sides[q].alive.map((a) => a > 0)]) === JSON.stringify([s[1].S.sides[q].view, s[1].S.sides[q].marks, s[1].S.sides[q].alive.map((a) => a > 0)]))) break; if (i > 100) throw new Error('盤がずれた ' + JSON.stringify(s.map((x) => [x.phase, x.S.turn, x.wait, x.busy, x.pinging, x.S.sides.map((q) => [q.view.filter(Boolean).length, q.marks.length, q.alive])])) + (await pages[0].evaluate(() => document.getElementById('result-title').textContent)));  await new Promise((r) => setTimeout(r, 40)); }
    if (s[0].mySide === s[1].mySide) throw new Error('順番が合わない');
    if (s[0].phase === 'over') { await new Promise((r) => setTimeout(r, 500)); const z = await Promise.all(pages.map((p) => p.evaluate(() => [__kaisen.state().S.sides.every((d) => d.ships), document.getElementById('result-detail').textContent]))); if (!z.every((x) => x[0] && !x[1].includes('合いません'))) throw new Error('船の公開が合わない'); console.log(`  終わり ${n}発 ${s[0].shots.join(' 対 ')} 両方の画面は一致 船も公開 ${((Date.now() - T) / 1000).toFixed(0)}秒`); return; }
    const me = s[0].S.turn === s[0].mySide ? 0 : 1, p = pages[me], w = s[me]; if (w.S.sides[1 - w.mySide].ships) throw new Error('相手の船が見えている');
    if (n === 6 || n === 9) { if (w.S.sides[w.mySide].sonar) { await p.click('#sonar-btn'); await p.click('#board [data-c="27"]'); n++; continue; } }
    const c = await p.evaluate(() => { const s = __kaisen.state(); return Kaisen.aim(s.S.n, Kaisen.SIZE[s.S.n], s.S.sides[1 - s.mySide], 2, s.apart); }); await p.click(`#board [data-c="${c}"]`); n++;
  }
};
