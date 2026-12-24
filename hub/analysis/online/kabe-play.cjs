// かべで通せんぼを、つないだ2画面で最後まで打たせる
module.exports = async (pages) => {
  let n = 0, w = 0; const T = Date.now();
  for (;;) {
    let s; for (let i = 0; ; i++) { s = await Promise.all(pages.map((p) => p.evaluate(() => __kabe.state()))); if (s[0].key === s[1].key && s[0].phase === s[1].phase && s[0].log.length === s[1].log.length) break; if (i > 100) throw new Error('盤がずれた'); await new Promise((r) => setTimeout(r, 40)); }
    if (s[0].mySide === s[1].mySide) throw new Error('順番が合わない');
    if (s[0].phase === 'over') { console.log(`  終わり ${n}手（かべ${w}枚） 両方の画面は一致 ${((Date.now() - T) / 1000).toFixed(0)}秒`); return; }
    const p = pages[s[0].turn === s[0].mySide ? 0 : 1], m = await p.evaluate(() => Kabe.think(__kabe.g(), 1, []).m); n++;
    if (m < 100) await p.click(`[data-c="${m}"]`); else { w++; await p.click(`[data-s="${(m - 100) >> 1}"]`); if ((await p.evaluate(() => __kabe.state().ghost.v)) !== (m & 1) + 1) await p.click('#turn-btn'); await p.click('#put-btn'); }
  }
};
