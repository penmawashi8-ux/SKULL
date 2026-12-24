// 本物のゲーム画面で遊び、写し（dai.hpp）と平均順位が合うかを見る。public/ を 127.0.0.1:8807 で開いておく。  node crosscheck.cjs 局数 siteの実行ファイル ['12 12' のように 人CPU を指定]
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const N = +process.argv[2] || 100, BIN = process.argv[3] || './site';
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  await Promise.all((process.argv[4] ? process.argv[4].split(' ').map(x => [+x[0], +x[1]]) : [[0, 1], [1, 1], [0, 2], [1, 2], [0, 3], [1, 3]]).map(async ([who, lv], z) => {
    const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const q = [], c = new MessageChannel(); c.port1.onmessage = () => { const f = q.shift(); f && f(); }; const st = window.setTimeout; window.setTimeout = (f, t) => t === undefined || t > 5000 ? st(f, t) : (q.push(f), c.port2.postMessage(0), 0); });
    await p.goto('http://127.0.0.1:8807/play/daifugo/'); await p.evaluate(lv => document.querySelector(`#level-row [data-level="${lv}"]`).click(), lv);
    const r = await p.evaluate(async ({ N, who }) => {
      const $ = x => document.getElementById(x), R = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2', 'JOKER'], res = [];
      for (let g = 0; g < N; g++) {
        (g ? $('retry-btn') : $('start-btn')).click();
        while ($('overlay').classList.contains('hidden')) {
          await new Promise(r => setTimeout(r, 1));
          const st = [...document.querySelectorAll('.p-chip.stealable')];
          if (st.length) { st.map(e => [parseInt(e.querySelector('.p-cards').textContent), e]).sort((x, y) => x[0] - y[0])[0][1].click(); continue; }
          const els = () => [...document.querySelectorAll('#hand .pcard')], hand = els().map(e => R.indexOf(e.querySelector('.r').textContent));
          if (!els().some(e => e.classList.contains('can')) && $('pass-btn').disabled) continue;
          const fld = [...document.querySelectorAll('#field .pcard')].map(e => R.indexOf(e.querySelector('.r').textContent)), rev = !!document.querySelector('#field .sbadge.rev'), e = r => r === 13 ? 13 : rev ? 12 - r : r, n = hand.length, cnt = r => hand.filter(x => x === r).length, fc = fld.length;
          const lim = r => !who ? 99 : r === 13 || e(r) >= 11 ? (r === 5 ? 99 : 10) : 99, keep = who ? 11 : 0; let best = null;
          const rs = [...new Set(hand)].sort((x, y) => e(x) - e(y));
          if (!fc) { const all = rs.find(r => cnt(r) === n && r !== 13); best = all !== undefined ? [all, n] : rs[0] === 13 ? [13, 1] : [rs[0], cnt(rs[0])]; }
          else if (fld.every(x => x === 13)) { const el = els()[0]; if (hand[0] === 0 && el.classList.contains('can')) best = [0, 1]; }
          else { const fr = fld.find(x => x !== 13); for (const r of rs) if (r !== 13 && cnt(r) >= fc && e(r) > e(fr)) { if (cnt(r) > fc && e(r) < keep && r !== 5) continue; if (n > fc && n > lim(r)) continue; best = [r, fc]; break; } if (!best && fc === 1 && hand.includes(13) && n <= lim(13)) best = [13, 1]; }
          if (!best) { if ($('pass-btn').disabled) continue; $('pass-btn').click(); continue; }
          const idx = hand.map((r, i) => r === best[0] ? i : -1).filter(i => i >= 0).slice(0, best[1]);
          for (const i of els().map((x, i) => x.classList.contains('sel') ? i : -1).filter(i => i >= 0)) els()[i].click();
          for (const i of idx) els()[i].click(); if ($('play-btn').disabled) { if (!$('pass-btn').disabled) throw Error('出せない ' + JSON.stringify([hand, fld, best])); continue; } $('play-btn').click();
        }
        const l = $('result-detail').textContent.split('\n').findIndex(x => x.includes('あなた')); if (l < 0) throw Error('結果'); res.push(l + 1);
      }
      return res;
    }, { N, who });
    const [m, se, w] = execFileSync(BIN, ['640000', who, lv].map(String)).toString().split(' ').map(Number), a = r.reduce((x, y) => x + y) / N, sd = Math.sqrt(r.reduce((x, y) => x + (y - a) ** 2, 0) / N);
    out[z] = `${who ? '組を崩さず残す' : 'いつも弱い札'} 対 CPU${lv}  画面 ${N}局 平均順位 ${a.toFixed(3)} 1位 ${(r.filter(x => x === 1).length / N * 100).toFixed(1)}  写し ${m.toFixed(3)} 1位 ${(w * 100).toFixed(1)}  差は標準誤差の ${((a - m) / Math.hypot(sd / Math.sqrt(N), se)).toFixed(2)} 倍`;
  }));
  out.forEach(x => console.log(x)); console.log('JSエラー', errs.length, errs[0] || ''); await b.close();
})();
