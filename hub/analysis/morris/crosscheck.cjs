/* ゲーム本体と解析プログラムが、同じ決まりで動いているかを突き合わせる。
 *
 * やること
 *   1. ブラウザで /play/morris/ を開き、2人対戦で1手ずつ実際にタップする
 *   2. 同じ手順を ./mo moves にも打たせる
 *   3. 1手ごとに、盤の全部の点の中身を比べる
 *
 * 手のえらびかたは決まった種から作る疑似乱数なので、何度流しても同じ対局になる。
 *
 * 使い方:
 *   cd hub/public && python3 -m http.server 8097 &
 *   gcc -O2 -o analysis/morris/mo analysis/morris/mo.c
 *   node analysis/morris/crosscheck.cjs
 */
'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');

const MO = path.join(__dirname, 'mo');
const URL = process.env.MORRIS_URL || 'http://127.0.0.1:8097/play/morris/';

/* 決まった種から作る疑似乱数（xorshift32）。流すたびに同じ対局になる。 */
let seed = 20261221;
function rnd() {
  seed ^= seed << 13; seed >>>= 0;
  seed ^= seed >> 17;
  seed ^= seed << 5; seed >>>= 0;
  return seed / 4294967296;
}

function solverBoard(size, star, moves) {
  const list = moves
    .map(m => (m.f >= 0 ? m.f + '>' + m.t : '' + m.t) + (m.c >= 0 ? 'x' + m.c : ''))
    .join(' ');
  const out = execFileSync(MO, ['moves', String(size), String(star), list], { encoding: 'utf8' });
  const lines = out.trim().split('\n');
  return lines[lines.length - 1].trim();
}

(async () => {
  const browser = await chromium.launch();
  let totalMoves = 0, bad = 0, games = 0, ended = 0;
  const errs = [];

  for (const size of [3, 6, 9]) {
    for (let round = 0; round < 3; round++) {
      for (const useStar of [false, true]) {
        const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
        /* ページ側の Math.random も決まった種にしておく。
           まもりの点の場所がこれで決まるので、ここを押さえないと毎回ちがう対局になる。 */
        const pageSeed = (size * 1000 + round * 10 + (useStar ? 1 : 0)) >>> 0;
        await page.addInitScript(s0 => {
          let x = (s0 + 123456789) >>> 0;
          Math.random = () => {
            x ^= x << 13; x >>>= 0;
            x ^= x >> 17;
            x ^= x << 5; x >>>= 0;
            return x / 4294967296;
          };
        }, pageSeed);
        page.on('pageerror', e => errs.push(`size=${size} ${e.message}`));
        page.on('console', m => { if (m.type() === 'error') errs.push(`size=${size} console: ${m.text()}`); });
        await page.goto(URL);
        await page.click('#mode-row [data-mode="pvp"]');
        await page.click(`#size-row [data-size="${size}"]`);
        const on = await page.$eval('#star-toggle', e => e.classList.contains('on'));
        if (on !== useStar) await page.click('#star-toggle');
        await page.click('#start-btn');
        await page.waitForSelector('#board circle.hit');

        const star = await page.evaluate(() => window.__morris.state().star);
        if (useStar !== (star >= 0)) throw new Error('まもりの点の切り替えが効いていない');

        const played = [];
        for (let ply = 0; ply < 400; ply++) {
          const st = await page.evaluate(() => window.__morris.state());
          if (st.over) { ended++; break; }
          const legal = await page.evaluate(() => window.__morris.legal());
          if (!legal.length) break;
          const m = legal[Math.floor(rnd() * legal.length)];

          /* 人がさわるのと同じ順にタップする */
          if (m.f >= 0) await page.click(`#board circle.hit[data-i="${m.f}"]`);
          await page.click(`#board circle.hit[data-i="${m.t}"]`);
          if (m.c >= 0) {
            await page.waitForFunction(() => window.__morris.state().picking, null, { timeout: 5000 });
            await page.click(`#board circle.hit[data-i="${m.c}"]`);
          }
          await page.waitForFunction(() => {
            const s = window.__morris.state();
            return s.over || !s.busy;
          }, null, { timeout: 10000 });

          played.push(m);
          totalMoves++;

          const web = await page.evaluate(() => window.__morris.state().B.join(','));
          const ref = solverBoard(size, star, played);
          if (web !== ref) {
            bad++;
            errs.push(`size=${size} star=${star} ${played.length}手目 画面=${web} 解析=${ref}`);
            break;
          }
        }
        games++;
        console.log(`盤${size}・まもりの点${star < 0 ? 'なし' : star + '番'}: ${played.length}手 一致`);
        await page.close();
      }
    }
  }

  console.log(`\n対局 ${games}／終局まで進んだ対局 ${ended}／突き合わせた手 ${totalMoves}／食いちがい ${bad}`);
  if (errs.length) { console.log('--- 問題 ---'); errs.forEach(e => console.log(e)); }
  await browser.close();
  process.exit(bad || errs.length ? 1 : 0);
})();
