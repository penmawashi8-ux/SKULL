// ミニ将棋を、つないだ2画面で終わりまで指させる。毎手、両方の盤が同じかを見る。最後の対局は投了で終える
module.exports = async (pages) => {
  let n = 0, drops = 0; const st = () => Promise.all(pages.map((p) => p.evaluate(() => __minishogi.state())));
  const T = Date.now();
  for (;;) {
    let s;
    for (let i = 0; ; i++) { s = await st(); if (s[0].phase === s[1].phase && s[0].n === s[1].n && s[0].S.join() === s[1].S.join()) break; if (i > 60) throw new Error('盤がずれた'); await new Promise((r) => setTimeout(r, 50)); }
    if (s[0].mySide === s[1].mySide || s[0].order.join() !== s[1].order.join()) throw new Error('先手後手か並べ方が合わない');
    if (s[0].phase === 'over') { if (s[0].over.w !== s[1].over.w) throw new Error('勝敗が合わない'); console.log(`  終わり(${s[0].over.why}) ${n}手 打つ${drops}回 並べ方 ${s[0].order} 盤も勝敗も一致`); return; }
    const t = pages[s[0].S[39] === s[0].mySide ? 0 : 1];
    if (Date.now() - T > 40000) { await t.click('#resign-btn'); await t.click('#resign-btn'); continue; }
    const L = await t.evaluate(() => __minishogi.legal()), S = s[0].S, caps = L.filter((m) => S[m >> 5 & 31]), Q = caps.length && Math.random() < .5 ? caps : L, m = Q[Math.floor(Math.random() * Q.length)], f = m & 31;
    if (f >= 25) { drops++; await t.click(`#stand-bot .hp[data-k="${f - 25}"]`); } else await t.click(`[data-c="${f}"]`);
    await t.click(`[data-c="${m >> 5 & 31}"]`); if (await t.locator('#promo-ov:not(.hidden)').count()) await t.click(m >> 10 ? '#promo-yes' : '#promo-no');
    n++;
  }
};
