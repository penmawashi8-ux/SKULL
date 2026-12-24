// まちなみタイルを、つないだ2画面で最後まで置かせる。毎手、地図・山・点が同じかを見る
module.exports = async (pages) => {
  let n = 0; const T = Date.now();
  for (;;) {
    let s; for (let i = 0; ; i++) { s = await Promise.all(pages.map((p) => p.evaluate(() => __machinami.state()))); if (s[0].phase === s[1].phase && JSON.stringify(s[0].S) === JSON.stringify(s[1].S)) break; if (i > 60) throw new Error('盤がずれた'); await new Promise((r) => setTimeout(r, 50)); }
    if (s[0].mySide === s[1].mySide) throw new Error('順番が合わない');
    if (s[0].phase === 'over') { console.log(`  終わり ${n}手 点 ${s[0].S.score.join(' - ')} 空き ${s[0].S.left} 両方の画面は一致 ${((Date.now() - T) / 1000).toFixed(0)}秒`); return; }
    const p = pages[s[0].S.turn === s[0].mySide ? 0 : 1], L = await p.evaluate(() => __machinami.moves()), m = L[Math.floor(Math.random() * L.length)];
    await p.click(`[data-m="${m.m}"]`); await p.click(`[data-c="${m.s}"]`); if (await p.locator('#rot-btn').isEnabled()) await p.click('#rot-btn'); await p.click('#put-btn'); n++;
  }
};
