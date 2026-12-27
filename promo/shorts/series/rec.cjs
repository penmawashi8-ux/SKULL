// ゲームの画面を、読み上げの長さに合わせて録る。
//   node rec.cjs <ゲーム> <作業フォルダ>   （作業フォルダの dur.json に各場面の秒数がある）
// 出すもの: f/ に画面、rec.json に場面の始まりと終わり・音を鳴らす時刻
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [, , name, work] = process.argv; const PORT = process.env.PORT || 8891, W = 450, H = 570;
const def = require('./plays.cjs')[name], dur = JSON.parse(fs.readFileSync(path.join(work, 'dur.json')));
(async () => {
  const dir = path.join(work, 'f'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch(); const w = def.w || W, h = Math.round(H * w / W);
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 900 / w, hasTouch: !!def.touch });
  const p = await c.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message)); await p.route((u) => u.protocol === 'https:' && !(def.host && u.hostname === def.host), (r) => r.abort());
  await p.addInitScript(() => addEventListener('pointerdown', (e) => {          // 押した場所を見せる輪
    const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${e.clientX - 26}px;top:${e.clientY - 26}px;width:52px;height:52px;border-radius:50%;background:rgba(255,120,60,.45);border:3px solid #fff;box-shadow:0 0 0 2px rgba(90,40,10,.6);z-index:2147483647;pointer-events:none;transition:.45s ease-out`;
    document.documentElement.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = 'scale(1.5)'; d.style.opacity = 0; })); setTimeout(() => d.remove(), 600);
  }, true));
  const base = def.url || `http://127.0.0.1:${PORT}/play/${def.dir || name}/index.html`, now = () => Date.now() / 1000;
  const se = [], X = { p, name, base, sleep: (ms) => p.waitForTimeout(ms), se: (n, d = 0) => se.push([now() + d, n]),
    left: () => X.end - now(),
    ev: (f, a) => p.evaluate(f, a),
    tap: async (s, i = 0) => { const l = typeof s === 'string' ? p.locator(s).nth(i) : s; const r = await l.boundingBox(); if (!r) throw new Error('押す物がない ' + s); const y = r.y + r.height / 2; if (y > h - 2 || y < 2) await l.evaluate((e) => e.dispatchEvent(new MouseEvent('click', { bubbles: true }))); else { /* 重なった札は、見えている上のはしを押す */ const seen = await l.evaluate((e, [x, y]) => { const t = document.elementFromPoint(x, y); return !t || e.contains(t) || t.contains(e); }, [r.x + r.width / 2, y]); await p.mouse.click(r.x + r.width / 2, seen ? y : r.y + Math.min(7, r.height / 2)); } se.push([now(), 'tap']); },
    at: async (x, y) => { await p.mouse.click(x, y); se.push([now(), 'tap']); },
    load: def.load ? async (data) => { await def.load(X, data); await X.clean(); await X.sleep(350); } : async (data) => { await p.goto(`http://127.0.0.1:${PORT}/play/lib/fit.js`); /* ゲームを開いたまま書くと、離れるときの自動保存に消される */ await p.evaluate(([n, d]) => { localStorage.clear(); if (d) localStorage.setItem('bodoge_' + n + '_v1', JSON.stringify({ savedAt: Date.now(), data: d })); }, [name, data]); await p.goto(base); await X.clean(); await X.sleep(350); },
    clean: async () => { await p.addStyleTag({ content: `html{scrollbar-width:none}.tool-row,#quit-btn,#sfx-btn,#rules-btn,.rules-btn,#bgr-hud-btn{visibility:hidden!important}body{user-select:none}${def.css || ''}` }); if (def.top !== undefined) await p.evaluate((t) => scrollTo(0, t), def.top); },
    until: (f, a, t = 15000) => p.waitForFunction(f, a, { timeout: t, polling: 30 }) };
  const cdp = await c.newCDPSession(p); let n = 0; const fr = []; let on = false;
  cdp.on('Page.screencastFrame', (e) => { cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); if (!on) return; const f = String(n++).padStart(5, '0') + '.jpg'; fr.push([e.metadata.timestamp, f]); fs.writeFileSync(path.join(dir, f), Buffer.from(e.data, 'base64')); });
  const segs = []; await X.load(null); const st = def.prep ? await def.prep(X) : {}; const start = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 1000, maxHeight: 1400 });
  await start();
  for (let i = 0; i < def.segs.length; i++) {
    const s = def.segs[i]; if (s.set) { await s.set(X, st); await X.sleep(250); }
    // 動きのない画面でも最初の1枚を必ず入れる
    const f = String(n++).padStart(5, '0') + '.jpg'; await p.screenshot({ path: path.join(dir, f), type: 'jpeg', quality: 93 }); on = true; const t0 = now(); X.end = t0 + dur[i]; fr.push([t0 - .001, f]);
    try { await s.run(X, st); } catch (e) { await p.screenshot({ path: path.join(work, 'last.png') }); throw new Error('場面' + (i + 1) + ' ' + e.message); } const used = now() - t0, need = dur[i]; if (used < need) await X.sleep((need - used) * 1000); on = false; const t1 = now(); segs.push([t0, t1]);
    if (used > need + .15) console.log(`${name} 場面${i + 1}: 動き${used.toFixed(1)}秒 > 声${need.toFixed(1)}秒`);
  }
  await b.close(); fs.writeFileSync(path.join(work, 'rec.json'), JSON.stringify({ segs, se, fr, st: st && st.vars || {} })); console.log(name, '画面', fr.length, '合計', segs.reduce((a, s) => a + s[1] - s[0], 0).toFixed(1) + '秒', err.length ? 'エラー ' + err[0] : '');
})().catch((e) => { console.error(name, '失敗', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
