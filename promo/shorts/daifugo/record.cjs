// 全ルールONの大富豪を1戦ぶん録画する。縦長ビューポートでそのまま撮り、
// 帯（#banner）の切り替わりを時刻つきで banners.json に残す。テロップの
// タイミングはこの記録から決める（映像の秒 = 記録の秒 − 0.51）。
//
//   OUT=build/take PORT=8891 SEED=11 node record.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// CPU専用・連戦系を除いた、対戦中に効いてくるルールを全部入れる
const RULES = [
  'rev', 'cut8', 'spade3', 'back11', 'rev9', 'skip5', 'give7', 'drop10',
  'stairs', 'bind', 'steal', 'outclear', 'qbomb', 'stairseff', 'joker2',
  'cut4', 'cutQ', 'cutA', 'skip10', 'skipK', 'revQ', 'revK', 'back2',
  'drop7', 'giveback9', 'bind5', 'even4', 'odd5', 'noface6', 'sandstorm',
  'assassin',
].join(',');

const OUT = process.env.OUT || 'build/take';
const PORT = process.env.PORT || '8891';
const SEED = process.env.SEED || '11';
const RUSH = process.env.RUSH || '3';   // 自動対戦の速さ。小さいほどゆっくり
const SECONDS = Number(process.env.SECONDS || 75);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 540, height: 620 },
    deviceScaleFactor: 2,
    recordVideo: { dir: OUT, size: { width: 540, height: 620 } },
  });
  // 再開ダイアログが出ると「はじめる」が隠れるので、毎回まっさらにする
  await ctx.addInitScript(() => {
    try { localStorage.clear(); } catch (e) { /* 非対応環境は無視 */ }
    window.__t0 = performance.now();
    window.__log = [];
    setInterval(() => {
      const b = document.getElementById('banner');
      const t = b ? b.textContent.trim() : '';
      const L = window.__log;
      if (t && (!L.length || L[L.length - 1][1] !== t)) {
        L.push([+(performance.now() - window.__t0).toFixed(0), t]);
      }
    }, 40);
  });
  const page = await ctx.newPage();
  const url = `http://localhost:${PORT}/play/daifugo/index.html`
    + `?rules=${RULES}&autoplay=1&rush=${RUSH}&seed=${SEED}`;
  await page.goto(url, { waitUntil: 'load' });

  // 録画の時計とページの時計のずれは実行ごとに変わる。合わせるために、
  // 始める直前に画面を真っ黒にして目印を残す。compose.py がこの黒い
  // フレームを探して、何秒ぶんずれているかを割り出す。
  const markAt = await page.evaluate(() => new Promise((res) => {
    const t = performance.now() - window.__t0;
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;background:#000;z-index:2147483647';
    document.body.appendChild(el);
    setTimeout(() => { el.remove(); res(t); }, 160);
  }));
  await page.waitForTimeout(300);

  const clickAt = await page.evaluate(() => performance.now() - window.__t0);
  await page.click('#start-btn');
  await page.waitForTimeout(SECONDS * 1000);
  const log = await page.evaluate(() => window.__log);
  await ctx.close();
  await browser.close();

  fs.writeFileSync(path.join(__dirname, 'banners.json'),
    JSON.stringify({ seed: SEED, rush: RUSH, markAt, clickAt, log }, null, 1));
  console.log(`recorded seed=${SEED} / banners=${log.length}`
    + ` / mark=${markAt.toFixed(0)}ms -> ${OUT}`);
})();
