// 別タブで開いたゲームを最後まで遊び、広場の記録に1回だけ入るかを見る。引数: ゲーム 秒 [LIVE=1 で本番]
const { chromium } = require('playwright'); const [, , id, sec = 55] = process.argv; const LIVE = process.env.LIVE;
const P = { buta: 3101, pageone: 3102, bouryaku: 3103, poko: 3104, gamekeiba: 3105, bomb: 3106 }, HOST = { bomb: 'bomb', 'pig-tail': 'buta', 'page-one': 'pageone', coup: 'bouryaku', 'poko-light': 'poko', keiba: 'gamekeiba' }[id];
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  if (!LIVE) await c.route(/^https:\/\/((buta|pageone|bouryaku|poko|gamekeiba|bomb)\.)?boardgamecat\.com\//, async r => { const u = new URL(r.request().url()); try { const q = r.request(); const x = await fetch('http://127.0.0.1:' + (P[u.host.split('.')[0]] || 8811) + u.pathname + u.search, { method: q.method(), headers: { ...(await q.allHeaders()), host: undefined, 'accept-encoding': 'identity' }, body: q.postDataBuffer() || undefined, redirect: 'manual' }); const h = Object.fromEntries(x.headers); delete h['content-encoding']; delete h['content-length']; delete h['content-security-policy']; await r.fulfill({ status: x.status, headers: h, body: Buffer.from(await x.arrayBuffer()) }); } catch (e) { await r.abort(); } });
  const X = +(process.env.X || (id === 'keiba' ? 1 : 10));
  await c.addInitScript(X => { if (X === 1 || location.hostname === 'boardgamecat.com') return; const a = window.setTimeout, b = window.setInterval; window.setTimeout = (f, t, ...r) => a(f, (t || 0) / X, ...r); window.setInterval = (f, t, ...r) => b(f, (t || 0) / X, ...r); }, X);
  await c.routeWebSocket(/k\.test/, ws => { const s = new WebSocket('ws://127.0.0.1:8000/ws' + new URL(ws.url()).search); const q = []; s.onopen = () => q.splice(0).forEach(m => s.send(m)); ws.onMessage(m => s.readyState === 1 ? s.send(m) : q.push(m)); s.onmessage = m => ws.send(m.data); s.onclose = () => ws.close().catch(() => { }); ws.onClose(() => s.close()); });
  await c.addInitScript(() => { window.__t = []; addEventListener('message', e => { if (e.data && e.data.type === 'bodoge:added') __t.push(JSON.stringify(e.data)); }); });
  const p = await c.newPage(), er = []; p.on('pageerror', e => er.push(e.message.slice(0, 120)));
  const U = LIVE ? 'https://boardgamecat.com' : 'http://127.0.0.1:8811';
  await p.goto('https://' + HOST + '.boardgamecat.com/' + (LIVE ? '?v=' + Math.random() : ''), { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3500);
  const f = () => p.mainFrame(); const q2 = await c.newPage(); await q2.goto('https://boardgamecat.com/play/record/'); const rec = async () => { await q2.goto('https://boardgamecat.com/play/record/?' + Math.random()); await q2.waitForTimeout(700); return q2.evaluate(() => ({ games: JSON.parse(localStorage.getItem('bgc:record') || '{}').games, 画面: [...document.querySelectorAll('#sum b')].map(x => x.textContent).join('/'), 残りCookie: /bgc_wait=[^;]/.test(document.cookie) })); };
  if (!f()) { console.log(id, '枠なし', await p.locator('iframe').evaluateAll(l => l.map(e => e.src)), p.frames().map(x => x.url())); return b.close(); }
  const txt = () => f().evaluate(() => document.body.innerText.replace(/\s+/g, ' ')).catch(() => '');
  const bad = '退出|ホーム|トップ|メニュー|ロビー|もどる|戻る|遊び方|あそびかた|ルール|音|オンライン|もう一度|やめる|閉じる|とじる|コピー|名前|ローカル|ルーム|？|^\\?$|部屋|チュートリアル|人間';
  const T = Date.now(); let n = 0;
  while (Date.now() - T < sec * 1000) {
    if (/bgc_wait=[^;]/.test(await p.evaluate(() => document.cookie).catch(() => ''))) break;
    const g = f(); if (!g) { await p.waitForTimeout(200); continue; }
    if (id === 'poko-light' && await g.locator('button[aria-label^="ライト"]').count() && !/クリア！/.test(await txt())) {
      const C = g.locator('button[aria-label^="ライト"]'), k = await C.count(), st = () => C.evaluateAll(e => e.map(x => +/ON/.test(x.getAttribute('aria-label')))), press = i => C.nth(i).evaluate(e => e.click());
      const M = []; let s = await st(); for (let i = 0; i < k; i++) { await press(i); await p.waitForTimeout(30); const t = await st(); M.push(t.map((v, j) => v ^ s[j])); s = t; }
      const A = s.map((v, r) => [...M.map(m => m[r]), 1 ^ v]); let r = 0; const pv = []; for (let c = 0; c < k && r < k; c++) { const q = A.findIndex((x, i) => i >= r && x[c]); if (q < 0) continue; [A[r], A[q]] = [A[q], A[r]]; for (let i = 0; i < k; i++) if (i !== r && A[i][c]) A[i] = A[i].map((v, j) => v ^ A[r][j]); pv.push(c); r++; }
      for (let i = 0; i < pv.length; i++) if (A[i][k]) { await press(pv[i]); await p.waitForTimeout(30); } await p.waitForTimeout(800); continue;
    }
    const hit = await g.evaluate(([bad, id]) => {
      for (const i of document.querySelectorAll('input[type=text],input:not([type])')) if (!i.value) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'ためし'); i.dispatchEvent(new Event('input', { bubbles: true })); }
      const all = [...document.querySelectorAll('button:not([disabled]),[role=button],[class*=cursor-pointer]')].filter(e => e.offsetWidth > 4);
      let l = all.filter(e => !new RegExp(bad).test((e.innerText || '') + (e.getAttribute('aria-label') || '')));
      const go = l.filter(e => /スタート|ゲーム開始|開始する|はじめる|始める|次のラウンド|ラウンドへ|続ける|次へ|CPU対戦|CPUと|参加する|購入|決定|確定|実行する/.test(e.innerText)); if (go.length && Math.random() < .6) l = go;
      const e = l[Math.floor(Math.random() * l.length)]; if (!e) return 0; e.click(); return 1;
    }, [bad, id]).catch(() => 0); n += hit; await p.waitForTimeout(id === 'keiba' ? 250 : 60);
  }
  const got = (await p.evaluate(() => document.cookie)).match(/bgc_wait=[^;]*/);  const line = await p.locator('[data-recorded]').textContent({ timeout: 300 }).then(x => x, () => 'なし'); await p.screenshot({ path: process.env.S + '/tab-' + id + '.png' }); await p.waitForTimeout(1500); const t1 = (await txt()).slice(0, 130), r1 = await rec(); 
  // 盤の読み直し（枠だけ）をしても増えないか
  await f().evaluate(() => location.reload()).catch(() => { }); await p.waitForTimeout(3000); const r2 = await rec();
  console.log(id, Math.round((Date.now() - T) / 1000) + '秒', '押した', n, '知らせ', got, '\n 結果:', t1, '\n 記録:', JSON.stringify(r1), '→読み直し後', JSON.stringify(r2), '\n 表示:', line, '\n エラー', er.length, er.slice(0, 2)); await b.close();
})().catch(e => console.log(id, '×', e.message.slice(0, 200)));
