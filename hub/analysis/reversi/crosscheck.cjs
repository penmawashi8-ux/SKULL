// 本物のゲーム画面で CPU と打ち、match.cpp の写しと勝率が合うかを見る。
// public/ を 127.0.0.1:8807 で開いておく。node crosscheck.cjs 局数 matchの実行ファイル
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const N = +process.argv[2] || 200, BIN = process.argv[3] || './match';
(async () => {
  const b = await chromium.launch(); const errs = [];
  await Promise.all([[1, 0, 0], [2, 0, 0], [3, 0, 4], [3, 10, 4], [2, 10, 0], [3, 10, 0]].map(async ([lv, who, star]) => {
    const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const q = [], c = new MessageChannel(); c.port1.onmessage = () => { const f = q.shift(); f && f(); }; const st = window.setTimeout; window.setTimeout = (f, t) => t === undefined || t > 5000 ? st(f, t) : (q.push(f), c.port2.postMessage(0), 0); });
    await p.goto('http://127.0.0.1:8807/play/reversi/'); await p.click(`#level-row [data-level="${lv}"]`);
    if (!star) await p.evaluate(() => document.getElementById('bonus-toggle').click());
    const r = await p.evaluate(async ({ N, who, star }) => {
      const $ = x => document.getElementById(x); let w = 0, l = 0, stars = 0;
      const D = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      const fl = (b, i, me) => { if (b[i]) return []; const o = []; for (const [y, x] of D) { let r = (i >> 3) + y, c = (i & 7) + x, t = []; while (r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === 3 - me) { t.push(r * 8 + c); r += y; c += x; } if (t.length && r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === me) o.push(...t); } return o; };
      const near = { 0: [1, 8, 9], 7: [6, 14, 15], 56: [48, 49, 57], 63: [54, 55, 62] };
      for (let g = 0; g < N; g++) {
        (g ? $('retry-btn') : $('start-btn')).click(); const el = [...document.querySelectorAll('#board .cell')]; if (el.filter(e => e.querySelector('.star')).length !== star) throw Error('星の数');
        while ($('overlay').classList.contains('hidden')) {
          await new Promise(r => setTimeout(r, 1));
          const mv = el.map((e, i) => i).filter(i => el[i].querySelector('.hint')); if (!mv.length) continue;
          const bd = el.map(e => { const d = e.querySelector('.disc'); return !d ? 0 : d.classList.contains('black') ? 1 : 2; });
          const my = bd.map((v, i) => i).filter(i => fl(bd, i, 1).length); if (my.join() !== mv.join()) throw Error('置ける所がちがう');
          let best = mv[0], bs = -1e9;
          for (const i of mv) {
            let s = Math.random() * .5;
            if (who) { const n = bd.slice(); fl(bd, i, 1).forEach(j => n[j] = 1); n[i] = 1; s -= n.filter((v, j) => fl(n, j, 2).length).length; for (const k in near) { if (+k === i) s += 1000; else if (!bd[k] && near[k].includes(i)) s -= 1000; } }
            if (s > bs) bs = s, best = i;
          }
          el[best].click();
        }
        const a = +$('score-0').textContent, c = +$('score-1').textContent; w += a > c; l += a < c;
      }
      return [w, l];
    }, { N, who, star });
    const [mw, ml] = execFileSync(BIN, ['40000', star, 5, who, lv - 1].map(String)).toString().split(' ').map(Number);
    const se = Math.sqrt(mw * (1 - mw) / N); console.log(`CPU${lv} 星${star} 相手${who ? '角のまわりを避けて置ける所を減らす' : 'でたらめ'}  画面 ${N}局 勝${(r[0] / N * 100).toFixed(1)} 負${(r[1] / N * 100).toFixed(1)}  写し 勝${(mw * 100).toFixed(1)} 負${(ml * 100).toFixed(1)}  差は標準誤差の ${((r[0] / N - mw) / se).toFixed(2)} 倍`);
  }));
  console.log('JSエラー', errs.length, errs[0] || ''); await b.close();
})();
