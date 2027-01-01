// トランプの土台（2人用・4人用）。ルール（engine.js）と見せ方を書けば、
// メニュー・CPU・オンライン（足りない席はCPU）・続きから再開・点数表・結果がそろう。
//
// 進め方：指した手の列（log）だけで局面が決まる。オンラインでは、部屋を作った人が手の順番を決めて全員に配る。
// 参加した人は「出したい」と伝えるだけなので、同時に出しても、全員の画面が同じ順番になる。
//
// engine（E）が持つもの。局面 S は JSON にできる値。p は席（0〜n-1）、-1 は自動で進む手。
//   n                    席の数（g.seats に [4, 5, 6] などを書くと、メニューで選べる。選んだ数は opt.n に入る）
//   start(opt) → S       opt.seed と設定から、最初の局面
//   actors(S) → [p]      いま動ける席
//   ok(S, p, m) → bool   その手が指せるか
//   apply(S, p, m) → S'  S は書き換えない
//   auto(S) → null | { m, ms }   だれも選ばずに進むこと（次の配りなど）と、それまでの間
//                        key を付けると「締め切り」になる。それまでは席の人も動けて、だれかが動いても時間は延びない
//   over(S) → null | { score: [..], rank: [..] }   rank は 0 が1位
//   think(S, p, level, opt) → m   CPUの手
(function (global) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SUIT = ['M8 0C5 4 1 6 1 10a3.400 3.400 0 0 0 6 2.200C7 14 6 15 5 16h6c-1-1-2-2-2-3.800A3.400 3.400 0 0 0 15 10C15 6 11 4 8 0Z', 'M8 15.500C3 11 .5 8 .5 4.800A3.900 3.900 0 0 1 8 3a3.900 3.900 0 0 1 7.500 1.800C15.500 8 13 11 8 15.500Z', 'M8 0l6 8-6 8-6-8Z', 'M8 .5a3.500 3.500 0 0 0-3 5.400A3.600 3.600 0 1 0 7 11.500C7 14 6 15 5 16h6c-1-1-2-2-2-4.500a3.600 3.600 0 1 0 2-5.600A3.500 3.500 0 0 0 8 .5Z'];
  const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SN = ['スペード', 'ハート', 'ダイヤ', 'クラブ'];
  const suitSvg = (s) => '<svg viewBox="0 0 16 16"><path d="' + SUIT[s] + '"/></svg>';
  /** 札の絵。o: { cls, key }。key があれば押せる */
  function card(c, o) {
    o = o || {}; if (c === null || c === undefined || c < 0) return '<span class="ct ' + (c === -1 ? 'back ' : 'none ') + (o.cls || '') + '"></span>';
    const s = Math.floor(c / 13), red = s === 1 || s === 2, a = SN[s] + 'の' + RANK[c % 13];
    return (o.key !== undefined ? '<button data-k="' + o.key + '" aria-label="' + a + '"' : '<span aria-label="' + a + '"') + ' class="ct' + (red ? ' red' : '') + ' ' + (o.cls || '') + '">' + RANK[c % 13] + suitSvg(s) + (o.key !== undefined ? '</button>' : '</span>');
  }
  const cname = (c) => SN[Math.floor(c / 13)] + 'の' + RANK[c % 13];
  const btn = (attr, v, label, sel) => '<button class="opt-btn' + (sel ? ' sel' : '') + '" data-' + attr + '="' + v + '">' + label + '</button>';

  function page(g, max) {
    const many = max > 2, el = document.createElement('div'); el.style.display = 'contents';
    const toggles = g.options.map((o) => '<div class="rule-card"><div class="rule-head"><div><span class="rule-name">' + o.name + '</span>' + (o.tag ? ' <span class="rule-tag std">' + o.tag + '</span>' : '') + '</div><button class="toggle" data-opt="' + o.key + '" aria-label="' + o.name + 'の有効・無効"></button></div><p class="rule-desc">' + o.desc + '</p></div>').join('');
    el.innerHTML = `
<div class="screen" id="menu">
  <p class="menu-title-en"><span>${g.en}</span></p>
  <h1 class="menu-title">${g.title}</h1>
  <p class="menu-sub">${g.sub}</p>
  <p class="section-label" data-icon="gamepad">あそびかた</p>
  <div class="opt-row" id="mode-row">${btn('mode', 'cpu', 'CPUと対戦', 1)}${btn('mode', 'online', 'オンライン対戦' + (many ? '<small>（2〜' + max + '人）</small>' : ''))}</div>
  <div id="online-block" class="hidden">
    <p class="section-label" data-icon="globe">オンライン対戦</p>
    <div class="online-box">
      <button class="join-btn" id="quick-btn" style="width:100%;padding:14px;" data-icon="dice">野良マッチで対戦相手を探す</button>
      <input class="code-input" id="quick-pass" maxlength="12" placeholder="あいことば（任意）" autocomplete="off" style="letter-spacing:normal;font-size:13px;" />
      <p class="online-note" style="margin:0;">あいことば無しなら誰とでも、入れると同じあいことばの人とだけマッチします。${many ? '1人目が来てから20秒のあいだに集まった人数で始まります。' : ''}</p>
      <div style="height:1px;background:rgba(74, 53, 36, 0.24);margin:4px 0;"></div>
      <button class="join-btn" id="host-btn" style="width:100%;padding:14px;" data-icon="key">部屋を作って友達を招待する</button>
      <div class="join-row">
        <input class="code-input" id="join-code" maxlength="4" inputmode="numeric" pattern="[0-9]*" placeholder="数字4ケタ" autocomplete="off" />
        <button class="join-btn" id="join-btn">参加する</button>
      </div>
      <div class="online-status hidden" id="online-status"></div>
      <p class="online-note">部屋を作ると数字4ケタの部屋コードが出ます。${many ? 'あいている席にはCPUが入ります。だれかが途中で抜けたときも、CPUが代わりに続けます。' : ''}設定とCPUの強さは、部屋を作った側（野良マッチでは先に待っていた側）のものを使います。※回線によっては、つながらないことがあります。</p>
    </div>
  </div>
  <p class="section-label" data-icon="cpu">CPUの強さ</p>
  <div class="opt-row" id="level-row">${g.levels.map((t, i) => btn('level', i + 1, t, i === 1)).join('')}</div>
  ${g.seats ? '<p class="section-label" data-icon="cpu">遊ぶ人数（あなたをふくむ）</p><div class="opt-row" id="seat-row">' + g.seats.map((n) => btn('seat', n, n + '人', n === g.engine.n)).join('') + '</div>' : ''}
  ${toggles ? '<p class="section-label" data-icon="target">設定</p>' + toggles : ''}
  <button class="start-btn" id="start-btn" data-icon="play:17"><span>ゲームスタート</span></button>
  <a class="home-link" href="/" target="_top">← ボドゲ広場へもどる</a>
</div>
<div class="screen hidden" id="game">
  <div class="banner" id="banner"></div>
  <div class="ctable" id="board"></div>
  <div class="ct-act" id="acts"></div>
  <div class="hand" id="hand"></div>
  <p class="side-note" id="side-note"></p>
  <div class="quit-row">
    <button class="icon-btn" id="sfx-btn" title="音"></button>
    <button class="quit-btn" id="quit-btn" data-icon="back:15"><span>メニューにもどる</span></button>
  </div>
</div>
<div class="overlay hidden" id="sum-ov"><div class="result-box"><p class="result-title" id="sum-title"></p><div id="sum-body"></div><div class="result-btns"><button class="r-btn primary" id="sum-btn">つぎへ</button></div></div></div>
<div class="overlay hidden" id="overlay"><div class="result-box">
  <p class="result-title" id="result-title"></p><div class="result-detail" id="result-detail"></div>
  <div class="result-btns">
    <button class="r-btn primary" id="retry-btn">もう一度あそぶ</button>
    <button class="r-btn ghost" id="menu-btn">メニューにもどる</button>
  </div>
</div></div>`;
    document.body.prepend(el);
  }

  global.BGCards = function (g) {
    const E = g.engine, MAX = g.seats ? Math.max(...g.seats) : g.maxPlayers || E.n, count = (o) => (g.seats && g.seats.includes(o.n) ? o.n : E.n); let N = E.n, seatN = E.n;   // N：いまの対局の席の数。人数を選べないゲームでは、いつも E.n
    g.options = g.options || []; page(g, MAX);
    const sfx = (n, a) => { try { bgSfx.play(n, a); } catch (e) { /* 音が出ないだけ */ } };
    let set = {}, opt = {}, log = [], S = null, me = 0, mode = 'cpu', level = 2, phase = 'menu', epoch = 0, net = null, over = null;
    const party = global.BodogeParty;   // 読み込んであるゲームだけ、合図の帯と紙吹雪が出る
    if (party) { const b = document.createElement('button'); b.className = 'quit-btn'; b.id = 'party-btn'; $('quit-btn').before(b); b.parentNode.style.flexWrap = 'wrap'; b.style.whiteSpace = $('quit-btn').style.whiteSpace = 'nowrap'; party.button(b); }
    let sel = [], queue = [], holding = false, holdT = 0, sent = false, cpuT = 0, autoT = 0, idleT = 0, summed = false, auth = null, liveAt = 0, winK = null, winAt = 0;   // auth: 部屋の主が決めた最新の局面（画面の S は、見せる間のぶん遅れる）
    let seats = [], seatOf = {}, names = [];                  // seats[p]: 'me' | 'cpu' | 'net'
    for (const o of g.options) set[o.key] = !!o.def;
    const online = () => mode === 'online', boss = () => !online() || !!(net && net.isHost), shown = (id) => !$(id).classList.contains('hidden');
    const acts = () => (phase === 'play' && !holding && !queue.length ? E.actors(S) : []);
    const can = () => !sent && acts().includes(me);
    const ctx = () => ({ S, me, sel, can: can(), names, holding, phase, over, opt, online: online(), rel: (p) => (p - me + N) % N, card, cname, suitSvg });

    function draw() {
      const x = ctx(); $('board').innerHTML = g.board(x); $('hand').innerHTML = g.hand(x); $('hand').classList.toggle('hidden', !$('hand').innerHTML);
      $('acts').innerHTML = (g.acts(x) || []).map((b) => '<button class="ctl-btn' + (b.go ? ' go' : '') + '" data-k="' + b.k + '"' + (b.off ? ' disabled' : '') + '><span>' + b.t + '</span></button>').join('');
      const b = $('banner'); b.textContent = phase === 'over' ? 'おわりました' : g.say(x); b.className = 'banner ' + (x.can ? 'good' : ''); $('side-note').textContent = (g.note && g.note(x)) || '';
    }
    function press(k) {
      if (!can()) return; const r = g.press(ctx(), k); if (!r) return;
      if (r.bad) { sfx('bad'); const b = $('banner'); b.textContent = r.bad; b.className = 'banner bad ' + (b.classList.contains('nudge') ? 'nudge2' : 'nudge'); return; }   // 同じ注意が続いても、押すたびにゆれて分かる
      if (r.sel) { sel = r.sel; sfx('pick'); draw(); return; }
      play(r.move);
    }
    for (const id of ['board', 'hand', 'acts']) $(id).addEventListener('click', (e) => { const el = e.target.closest('[data-k]'); if (el && !el.disabled) press(el.dataset.k); else if (holding && !shown('sum-ov')) release(); });

    /* ── 手を進める ── */
    function play(m) {                                        // 自分の手
      if (!E.ok(S, me, m)) { sfx('bad'); return; }
      sel = [];
      if (boss()) commit(me, m); else { sent = true; net.send({ t: 'req', m, n: log.length }); draw(); setTimeout(((e, n) => () => { if (e === epoch && sent && log.length === n) { sent = false; draw(); } })(epoch, log.length), 4000); }
    }
    /** 部屋の主が、順番を決めて全員に配る */
    function commit(p, m) { if (p >= 0 && !(E.actors(auth).includes(p) && E.ok(auth, p, m))) return; auth = E.apply(auth, p, m); if (online()) net.broadcast({ t: 'mv', p, m, n: log.length + queue.length }); take(p, m); }
    function take(p, m) { queue.push([p, m]); pump(); }
    function pump() {
      while (queue.length && !holding && phase === 'play') {
        const [p, m] = queue.shift(), was = S; if (p >= 0 && !E.ok(S, p, m)) { if (online() && !boss()) broken('通信がずれました', 'おたがいの画面が食いちがったため、ここで終わりにします。'); continue; }
        log.push([p, m]); S = E.apply(S, p, m); if (p === me || !E.actors(S).includes(me)) sent = false; if (!g.keepSel) sel = []; else sel = g.keepSel(sel, S, me);
        const so = g.sound ? g.sound(was, S, p, m, me) : 'place'; if (so) sfx(so);
        if (party && g.cheer) { const c = g.cheer(ctx(), was, p, m); if (c) party.cut(Object.assign({ near: $('board') }, c)); }
        const r = E.over(S), ms = r ? Math.max(900, g.hold(S, was) || 0) : g.hold(S, was) || 0;
        if (ms) { holding = true; const e = epoch; clearTimeout(holdT); draw(); holdT = setTimeout(() => { if (e === epoch) release(); }, ms); return; }
      }
      after();
    }
    function release() {                                      // 見せる間が終わったら、点数表があれば出し、次へ
      if (!holding) return; clearTimeout(holdT);
      const sum = !summed && g.summary && g.summary(ctx());
      if (sum && !E.over(S)) { summed = true; $('sum-title').textContent = sum.title; $('sum-body').innerHTML = sum.html; $('sum-ov').classList.remove('hidden'); const e = epoch; holdT = setTimeout(() => { if (e === epoch) release(); }, online() ? 12000 : 600000); return; }
      summed = false; $('sum-ov').classList.add('hidden'); holding = false; pump();
    }
    $('sum-btn').addEventListener('click', () => { sfx('pick'); release(); });
    /** CPUに手を聞く。まれな局面で計算が失敗しても、考え直して、対局を止めない */
    function ask(p, lv) { for (const l of [lv, lv, 2, 1]) try { return E.think(S, p, l, opt); } catch (e) { console.warn('cpu', e); } return E.think(S, p, 1, opt); }
    function after() {
      if (phase !== 'play') return; const r = E.over(S); if (r) { finish(r); return; }
      draw(); clearTimeout(cpuT); clearTimeout(autoT); clearTimeout(idleT); if (!boss()) return;
      const e = epoch, n = log.length, live = (f) => () => { if (e === epoch && phase === 'play' && n === log.length && !queue.length) { if (holding) return; f(); } };
      const a = E.auto && E.auto(S); if (a && a.key !== undefined) { if (winK !== a.key) { winK = a.key; winAt = Date.now() + a.ms; } autoT = setTimeout(live(() => { liveAt = 0; commit(-1, a.m); }), Math.max(0, winAt - Date.now())); } else if (a) { autoT = setTimeout(live(() => { liveAt = 0; commit(-1, a.m); }), a.ms); return; }
      const A = E.actors(S), bots = A.filter((p) => seats[p] === 'cpu');
      if (bots.length) { const p = bots[Math.floor(Math.random() * bots.length)], w = () => (g.wait ? g.wait(level, S, p) : 650); let ms; if (g.live) { if (!liveAt) liveAt = Date.now() + w(); ms = Math.max(120, liveAt - Date.now()); } else ms = w(); cpuT = setTimeout(live(() => { liveAt = 0; const m = ask(p, level); if (m !== null && m !== undefined) commit(p, m); else after(); }), ms); }
      const far = A.filter((p) => seats[p] === 'net'); if (far.length && !g.live) idleT = setTimeout(live(() => { for (const p of far) if (E.actors(S).includes(p)) commit(p, ask(p, 2)); }), 60000);   // 1分動かない人の番は、1回だけ代わりに進める
    }
    function table(r) {
      return '<table class="sumtable"><tr><th></th><th>' + (g.unit || '点') + '</th></tr>' + r.rank.map((k, p) => [k, p]).sort((a, b) => a[0] - b[0]).map(([k, p]) => '<tr' + (p === me ? ' class="me"' : '') + '><td>' + (k + 1) + '位 ' + esc(names[p]) + '</td><td>' + r.score[p] + '</td></tr>').join('') + '</table>';
    }
    function finish(r) {
      phase = 'over'; over = r; clearTimeout(cpuT); clearTimeout(autoT); clearTimeout(idleT); $('sum-ov').classList.add('hidden'); draw();
      const mine = r.rank[me], tie = r.rank.filter((k) => k === 0).length === N;
      $('result-title').textContent = tie ? '引き分け' : g.title2 ? g.title2(r, me) : mine === 0 ? 'あなたの勝ち！' : N > 2 ? mine + 1 + '位でした' : 'あなたの負け…';
      $('result-detail').innerHTML = g.finalHtml ? g.finalHtml(r, ctx(), table) : table(r);
      if (party && !tie) party.confetti($('overlay'), mine === 0 ? 60 : 24); BGP2P.result(net, online()); $('overlay').classList.remove('hidden'); sfx(tie ? 'collect' : mine === 0 ? 'win' : 'bad'); if (later) setTimeout(() => { const d = later; later = null; if (d && phase === 'over') onData(d); }, 1500);
    }

    /* ── 開始 ── */
    function begin(o, mySeat, kinds) {
      if (party) party.clear();
      epoch++; for (const t of [cpuT, autoT, holdT, idleT]) clearTimeout(t); opt = o; N = count(o); me = mySeat; seats = kinds; let k = 0;
      names = kinds.map((x, p) => (p === mySeat ? 'あなた' : x === 'cpu' ? 'CPU' + (kinds.filter((y) => y === 'cpu').length > 1 ? ' ' + 'ABCDE'[k++] : '') : MAX > 2 ? 'プレイヤー' + (kinds.slice(0, p + 1).filter((y) => y !== 'cpu').length) : '相手'));
      log = []; queue = []; sel = []; holding = false; sent = false; summed = false; over = null; later = null; S = auth = E.start(opt); liveAt = 0; winK = null; phase = 'play';
      for (const i of ['overlay', 'sum-ov', 'menu']) $(i).classList.add('hidden'); $('game').classList.remove('hidden'); sfx('deal'); after();
    }
    const newOpt = () => { const o = { seed: Math.floor(Math.random() * 2 ** 31) }; for (const x of g.options) o[x.key] = set[x.key]; if (g.seats) o.n = seatN; return o; };
    function localStart() { const o = newOpt(); begin(o, 0, Array.from({ length: count(o) }, (_, p) => (p ? 'cpu' : 'me'))); }
    function backToMenu() {
      if (party) party.clear();
      epoch++; for (const t of [cpuT, autoT, holdT, idleT]) clearTimeout(t); clearQuick(); phase = 'menu'; queue = []; holding = false; later = null; if (net) { try { net.close(); } catch (e) { /* noop */ } net = null; }
      for (const i of ['overlay', 'sum-ov', 'game', 'online-status']) $(i).classList.add('hidden'); $('menu').classList.remove('hidden'); resume.clear();
    }
    function syncMenu() {
      for (const [r, a, v] of [['mode-row', 'mode', mode], ['level-row', 'level', String(level)]].concat(g.seats ? [['seat-row', 'seat', String(seatN)]] : [])) [...$(r).children].forEach((x) => x.classList.toggle('sel', x.dataset[a] === v));
      document.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('on', set[b.dataset.opt])); $('online-block').classList.toggle('hidden', !online()); $('start-btn').classList.toggle('hidden', online());
    }
    $('mode-row').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) { mode = b.dataset.mode; syncMenu(); sfx('pick'); } });
    $('level-row').addEventListener('click', (e) => { const b = e.target.closest('[data-level]'); if (b) { level = +b.dataset.level; syncMenu(); sfx('pick'); } });
    if (g.seats) $('seat-row').addEventListener('click', (e) => { const b = e.target.closest('[data-seat]'); if (b) { seatN = +b.dataset.seat; syncMenu(); sfx('pick'); } });
    document.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => { set[b.dataset.opt] = !set[b.dataset.opt]; syncMenu(); sfx('pick'); }));
    $('start-btn').addEventListener('click', localStart); $('menu-btn').addEventListener('click', backToMenu); $('quit-btn').addEventListener('click', backToMenu);
    $('retry-btn').addEventListener('click', () => { if (!online()) { localStart(); return; } if (boss() && net && net.activeGuests().length) startRoom(); else backToMenu(); });

    /* ── オンライン ── */
    function showStatus(html) { const s = $('online-status'); s.classList.remove('hidden'); s.innerHTML = html; }
    function broken(title, detail) { if (phase === 'over') return; epoch++; phase = 'over'; queue = []; holding = false; $('sum-ov').classList.add('hidden'); $('result-title').textContent = title; $('result-detail').textContent = detail; draw(); BGP2P.result(null, true); $('overlay').classList.remove('hidden'); if (net) { try { net.close(); } catch (e) { /* noop */ } net = null; } }
    let quickT = null, quickEnd = 0, quick = false, later = null; function clearQuick() { clearInterval(quickT); quickT = null; quickEnd = 0; }
    function cancelBtn() { const b = $('cancel-btn'); if (b) b.addEventListener('click', () => { clearQuick(); if (net) { net.close(); net = null; } $('online-status').classList.add('hidden'); }); }
    function lobby() {
      if (!net || !net.isHost || phase !== 'menu') return; const n = net.activeGuests().length;
      if (MAX === 2 && n) { startRoom(); return; }
      const url = new URL(location.href); if (net.code) url.searchParams.set('room', net.code);
      showStatus((quick ? '' : '部屋コード <span class="room-code">' + esc(net.code) + '</span><br />友達はこの数字4ケタを「参加する」に入力してね。<br /><button class="copy-btn" id="copy-btn">招待URLをコピー</button><br />')
        + (MAX > 2 ? '参加人数: <b>' + (n + 1) + '人</b>（最大' + MAX + '人・あいた席はCPU）<br />' : '') + (n ? (quickEnd ? 'あと' + Math.max(0, Math.ceil((quickEnd - Date.now()) / 1000)) + '秒で、この人数ではじめます<br />' : '') + '<button class="copy-btn" id="start-online-btn">この人数ではじめる</button>' : quick ? '対戦相手を待っています…（このままお待ちください）' : '友達が来るのを待っています…') + (quick ? ' <button class="copy-btn" id="cancel-btn">さがすのをやめる</button>' : ''));
      const c = $('copy-btn'), s = $('start-online-btn'); cancelBtn(); if (s) s.addEventListener('click', startRoom);
      if (c) c.addEventListener('click', () => navigator.clipboard?.writeText(url.toString()).then(() => { c.textContent = 'コピーしました！'; }, () => { /* 手でコピーしてもらう */ }));
      if (quick && n && !quickT) { quickEnd = Date.now() + 20000; quickT = setInterval(() => { if (!net || phase !== 'menu') { clearQuick(); return; } if (!net.activeGuests().length) { clearQuick(); lobby(); return; } if (Date.now() >= quickEnd || net.activeGuests().length >= MAX - 1) startRoom(); else lobby(); }, 1000); }
    }
    function startRoom() {
      if (!net || !net.isHost) return; const gs = net.activeGuests(); if (!gs.length) return; clearQuick(); net.lock();
      const o = newOpt(); if (g.seats) o.n = Math.max(seatN, gs.length + 1);   // 選んだ人数より多く集まったら、席をふやす
      const pos = g.seatsFor ? g.seatsFor(gs.length + 1, o) : Array.from({ length: gs.length + 1 }, (_, i) => i), kinds = Array(count(o)).fill('cpu'); seatOf = {}; pos.forEach((p) => { kinds[p] = 'net'; });
      gs.forEach((gi, k) => { seatOf[gi] = pos[k + 1]; net.sendToGuest(gi, { t: 'init', opt: o, you: pos[k + 1], kinds }); });
      begin(o, pos[0], kinds.map((x, p) => (p === pos[0] ? 'me' : x)));
    }
    function onGuest(gi, d) { const p = seatOf[gi]; if (!d || typeof d !== 'object' || p === undefined || phase !== 'play') return; if (d.t === 'req' && d.m !== undefined) { let ok = false; try { ok = E.actors(auth).includes(p) && E.ok(auth, p, d.m); } catch (e) { /* でたらめな通信は無視する */ } if (ok) commit(p, d.m); else net.sendToGuest(gi, { t: 'no' }); } }
    function onLeave(gi) { const p = seatOf[gi]; if (phase === 'menu') { lobby(); return; } if (p === undefined) return; if (MAX === 2) { if (phase === 'play') broken('接続が切れました', '相手との通信が切れてしまいました。メニューから入り直してください。'); else BGP2P.result(net, true); return; } net.broadcast({ t: 'left', p }); left(p); }
    function left(p) { if (phase === 'over') { BGP2P.result(net, true); return; } if (seats[p] !== 'net') return; seats[p] = 'cpu'; names[p] += '（CPU）'; if (boss() && !net.activeGuests().length) { broken('ほかの人がみんな抜けました', '続けるときは、メニューから入り直してください。'); return; } pump(); }
    function onData(d) {                                      // 参加した側
      if (!d || typeof d !== 'object') return;
      if (d.t === 'init') {
        const o = d.opt; if (!o || !Number.isInteger(o.seed) || (g.seats && o.n !== undefined && !g.seats.includes(o.n)) || g.options.some((x) => typeof o[x.key] !== 'boolean') || !Array.isArray(d.kinds) || d.kinds.length !== count(o) || d.kinds[d.you] !== 'net') return;
        if (phase === 'play') { later = d; return; } begin(o, d.you, d.kinds.map((x, p) => (p === d.you ? 'me' : x === 'net' ? 'net' : 'cpu'))); return;
      }
      if (phase !== 'play') return;
      if (d.t === 'no') { sent = false; draw(); return; }
      if (d.t === 'left' && Number.isInteger(d.p)) { left(d.p); return; }
      if (d.t === 'mv') { if (later) return; if (d.n !== log.length + queue.length || !(Number.isInteger(d.p) && d.p >= -1 && d.p < N)) { broken('通信がずれました', 'おたがいの画面が食いちがったため、ここで終わりにします。'); return; } take(d.p, d.m); }
    }
    const guestSide = {
      onConnect() { showStatus('参加しました！始まるのを待っています…'); },
      onData,
      onClose() { if (!online()) return; if (phase === 'menu') showStatus('部屋との接続が切れました。'); else if (phase === 'over') BGP2P.result(net, true); else broken('接続が切れました', '部屋を作った人との通信が切れてしまいました。メニューから入り直してください。'); },
      onError(e) { showStatus('' + BGP2P.errorText(e)); },
    };
    const hostSide = {
      onReady() { lobby(); },
      onGuestJoin() { lobby(); },
      onGuestLeave: onLeave,
      onGuestData: onGuest,
    };
    function openNet(f, q) { clearQuick(); if (net) { try { net.close(); } catch (e) { /* noop */ } } quick = q; seatOf = {}; net = f(); }
    function join(code) { if (!/^\d{4}$/.test(code)) { showStatus('数字4ケタを入れてください。'); return; } openNet(() => BGP2P.join(g.id, code, guestSide), false); showStatus('つないでいます…'); }
    $('host-btn').addEventListener('click', () => { openNet(() => BGP2P.hostMulti(g.id, MAX - 1, Object.assign({}, guestSide, hostSide)), false); showStatus('部屋を作っています…'); });
    $('join-btn').addEventListener('click', () => join($('join-code').value.trim()));
    $('quick-btn').addEventListener('click', () => openNet(() => BGP2P.quickMatchMulti(g.id, $('quick-pass').value.trim(), MAX - 1, Object.assign({}, guestSide, hostSide, { onSearch(t) { showStatus(t + '<br /><button class="copy-btn" id="cancel-btn">さがすのをやめる</button>'); cancelBtn(); }, onMatched() { /* 席は、始まるときに決まる */ }, onHosting() { lobby(); } })), true));

    /* ── 途中から再開する（CPU戦だけ） ── */
    const resume = BodogeResume(g.id, {
      snapshot() { return online() || phase !== 'play' || g.live ? null : { opt, set, log, level }; },
      restore(s) {
        if (!s || !s.opt || !Number.isInteger(s.opt.seed) || (g.seats && s.opt.n !== undefined && !g.seats.includes(s.opt.n)) || !Array.isArray(s.log) || s.log.length > 5000 || !(s.level >= 1 && s.level <= g.levels.length)) return false;
        let T = E.start(s.opt); for (const x of s.log) { if (!Array.isArray(x) || (x[0] >= 0 && !(E.actors(T).includes(x[0]) && E.ok(T, x[0], x[1])))) return false; T = E.apply(T, x[0], x[1]); } if (E.over(T)) return false;
        for (const o of g.options) if (s.set && typeof s.set[o.key] === 'boolean') set[o.key] = s.set[o.key]; level = s.level | 0; mode = 'cpu'; syncMenu(); seatN = count(s.opt); syncMenu(); begin(s.opt, 0, Array.from({ length: seatN }, (_, p) => (p ? 'cpu' : 'me'))); log = s.log; S = auth = T; after(); return true;
      },
    });
    resume.watch();
    const room = new URLSearchParams(location.search).get('room');
    if (room && /^\d{4}$/.test(room)) { mode = 'online'; syncMenu(); $('join-code').value = room; join(room); } else { syncMenu(); resume.restore(); }
    function paintSfx() { const off = bgSfx.muted(), b = $('sfx-btn'); bgSetIcon(b, off ? 'mute' : 'sound', 17); b.title = off ? '音を出す' : '音を消す'; b.classList.toggle('off', off); }
    $('sfx-btn').addEventListener('click', () => { bgSfx.toggle(); paintSfx(); }); document.addEventListener('pointerdown', () => { try { bgSfx.arm(); } catch (e) { /* noop */ } }, { once: true }); paintSfx();
    global.__cards = { id: g.id, E, state: () => ({ S, me, phase, log, opt, over, seats, holding, sent, names, queue: queue.length }), can, think: (l) => E.think(S, me, l || 2, opt), play: (m) => play(m), release };
  };
  /** いつも同じ並びになる乱数 */
  global.BGRand = function (seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  global.BGShuffle = function (seed) { const r = global.BGRand(seed), a = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
})(typeof window !== 'undefined' ? window : globalThis);
