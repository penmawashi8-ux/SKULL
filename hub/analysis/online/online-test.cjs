// オンライン対戦を、ブラウザ2つで実際につないで遊ばせる。
// 使い方: 1) PeerServer を 127.0.0.1:9000 で立てる（npm の peer、path は /）
//         2) public/ を 127.0.0.1:8807 で配る
//         3) node online-test.cjs blokus [room|quick]
//            obake は3つめに cheat と書くと、色をごまかす相手を演じる
const { chromium } = require('playwright');
const LIVE = process.env.LIVE;                       // LIVE=1 で公開中のサイトと本物の中継サーバーを使う
const Q = LIVE ? '?v=' + Math.random() : '?peerhost=127.0.0.1&peerport=9000&peerpath=/&peersecure=0', BASE = process.env.BASE || (LIVE ? 'https://boardgamecat.com/play/' : 'http://127.0.0.1:8807/play/');
const [game = 'blokus', way = 'room'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errs = [], pages = [];
  for (let i = 0; i < 2; i++) {
    const p = await (await b.newContext()).newPage();
    p.on('pageerror', e => errs.push(`${i}: ${e.message}`));
    // 花札は演出が長いので、ゲーム側の待ち時間だけ8分の1に縮める（通信部品はそのまま）
    if (game === 'koikoi') await p.addInitScript(() => {
      Object.defineProperty(window, 'BodogeTimers', { configurable: true, set(v) { Object.defineProperty(window, 'BodogeTimers', { value: () => { const t = v(), s = t.set; t.set = (f, d, ...a) => s(f, (d || 0) / 8, ...a); return t; }, writable: true, configurable: true }); }, get() { return undefined; } });
    });
    // LAG=2500 とすると、電波の悪い相手を演じる。届いた知らせをためて、その間隔でまとめて渡す
    if (process.env.LAG) await p.addInitScript((lag) => {
      let B; Object.defineProperty(window, 'BGP2P', { configurable: true, get: () => B, set(v) {
        const wrap = (h) => { const q = []; setInterval(() => { while (q.length) h.onData(q.shift()); }, lag); return { ...h, onData: (d) => q.push(d) }; };
        B = { ...v, host: (g, h) => v.host(g, wrap(h)), join: (g, c, h) => v.join(g, c, wrap(h)) };
      } });
    }, +process.env.LAG);
    await p.goto(`${BASE}${game}/${Q}`);
    await p.click('#mode-row [data-mode="online"]');
    pages.push(p);
  }
  const [h, g] = pages;
  if (game === 'obake') await h.click('#peek-toggle');
  if (game === 'koikoi') await h.click('#t-peek');
  if (game === 'minishogi') await h.click('#t-shuf');
  if (way === 'quick') {
    await h.click('#quick-btn'); await h.waitForFunction(() => /待って/.test(document.getElementById('online-status').textContent), null, { timeout: 30000 });
    await g.click('#quick-btn');
  } else {
    await h.click('#host-btn');
    const code = await (await h.waitForSelector('.room-code', { timeout: 15000 })).textContent();
    await g.fill('#join-code', code); await g.click('#join-btn');
  }
  for (const p of pages) await p.waitForSelector('#game:not(.hidden)', { timeout: 20000 });
  console.log(`${game}/${way}: 両方とも対局画面に入った`);
  if (game === 'blokus') {
    let plies = 0;
    for (;;) {
      const s = await Promise.all(pages.map(p => p.evaluate(() => window.__blokus.state())));
      if (JSON.stringify(s[0].B) !== JSON.stringify(s[1].B)) throw new Error('盤がずれた');
      if (s[0].over && s[1].over) { console.log(`  終局 ${plies}手  点 ${s[0].score} / ${s[1].score}  盤は一致`); break; }
      const t = pages[s[0].cur === s[0].mySide ? 0 : 1], other = pages[t === h ? 1 : 0];
      await t.evaluate(() => { const m = __blokus.moves(); __blokus.play(m[Math.floor(Math.random() * m.length)]); });
      const want = JSON.stringify((await t.evaluate(() => __blokus.state())).B);
      await other.waitForFunction(w => JSON.stringify(__blokus.state().B) === w, want, { timeout: 5000 });
      plies++;
    }
  }
  if (game === 'obake') await require('./obake-play.cjs')(pages, process.argv[4] === 'cheat');
  if (game === 'koikoi') await require('./koikoi-play.cjs')(pages);
  if (game === 'shimabiraki') await require('./shimabiraki-play.cjs')(pages);
  if (game === 'backgammon') await require('./backgammon-play.cjs')(pages);
  if (game === 'kabe') await require('./kabe-play.cjs')(pages);
  if (game === 'kaisen') await require('./kaisen-play.cjs')(pages);
  if (game === 'machinami') await require('./machinami-play.cjs')(pages);
  if (game === 'minishogi') await require('./minishogi-play.cjs')(pages);
  // 決着のあと、部屋を作った人が「もう一度」を押すと、2人ともすぐ次の対局に入るか
  if (process.argv[4] !== 'cheat') {
    await h.waitForSelector('#retry-btn', { state: 'visible', timeout: 15000 });
    const guestBtn = await g.locator('#retry-btn').isVisible();
    await h.click('#retry-btn'); await h.waitForTimeout(3000);
    const v = await Promise.all(pages.map(p => p.evaluate(() => !document.getElementById('game').classList.contains('hidden') && document.getElementById('overlay').classList.contains('hidden'))));
    console.log('  再戦', v.join('/'), '入った人の「もう一度」', guestBtn ? 'あり（おかしい）' : 'なし');
    if (!v.every(Boolean) || guestBtn) process.exitCode = 1;
  }
  console.log('  JSエラー', errs.length, errs.slice(0, 3).join(' / '));
  await b.close(); if (errs.length) process.exit(1);
})().catch(e => { console.error('失敗:', e.message.split('\n')[0]); process.exit(1); });
