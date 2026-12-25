// 「待っている人がいるゲーム」の試験。中継サーバーと配信を手元に立てて使う。
//   BASE=http://127.0.0.1:8892 Q='peerhost=127.0.0.1&peerport=9000&peerpath=/' node waiting.cjs [ゲーム…]
// 待つ → トップで見つかる → 押して入る → 対局が始まり、トップからは消える、までを1本ずつ見る。
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), B = process.env.BASE, Q = process.env.Q, P = path.join(__dirname, '../../public/play');
const all = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(P).filter((d) => { const f = path.join(P, d, 'index.html'); return fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('quick-btn'); });
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }); let ng = 0;
  const pg = async (u) => { const c = await b.newContext({ viewport: { width: 390, height: 780 } }), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); await p.goto(B + u, { waitUntil: 'load' }); return p; };
  const home = await pg('/?' + Q), look = async () => { await home.locator('button', { hasText: 'さがす' }).first().click(); await home.locator('button:not([disabled])', { hasText: 'もう一度さがす' }).waitFor({ timeout: 15000 }); return home.$$eval('a[href$="#quick"]', (a) => a.map((x) => x.getAttribute('href').split('/')[2])); };
  const none = await look(); console.log(none.length ? '× だれもいないのに出た ' + none : '○ だれもいないときは空'); if (process.env.SHOT) await home.screenshot({ path: process.env.SHOT + '0.png' });
  const N = 4; for (let k = 0; k < all.length; k += N) {
    const G = all.slice(k, k + N), H = await Promise.all(G.map((g) => pg(`/play/${g}/?${Q}#quick`))); await home.waitForTimeout(8500); const f = await look(); if (process.env.SHOT && !k) await home.screenshot({ path: process.env.SHOT + '1.png' });
    const J = await Promise.all(G.map((g) => pg(`/play/${g}/?${Q}#quick`))); await home.waitForTimeout(5000); const f2 = await look();
    for (let i = 0; i < G.length; i++) { const t = (await J[i].evaluate(() => [...document.querySelectorAll('#online-status, #room-status, .online-status, #lobby, #status')].filter((e) => e.offsetParent).map((e) => e.innerText).join(' ') + ' / ' + document.body.innerText.slice(0, 120))).replace(/\s+/g, ' '), bad = [...H[i].errs, ...J[i].errs], multi = ['babanuki', 'daifugo', 'sevens', 'sugoroku', 'hearts', 'spades'].includes(G[i]), ok = f.includes(G[i]) && (multi || !f2.includes(G[i])) && !/探しています|待っています…/.test(multi ? '' : t) && !bad.length; if (!ok) ng++; console.log(ok ? '○' : '×', G[i], '見つかる', f.includes(G[i]), '入った後', f2.includes(G[i]) ? 'まだ出る' + (multi ? '（人数待ち）' : '') : '消える', bad.join('|'), ok && !multi ? '' : t.slice(0, 160)); }
    await Promise.all([...H, ...J].map((p) => p.context().close()));
  }
  console.log(ng ? '× ' + ng : 'すべて○'); await b.close();
})();
