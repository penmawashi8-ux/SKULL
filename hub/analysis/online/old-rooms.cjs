// 1日以上前の部屋だけが消えるかを、手元の代わりのサーバーで見る。引数: pageone|buta ポート
const { chromium } = require('playwright'), R = require('./mini-rtdb.cjs'); const [, , G, port] = process.argv, pre = G === 'pageone' ? 'pageone/' : '';
const C = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz', H = 3600e3, now = Date.now();
const key = (t, n) => { let s = ''; for (let i = 0; i < 8; i++, t = Math.floor(t / 64)) s = C[t % 64] + s; return s + 'abcdefghij' + String(n).padStart(2, '0'); };
const room = (h, code, status) => ({ code, status, hostId: 'h', hostName: 'ためし', isPublic: true, createdAt: now - h * H, settings: { rounds: 1, playerCount: 4, maxPlayers: 4, cpuDifficulty: "normal" }, players: [{ id: 'h', name: 'ためし', isHost: true, isReady: true }] });
(async () => {
  const keep = [], gone = [];
  for (let i = 0; i < 34; i++) { const k = key(now - (30 + i) * H, i); gone.push(k); R.set(pre + 'rooms/' + k, room(30 + i, 'OLD' + (100 + i), i % 2 ? 'finished' : 'playing')); R.set(pre + 'roomCodes/OLD' + (100 + i), k); }
  [[23.9, 'finished'], [2, 'playing'], [0.1, 'waiting']].forEach(([h, st], i) => { const k = key(now - h * H, 50 + i); keep.push(k); R.set(pre + 'rooms/' + k, room(h, 'NEW' + i, st)); R.set(pre + 'roomCodes/NEW' + i, k); });
  R.set(pre + 'roomCodes/OLD133', keep[1]);   // 古い部屋のコードが、新しい部屋で使われている
  const b = await chromium.launch(), er = [];
  const visit = async () => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => er.push(e.message)); p.on('console', m => /cleanup/.test(m.text()) && er.push(m.text())); await p.routeWebSocket(/firebaseio/, ws => { const h = R.connect(t => { try { ws.send(t); } catch { /* 閉じた */ } }, 2); ws.onMessage(h.message); ws.onClose(() => h.close()); }); await p.goto('http://127.0.0.1:' + port + '/online/rooms'); await p.waitForTimeout(4000); const t = await p.evaluate(() => document.body.innerText); await p.close(); return t; };
  const at = k => k.split('/').filter(Boolean).reduce((v, x) => v && v[x], R.dump()) || {};
  const say = n => { const r = Object.keys(at(pre + 'rooms')), c = at(pre + 'roomCodes'); console.log(G, n, '古い部屋の残り', gone.filter(k => r.includes(k)).length, '新しい部屋', keep.filter(k => r.includes(k)).length + '/3', 'コード', Object.keys(c).length, '使い回しのコードは残る', c.OLD133 === keep[1]); };
  say('はじめ'); const t = await visit(); say('1人目'); await visit(); say('2人目'); console.log(' 待っている部屋が見える', /ためし/.test(t), 'エラー', er.length, er.slice(0, 2)); await b.close();
})();
