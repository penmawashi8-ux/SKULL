// 盤（lib/table.js）と札（lib/cardtable.js）の土台を使うゲームの、共通の撮り方。
// CPUどうしに何局も指させて「見せ場」をさがし、その局面を開いて、画面をタップして進める。
// 台本 seg = [読み上げ, 見出し1, 見出し2, どこから（h 見せ場 / s はじめ / m 中ほど / e 終わりぎわ / 省略 つづき）, {d ずらす手数, k 動かす手数, w 待ち, gap 手の間, se 音}]
const ename = () => [...document.scripts].map((s) => s.textContent.match(/E = window\.(\w+)/)).find(Boolean)[1];
const snap = async (X) => { await X.until((n) => localStorage.getItem('bodoge_' + n + '_v1'), X.name, 20000); return X.ev((n) => JSON.parse(localStorage.getItem('bodoge_' + n + '_v1')).data, X.name); };
const cap = (s) => [s[1], s[2]];

/* ── 盤のゲーム ── */
const board = (title, w, o, segs) => ({
  title, w, css: o.css, top: o.top, post: o.post, prep: async (X) => {
    await X.p.locator('[data-mode=pvp]').first().click(); await X.p.locator('#start-btn').click(); const base = await snap(X); Object.assign(base, { mode: 'pvp', mySide: 0 });
    const g = await X.ev(([en, opt, hero, fin, lv, eps, ms, max, min, last]) => {
      const E = window[en], F = hero ? (0, eval)('(' + hero + ')') : null, G = fin ? (0, eval)('(' + fin + ')') : null, n = document.querySelectorAll('#board .hit').length, cnt = (S) => { let k = 0; for (let i = 0; i < n; i++) if (S[i]) k++; return k; };
      let best = null, end = null; const t0 = performance.now(); let games = 0;
      while (performance.now() - t0 < ms || ((!end || !best) && performance.now() - t0 < ms * 3)) {
        const H = [E.start(opt)], mv = []; let r = null, hb = null; games++;
        while (!(r = E.result(H, opt)) && mv.length < max) { const S = H[H.length - 1], L = E.legal(S, H, opt); if (!L.length) break; const m = Math.random() < eps ? L[Math.floor(Math.random() * L.length)] : E.think(H, opt, lv[E.turn(S)]); if (!L.includes(m)) break; const T = E.apply(S, m); const v = F ? F(S, m, T, E, H) : cnt(S) - cnt(T); mv.push(m); H.push(T); if (v > 0 && mv.length > 4 && (!hb || v > hb.v)) hb = { v, i: mv.length - 1 }; if (performance.now() - t0 > ms * 3) break; }
        if (hb && r && hb.i === mv.length - 1 && !last) hb = null;   // 最後の手だと、すぐ結果の画面になってしまう
        if (hb && (!best || hb.v > best.v)) best = { ...hb, mv: mv.slice(), games };
        if (r && mv.length >= min && (!G || G(r, H, E)) && (!end || mv.length < end.length)) end = mv.slice();
      }
      return { best, end, games };
    }, [await X.ev(ename), base.opt, o.hero ? o.hero.toString() : null, o.fin ? o.fin.toString() : null, o.lv || [2, 2], o.eps === undefined ? .06 : o.eps, o.ms || 6000, o.max || 160, o.min || 8, !!o.last]);
    if (!g.best || !g.end) throw new Error('見せ場が見つからない ' + JSON.stringify(g).slice(0, 200)); console.log(X.name, '見せ場', g.best.v, g.best.i + 1 + '手目', '終局', g.end.length + '手', g.games + '局'); return { base, g, en: await X.ev(ename) };
  },
  segs: segs.map((s) => { const q = s[4] || {}; return { say: s[0], cap: cap(s),
    set: s[3] && (async (X, st) => { const G = st.g, end = s[3] === 'e', mv = end ? G.end : G.best.mv; const i = Math.max(0, { h: G.best.i, s: 0, m: Math.floor(G.best.mv.length * .4), e: G.end.length - 3 }[s[3]] + (q.d || 0)); st.q = mv.slice(i); await X.load({ ...st.base, moves: mv.slice(0, i) }); if (await X.ev(() => __table.state().n) !== i) throw new Error('盤が戻らない'); }),
    run: async (X, st) => {
      const lim = q.k || (s[3] === 'h' ? 1 : 99); await X.sleep(q.w || (s[3] === 'h' ? 900 : 350));
      for (let k = 0; k < lim && st.q.length; k++) { if (k && X.left() < .9) break; await play(X, st.en, st.q.shift(), q.step || 280); if (q.se && !k) X.se(q.se); if (await X.ev(() => __table.state().phase) === 'over') { X.se('fanfare', .3); await X.sleep(300); break; } await X.sleep(q.gap || 420); }
    } }; }),
});
async function play(X, en, m, step) {
  const n = await X.ev(() => __table.state().n), st = await X.ev((m) => __table.steps(m), m); if (m === 'pass' || st[0] === 'pass') { await X.tap('#pass-btn'); return; }
  let sel = await X.ev(() => __table.state().sel); if (sel.length && !sel.every((c, i) => c === st[i])) sel = [];
  for (let i = sel.length; i < st.length; i++) { if (await X.ev((n) => __table.state().n > n, n)) break; await X.tap(typeof st[i] === 'number' ? `#board [data-c="${st[i]}"]` : `.hp[data-h="${st[i]}"]:not([disabled])`); if (i < st.length - 1) await X.sleep(step); }
  if (await X.ev(() => !document.getElementById('promo-ov').classList.contains('hidden'))) { await X.sleep(350); const i = await X.ev((m) => { const k = JSON.stringify(__table.steps(m)); return __table.legal().filter((y) => JSON.stringify(__table.steps(y)) === k).indexOf(m); }, m); await X.tap(`#promo-row [data-i="${i}"]`); }
  if (!(await X.ev((n) => __table.state().n > n, n))) throw new Error('指せなかった ' + m + ' ' + JSON.stringify(st));
}

/* ── 札のゲーム ── */
const cards = (title, w, o, segs) => ({
  title, w, css: o.css, top: o.top, post: o.post, prep: async (X) => {
    if (o.set) for (const k of o.set) await X.p.locator(`[data-opt="${k}"]`).click();
    await X.p.locator('#start-btn').click(); const base = await snap(X), en = await X.ev(ename);
    const g = await X.ev(([en, opt, hero, fin, lv, ms, max, hero2]) => {
      const E = window[en], F = (0, eval)('(' + hero + ')'), G = fin ? (0, eval)('(' + fin + ')') : (S, r) => r.rank[0] === 0; const F2 = hero2 && (0, eval)('(' + hero2 + ')'); let best = null, b2 = null, end = null; const t0 = performance.now(); let games = 0;
      while (performance.now() - t0 < ms || ((!end || (F2 && !b2)) && performance.now() - t0 < ms * 3)) {
        const o = { ...opt, seed: Math.floor(Math.random() * 2 ** 31) }; let S = E.start(o), log = [], hb = null, h2 = null; games++;
        while (!E.over(S) && log.length < max && performance.now() - t0 < ms * 3) { const A = E.actors(S); let p, m; if (A.length) { p = A[Math.floor(Math.random() * A.length)]; m = E.think(S, p, p ? lv[1] : lv[0], o); } else { const a = E.auto && E.auto(S); if (!a) break; p = -1; m = a.m; } if (p >= 0 && !E.ok(S, p, m)) break; const T = E.apply(S, p, m), v = F(S, p, m, T, E, log.length); if (v > 0 && (!hb || v > hb.v)) hb = { v, i: log.length }; if (F2 && !b2 && F2(S, p, m, T, E, log.length)) h2 = { i: log.length }; log.push([p, m]); S = T; }
        if (hb && (!best || hb.v > best.v)) best = { ...hb, log: log.slice(), o }; if (h2 && !b2) b2 = { ...h2, log: log.slice(), o }; const r = E.over(S); if (r && G(S, r, E) && (!end || log.length < end.log.length)) end = { log: log.slice(), o };
      }
      return { best, b2, end, games };
    }, [en, base.opt, (o.hero || ((a, p, m, b, E, i) => (p === 0 && i > 6 ? 1 : 0))).toString(), o.fin ? o.fin.toString() : null, o.lv || [3, 2], o.ms || 6000, o.max || 900, o.hero2 ? o.hero2.toString() : null]);
    if (!g.best || !g.end || (o.hero2 && !g.b2)) throw new Error('見せ場が見つからない ' + JSON.stringify(g).slice(0, 200)); console.log(X.name, '見せ場', g.best.v, g.best.i, '終局', g.end.log.length, g.games + '局'); return { base, g, en };
  },
  segs: segs.map((s) => { const q = s[4] || {}; return { say: s[0], cap: cap(s),
    set: s[3] && (async (X, st) => {
      const G = st.g, a = s[3] === 'e' ? G.end : s[3] === 'x' ? G.b2 : G.best; let i = Math.max(0, { x: G.b2 ? G.b2.i : 0, h: G.best.i, s: 0, m: Math.floor(G.best.log.length * .4), e: G.end.log.length - 6 }[s[3]] + (q.d || 0));
      if (q.me) { const j = i; while (i < a.log.length && a.log[i][0] !== 0) i++; if (i >= a.log.length) i = j; }
      st.seq = a.log; await X.load({ ...st.base, opt: a.o, log: a.log.slice(0, i) }); await script(X, st); if (await X.ev(() => __cards.state().log.length) < i) throw new Error('場が戻らない'); }),
    run: async (X, st) => { await X.sleep(q.w || (s[3] === 'h' ? 900 : 300)); await drive(X, st, o, q); if (q.se) X.se(q.se); } }; }),
});
/** CPUの手を、さがしておいた対局のとおりにする */
const script = (X, st) => X.ev(([en, seq]) => { const E = window[en], f = E.think; E.think = (S, p, l, o) => { const L = __cards.state(), e = seq[L.log.length + L.queue]; return e && e[0] === p && E.ok(S, p, e[1]) ? e[1] : f(S, p, l, o); }; }, [st.en, st.seq]);
async function drive(X, st, o, q) {
  let hold = 0, mine = 0; const lim = q.k || 99;
  while (X.left() > .55) {
    const s = await X.ev(() => { const s = __cards.state(); return { n: s.log.length, ph: s.phase, holding: s.holding, can: __cards.can(), sum: !document.getElementById('sum-ov').classList.contains('hidden') }; });
    if (s.ph === 'over') { X.se('fanfare', .2); return; }
    if (s.holding) { hold += 60; if (hold > (s.sum ? 1500 : q.hold || 750)) { await X.ev(() => __cards.release()); hold = 0; } await X.sleep(60); continue; } hold = 0;
    if (s.can && mine < lim) { mine++; let m = st.seq[s.n]; m = m && m[0] === 0 ? m[1] : await X.ev(() => __cards.think(2)); await X.sleep(mine > 1 ? 330 : 80); await press(X, m, o); await X.sleep(q.gap || 250); } else await X.sleep(60);
  }
}
async function press(X, m, o) {
  const has = (k) => X.p.locator(`[data-k="${k}"]:not([disabled])`).count(), n = await X.ev(() => { const s = __cards.state(); return s.log.length + s.queue; }), moved = () => X.ev((n) => { const s = __cards.state(); return s.log.length + s.queue > n || s.phase === 'over'; }, n);
  const ks = o.keys ? await X.ev(([f, m]) => (0, eval)('(' + f + ')')(m, __cards.state().S, __cards.E), [o.keys.toString(), m]) : Array.isArray(m) ? m.concat('go') : [m, 'b' + m, typeof m === 'string' ? m.replace(/^[a-z]+/, '') : m, 'go'];
  let c = 0; for (const k of ks) { if (await moved()) return; if (k === '' || !(await has(k))) continue; if (c++) await X.sleep(170); await X.tap(X.p.locator(`[data-k="${k}"]:not([disabled])`).first()); }
  await X.sleep(40); if (!(await moved())) await X.ev((m) => __cards.play(m), m);
}
module.exports = { board, cards, snap };
