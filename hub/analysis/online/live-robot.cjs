// 公開中のサイトを、スマホの指のタップだけで遊ばせる。オンラインは本物の仲介（PeerJS Cloud）を通す。
// 使い方: node live-robot.cjs <ゲーム,…> <cpu|pvp|online|quick> [秒] [人数]
//   FAST=1 でゲーム側の待ち時間を8分の1にする（長いゲームを最後まで見る用）
//   BASE=http://127.0.0.1:8891/play/ で手元。相手の番でもかまわず押し、ときどき連打する
const { chromium, devices } = require('playwright'), fs = require('fs'), path = require('path');
const [, , gs, mode = 'cpu', sec = '55', num = '2'] = process.argv, BASE = process.env.BASE || 'https://boardgamecat.com/play/', OUT = process.env.SHOT;
const MULTI = ['babanuki', 'daifugo', 'sevens', 'sugoroku'], online = mode === 'online' || mode === 'quick', END = Date.now() + sec * 1000;
const I = { ...devices['iPhone 13'] }; delete I.defaultBrowserType;
const w = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(b, g, er, tag) { const c = await b.newContext({ ...I, locale: 'ja-JP' }), p = await c.newPage(); if (process.env.FAST) { await c.route(/fonts\.g|google/, (r) => r.abort()); await p.addInitScript(() => { const s = window.setTimeout; window.setTimeout = (f, d, ...a) => s(f, (d || 0) / 8, ...a); }); } p.on('pageerror', (e) => er.push(tag + e.message.slice(0, 160))); p.on('console', (m) => m.type() === 'error' && !/favicon|ERR_|google|doubleclick/.test(m.text() + m.location().url) && er.push(tag + 'C:' + m.text().slice(0, 140))); await p.addInitScript({ path: path.join(__dirname, 'finger.js') }); await p.goto(BASE + g + '/?v=' + Math.random()); return p; }
const tap = (p, s) => p.locator(s).first().tap({ timeout: 5000 });
async function menu(p, md) { // 設定はくじ
  await p.locator(`#mode-row [data-mode="${md}"]`).tap({ timeout: 3000 }).catch(() => {});
  const c = await p.evaluate(() => { const R = (a) => a[Math.floor(Math.random() * a.length)]; for (const r of document.querySelectorAll('#menu .opt-row:not(#mode-row)')) { const o = [...r.querySelectorAll('button')].filter((x) => x.offsetWidth && !x.dataset.mode); if (o.length) R(o).click(); } for (const t of document.querySelectorAll('#menu .toggle')) if (t.offsetWidth && Math.random() < .35) t.click(); return [...document.querySelectorAll('#menu .opt-btn.sel')].filter((e) => e.offsetWidth).map((e) => e.textContent.trim().slice(0, 7)).join('/') + '+' + [...document.querySelectorAll('#menu .toggle.on')].filter((e) => e.offsetWidth).length; }); return c; }
async function connect(P, g) {
  if (mode === 'quick') { await tap(P[0], '#quick-btn'); await P[0].waitForFunction(() => /待って/.test(document.getElementById('online-status').innerText), null, { timeout: 25000 }); for (const p of P.slice(1)) { await tap(p, '#quick-btn'); await w(300); } }
  else { await tap(P[0], '#host-btn'); const code = (await (await P[0].waitForSelector('.room-code', { timeout: 25000 })).textContent()).trim(); for (const p of P.slice(1)) { await p.fill('#join-code', code); await tap(p, '#join-btn'); } }
  if (MULTI.includes(g)) { await P[0].waitForFunction((n) => { const b = document.getElementById('start-online-btn'); return b && b.offsetWidth && !b.disabled; }, 0, { timeout: 25000 }); await w(P.length > 2 ? 2500 : 600); await tap(P[0], '#start-online-btn'); }
  for (const p of P) await p.waitForSelector('#game:not(.hidden)', { timeout: 25000 }); }
async function run(b, g) {
  const er = [], P = [], o = { g, start: 0, done: 0, stop: [], ends: [] }; const n = online ? (MULTI.includes(g) ? +num : 2) : 1;
  try { for (let i = 0; i < n; i++) P.push(await open(b, g, er, n > 1 ? i + ':' : ''));
    const cfg = []; for (const p of P) cfg.push(await menu(p, online ? 'online' : mode)); o.cfg = [cfg[0]];
    const T = Date.now(); if (online) await connect(P, g); else await tap(P[0], '#start-btn'); o.start++; o.conn = ((Date.now() - T) / 1000).toFixed(1);
    let sg = '', t0 = Date.now(), g0 = Date.now(), taps = 0;
    while (Date.now() < END) {
      await Promise.all(P.map(async (p) => { const q = await p.evaluate(() => __pick()).catch(() => null); if (!q) return w(40); await p.touchscreen.tap(q.x, q.y); taps++; if (Math.random() < .15 && (process.env.NASTY || !(await p.evaluate(() => __end())))) await p.touchscreen.tap(q.x, q.y); }));
      if (g === 'blokus' && Date.now() - t0 > 1500) for (const p of P) await p.evaluate(() => { const s = __blokus.state(); if (!s.over && (s.mySide == null || s.mySide < 0 || s.cur === s.mySide)) { const m = __blokus.moves(); if (m.length) __blokus.play(m[Math.floor(Math.random() * m.length)]); } }).catch(() => {});
      const S = await Promise.all(P.map((p) => p.evaluate(() => [__sig(), __end()]))); const s = S.map((x) => x[0]).join('#'); if (s !== sg) { sg = s; t0 = Date.now(); }
      if (S.every((x) => x[1])) { o.done++; o.ends.push(S.map((x) => x[1])); if (OUT) await P[0].screenshot({ path: `${OUT}/${g}-${mode}-end.png` }); if (Date.now() > END - 8000) break;
        if (online) { await tap(P[0], '#retry-btn').catch(() => {}); await w(400); await tap(P[1], '#retry-btn').catch(() => {}); const ok = await P[0].waitForFunction(() => !__end(), null, { timeout: 6000 }).then(() => 1).catch(() => 0); o.again = (o.again || '') + (ok ? '○' : '×'); if (!ok) break; }
        else { await tap(P[0], '#menu-btn').catch(() => {}); await w(300); o.cfg.push(await menu(P[0], mode)); await tap(P[0], '#start-btn'); o.start++; } t0 = g0 = Date.now(); }
      else if (Date.now() - t0 > 14000) { o.stop.push((S.map((x) => x[1] ? '【終】' + x[1].slice(0, 80) : x[0].split('|')[1].slice(0, 120))).join(' ⇔ ')); if (OUT) for (let i = 0; i < P.length; i++) await P[i].screenshot({ path: `${OUT}/${g}-${mode}-stop${i}.png` }); break; }
    }
    o.taps = taps;
  } catch (e) { o.fail = e.message.split('\n')[0].slice(0, 200); if (OUT) for (let i = 0; i < P.length; i++) { await P[i].screenshot({ path: `${OUT}/${g}-${mode}-fail${i}.png` }).catch(() => {}); } }
  console.log(`■ ${g} ${mode} 開始${o.start} 最後まで${o.done}${o.again ? ' もう一度' + o.again : ''} 入室${o.conn || '-'}秒 タップ${o.taps || 0} エラー${er.length}${er.length ? ' ' + [...new Set(er)].slice(0, 3).join(' | ') : ''}${o.fail ? ' 失敗:' + o.fail : ''}${o.stop.length ? '\n   止まった[' + o.cfg.at(-1) + ']: ' + o.stop[0] : ''}\n   ${o.cfg ? o.cfg.slice(0, 4).join(' , ') : ''}${o.ends.length ? '\n   終わり: ' + o.ends.slice(0, 2).map((x) => x.map((y) => y.slice(0, 90)).join(' ⇔ ')).join('\n           ') : ''}`);
  for (const p of P) await p.context().close();
}
(async () => { const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }); await Promise.all(gs.split(',').map((g) => run(b, g))); await b.close(); })();
