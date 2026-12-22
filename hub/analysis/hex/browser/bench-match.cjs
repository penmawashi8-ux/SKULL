const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 420, height: 900 } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto('http://127.0.0.1:8807/play/hex/?v=' + Math.random(), { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('[data-mode="pvp"]', { state: 'visible' });
  const play = i => p.evaluate(k => document.querySelector(`polygon.hit[data-i="${k}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), i);
  async function fresh(size) {
    const ov = await p.evaluate(() => !document.getElementById('overlay').classList.contains('hidden'));
    const inG = await p.evaluate(() => !document.getElementById('game').classList.contains('hidden'));
    if (ov) await p.click('#menu-btn'); else if (inG) await p.click('#quit-btn');
    await p.waitForSelector('[data-mode="pvp"]', { state: 'visible' });
    await p.click('[data-mode="pvp"]'); await p.click(`[data-size="${size}"]`);
    if (await p.evaluate(() => document.getElementById('swap-toggle').classList.contains('on'))) await p.click('#swap-toggle');
    await p.click('#start-btn');
  }
  async function duel(size, a, c, games) {
    let w = 0, l = 0;
    for (let g = 0; g < games; g++) {
      await fresh(size);
      const aSide = g % 2;
      for (;;) {
        const st = await p.evaluate(() => window.__hex.state());
        if (st.over) break;
        const lg = await p.evaluate(() => window.__hex.legal());
        if (!lg.length) break;
        let i;
        if (st.cur === aSide) i = a < 0 ? lg[Math.floor(Math.random()*lg.length)] : await p.evaluate(lv => window.__hex.pick(lv), a);
        else i = c < 0 ? lg[Math.floor(Math.random()*lg.length)] : await p.evaluate(lv => window.__hex.pick(lv), c);
        await play(i);
      }
      const st = await p.evaluate(() => window.__hex.state());
      const winner = st.win ? st.B[st.win[0]] - 1 : -1;
      if (winner === aSide) w++; else l++;
    }
    return [w, l];
  }
  for (const size of ['s','m']) for (const lv of [1,2,3])
    console.log(`でたらめ相手 ${size} レベル${lv}  ${(await duel(size, lv, -1, 30)).join('勝')}敗`);
  console.log(`レベル3対2（7×7）  ${(await duel('m',3,2,24)).join('勝')}敗`);
  console.log(`レベル2対1（7×7）  ${(await duel('m',2,1,24)).join('勝')}敗`);
  await b.close();
})();
