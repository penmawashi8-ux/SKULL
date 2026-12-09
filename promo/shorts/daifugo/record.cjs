// 見どころの場面をひとつずつ録画する。
//
// 砂嵐・暗殺・スペ3返し・4止め・ジョーカー2枚出しは特定の手札がそろわないと
// 発動しない。ふつうに配って出るのを待つのは無理なので、scenes.json の盤面を
// 「途中から」の保存領域に流し込んでから開く。判定も演出もゲーム本体がその
// まま動かすので、出てくる帯は本物。
//
//   OUT=build/take PORT=8891 node record.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.env.OUT || 'build/take';
const PORT = process.env.PORT || '8891';
const SCENES = JSON.parse(fs.readFileSync(path.join(__dirname, 'scenes.json'), 'utf8'));

const SUITS = ['♠', '♥', '♦', '♣'];
const FACES = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
const face = id => (id >= 52
  ? { r: 'JOKER', s: '' }
  : { r: FACES[id % 13], s: SUITS[Math.floor(id / 13)] });

/** 画面の手札から、その札をさがして押す。押すたびに描き直されるので毎回さがす */
async function tapCard(page, id) {
  const f = face(id);
  const hit = await page.evaluate(({ r, s }) => {
    const els = [...document.querySelectorAll('#hand .pcard')];
    const el = els.find(e => e.querySelector('.r').textContent === r
      && e.querySelector('.s').textContent === s
      && !e.classList.contains('sel'));
    if (!el) return false;
    el.click();
    return true;
  }, f);
  if (!hit) throw new Error(`手札に ${f.s}${f.r} が無い`);
}

(async () => {
  const browser = await chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  const meta = [];

  for (const sc of SCENES) {
    const dir = path.join(OUT, sc.key);
    const ctx = await browser.newContext({
      viewport: { width: 540, height: 620 },
      deviceScaleFactor: 2,
      recordVideo: { dir, size: { width: 540, height: 620 } },
    });
    await ctx.addInitScript(board => {
      try {
        localStorage.clear();
        localStorage.setItem('bodoge_daifugo_v1',
          JSON.stringify({ savedAt: Date.now(), data: board }));
      } catch (e) { /* 書けない環境では盤面を作れない */ }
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
    }, sc.board);

    const page = await ctx.newPage();
    await page.goto(`http://localhost:${PORT}/play/daifugo/index.html`,
      { waitUntil: 'load' });
    // 盤面が戻っていること（メニューが出たままなら流し込みに失敗している）
    await page.waitForSelector('#game:not(.hidden)', { timeout: 10000 });

    // 録画の時計とページの時計のずれは実行ごとに変わる。合わせるために、
    // 手を指す直前に画面を真っ黒にして目印を残す。compose.py がこの黒い
    // フレームを探して、どこから使えばいいかを決める。
    const markAt = await page.evaluate(() => new Promise(res => {
      const t = performance.now() - window.__t0;
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;inset:0;background:#000;z-index:2147483647';
      document.body.appendChild(el);
      setTimeout(() => { el.remove(); res(t); }, 160);
    }));

    // 相手が先に指す場面（4止め）は、こちらの番が来るまで待つ
    await page.waitForTimeout(sc.lead * 1000);
    await page.waitForFunction(
      () => !document.getElementById('play-btn').closest('.hidden')
        && document.querySelectorAll('#hand .pcard').length > 0,
      { timeout: 10000 });

    for (const id of sc.play) {
      await tapCard(page, id);
      await page.waitForTimeout(220);
    }
    await page.waitForFunction(() => !document.getElementById('play-btn').disabled,
      { timeout: 5000 });
    // 「出す」を押した時刻。compose.py はここを基準に止める瞬間を決める
    const playAt = await page.evaluate(() => performance.now() - window.__t0);
    await page.click('#play-btn');
    await page.waitForTimeout(sc.hold * 1000 + 1200);

    const log = await page.evaluate(() => window.__log);
    await ctx.close();
    const webm = fs.readdirSync(dir).find(f => f.endsWith('.webm'));
    meta.push({ key: sc.key, video: path.join(sc.key, webm), markAt, playAt, log });
    const last = log.length ? log[log.length - 1][1] : '(帯なし)';
    console.log(`${sc.key.padEnd(10)} 帯${String(log.length).padStart(2)}件  ${last.slice(0, 44)}`);
  }

  await browser.close();
  fs.writeFileSync(path.join(__dirname, 'banners.json'),
    JSON.stringify({ scenes: meta }, null, 1));
  console.log(`recorded ${meta.length} scenes -> ${OUT}`);
})();
