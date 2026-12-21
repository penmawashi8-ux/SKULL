/*
 * ゲームの CPU がどのくらい強いかを測る
 *
 * 2つのやりかたで測る。
 *   1. でたらめに落とす相手と戦わせて、勝ち負けを数える（7列×6段）
 *   2. 読み切った最善手と見くらべて、何割を当てたかを数える（5列×4段）
 *
 * 2つめのほうが細かく出る。でたらめ相手だと「ふつう」も「つよい」も
 * 全勝してしまって、差が見えないため。
 *
 * 動かし方（hub/public を 127.0.0.1:8097 で配ってから）:
 *   gcc -O2 -o c4 c4.c
 *   node cpubench.cjs
 */

const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');

const BIN = path.join(__dirname, 'c4');
const BASE = 'http://127.0.0.1:8097/play/connect4/';

const VS_RANDOM_GAMES = { 1: 14, 2: 14, 3: 10 };
const ACCURACY_GAMES = 40;

/** その局面で、読み切った上での最善手ぜんぶ */
function bestCols(w, h, rock, moves) {
  const out = execFileSync(BIN, ['best', '' + w, '' + h, '' + rock, moves.join(',')], { encoding: 'utf8' });
  if (out.startsWith('OVER') || out.startsWith('ERR')) return null;
  const line = out.split('\n').find(l => l.startsWith('COLS'));
  if (!line) return null;
  return line.trim().split(/\s+/).slice(1).map(Number);
}

async function vsRandom(browser, level, games) {
  let win = 0, lose = 0, draw = 0, unknown = 0;
  for (let g = 0; g < games; g++) {
    const p = await browser.newPage({ viewport: { width: 420, height: 900 } });
    await p.goto(BASE);
    await p.click(`#level-row [data-level="${level}"]`);
    await p.click('#size-row [data-size="m"]');
    await p.click('#start-btn');
    await p.waitForTimeout(200);
    // 先手（赤）をでたらめに打つ。後手（黄）が CPU。
    for (let k = 0; k < 900; k++) {
      const s = await p.evaluate(() => window.__c4.state());
      if (s.over) break;
      if (s.busy || s.cur !== 0) { await p.waitForTimeout(80); continue; }
      const legal = await p.evaluate(() => window.__c4.legal());
      if (!legal.length) break;
      await p.click(`[data-c="${legal[Math.floor(Math.random() * legal.length)]}"]`, { force: true });
      await p.waitForTimeout(120);
    }
    let t = '';
    for (let k = 0; k < 60; k++) {
      t = (await p.textContent('#result-title')) || '';
      if (t) break;
      await p.waitForTimeout(120);
    }
    if (t.includes('まけ')) win++;            // 人（でたらめ）が負け＝CPUの勝ち
    else if (t.includes('かち')) lose++;
    else if (t.includes('ひきわけ')) draw++;
    else unknown++;
    await p.close();
  }
  return { win, lose, draw, unknown };
}

async function accuracy(browser, games) {
  const hit = { 1: 0, 2: 0, 3: 0 }, tot = { 1: 0, 2: 0, 3: 0 };
  for (let g = 0; g < games; g++) {
    const p = await browser.newPage({ viewport: { width: 420, height: 900 } });
    await p.goto(BASE);
    await p.click('#mode-row [data-mode="pvp"]');
    await p.click('#size-row [data-size="s"]');
    if (g % 2 === 0) await p.click('#rock-toggle');     // 半分は岩なしで
    await p.click('#start-btn');
    await p.waitForTimeout(150);
    const st0 = await p.evaluate(() => window.__c4.state());
    const rock = st0.rock;
    const moves = [];
    for (;;) {
      const s = await p.evaluate(() => window.__c4.state());
      if (s.over) break;
      const opt = bestCols(5, 4, rock, moves);
      if (!opt) break;
      for (const lv of [1, 2, 3]) {
        const c = await p.evaluate(l => window.__c4.pick(l), lv);
        tot[lv]++;
        if (opt.includes(c)) hit[lv]++;
      }
      const legal = await p.evaluate(() => window.__c4.legal());
      const c = legal[Math.floor(Math.random() * legal.length)];
      await p.click(`[data-c="${c}"]`, { force: true });
      moves.push(c);
      await p.waitForTimeout(80);
    }
    await p.close();
  }
  return { hit, tot };
}

(async () => {
  const browser = await chromium.launch();

  console.log('■ でたらめに打つ相手との対戦（7列×6段・CPUは後手）');
  for (const lv of [1, 2, 3]) {
    const r = await vsRandom(browser, lv, VS_RANDOM_GAMES[lv]);
    console.log(`  レベル${lv}  CPUの勝ち ${r.win}・負け ${r.lose}・引き分け ${r.draw}` +
                (r.unknown ? `・不明 ${r.unknown}` : '') + `（${VS_RANDOM_GAMES[lv]}局）`);
  }

  console.log('');
  console.log('■ 読み切った最善手と合っていた割合（5列×4段）');
  const { hit, tot } = await accuracy(browser, ACCURACY_GAMES);
  for (const lv of [1, 2, 3])
    console.log(`  レベル${lv}  ${hit[lv]} / ${tot[lv]} 局面  ${(100 * hit[lv] / tot[lv]).toFixed(1)}%`);

  await browser.close();
})();
