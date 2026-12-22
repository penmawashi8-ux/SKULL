// CPUの強さを測る。
//   ・でたらめに打つ相手との対戦
//   ・CPUどうしの対戦（レベルちがい）
// どちらも「2人で対戦」の画面を使い、両方の手を外から入れる。
//
//   cd hub/public && python3 -m http.server 8807 &
//   node browser/bench.cjs
const { chromium } = require('playwright');

const SIZES = [['s', '8×8'], ['m', '11×11'], ['l', '14×14']];
const GAMES = +(process.env.BLK_GAMES || 20);

let seed = 777;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

async function playGame(page, sizeKey, agent0, agent1) {
  await page.goto('http://127.0.0.1:8807/play/blokus/?v=' + Math.random(), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-mode="pvp"]', { state: 'visible' });
  await page.click('[data-mode="pvp"]');
  await page.click('[data-size="' + sizeKey + '"]');
  await page.click('#start-btn');
  for (let k = 0; k < 400; k++) {
    const st = await page.evaluate(() => window.__blokus.state());
    if (st.over) break;
    const ag = st.cur === 0 ? agent0 : agent1;
    let mv;
    if (ag === 0) {
      const all = await page.evaluate(() => window.__blokus.moves());
      if (!all.length) { await page.evaluate(() => window.__blokus.pass()); continue; }
      mv = all[Math.floor(rnd() * all.length)];
    } else {
      mv = await page.evaluate((lv) => window.__blokus.cpu(lv), ag);
      if (!mv) { await page.evaluate(() => window.__blokus.pass()); continue; }
    }
    await page.evaluate((m) => window.__blokus.play(m), mv);
  }
  const st = await page.evaluate(() => window.__blokus.state());
  return st.score;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 420, height: 950 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('' + e.message));

  console.log('1局あたり ' + GAMES + '局（先手・後手を入れかえて半分ずつ）');
  console.log('');
  console.log('■ でたらめに打つ相手との対戦');
  for (const [sk, label] of SIZES) {
    for (const lv of [1, 2, 3]) {
      let w = 0, l = 0, d = 0, marg = 0;
      for (let g = 0; g < GAMES; g++) {
        const cpuFirst = (g % 2 === 0);
        const sc = await playGame(page, sk, cpuFirst ? lv : 0, cpuFirst ? 0 : lv);
        const mine = cpuFirst ? sc[0] : sc[1];
        const theirs = cpuFirst ? sc[1] : sc[0];
        marg += mine - theirs;
        if (mine > theirs) w++; else if (mine < theirs) l++; else d++;
      }
      console.log('  ' + label + ' レベル' + lv + '  ' + w + '勝' + l + '敗' +
                  (d ? d + '分' : '') + '  平均の差 ' + (marg / GAMES).toFixed(1) + 'マス');
    }
  }
  console.log('');
  console.log('■ CPUどうしの対戦（11×11）');
  for (const [a, b, label] of [[3, 2, 'つよい 対 ふつう'], [2, 1, 'ふつう 対 よわい'], [3, 1, 'つよい 対 よわい']]) {
    let w = 0, l = 0, d = 0, marg = 0;
    for (let g = 0; g < GAMES; g++) {
      const aFirst = (g % 2 === 0);
      const sc = await playGame(page, 'm', aFirst ? a : b, aFirst ? b : a);
      const mine = aFirst ? sc[0] : sc[1];
      const theirs = aFirst ? sc[1] : sc[0];
      marg += mine - theirs;
      if (mine > theirs) w++; else if (mine < theirs) l++; else d++;
    }
    console.log('  ' + label + '  ' + w + '勝' + l + '敗' + (d ? d + '分' : '') +
                '  平均の差 ' + (marg / GAMES).toFixed(1) + 'マス');
  }
  console.log('');
  console.log('errors ' + JSON.stringify(errs));
  await browser.close();
})();
