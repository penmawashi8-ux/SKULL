// 本物のゲーム画面で遊び、写し（sev.hpp）と平均順位が合うかを見る。public/ を 127.0.0.1:8807 で開いておく。  node crosscheck.cjs 局数 siteの実行ファイル
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const N = +process.argv[2] || 100, BIN = process.argv[3] || './site';
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  await Promise.all([[0, 1], [1, 1], [0, 2], [1, 2], [0, 3], [1, 3]].map(async ([who, lv], z) => {
    const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const q = [], c = new MessageChannel(); c.port1.onmessage = () => { const f = q.shift(); f && f(); }; const st = window.setTimeout; window.setTimeout = (f, t) => t === undefined || t > 5000 ? st(f, t) : (q.push(f), c.port2.postMessage(0), 0); });
    await p.goto('http://127.0.0.1:8807/play/sevens/'); await p.click(`[data-level="${lv}"]`);
    const r = await p.evaluate(async ({ N, who }) => {
      const $ = x => document.getElementById(x), R = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], U = ['♠', '♥', '♦', '♣'], res = [];
      for (let g = 0; g < N; g++) {
        (g ? $('retry-btn') : $('start-btn')).click();
        while ($('overlay').classList.contains('hidden')) {
          await new Promise(r => setTimeout(r, 1)); if ($('pass-btn').disabled || !/あなたの番/.test($('banner').textContent)) continue;
          const cell = [...document.querySelectorAll('#board .bcell')].map(e => e.classList.contains('placed')), hand = [...document.querySelectorAll('#hand .pcard')].map(e => ({ e, ok: e.classList.contains('playable'), s: U.indexOf(e.querySelector('.s').textContent), r: R.indexOf(e.querySelector('.r').textContent) }));
          if (cell.length !== 52) throw Error('盤'); const mine = new Set(hand.map(h => h.s * 13 + h.r)), can = hand.filter(h => h.ok); if (!can.length) { $('pass-btn').click(); continue; }
          let best = null, bv = -1e9; for (const h of can) { let v; if (!who) v = Math.abs(h.r - 6); else { let me = 0, ot = 0; const d = h.r < 6 ? -1 : 1; for (let k = h.r + d; k >= 0 && k < 13; k += d) { if (cell[h.s * 13 + k]) break; mine.has(h.s * 13 + k) ? me++ : ot++; } v = 10 * me - ot + Math.random() * .01; } if (v > bv + (who ? 0 : 1e-9)) bv = v, best = h; }
          const left = +$('pass-btn').textContent.match(/残り(\d)/)[1]; if (who && hand.length > 1 && left > 0 && bv < -1.5) $('pass-btn').click(); else best.e.click();
        }
        const m = $('result-detail').textContent.match(/(\d)位　あなた/); if (!m) throw Error('結果'); res.push(+m[1]);
      }
      return res;
    }, { N, who });
    const [m, sd, w] = execFileSync(BIN, [lv === 1 ? '64000' : '3200', who, lv].map(String)).toString().split(' ').map(Number), a = r.reduce((x, y) => x + y) / N;
    out[z] = `${who ? 'かんたんな決まり' : '端に近い札から'} 対 CPU${lv}  画面 ${N}局 平均順位 ${a.toFixed(3)} 1位 ${(r.filter(x => x === 1).length / N * 100).toFixed(1)}  写し ${m.toFixed(3)} 1位 ${(w * 100).toFixed(1)}  差は標準誤差の ${((a - m) / (sd * Math.sqrt(1 / N + 1 / (lv === 1 ? 64000 : 3200)))).toFixed(2)} 倍`;
  }));
  out.forEach(x => console.log(x)); console.log('JSエラー', errs.length, errs[0] || ''); await b.close();
})();
