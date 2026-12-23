// 本物のゲーム画面（public/play/shinkei/）で CPU と打ち、sim.cjs の写しと勝率が合うかを見る。
// public/ を 127.0.0.1:8807 で開いておく。node crosscheck.cjs 局数
const { chromium } = require('playwright'); const { P, game } = require('./sim.cjs'); const N = +process.argv[2] || 400;
(async () => {
  const b = await chromium.launch(); const errs = [];
  await Promise.all([[.35, 'new'], [.65, 'old'], [.9, 'parity']].map(async ([lv, mode]) => {
    const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const q = [], c = new MessageChannel(); c.port1.onmessage = () => { const f = q.shift(); f && f(); }; window.__st = window.setTimeout; window.setTimeout = (f, t) => t === undefined || t > 5000 ? window.__st(f, t) : (q.push(f), c.port2.postMessage(0), 0); });
    await p.goto('http://127.0.0.1:8807/play/shinkei/'); await p.click(`[data-level="${lv}"]`);
    const r = await p.evaluate(async ({ N, mode, src }) => {
      const P = eval('(' + src + ')'); const $ = x => document.getElementById(x); let w = 0, l = 0;
      for (let g = 0; g < N; g++) {
        if (g) $('retry-btn').click(); else $('start-btn').click();
        const me = new P(1, mode); me.reset(); const el = [...document.querySelectorAll('#grid .card')], rk = el.map(e => { const t = e.querySelector('.rank').textContent; return t === 'A' ? 1 : +t; });
        let up = new Set();
        const ob = new MutationObserver(m => m.forEach(x => { const i = el.indexOf(x.target); if (i >= 0 && x.target.classList.contains('up') && !up.has(i)) { up.add(i); me.see(i, rk[i]); } else if (i >= 0 && !x.target.classList.contains('up')) up.delete(i); }));
        el.forEach(e => ob.observe(e, { attributes: true, attributeFilter: ['class'] }));
        while ($('overlay').classList.contains('hidden')) {
          await new Promise(r => setTimeout(r, 1));
          if (!/^あなたの番/.test($('banner').textContent)) continue;
          const live = el.map((e, i) => i).filter(i => !el[i].classList.contains('gone')), opp = +$('score-1').textContent;
          if (live.some(i => el[i].classList.contains('up'))) continue;
          let [i, j] = me.first(live, opp); el[i].click(); await 0; if (j === undefined) j = me.second(i, rk[i], live, opp); el[j].click(); $('banner').textContent = '';
        }
        ob.disconnect(); const a = +$('score-0').textContent, c = +$('score-1').textContent; w += a > c; l += a < c;
      }
      return [w, l];
    }, { N, mode, src: 'class P' + P.toString().slice(7) .replace(/pick\(/g, '(a=>a[Math.floor(Math.random()*a.length)])(').replace(/rnd\(\)/g, 'Math.random()') });
    // 画面では、いつも人が先手
    let w = 0, l = 0; const M = 100000; for (let g = 0; g < M; g++) { const [d] = game(new P(1, mode), new P(lv, 'new'), true, 0); w += d > 0; l += d < 0; }
    const se = Math.sqrt(w / M * (1 - w / M) / N); console.log(`CPU${lv} 2枚目${mode}  画面 ${N}局 勝${(r[0] / N * 100).toFixed(1)} 負${(r[1] / N * 100).toFixed(1)}  写し 勝${(w / M * 100).toFixed(1)} 負${(l / M * 100).toFixed(1)}  差は標準誤差の ${((r[0] / N - w / M) / se).toFixed(2)} 倍`);
  }));
  console.log('JSエラー', errs.length, errs[0] || ''); await b.close();
})();
