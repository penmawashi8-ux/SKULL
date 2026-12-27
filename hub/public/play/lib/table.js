// 2人で交互に指す盤ゲームの土台。
//
// ルール（engine.js）と駒の絵だけを書けば、メニュー・CPU・1台で2人・オンライン・
// 1手もどす・投了・続きから再開・結果の画面がそろう。1本ごとに同じものを書いていた
// ころは、再戦できない・最後の1手が届かない、といった不具合がゲームごとに出ていた。
//
// engine（E）が持つもの。手 m は整数か文字列、局面 S は JSON にできる値にする。
//   start(opt) → S            最初の局面。opt は設定（部屋を作った側のものが相手にも届く）
//   turn(S) → 0|1             どちらの番か
//   legal(S, H, opt) → [m]    指せる手
//   apply(S, m) → S'          指したあとの局面（S は書き換えない）
//   steps(m, S) → [マス,…]    その手を指すために順に押す場所。持ち駒は 'h5' など、パスは 'pass'
//   result(H, opt) → null | { w: 0|1|-1, why }
//   think(H, opt, level) → m  CPUの手（別スレッドで動く）
//   deal(opt) → opt'          くじで決めるもの（無くてよい）
//   validOpt(opt) → bool      相手から届いた設定の検査
(function (global) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const btn = (attr, v, label, small, sel) => '<button class="opt-btn' + (sel ? ' sel' : '') + '" data-' + attr + '="' + v + '">' + label + (small ? '<small>' + small + '</small>' : '') + '</button>';

  function page(g) {
    const toggles = g.options.map((o) => '<div class="rule-card"><div class="rule-head"><div><span class="rule-name">' + o.name + '</span>' +
      (o.tag ? ' <span class="rule-tag' + (o.own ? '' : ' std') + '">' + o.tag + '</span>' : '') + '</div>' +
      '<button class="toggle" data-opt="' + o.key + '" aria-label="' + o.name + 'の有効・無効"></button></div><p class="rule-desc">' + o.desc + '</p></div>').join('');
    const el = document.createElement('div');
    el.style.display = 'contents';
    el.innerHTML = `
<div class="screen" id="menu">
  <p class="menu-title-en"><span>${g.en}</span></p>
  <h1 class="menu-title">${g.title}</h1>
  <p class="menu-sub">${g.sub}</p>
  <p class="section-label" data-icon="gamepad">あそびかた</p>
  <div class="opt-row" id="mode-row">${btn('mode', 'cpu', 'CPUと対戦', '', 1)}${btn('mode', 'pvp', '2人で対戦', '（1台で交互に）')}${btn('mode', 'online', 'オンライン対戦', '（離れた友達と）')}</div>
  <div id="online-block" class="hidden">
    <p class="section-label" data-icon="globe">オンライン対戦</p>
    <div class="online-box">
      <button class="join-btn" id="quick-btn" style="width:100%;padding:14px;" data-icon="dice">野良マッチで対戦相手を探す</button>
      <input class="code-input" id="quick-pass" maxlength="12" placeholder="あいことば（任意）" autocomplete="off" style="letter-spacing:normal;font-size:13px;" />
      <p class="online-note" style="margin:0;">あいことば無しなら誰とでも、入れると同じあいことばの人とだけマッチします。</p>
      <div style="height:1px;background:rgba(43, 35, 64, 0.24);margin:4px 0;"></div>
      <button class="join-btn" id="host-btn" style="width:100%;padding:14px;" data-icon="key">部屋を作って友達を招待する</button>
      <div class="join-row">
        <input class="code-input" id="join-code" maxlength="4" inputmode="numeric" pattern="[0-9]*" placeholder="数字4ケタ" autocomplete="off" />
        <button class="join-btn" id="join-btn">参加する</button>
      </div>
      <div class="online-status hidden" id="online-status"></div>
      <p class="online-note">部屋を作ると数字4ケタの部屋コードが出ます。友達に伝えて「参加する」に入れてもらえば対戦開始。${g.sides[0]}と${g.sides[1]}はくじで決まります。設定は、部屋を作った側（野良マッチでは先に待っていた側）のものを使います。※回線によっては、つながらないことがあります。</p>
    </div>
  </div>
  <div id="level-block">
    <p class="section-label" data-icon="cpu">CPUの強さ</p>
    <div class="opt-row" id="level-row">${g.levels.map((t, i) => btn('level', i + 1, t, '', i === 1)).join('')}</div>
    <p class="section-label" data-icon="flag">あなたの番</p>
    <div class="opt-row" id="side-row">${btn('side', 0, g.sides[0], '', 1)}${btn('side', 1, g.sides[1])}${btn('side', 'r', 'おまかせ')}</div>
  </div>
  ${toggles ? '<p class="section-label" data-icon="target">設定</p>' + toggles : ''}
  <button class="start-btn" id="start-btn" data-icon="play:17"><span>ゲームスタート</span></button>
  <a class="home-link" href="/" target="_top">← ボドゲ広場へもどる</a>
</div>
<div class="screen hidden" id="game">
  <div class="banner" id="banner"></div>
  <div class="stand" id="stand-top"></div>
  <div class="board-wrap ${g.look || ''}"><svg id="board" viewBox="0 0 ${g.W} ${g.Hh}" aria-label="盤"></svg></div>
  <div class="stand" id="stand-bot"></div>
  <div class="ctl-row">
    ${g.pass ? '<button class="ctl-btn" id="pass-btn"><span>' + (g.passLabel || 'パス') + '</span></button>' : ''}
    <button class="ctl-btn" id="undo-btn" data-icon="undo:14"><span>1手もどす</span></button>
    <button class="ctl-btn warn" id="resign-btn" data-icon="flag:14"><span>投了する</span></button>
  </div>
  <p class="side-note" id="side-note"></p>
  <div class="quit-row">
    <button class="icon-btn" id="sfx-btn" title="音"></button>
    <button class="quit-btn" id="quit-btn" data-icon="back:15"><span>メニューにもどる</span></button>
  </div>
</div>
<div class="overlay hidden" id="promo-ov"><div class="result-box">
  <p class="result-title" id="promo-title"></p><p class="result-detail" id="promo-text"></p><div class="promo-row" id="promo-row"></div>
</div></div>
<div class="overlay hidden" id="overlay"><div class="result-box">
  <p class="result-title" id="result-title"></p><p class="result-detail" id="result-detail"></p>
  <div class="result-btns">
    <button class="r-btn primary" id="retry-btn">もう一度あそぶ</button>
    <button class="r-btn ghost" id="look-btn">盤を見る</button>
    <button class="r-btn ghost" id="menu-btn">メニューにもどる</button>
  </div>
</div></div>`;
    document.body.prepend(el);
  }

  global.BGTable = function (g) {
    const E = g.engine, C = 20, cols = g.cols, rows = g.rows;
    g.options = g.options || []; g.pad = g.pad || 0;
    const CW = g.cw || C, CH = g.ch || C, off = (c) => g.skip && g.skip(c);            // cw・ch は、六角の盤など、升目の間かくがちがうとき。skip は使わない升目
    g.W = (cols - 1) * CW + C + g.pad * 2; g.Hh = (rows - 1) * CH + C + g.pad * 2;
    page(g);
    const sfx = (n, a) => { try { bgSfx.play(n, a); } catch (e) { /* 音が出ないだけ */ } };

    /* ── 状態。対局は「設定 opt」と「指した手 moves」だけで決まる。H は各手のあとの局面の列 ── */
    let set = {}, opt = {}, moves = [], H = [], S = null, last = [];
    for (const o of g.options) set[o.key] = !!o.def;
    let mode = 'cpu', level = 2, side = '0', mySide = 0, view = 0, phase = 'menu';
    let sel = [], asking = null, busy = false, epoch = 0, net = null, over = null, L = [], ending = false;

    const flip = (c) => (view ? cols * rows - 1 - c : c);
    const xy = (c) => { const v = flip(c); return [g.pad + v % cols * CW, g.pad + Math.floor(v / cols) * CH]; };
    const nameOf = (p) => (mode === 'pvp' ? g.sides[p] : p === mySide ? 'あなた' : mode === 'cpu' ? 'CPU' : '相手');
    const turn = () => E.turn(S);
    const canAct = () => phase === 'play' && !busy && !asking && (mode === 'pvp' || turn() === mySide);
    const steps = (m) => E.steps(m, S);
    const starts = (st, pre) => pre.every((c, i) => st[i] === c);
    const matching = (pre) => L.filter((m) => starts(steps(m), pre));
    const show1 = (key) => g.options.some((o) => o.key === key && o.local) ? set[key] : opt[key];
    const ctx = () => ({ S, H, view, sel, mode, mySide, phase, over, opt, show: show1, last, nameOf });

    function draw() {
      const c0 = ctx(), n = cols * rows, can = canAct();
      const next = new Set(), full = new Set();
      if (can && (sel.length || g.oneTap)) for (const m of matching(sel)) { const st = steps(m); if (st.length > sel.length) { next.add(st[sel.length]); if (st.length === sel.length + 1) full.add(st[sel.length]); } }
      const chk = g.check && phase !== 'menu' ? g.check(S) : -1;
      let h = g.under ? g.under(c0, xy) : '';
      for (let c = 0; c < n; c++) {
        if (off(c)) continue; const [x, y] = xy(c), r = Math.floor(c / cols);
        h += '<rect class="sq' + ((r + c % cols) % 2 ? ' dark' : '') + (g.sq ? ' ' + g.sq(c, S) : '') + (last.includes(c) ? ' last' : '') + (c === chk ? ' chk' : '') + '" x="' + x + '" y="' + y + '" width="20" height="20"/>';
      }
      for (const s of sel) if (typeof s === 'number') { const [x, y] = xy(s); h += '<rect class="selring" x="' + x + '" y="' + y + '" width="20" height="20"/>'; }
      for (let c = 0; c < n; c++) { const p = off(c) ? 0 : g.at(S, c); if (p) { const [x, y] = xy(c); h += '<g class="pc' + (last[last.length - 1] === c ? ' new' : '') + '" transform="translate(' + x + ' ' + y + ')">' + g.piece(p, c0, c) + '</g>'; } }
      if (g.above) h += g.above(c0, xy);
      if (!g.oneTap) for (const c of next) if (typeof c === 'number') { const [x, y] = xy(c); h += g.at(S, c) ? '<circle class="ring" cx="' + (x + 10) + '" cy="' + (y + 10) + '" r="9"/>' : '<circle class="dot" cx="' + (x + 10) + '" cy="' + (y + 10) + '" r="3"/>'; }
      for (let c = 0; c < n; c++) { if (off(c)) continue; const [x, y] = xy(c); h += '<rect class="hit" data-c="' + c + '" x="' + x + '" y="' + y + '" width="20" height="20"/>'; }
      $('board').innerHTML = h;
      for (const [id, p] of [['stand-top', view ^ 1], ['stand-bot', view]]) {
        let s = '<p>' + nameOf(p) + (g.hand ? '<br />持ち駒' : mode === 'pvp' ? '' : '<br />（' + g.sides[p] + '）') + '</p>';
        if (g.hand) {
          const hs = g.hand(S, p);
          for (const x of hs) s += '<button class="hp' + (sel[0] === x.id && turn() === p ? ' sel' : '') + '" data-h="' + x.id + '" data-p="' + p + '" aria-label="' + x.name + '"' + (can && turn() === p ? '' : ' disabled') + '><svg class="pc" viewBox="0 0 20 20">' + g.piece(x.x, c0, -1, p) + '</svg>' + (x.n > 1 ? '<b>' + x.n + '</b>' : '') + '</button>';
          if (!hs.length) s += '<span class="empty">まだありません</span>';
        } else if (g.info) s += '<span class="info">' + g.info(c0, p) + '</span>';
        $(id).innerHTML = s;
      }
    }
    /** 動かせる駒が1つだけなら、えらんでおく */
    function grabOnly() { if (g.grab && !sel.length && canAct()) { const f = new Set(L.filter((m) => m !== 'pass').map((m) => steps(m)[0])); if (f.size === 1) sel = [...f]; } }
    function update() {
      const b = $('banner'), n = moves.length, prev = n ? nameOf(E.turn(H[n - 1])) + 'が ' + g.moveName(moves[n - 1], H[n - 1], H, n) + '。' : '';
      L = phase === 'play' ? E.legal(S, H, opt) : [];
      grabOnly();   // 続けて動かす途中なら、その駒を選んでおく
      let t, k = '';
      if (phase === 'over') { t = $('result-title').textContent; k = 'bonus'; }
      else if (mode !== 'pvp' && turn() !== mySide) t = nameOf(turn()) + (mode === 'cpu' ? 'が考えています…' : 'の番です');
      else { t = prev + ((g.alert && g.alert(ctx(), L)) || nameOf(turn()) + 'の番です'); k = 'good'; }
      b.textContent = t; b.className = 'banner ' + k;
      $('undo-btn').disabled = !!net || busy || !(phase === 'play' && n > (mode === 'cpu' && mySide ? 1 : 0));
      $('resign-btn').disabled = phase !== 'play' || busy || (mode !== 'pvp' && turn() !== mySide);
      if (g.pass) $('pass-btn').disabled = !canAct() || !matching(['pass']).length;
      $('side-note').textContent = phase === 'over' ? n + '手で終わりました。' : (g.note && g.note(ctx())) || n + '手目まで進みました。' + (mode === 'pvp' ? '' : 'あなたは' + g.sides[mySide] + 'です。');
      draw();
    }

    /* ── 操作 ── */
    function tap(c) {
      if (!canAct()) return;
      let pre = sel.concat([c]), ms = matching(pre);
      if (!ms.length && sel.length === 1 && sel[0] === c) { sel = []; sfx('pick'); update(); return; }
      if (!ms.length) { pre = [c]; ms = matching(pre); }
      if (!ms.length) { sel = []; if (g.why && typeof c === 'number') { const w = g.why(ctx(), c); if (w) { sfx('bad'); grabOnly(); draw(); $('banner').textContent = w; return; } } update(); return; }
      const done = ms.filter((m) => steps(m).length === pre.length);
      if (done.length > 1) { ask(done); return; }
      if (done.length === 1 && ms.length === 1) { doMove(done[0], true); return; }
      sel = pre; sfx('pick'); update();
    }
    $('board').addEventListener('click', (ev) => { const el = ev.target.closest('[data-c]'); if (el) tap(+el.dataset.c); });
    for (const id of ['stand-top', 'stand-bot']) $(id).addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-h]'); if (el && canAct() && +el.dataset.p === turn()) tap(el.dataset.h);
    });
    if (g.pass) $('pass-btn').addEventListener('click', () => { if (!$('pass-btn').disabled) { sel = []; tap('pass'); } });
    function ask(ms) {
      asking = ms; const q = g.choose(ms, S);
      $('promo-title').textContent = q.title; $('promo-text').textContent = q.text || '';
      $('promo-row').innerHTML = ms.map((m, i) => '<button data-i="' + i + '"><svg class="pc" viewBox="0 0 20 20">' + g.piece(q.items[i].x, ctx(), -1) + '</svg>' + q.items[i].label + '</button>').join('');
      $('promo-ov').classList.remove('hidden');
    }
    $('promo-row').addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-i]'); if (!el || !asking) return;
      const m = asking[+el.dataset.i]; asking = null; $('promo-ov').classList.add('hidden'); if (canAct()) doMove(m, true);
    });
    $('undo-btn').addEventListener('click', () => {
      if ($('undo-btn').disabled) return;
      do moves.pop(); while (mode === 'cpu' && moves.length && E.turn(H[moves.length]) !== mySide);   // 1回の番に何度も動くゲームもある
      replay(); sel = []; unsure(); sfx('pick'); update(); cpuTurn();
    });
    const setLabel = (t) => { $('resign-btn').querySelector('span:last-child').textContent = t; };
    function unsure() { delete $('resign-btn').dataset.sure; setLabel('投了する'); }
    $('resign-btn').addEventListener('click', () => {
      if ($('resign-btn').disabled) return;
      if (!$('resign-btn').dataset.sure) { $('resign-btn').dataset.sure = 1; setLabel('もう一度押すと投了'); const e = epoch; setTimeout(() => { if (e === epoch) unsure(); }, 3000); return; }
      unsure(); if (net) net.send({ t: 'resign' }); finish({ w: turn() ^ 1, why: 'resign' });
    });

    /* ── 手を進める ── */
    function setLast() { const n = moves.length; last = n ? E.steps(moves[n - 1], H[n - 1]).filter((c) => typeof c === 'number') : []; }
    function replay() { H = [E.start(opt)]; for (const m of moves) H.push(E.apply(H[H.length - 1], m)); S = H[H.length - 1]; setLast(); }
    function doMove(m, mine) {
      if (mine && net) net.send({ t: 'mv', m: m, n: moves.length });
      sel = []; unsure();
      const was = S; moves.push(m); S = E.apply(S, m); H.push(S); setLast();
      const r = E.result(H, opt);
      sfx(g.took && g.took(was, S, m) ? 'collect' : m === 'pass' ? 'pick' : 'place');
      if (r) { finish(r); return; }
      update(); cpuTurn();
    }
    let worker = null, job = 0;
    function think(done) {                    // CPUの計算は別スレッドで。使えなければその場で
      const id = ++job, q = { id: id, H: H, opt: opt, level: level };
      const here = () => { if (id === job) { job++; done(E.think(H, opt, level)); } };
      try {
        if (!worker) worker = new Worker(g.engineUrl);
        worker.onmessage = (e) => { if (e.data.id === id && id === job) done(e.data.m); };
        worker.onerror = () => { worker = null; here(); };
        worker.postMessage(q);
      } catch (e) { setTimeout(here, 30); }
    }
    function stopThink() { job++; if (worker && busy) { worker.terminate(); worker = null; } }
    function cpuTurn() {
      if (phase !== 'play' || mode !== 'cpu' || turn() === mySide) return;
      busy = true; update();
      const e = epoch, t0 = Date.now();
      think((m) => {
        setTimeout(() => {
          if (e !== epoch || phase !== 'play') return;
          busy = false; if (m === 'resign') { finish({ w: mySide, why: 'resign' }); return; }
          doMove(m, false);
        }, Math.max(0, 480 - (Date.now() - t0)));
      });
    }
    function finish(r) {
      phase = 'over'; busy = false; asking = null; over = r; sel = []; $('promo-ov').classList.add('hidden');
      const W = r.w < 0 ? '' : nameOf(r.w), O = r.w < 0 ? '' : nameOf(r.w ^ 1);
      $('result-title').textContent = r.w < 0 ? '引き分け' : mode === 'pvp' ? W + 'の勝ち！' : r.w === mySide ? 'あなたの勝ち！' : 'あなたの負け…';
      $('result-detail').textContent = (r.why === 'resign' ? O + 'が投了しました。' : g.reason(r, W, O, ctx())) + moves.length + '手でした。';
      update(); ending = true;
      const e = epoch;
      setTimeout(() => { if (e !== epoch) return; ending = false; BGP2P.result(net, mode === 'online'); flushLater(); $('overlay').classList.remove('hidden'); if (r.w < 0) sfx('collect'); else sfx(mode === 'pvp' || r.w === mySide ? 'win' : 'bad'); }, 1100);
    }

    /* ── 開始 ── */
    function show() { for (const i of ['overlay', 'promo-ov', 'menu']) $(i).classList.add('hidden'); $('game').classList.remove('hidden'); }
    function newOpt() { const o = {}; for (const x of g.options) if (!x.local) o[x.key] = set[x.key]; return E.deal ? E.deal(o) : o; }
    function newGame(o) {
      stopThink(); epoch++; ending = false; opt = o; moves = []; replay();
      phase = 'play'; busy = false; asking = null; over = null; sel = []; unsure();
      view = mode === 'pvp' || g.noFlip ? 0 : mySide;
      show(); sfx('deal'); update(); cpuTurn();
    }
    function localStart() { mySide = mode !== 'cpu' ? 0 : side === 'r' ? (Math.random() < 0.5 ? 0 : 1) : +side; newGame(newOpt()); }
    function backToMenu() {
      stopThink(); epoch++; ending = false; phase = 'menu'; busy = false; asking = null; later = null;
      if (net) { try { net.close(); } catch (e) { /* noop */ } net = null; }
      for (const i of ['overlay', 'promo-ov', 'game', 'online-status']) $(i).classList.add('hidden');
      $('menu').classList.remove('hidden'); resume.clear();
    }

    /* ── メニュー ── */
    function syncMenu() {
      for (const [r, a, v] of [['mode-row', 'mode', mode], ['level-row', 'level', String(level)], ['side-row', 'side', side]])
        [...$(r).children].forEach((x) => x.classList.toggle('sel', x.dataset[a] === v));
      document.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('on', set[b.dataset.opt]));
      $('online-block').classList.toggle('hidden', mode !== 'online');
      $('level-block').classList.toggle('hidden', mode !== 'cpu');
      $('start-btn').classList.toggle('hidden', mode === 'online');
    }
    for (const [r, a, f] of [['mode-row', 'mode', (v) => { mode = v; }], ['level-row', 'level', (v) => { level = +v; }], ['side-row', 'side', (v) => { side = v; }]])
      $(r).addEventListener('click', (e) => { const b = e.target.closest('[data-' + a + ']'); if (b) { f(b.dataset[a]); syncMenu(); sfx('pick'); } });
    document.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => { set[b.dataset.opt] = !set[b.dataset.opt]; syncMenu(); sfx('pick'); }));
    $('start-btn').addEventListener('click', localStart);
    $('retry-btn').addEventListener('click', () => { if (mode === 'online') { if (net && net.isHost && BGP2P.alive(net)) hostStart(); else backToMenu(); return; } localStart(); });
    $('look-btn').addEventListener('click', () => $('overlay').classList.add('hidden'));
    $('menu-btn').addEventListener('click', backToMenu);
    $('quit-btn').addEventListener('click', backToMenu);

    /* ── オンライン対戦 ── */
    function showStatus(html) { const s = $('online-status'); s.classList.remove('hidden'); s.innerHTML = html; }
    function broken(title, detail) {
      if (phase === 'over') return;
      epoch++; phase = 'over'; busy = false; asking = null; sel = []; $('promo-ov').classList.add('hidden');
      $('result-title').textContent = title; $('result-detail').textContent = detail;
      update(); BGP2P.result(null, true); $('overlay').classList.remove('hidden');
    }
    const desync = () => { broken('通信がずれました', 'おたがいの盤が食いちがったため、ここで終わりにします。'); if (net) net.close(); };
    /** 部屋を作った側が設定を送って始める。「もう一度」でも同じものを使う */
    function hostStart() { mySide = Math.random() < 0.5 ? 0 : 1; const o = newOpt(); net.send({ t: 'cfg', opt: o, you: mySide ^ 1 }); newGame(o); }
    // 自分の画面がまだ前の対局の動きの途中なら、次の開始の知らせと、それに続く手をためておく
    let later = null, handlers = null;
    function flushLater() { if (later) setTimeout(() => { const q = later; later = null; if (q && net) q.forEach((d) => handlers.onData(d)); }, 1200); }
    function goodOpt(o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
      for (const x of g.options) if (!x.local && typeof o[x.key] !== 'boolean') return false;
      try { return !E.validOpt || !!E.validOpt(o); } catch (e) { return false; }
    }
    function netHandlers() {
      later = null;
      return (handlers = {
        onSearch(text) {
          showStatus(text + '<br /><button class="copy-btn" id="cancel-btn">さがすのをやめる</button>');
          $('cancel-btn').addEventListener('click', () => { if (net) { net.close(); net = null; } $('online-status').classList.add('hidden'); });
        },
        onMatched() { /* どちらの番かは、つながってから部屋を作った側がくじで決める */ },
        onReady(code) {
          const url = new URL(location.href); url.searchParams.set('room', code);
          showStatus('部屋コード <span class="room-code">' + esc(code) + '</span><br />友達はこの数字4ケタを「参加する」に入力してね。<br />' +
            '<button class="copy-btn" id="copy-btn">招待URLをコピー</button>（URLから直接入ることもできます）<br />友達が来るのを待っています…');
          $('copy-btn').addEventListener('click', () => navigator.clipboard?.writeText(url.toString()).then(
            () => { $('copy-btn').textContent = 'コピーしました！'; }, () => { /* 手でコピーしてもらう */ }));
        },
        onConnect() { if (net && net.isHost) hostStart(); else showStatus('接続しました！まもなく対戦が始まります…'); },
        onData(d) {
          if (!d || typeof d !== 'object') return;
          if (later) { if (later.length < 50) later.push(d); return; }
          if (d.t === 'cfg' && net && !net.isHost) {
            if (phase !== 'menu' && phase !== 'over') { later = [d]; return; }
            if (phase === 'over' && ending) { later = [d]; return; }
            if (!goodOpt(d.opt)) return; mySide = d.you ? 1 : 0; newGame(d.opt); return;
          }
          if (phase !== 'play') return;
          if (d.t === 'resign') { finish({ w: mySide, why: 'resign' }); return; }
          if (d.t === 'mv') { if (turn() === mySide || d.n !== moves.length || !E.legal(S, H, opt).includes(d.m)) { desync(); return; } doMove(d.m, false); }
        },
        onClose() {
          if (mode !== 'online') return;
          later = null;
          if (phase === 'over') { BGP2P.result(net, true); return; }
          if (phase === 'menu') { showStatus('相手との接続が切れました。もう一度部屋を作り直してください。'); return; }
          broken('接続が切れました', 'あいてとの通信が切れてしまいました。メニューから入り直してください。');
        },
        onError(e) { showStatus('' + BGP2P.errorText(e)); },
      });
    }
    function openNet(f) { if (net) { try { net.close(); } catch (e) { /* noop */ } } net = f(); }
    $('host-btn').addEventListener('click', () => { openNet(() => BGP2P.host(g.id, netHandlers())); showStatus('部屋を作っています…'); });
    function join(code) {
      if (!/^\d{4}$/.test(code)) { showStatus('数字4ケタを入れてください。'); return; }
      openNet(() => BGP2P.join(g.id, code, netHandlers())); showStatus('つないでいます…');
    }
    $('join-btn').addEventListener('click', () => join($('join-code').value.trim()));
    $('quick-btn').addEventListener('click', () => { openNet(() => BGP2P.quickMatch(g.id, $('quick-pass').value.trim(), netHandlers())); });

    /* ── 途中から再開する ── */
    const resume = BodogeResume(g.id, {
      snapshot() { return !S || net || mode === 'online' || phase !== 'play' ? null : { opt, set, moves, mode, level, side, mySide }; },
      restore(s) {
        if (!s || !['cpu', 'pvp'].includes(s.mode) || !Array.isArray(s.moves) || s.moves.length > 2000 || !goodOpt(s.opt)
          || !(s.level >= 1 && s.level <= g.levels.length) || ![0, 1].includes(s.mySide)) return false;
        const h = [E.start(s.opt)];
        for (const m of s.moves) { const p = h[h.length - 1]; if (!E.legal(p, h, s.opt).includes(m) || E.result(h, s.opt)) return false; h.push(E.apply(p, m)); }
        if (E.result(h, s.opt)) return false;
        for (const o of g.options) if (s.set && typeof s.set[o.key] === 'boolean') set[o.key] = s.set[o.key];
        epoch++; opt = s.opt; moves = s.moves; mode = s.mode; level = s.level | 0; mySide = s.mySide; side = ['0', '1', 'r'].includes(s.side) ? s.side : '0';
        H = h; S = h[h.length - 1]; setLast(); phase = 'play'; busy = false; view = mode === 'pvp' || g.noFlip ? 0 : mySide; syncMenu(); show(); update(); cpuTurn();
        return true;
      },
    });
    resume.watch();
    const roomParam = new URLSearchParams(location.search).get('room');
    if (roomParam && /^\d{4}$/.test(roomParam)) { mode = 'online'; syncMenu(); $('join-code').value = roomParam; join(roomParam); }
    else { syncMenu(); resume.restore(); }

    /* ── 音 ── */
    function paintSfx() {
      const off = bgSfx.muted(), b = $('sfx-btn');
      bgSetIcon(b, off ? 'mute' : 'sound', 17); b.title = off ? '音を出す' : '音を消す'; b.classList.toggle('off', off);
    }
    $('sfx-btn').addEventListener('click', () => { bgSfx.toggle(); paintSfx(); });
    document.addEventListener('pointerdown', () => { try { bgSfx.arm(); } catch (e) { /* noop */ } }, { once: true });
    paintSfx();

    /* ── 自動テスト用の窓口 ── */
    global.__table = { id: g.id, state: () => ({ S, n: moves.length, moves, opt, phase, mySide, view, busy, over, sel, turn: S ? turn() : -1 }), legal: () => E.legal(S, H, opt), steps: (m) => E.steps(m, S), can: canAct, view: (c) => flip(c) };
  };
})(window);
