// 本物のゲーム画面で CPU と打ち、match.cpp の写しと勝率が合うかを見る。
// public/ を 127.0.0.1:8807 で開いておく。node crosscheck.cjs 局数 matchの実行ファイル
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const N = +process.argv[2] || 200, BIN = process.argv[3] || './match';
(async () => {
  const b = await chromium.launch(); const errs = [];
  // who: 5=守らずに攻めるだけ（自分の形の点数だけで選ぶ）、4=石のそばにでたらめ
  await Promise.all([[1, 5, 0], [2, 5, 0], [3, 5, 0], [1, 4, 0], [2, 5, 3], [3, 5, 3]].map(async ([lv, who, star]) => {
    const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const q = [], c = new MessageChannel(); c.port1.onmessage = () => { const f = q.shift(); f && f(); }; const st = window.setTimeout; window.setTimeout = (f, t) => t === undefined || t > 5000 ? st(f, t) : (q.push(f), c.port2.postMessage(0), 0); });
    await p.goto('http://127.0.0.1:8807/play/gomoku/'); await p.click(`#level-row [data-level="${lv}"]`);
    if (!star) await p.evaluate(() => document.getElementById('crush-toggle').click());
    const r = await p.evaluate(async ({ N, who, star }) => {
      const $ = x => document.getElementById(x), S = 11; let w = 0, l = 0;
      const run = (b, i, me, dr, dc) => { let n = 1, o = 0; for (const s of [1, -1]) { let r = (i / S | 0) + dr * s, c = i % S + dc * s; while (r >= 0 && r < S && c >= 0 && c < S && b[r * S + c] === me) { n++; r += dr * s; c += dc * s; } if (r >= 0 && r < S && c >= 0 && c < S && !b[r * S + c]) o++; } return [n, o]; };
      const pt = ([n, o]) => n >= 5 ? 1e6 : n === 4 ? (o === 2 ? 120000 : 12000) : n === 3 ? (o === 2 ? 6000 : 600) : n === 2 ? (o === 2 ? 120 : 15) : 2;
      const ev = (b, i, me) => [[0, 1], [1, 0], [1, 1], [1, -1]].reduce((s, [r, c]) => s + pt(run(b, i, me, r, c)), 0);
      for (let g = 0; g < N; g++) {
        (g ? $('retry-btn') : $('start-btn')).click(); const el = [...document.querySelectorAll('#board .cell')]; if (el.length !== S * S) throw Error('マスの数');
        if (el.filter(e => e.querySelector('.star')).length !== star) throw Error('星の数');
        while ($('overlay').classList.contains('hidden')) {
          await new Promise(r => setTimeout(r, 1)); if (!$('overlay').classList.contains('hidden')) break;
          const bd = el.map(e => { const s = e.querySelector('.stone'); return !s ? 0 : s.classList.contains('black') ? 1 : 2; });
          const t = $('banner').textContent; if (/タップして取り除/.test(t)) { let m = -1, bs = -1; bd.forEach((v, i) => { if (v === 2) { const s = ev(bd, i, 2); if (s > bs) bs = s, m = i; } }); if (m >= 0) el[m].click(); continue; }
          if (!/あなたの番/.test(t)) continue;
          const cd = bd.map((v, i) => i).filter(i => { if (bd[i]) return false; const r = i / S | 0, c = i % S; for (let a = -2; a < 3; a++) for (let e = -2; e < 3; e++) if (r + a >= 0 && r + a < S && c + e >= 0 && c + e < S && bd[(r + a) * S + c + e]) return true; return false; });
          let m = cd.length ? cd[0] : S * S >> 1, bs = -1; if (cd.length) { if (who === 4) m = cd[Math.random() * cd.length | 0]; else for (const i of cd) { const s = ev(bd, i, 1) + Math.random() * 3; if (s > bs) bs = s, m = i; } }
          el[m].click();
        }
        const t = $('overlay').textContent; if (/あなたの勝ち/.test(t)) w++; else if (/CPUの勝ち/.test(t)) l++;
      }
      return [w, l];
    }, { N, who, star });
    const [mw, ml] = execFileSync(BIN, ['40000', 5, who, lv - 1, star].map(String)).toString().split(' ').map(Number);
    const se = Math.max(Math.sqrt(mw * (1 - mw) / N), 1 / N); console.log(`CPU${lv} 星${star} 相手${who === 4 ? 'でたらめ' : '攻めるだけ'}  画面 ${N}局 勝${(r[0] / N * 100).toFixed(1)} 負${(r[1] / N * 100).toFixed(1)}  写し 勝${(mw * 100).toFixed(1)} 負${(ml * 100).toFixed(1)}  差は標準誤差の ${((r[0] / N - mw) / se).toFixed(2)} 倍`);
  }));
  console.log('JSエラー', errs.length, errs[0] || ''); await b.close();
})();
