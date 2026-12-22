// ゲーム画面に実際に何局か打たせて、1手ごとの盤と手の数を記録する。
// 記録したものは compare.py が、別に書いたルールと突き合わせる。
//
//   cd hub/public && python3 -m http.server 8807 &
//   node browser/crosscheck.cjs > /tmp/blk-log.json
const { chromium } = require('playwright');

const SIZES = [['s', 8], ['m', 11], ['l', 14]];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 420, height: 950 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('' + e.message));
  page.on('console', (m) => { if (m.type() === 'console') errs.push(m.text()); });

  const games = [];
  let seed = 20261222;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

  // 8×8 は C の解析プログラムとも突き合わせられるので、多めに打たせる
  const REPS = { s: 6, m: 3, l: 3 };
  for (const [sk, n] of SIZES) {
   for (let rep = 0; rep < REPS[sk]; rep++) {
    for (const small of [false, true]) {
      for (const tok of [false, true]) {
        await page.goto('http://127.0.0.1:8807/play/blokus/?v=' + Math.random(),
                        { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('[data-mode="pvp"]', { state: 'visible' });
        await page.click('[data-mode="pvp"]');
        await page.click('[data-size="' + sk + '"]');
        if (small) await page.click('#small-toggle');
        if (tok) await page.click('#token-toggle');
        await page.click('#start-btn');
        await page.waitForTimeout(120);

        const log = { n, size: sk, small, token: tok, plies: [] };
        for (let k = 0; k < 300; k++) {
          const st = await page.evaluate(() => window.__blokus.state());
          if (st.over) break;
          const mv = await page.evaluate(() => window.__blokus.moves());
          log.plies.push({
            who: st.cur, board: st.B.slice(), score: st.score.slice(),
            first: st.first.slice(), token: st.token.slice(),
            rem: [st.rem[0].slice(), st.rem[1].slice()],
            nmoves: mv.length,
            moves: mv.map((m) => ({ pid: m.pid, sh: m.sh, dr: m.dr, dc: m.dc, tok: m.tok }))
          });
          if (!mv.length) { await page.evaluate(() => window.__blokus.pass()); continue; }
          // ときどきローカルルールの手も選ぶ
          const pool = mv.slice().sort((a, b) => b.sh.length - a.sh.length);
          const pick = pool[Math.floor(rnd() * Math.min(pool.length, 8))];
          await page.evaluate((m) => window.__blokus.play(m), pick);
          log.plies[log.plies.length - 1].played = { pid: pick.pid, sh: pick.sh, dr: pick.dr, dc: pick.dc, tok: pick.tok };
        }
        const fin = await page.evaluate(() => window.__blokus.state());
        log.final = { board: fin.B.slice(), score: fin.score.slice(), over: fin.over };
        log.start = await page.evaluate(() => window.__blokus.start());
        games.push(log);
      }
    }
   }
  }
  console.log(JSON.stringify({ games, errs }));
  await browser.close();
})();
