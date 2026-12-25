// おばけ合戦を2つのブラウザで最後まで遊ぶ。相手の色が手元に無いことも確かめる。
module.exports = async (pages, cheat) => {
  // 封の中身を、あとで見せる色とちがうものにする
  if (cheat) await pages[1].evaluate(() => {
    const d = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = (a, b) => d(a, new TextEncoder().encode(new TextDecoder().decode(b) + 'x'));
  });
  const st = () => Promise.all(pages.map(p => p.evaluate(() => __obake.state())));
  for (const p of pages) { await p.click('#shuffle-btn'); await p.click('#ready-btn'); }
  for (const p of pages) await p.waitForFunction(() => __obake.state().phase === 'play', null, { timeout: 8000 });
  let n = 0, peeks = 0;
  for (;;) {
    let s = await st();
    if (s.every(x => x.phase === 'over')) break;
    for (const [i, x] of s.entries()) if (x.phase === 'play') for (const g of x.S.g)
      if (g.o !== x.mySide && g.c >= 0 && !g.seen[x.mySide] && g.good !== null) throw new Error('相手の色が手元にある');
    const t = pages[s[0].S.cur === s[0].mySide ? 0 : 1];
    await t.waitForFunction(() => __obake.can(), null, { timeout: 5000 });
    const pk = await t.evaluate(() => { const k = __obake.peeks(); if (k.length && Math.random() < .3) { __obake.play({ peek: k[0] }); return 1; }
      const l = __obake.legal(); __obake.play(l.find(m => m.exit) || l[Math.floor(Math.random() * l.length)]); return 0; });
    peeks += pk; n++;
    const q = JSON.stringify;
    for (let k = 0; ; k++) {
      s = await st(); const f = x => q([x.S.g.map(g => g.c), x.S.cur, x.S.quiet, x.S.capd, x.phase === 'over']);
      if (!s[0].waiting && !s[1].waiting && f(s[0]) === f(s[1])) break;
      if (k > (process.env.LAG ? 400 : 60)) throw new Error('盤がずれた ' + f(s[0]) + ' ' + f(s[1]));
      await t.waitForTimeout(25);
    }
  }
  await pages[0].waitForTimeout(1200);
  const s = await st(), r = await Promise.all(pages.map(p => p.textContent('#result-title')));
  if (JSON.stringify(s[0].S.g.map(g => g.good)) !== JSON.stringify(s[1].S.g.map(g => g.good)) || s[0].S.g.some(g => g.good === null)) throw new Error('最後の色あわせが合わない');
  console.log(`  終局 ${n}手  のぞき見${peeks}回  ${r.join(' / ')}  色の検証 ${s.map(x => x.cheat ? '不一致' : 'OK').join(' / ')}`);
};
