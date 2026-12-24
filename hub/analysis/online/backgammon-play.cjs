// バックギャモンを、つないだ2画面で最後まで指させる。毎手、盤・手番・点が同じかを見る
module.exports = async (pages) => {
  let n = 0; const T = Date.now();
  for (;;) {
    let s; for (let i = 0; ; i++) { s = await Promise.all(pages.map((p) => p.evaluate(() => __backgammon.state()))); if (s.every((x) => !x.busy && !x.rolling) && s[0].phase === s[1].phase && s[0].S.n === s[1].S.n && JSON.stringify([s[0].S.a, s[0].S.turn, s[0].S.score]) === JSON.stringify([s[1].S.a, s[1].S.turn, s[1].S.score])) break; if (i > 160) throw new Error('盤がずれた'); await new Promise((r) => setTimeout(r, 40)); }
    if (s[0].mySide === s[1].mySide) throw new Error('順番が合わない');
    if (s[0].phase === 'over') { console.log(`  終わり ${n}回の番 点 ${s[0].S.score.join(' - ')} 両方の画面は一致 ${((Date.now() - T) / 1000).toFixed(0)}秒`); return; }
    const S = s[0].S, p = pages[S.turn === s[0].mySide ? 0 : 1];
    if (S.step === 'roll') { await p.click('#roll-btn'); await p.waitForFunction((k) => __backgammon.state().S.n > k && !__backgammon.state().rolling, S.n); }
    const w = (i) => (i === 25 ? 'bar' : i === 0 ? 'off' : S.turn ? 25 - i : i);
    for (;;) { const m = await p.evaluate(() => { const L = __backgammon.legal(), s = __backgammon.state().S; if (!L.length) return null; const x = BG.pick(s.a, s.turn, s.left, 2).mv[0], y = L.find((q) => q.f === x[0] && q.d === x[1]) || L[0]; return Object.assign({ sel: __backgammon.state().sel }, y); }); if (!m) break; if (m.sel !== m.f) await p.click(`[data-w="${w(m.f)}"]`); await p.click(`[data-w="${w(m.t)}"]`); }
    await p.click('#ok-btn'); n++;
  }
};
