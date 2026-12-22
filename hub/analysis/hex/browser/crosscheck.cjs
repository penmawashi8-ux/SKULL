const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 420, height: 900 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const games = [];
  const combos = [];
  for (const size of ['s', 'm', 'l']) for (const wallOn of [false, true]) combos.push([size, wallOn]);
  for (let g = 0; g < 24; g++) {
    const [size, wallOn] = combos[g % combos.length];
    if (g === 0) {
      await p.goto('http://127.0.0.1:8807/play/hex/?v=' + Math.random(), { waitUntil: 'domcontentloaded' });
    } else {
      const ov = await p.evaluate(() => !document.getElementById('overlay').classList.contains('hidden'));
      await p.click(ov ? '#menu-btn' : '#quit-btn');   // どちらも backToMenu（保存も消える）
    }
    await p.waitForSelector('[data-mode="pvp"]', { state: 'visible' });
    await p.click('[data-mode="pvp"]');
    await p.click(`[data-size="${size}"]`);
    // スワップは切る（手順を単純にするため）。かべは combos どおり
    const sw = await p.evaluate(() => document.getElementById('swap-toggle').classList.contains('on'));
    if (sw) await p.click('#swap-toggle');
    const wl = await p.evaluate(() => document.getElementById('wall-toggle').classList.contains('on'));
    if (wl !== wallOn) await p.click('#wall-toggle');
    await p.click('#start-btn');
    await p.waitForTimeout(60);
    const st0 = await p.evaluate(() => window.__hex.state());
    const moves = [], boards = [];
    let guard = 0;
    for (;;) {
      const st = await p.evaluate(() => window.__hex.state());
      if (st.over || ++guard > 200) break;
      const legal = await p.evaluate(() => window.__hex.legal());
      if (!legal.length) break;
      const i = legal[Math.floor(Math.random() * legal.length)];
      await p.click(`polygon.hit[data-i="${i}"]`, { force: true });
      await p.waitForTimeout(8);
      moves.push(i);
      const s2 = await p.evaluate(() => window.__hex.state());
      boards.push({ B: s2.B, over: s2.over, win: s2.win ? s2.win.slice() : null, cur: s2.cur });
    }
    games.push({ n: st0.n, wall: st0.wall, moves, boards });
  }
  fs.writeFileSync('/tmp/claude-0/s/154510954249/scratchpad/hex-games.json', JSON.stringify(games));
  console.log('games', games.length, 'errors', JSON.stringify(errs));
  await b.close();
})();
