// 花札（こいこい）を、つないだ2画面で最後まで遊ばせる。毎手番、両方の画面の場・手札・取り札・点が同じかを見る
module.exports = async (pages) => {
  const view = (s) => JSON.stringify([s.S.round, s.S.turn, s.S.hand, s.S.field.filter((c) => c >= 0), s.S.cap, s.S.score, s.S.koi, s.S.peeked]);
  let acts = 0, peeks = 0;
  for (;;) {
    let st;
    for (let i = 0; ; i++) {       // どちらかが操作できる場面になるまで待つ
      st = await Promise.all(pages.map((p) => p.evaluate(() => __koikoi.state())));
      const a = st.map((s) => s.phase);
      if (st.every((s) => s.S && s.S.hand) && (a.some((x) => ['play', 'pick', 'koi'].includes(x)) || a.every((x) => x === 'round') || a.every((x) => x === 'over')) && view(st[0]) === view(st[1])) break;
      if (i > 200) throw new Error('そろわない ' + a + '\n' + st.map((s) => s.S && s.S.hand && view(s)).join('\n'));
      await new Promise((r) => setTimeout(r, 100));
    }
    const all = [...st[0].S.hand.flat(), ...st[0].S.field.filter((c) => c >= 0), ...st[0].S.cap.flat()];
    if (new Set(all).size !== all.length) throw new Error('札が重なった');
    if (st[0].phase === 'over') { console.log('  終わり 操作 ' + acts + '回 のぞき札 ' + peeks + '回 点 ' + st[0].S.score.join(' / ') + ' 両方の画面は一致'); return; }
    if (st[0].phase === 'round') { await pages[0].click('#next-btn'); await pages[0].waitForTimeout(300); continue; }
    const t = st.findIndex((s) => ['play', 'pick', 'koi'].includes(s.phase)), p = pages[t], ph = st[t].phase;
    if (ph === 'play') {
      if (Math.random() < .2 && await p.locator('#peek-btn').isEnabled()) { await p.click('#peek-btn'); peeks++; continue; }
      const h = p.locator('.hc'); await h.nth(Math.floor(Math.random() * await h.count())).click();
      const c = p.locator('.fc.can'), n = await c.count(); if (n) await c.nth(Math.floor(Math.random() * n)).click(); else await p.locator('.hc.sel').click();
    } else if (ph === 'pick') await p.locator('.fc.can').nth(Math.floor(Math.random() * 2)).click();
    else await p.click(Math.random() < .6 ? '#koi-go' : '#koi-stop');
    acts++;
  }
};
