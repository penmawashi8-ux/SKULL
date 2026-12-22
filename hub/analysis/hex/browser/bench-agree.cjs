const { chromium } = require('playwright');
const fs = require('fs');
const POS = JSON.parse(fs.readFileSync('/tmp/claude-0/s/154510954249/scratchpad/hex-positions.json', 'utf8'));
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 420, height: 900 } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto('http://127.0.0.1:8807/play/hex/?v=' + Math.random(), { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('[data-mode="pvp"]', { state: 'visible' });
  const play = i => p.evaluate(k => document.querySelector(`polygon.hit[data-i="${k}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), i);
  async function fresh() {
    const ov = await p.evaluate(() => !document.getElementById('overlay').classList.contains('hidden'));
    const inG = await p.evaluate(() => !document.getElementById('game').classList.contains('hidden'));
    if (ov) await p.click('#menu-btn'); else if (inG) await p.click('#quit-btn');
    await p.waitForSelector('[data-mode="pvp"]', { state: 'visible' });
    await p.click('[data-mode="pvp"]'); await p.click('[data-size="s"]');
    if (await p.evaluate(() => document.getElementById('swap-toggle').classList.contains('on'))) await p.click('#swap-toggle');
    if (await p.evaluate(() => document.getElementById('wall-toggle').classList.contains('on'))) await p.click('#wall-toggle');
    await p.click('#start-btn');
  }
  const tot = { 1: 0, 2: 0, 3: 0 }, hit = { 1: 0, 2: 0, 3: 0 };
  let used = 0;
  for (const pos of POS) {
    if (!pos.win.length) continue;
    await fresh();
    for (const m of pos.moves) await play(m);
    const st = await p.evaluate(() => window.__hex.state());
    if (st.over) continue;
    used++;
    for (const lv of [1, 2, 3]) {
      const pick = await p.evaluate(l => window.__hex.pick(l), lv);
      tot[lv]++;
      if (pos.win.includes(pick)) hit[lv]++;
    }
  }
  console.log('使った局面', used);
  for (const lv of [1, 2, 3])
    console.log(`レベル${lv}  ${hit[lv]}/${tot[lv]}  ${(100 * hit[lv] / tot[lv]).toFixed(1)}%`);
  await b.close();
})();
