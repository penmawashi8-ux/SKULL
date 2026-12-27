// 盤ゲームの土台（lib/table.js）を使うゲームを、画面のタップだけで最後まで遊ぶ試験。
//   node table-online.cjs <ゲーム,…> [online|cpu1〜cpu4|resume,…]      BASE= Q= で相手先を変える
//  online: 2台で部屋を作って最後まで → 盤と結果が同じか → もう一度 → 投了 → メニューへ
//  cpuN: 強さNのCPUと最後まで（適当な手と、取る手を半々）。1手の時間も測る / resume: 途中で読み込み直して続きから
const { chromium, devices } = require('playwright'), [, , gs, ms = 'online'] = process.argv;
const BASE = process.env.BASE || 'https://boardgamecat.com/play/', Q = process.env.Q || '', I = { ...devices['iPhone 13'] }; delete I.defaultBrowserType;
const st = (p) => p.evaluate(() => __table.state());
async function move(p, fast) {
  const q = await p.evaluate(() => { const s = __table.state(), L = __table.legal(); let m; if (__table.id === 'go9') { m = s.n > 90 || L.length < 12 ? 81 : L[Math.floor(Math.random() * (L.length - 1))]; } else { const t = L.filter((x) => { const a = __table.steps(x), b = a[a.length - 1]; return s.S[b] || a.length > 2 || (typeof a[0] === 'number' && Math.abs(a[0] - b) === 18 && __table.id === 'checkers'); }), W = t.length && Math.random() < 0.6 ? t : L; m = W[Math.floor(Math.random() * W.length)]; } const st = __table.steps(m), pr = L.filter((x) => JSON.stringify(__table.steps(x)) === JSON.stringify(st)); return { st, i: pr.length > 1 ? pr.indexOf(m) : -1 }; });
  const T = (s) => (fast ? p.locator(s).first().dispatchEvent('click') : p.locator(s).first().tap({ timeout: 5000 }));
  for (const c of q.st) await T(c === 'pass' ? '#pass-btn' : typeof c === 'number' ? `[data-c="${c}"]` : `[data-h="${c}"]:not([disabled])`);
  if (q.i >= 0) await T(`#promo-row [data-i="${q.i}"]`);
}
async function run(b, g, mode) {
  const er = [], mk = async () => { const p = await (await b.newContext({ ...I, locale: 'ja-JP' })).newPage(); p.on('pageerror', (e) => er.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && er.push(m.text())); await p.route(/googlesynd|googletag/, (r) => r.abort()); await p.goto(BASE + g + '/?x=1' + Q); await p.waitForFunction(() => window.__table); return p; };
  const log = []; let P = [];
  const finish = async (P, max) => { const t0 = Date.now(); let k = 0; for (;;) { const s = await st(P[0]); if (s.phase === 'over') return k; if (Date.now() - t0 > max) return -k; let did = 0; for (const p of P) if (await p.evaluate(() => __table.can())) { await move(p, k > 12); k++; did = 1; } if (!did) await P[0].waitForTimeout(30); } };
  const res = (p) => p.waitForSelector('#overlay:not(.hidden)', { timeout: 9000 }).then(() => p.locator('#overlay').innerText()).then((t) => t.split('\n').slice(0, 3).join(' '));
  try {
    if (mode === 'online') {
      const [A, B] = (P = [await mk(), await mk()]); for (const p of P) await p.locator('[data-mode=online]').tap(); await A.locator('#host-btn').tap(); const c = (await (await A.waitForSelector('.room-code', { timeout: 20000 })).textContent()).trim(); await B.fill('#join-code', c); await B.locator('#join-btn').tap(); for (const p of P) await p.waitForFunction(() => __table.state().phase === 'play', null, { timeout: 30000 });
      const same = async () => { await A.waitForTimeout(500); const [x, y] = [await st(A), await st(B)]; return JSON.stringify(x.S) === JSON.stringify(y.S) && x.mySide !== y.mySide && x.phase === y.phase ? '同じ' : '★食いちがい'; };
      const k = await finish(P, 60000); log.push(k + '手 ' + await same(), await res(A), await res(B));
      await A.locator('#retry-btn').tap(); await A.waitForTimeout(2500); if ((await st(B)).phase !== 'play') log.push('★もう一度が始まらない'); await finish2(P, 5); log.push('2局目 ' + await same());
      for (const p of P) if (await p.evaluate(() => __table.can())) { await p.locator('#resign-btn').tap(); await p.locator('#resign-btn').tap(); break; } log.push('投了 ' + await res(A) + ' / ' + await res(B)); log.push('入った側: ' + ((await B.locator('#retry-btn').isVisible()) ? '★もう一度が見える' : (await B.locator('#overlay').innerText()).split('\n').slice(2).join(' ').trim()));
    } else if (mode.startsWith('cpu')) {
      const [A] = (P = [await mk()]); await A.locator(`[data-level="${mode[3]}"]`).tap(); await A.locator('[data-side=r]').tap(); await A.locator('#start-btn').tap(); const k = await finish(P, 55000); log.push(k + '手', k > 0 ? await res(A) : '時間切れ（まだ続いている）');
    } else {
      const [A] = (P = [await mk()]); await A.locator('#start-btn').tap(); await finish2(P, g === 'nim' ? 1 : 4); const x = await st(A); await A.reload(); await A.waitForFunction(() => window.__table && __table.state().phase === 'play', null, { timeout: 8000 }); const y = await st(A); log.push(y.n >= x.n - 1 && y.n > (g === 'nim' ? 0 : 5) ? '続きから ' + y.n + '手目' : '★もどらない ' + x.n + '→' + y.n);
      const n = y.n; await A.locator('#undo-btn').tap(); await A.waitForTimeout(200); log.push('もどす ' + n + '→' + (await st(A)).n); await A.locator('#quit-btn').tap(); await A.reload(); await A.waitForTimeout(700); log.push((await st(A)).phase === 'menu' ? 'やめたあとはメニュー' : '★やめたのに続きが出る');
    }
  } catch (e) { log.push('★失敗 ' + e.message.split('\n')[0]); for (const p of P) log.push(await p.evaluate(() => (document.getElementById('online-status').innerText + '/' + __table.state().phase).replace(/\s+/g, ' ')).catch(() => '?')); }
  console.log((er.length || /★/.test(log.join()) ? '×' : '○') + ` ${g}/${mode}: ` + log.join(' | ') + (er.length ? ' ★エラー ' + [...new Set(er)].slice(0, 3).join(' ; ') : '')); for (const p of P) await p.context().close();
}
async function finish2(P, n) { for (let i = 0; i < n; i++) { for (let t = 0; t < 150; t++) { let did = 0; for (const p of P) if (await p.evaluate(() => __table.can())) { await move(p); did = 1; break; } if (did) break; await P[0].waitForTimeout(60); } } await P[0].waitForTimeout(300); }
(async () => { const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), L = gs.split(',').flatMap((g) => ms.split(',').map((m) => [g, m])); let i = 0; await Promise.all(Array.from({ length: +process.env.N || 3 }, async () => { while (i < L.length) { const [g, m] = L[i++]; await run(b, g, m); } })); await b.close(); })();
