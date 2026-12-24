// しまびらきを、つないだ2画面で最後まで指させる。毎手、島・手持ち・点が同じかを見る
module.exports = async (pages) => {
  let n = 0; const T = Date.now();
  for (;;) {
    let s; for (let i = 0; ; i++) { s = await Promise.all(pages.map((p) => p.evaluate(() => __shimabiraki.state()))); if (s[0].phase === s[1].phase && s[0].n === s[1].n && !s[0].rolling && !s[1].rolling && JSON.stringify(s[0].S) === JSON.stringify(s[1].S)) break; if (i > 80) throw new Error('盤がずれた'); await new Promise((r) => setTimeout(r, 40)); }
    if (s[0].mySide === s[1].mySide) throw new Error('順番が合わない');
    if (s[0].phase === 'over') { console.log(`  終わり ${n}手 ${s[0].S.round}周 勝ち ${s[0].S.winner} 両方の画面は一致 ${((Date.now() - T) / 1000).toFixed(0)}秒`); return; }
    const p = pages[s[0].S.turn === s[0].mySide ? 0 : 1], m = await p.evaluate(() => Shima.pick(__shimabiraki.state().S, 1));
    if (m.h !== undefined) { await p.click(`[data-h="${m.h}"]`); await p.click('[data-do=build]'); } else if (m.a === 'swap') { await p.click(`.res[data-r="${m.from}"]`); await p.click(`[data-do=swap][data-r="${m.to}"]`); } else await p.click(`[data-do=${m.a}]` + (m.a === 'die' ? `[data-i="${m.i}"]` : m.a === 'gift' ? `[data-r="${m.r}"]` : ''));
    if (m.a === 'roll') await p.waitForFunction((k) => __shimabiraki.state().n > k, s[0].n); n++;
  }
};
