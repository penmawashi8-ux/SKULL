/*
 * ゲーム画面と解析プログラムの突き合わせ
 *
 * 実際の /play/connect4/ をブラウザで動かして 2人対戦をランダムに進め、
 * 1手ごとに盤のぜんぶのマスを ./c4 replay の結果と比べる。
 * 盤の持ちかた・岩の扱い・勝ち負けの判定がずれていたら、ここで出る。
 *
 * 動かし方（hub/public を 127.0.0.1:8097 で配ってから）:
 *   node crosscheck.cjs
 *
 * 岩の位置はページ側の Math.random で決まるので、種を入れて上書きする。
 * そうしないと走らせるたびに結果が変わって、数字を記事に書けない。
 */

const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');

const BIN = path.join(__dirname, 'c4');
const BASE = 'http://127.0.0.1:8097/play/connect4/';

const CONFIGS = [
  { size: 's', w: 5, h: 4, rock: true },
  { size: 's', w: 5, h: 4, rock: false },
  { size: 'm', w: 7, h: 6, rock: true },
  { size: 'm', w: 7, h: 6, rock: false },
  { size: 'l', w: 8, h: 7, rock: true },
  { size: 'l', w: 8, h: 7, rock: false },
];
const ROUNDS = 3;

/** 種つきの乱数。走らせるたびに同じ手順になるようにする。 */
function rng(seed) {
  let x = (seed + 123456789) >>> 0;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

function replay(w, h, rock, moves) {
  const out = execFileSync(BIN, ['replay', '' + w, '' + h, '' + rock, moves.join(',')], { encoding: 'utf8' });
  const lines = out.trim().split('\n');
  const rows = lines.filter(l => l.startsWith('R')).map(l => l.slice(1));
  const status = (lines.find(l => l.startsWith('S')) || '').slice(2);
  // rows は上の段から。ページ側と同じ B[c*h+r]（r は下から）に直す。
  const B = new Array(w * h).fill(0);
  for (let i = 0; i < rows.length; i++) {
    const r = h - 1 - i;
    for (let c = 0; c < w; c++) B[c * h + r] = +rows[i][c];
  }
  return { B, status };
}

(async () => {
  const browser = await chromium.launch();
  let games = 0, plies = 0, bad = 0, ended = 0;
  const seen = { win1: 0, win2: 0, draw: 0 };

  for (const cfg of CONFIGS) {
    for (let round = 0; round < ROUNDS; round++) {
      const seed = (cfg.w * 10000 + cfg.h * 100 + round * 2 + (cfg.rock ? 1 : 0)) >>> 0;
      const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
      await page.addInitScript(s0 => {
        let x = (s0 + 987654321) >>> 0;
        Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
      }, seed);
      await page.goto(BASE);
      await page.click('#mode-row [data-mode="pvp"]');
      await page.click(`#size-row [data-size="${cfg.size}"]`);
      const on = await page.evaluate(() => document.getElementById('rock-toggle').classList.contains('on'));
      if (on !== cfg.rock) await page.click('#rock-toggle');
      await page.click('#start-btn');
      await page.waitForTimeout(200);

      const st0 = await page.evaluate(() => window.__c4.state());
      const rock = st0.rock;
      const rnd = rng(seed);
      const moves = [];
      games++;

      for (;;) {
        const st = await page.evaluate(() => window.__c4.state());
        const mine = replay(cfg.w, cfg.h, rock, moves);
        let diff = 0;
        for (let i = 0; i < st.B.length; i++) if (st.B[i] !== mine.B[i]) diff++;
        if (diff) {
          bad++;
          console.log('ちがい', cfg.w + 'x' + cfg.h, 'rock=' + rock, '手順', moves.join(','), 'マス', diff);
        }
        const wantOver = mine.status !== 'go';
        if (st.over !== wantOver) {
          bad++;
          console.log('終わりの判定がちがう', cfg.w + 'x' + cfg.h, moves.join(','), st.over, mine.status);
        }
        if (wantOver) { ended++; seen[mine.status]++; break; }

        const legal = await page.evaluate(() => window.__c4.legal());
        if (!legal.length) { bad++; console.log('指せる手が無いのに続いている', moves.join(',')); break; }
        const c = legal[Math.floor(rnd() * legal.length)];
        await page.click(`[data-c="${c}"]`, { force: true });
        moves.push(c);
        plies++;
        await page.waitForTimeout(90);
        for (let k = 0; k < 40; k++) {
          const s = await page.evaluate(() => window.__c4.state());
          if (!s.busy) break;
          await page.waitForTimeout(60);
        }
      }
      await page.close();
    }
  }

  console.log('');
  console.log('くらべた対局 ' + games + '  手数 ' + plies + '  ちがい ' + bad);
  console.log('終わりかた 先手の勝ち ' + seen.win1 + '・後手の勝ち ' + seen.win2 + '・引き分け ' + seen.draw +
              '（きちんと終わった対局 ' + ended + '）');
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
