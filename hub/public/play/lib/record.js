// 遊んだ回数・勝った回数・称号を、この端末のブラウザに残す。会員（member/）のときだけ、会員の記録へも送る。
// どのゲームも結果は #overlay に出るので、それが開いたら1回と数える（next.js と同じ見方）。
// 勝ったかどうかは、結果の見出し（#result-title）の言葉で決める。
//   保存の形 bgc:record = { games: { id: { t:名前, n:回数, w:勝ち, b:勝ったいちばん強い相手(1〜3) } }, on:オンライン回数, s:いまの連勝, S:最高の連勝, got: { 称号: 日付 } }
(function (global) {
  'use strict';
  var KEY = 'bgc:record';
  var LEVEL = { 'よわい': 1, 'ふつう': 1, 'つよい': 2, '最強': 3 };
  var SOLO = ['15puzzle', '2048', 'mine', 'sudoku', 'picross', 'hitblow', 'neko', 'solitaire', 'freecell', 'spider', 'pyramid', 'tripeaks', 'yacht', 'blackjack', 'poko-light'];
  var CARDS = ['daifugo', 'babanuki', 'sevens', 'speed', 'shinkei', 'hearts', 'spades', 'napoleon', 'poker', 'daut'];

  function load() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY)), o = { games: {}, on: 0, s: 0, S: 0, got: {} };
      var num = function (v) { return Number.isInteger(v) && v >= 0 ? v : 0; };
      if (!r || typeof r !== 'object') return o;
      for (var id in r.games || {}) { var g = r.games[id]; if (g && /^[\w-]+$/.test(id)) o.games[id] = { t: String(g.t || id).slice(0, 20), n: num(g.n), w: num(g.w), b: num(g.b) }; }
      o.on = num(r.on); o.s = num(r.s); o.S = num(r.S);
      for (var k in r.got || {}) if (typeof r.got[k] === 'string') o.got[k] = r.got[k].slice(0, 10);
      return o;
    } catch (e) { return { games: {}, on: 0, s: 0, S: 0, got: {} }; }
  }
  function sums(r) {
    var a = Object.keys(r.games).map(function (k) { return r.games[k]; });
    var add = function (f) { return a.reduce(function (x, g) { return x + f(g); }, 0); };
    var some = function (ids) { return ids.filter(function (i) { return r.games[i] && r.games[i].w; }).length; };
    return { n: add(function (g) { return g.n; }), w: add(function (g) { return g.w; }), kinds: a.length, best: Math.max.apply(null, [0].concat(a.map(function (g) { return g.b; }))),
      top: a.filter(function (g) { return g.b === 3; }).length, solo: some(SOLO), cards: some(CARDS), on: r.on, S: r.S };
  }
  // [名前, とりかた, いまの数, 目標]
  var TITLES = [
    ['はじめの一歩', '1回遊ぶ', 'n', 1], ['広場のなかま', '10回遊ぶ', 'n', 10], ['広場の常連', '50回遊ぶ', 'n', 50], ['広場のぬし', '200回遊ぶ', 'n', 200],
    ['はじめての1勝', '1回勝つ', 'w', 1], ['勝負師', '10回勝つ', 'w', 10], ['名人', '50回勝つ', 'w', 50],
    ['3連勝', '続けて3回勝つ', 'S', 3], ['7連勝', '続けて7回勝つ', 'S', 7],
    ['つよいに勝った', 'CPU「つよい」に勝つ', 'best', 2], ['最強に勝った', 'CPU「最強」に勝つ', 'best', 3], ['最強ハンター', '3つのゲームで「最強」に勝つ', 'top', 3],
    ['いろいろ遊ぶ人', '5種類のゲームを遊ぶ', 'kinds', 5], ['ゲーム博士', '20種類のゲームを遊ぶ', 'kinds', 20], ['広場めぐり', '50種類のゲームを遊ぶ', 'kinds', 50],
    ['札の使い手', 'トランプの定番10本のうち、5本で勝つ', 'cards', 5], ['ひとり遊びの達人', '1人用のゲーム5本をクリアする', 'solo', 5],
    ['だれかと一緒', 'オンラインで1回遊ぶ', 'on', 1], ['にぎやかな広場', 'オンラインで20回遊ぶ', 'on', 20],
  ];
  function day() { var d = new Date(); return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate(); }

  /** ページの枠と別タブの両方で開いていると、同じ対局が2回届く。5分以内の同じ知らせは1回だけ数える */
  function twice(k, at) {
    try {
      var l = JSON.parse(localStorage.getItem('bgc:told') || '[]');
      if (!Array.isArray(l)) l = [];
      if (l.some(function (x) { return x && x.k === k && Math.abs(at - x.at) < 300000; })) return true;
      l.push({ k: k, at: at });
      localStorage.setItem('bgc:told', JSON.stringify(l.slice(-20)));
    } catch (e) { /* 使えないときは、そのまま数える */ }
    return false;
  }
  function hash(s) { for (var h = 5381, i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  /** 回数から決まる称号をつける。会員の記録を合わせたあとにも使う */
  function award(rec) {
    var s = sums(rec);
    TITLES.forEach(function (t) { if (!rec.got[t[0]] && s[t[2]] >= t[3]) rec.got[t[0]] = day(); });
    return rec;
  }
  function script(src) { return new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ng; document.head.appendChild(s); }); }
  var member = null;
  /** 会員の部品を読む。まだ始めていないときは null */
  function loadMember(page) {
    return member || (member = script('/play/lib/member-config.js').then(function () {
      if (!global.BodogeMemberConfig) return null;
      global.BodogeMemberConfig.page = !!page;
      return script('/play/lib/member.js').then(function () { return global.BodogeMember.ready(); }).then(function () { return global.BodogeMember; });
    }).catch(function () { member = null; return null; }));
  }
  /** 会員なら、少し待ってから記録を送る。しくじっても端末に残り、次のときに送る */
  var timer = 0;
  function later() {
    try { if (!localStorage.getItem('bgc:member')) return; } catch (e) { return; }
    clearTimeout(timer);
    timer = setTimeout(function () { loadMember(false).then(function (m) { if (m && m.on()) return m.sync(); }).catch(function () { /* 次のときに送る */ }); }, 800);
  }

  /** 1局ぶんを足して保存する。返り値 { g: そのゲームの記録, fresh: 新しい称号, solo } 、保存できなければ null */
  function add(id, name, r, mode, level, key) {
    if (key && twice(id + ':' + hash(key), Date.now())) return null;
    var rec = load(), g = rec.games[id] || (rec.games[id] = { t: '', n: 0, w: 0, b: 0 });
    g.t = name; g.n++;
    if (mode === 'online') rec.on++;
    if (r === 'w') {
      g.w++; rec.s++; rec.S = Math.max(rec.S, rec.s);
      if (mode === 'cpu') g.b = Math.max(g.b, level || 0);
    } else if (r === 'l') rec.s = 0;
    var s = sums(rec), fresh = TITLES.filter(function (t) { return !rec.got[t[0]] && s[t[2]] >= t[3]; });
    fresh.forEach(function (t) { rec.got[t[0]] = day(); });
    try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) { return null; }
    later();
    return { g: g, fresh: fresh, line: 'このゲーム ' + g.n + '回' + (g.w ? '・' + (SOLO.indexOf(id) < 0 ? g.w + '勝' : 'クリア' + g.w + '回') : ''),
      got: fresh.length ? '称号「' + fresh[fresh.length - 1][0] + '」' + (fresh.length > 1 ? 'ほか' + (fresh.length - 1) + 'つ' : '') + 'をゲット！' : '' };
  }

  // 別タブで開いて遊んだ6本の結果は、広場と共通の Cookie に置かれている（tellResult.ts）。記録へ移して、Cookie は消す
  var FROM = { bomb: ['bomb', 'BOMB'], buta: ['pig-tail', 'ぶたのしっぽ'], pageone: ['page-one', 'ページワン'], bouryaku: ['coup', '謀略'], poko: ['poko-light', 'ポコっとライト'], gamekeiba: ['keiba', 'バーチャル競馬'] };
  function take() {
    var n = 0;
    try {
      var m = /(?:^|; )bgc_wait=([^;]*)/.exec(document.cookie);
      if (!m) return 0;
      document.cookie = 'bgc_wait=; domain=boardgamecat.com; path=/; max-age=0; secure; samesite=lax';
      m[1].split('~').slice(-60).forEach(function (x) {
        var p = /^([a-z]+)\.([wl-])\.(cpu|online|pvp|-)\.([0-3])\.([0-9a-z]{1,10})\.([0-9a-z]{1,8}|-)$/.exec(x), g = p && FROM.hasOwnProperty(p[1]) && FROM[p[1]];
        if (!g || (p[6] !== '-' && twice(g[0] + ':' + p[6], parseInt(p[5], 36)))) return;
        if (add(g[0], g[1], p[2] === '-' ? '' : p[2], p[3] === 'cpu' || p[3] === 'online' ? p[3] : '', +p[4])) n++;
      });
    } catch (e) { /* 読めないときは何もしない */ }
    return n;
  }
  take();

  global.BodogeRecord = { take: take, load: load, sums: sums, add: add, TITLES: TITLES, award: award, member: loadMember, clear: function () { try { localStorage.removeItem(KEY); } catch (e) { /* 使えないだけ */ } } };

  var ov = document.getElementById('overlay'), title = document.getElementById('result-title');
  var id = location.pathname.split('/').filter(Boolean)[1];
  if (!ov || !title || !id || !global.MutationObserver) return;

  /** 結果の見出しから。w 勝ち・l 負け・'' どちらでもない・null 数えない */
  function judge(t, vs, pvp) {
    if (!t || /接続|切れ|抜け|つなが|見つかり/.test(t)) return null;
    if (/あなた(の組)?の勝ち|あなたが(大富豪|総合優勝)|クリア！|当たりました|そろいました|作りました|できました！|崩せました|見つけた！/.test(t)) return 'w';
    if (!vs || pvp || /引き分け/.test(t)) return '';
    if (id === 'babanuki') return /^あなた/.test(t) ? 'l' : 'w';     // 負けた人だけを決めるゲーム
    return 'l';
  }
  var sel = function (k) { var b = document.querySelector('[data-' + k + '].sel'); return b ? b : null; };
  var shown = function (e) { return !!e && !e.classList.contains('hidden') && e.offsetWidth > 0; };
  // 招待URLから入ったときは、メニューの「遊び方」が変わらないまま始まる
  var invited = /[?&]room=/.test(location.search), up = false;
  // 同じ対局の結果をもう一度開いても数えないための目じるし。hold … 'look' 盤を見に戻った、'keep' クリアのあとも続けている
  var hold = '', last = '';
  var words = function () { return ov.firstElementChild ? title.textContent + (document.getElementById('result-detail') || document.getElementById('result-text') || title).textContent : ''; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (!b) return;
    if (b.dataset.mode || b.id === 'start-btn') invited = false;
    if (/盤を見る/.test(b.textContent)) hold = 'look';
    else if (/続ける|つづける/.test(b.textContent)) hold = 'keep';
    else if (/^(retry-btn|new-btn|newgame-btn|start-btn|menu-btn|quit-btn|next-round-btn)$/.test(b.id)) hold = '';
  }, true);

  function count() {
    var next = document.getElementById('next-round-btn'), again = document.getElementById('retry-btn');
    if (ov.classList.contains('hidden') || shown(next) || (shown(again) && /^(次の|つぎの)/.test(again.textContent.trim()))) return;   // 連戦の途中
    if (hold === 'keep' || (hold === 'look' && words() === last)) return;
    var m = sel('mode'), mode = invited ? 'online' : m ? m.dataset.mode : '';
    var r = judge(title.textContent.replace(/\s+/g, ' ').trim(), !!mode, mode === 'pvp');
    if (r === null) return;
    hold = ''; last = words();
    var lv = sel('level'), level = 0;
    if (lv) for (var k in LEVEL) if (lv.textContent.trim().indexOf(k) === 0) level = LEVEL[k];
    var done = add(id, document.title.split('｜')[0].trim(), r, mode, level);
    if (done) draw(done);
  }
  function draw(done) {
    var box = ov.firstElementChild;
    if (!box) return;
    if (!css.parentNode) document.head.appendChild(css);
    var el = document.createElement('a');
    el.className = 'rcd'; el.href = '/play/record/'; el.target = '_top';
    var line = document.createElement('span');
    line.textContent = done.line;
    if (done.got) {
      var b = document.createElement('b');
      b.textContent = done.got;
      el.appendChild(b);
    }
    var go = document.createElement('u'); go.textContent = '記録を見る';
    el.appendChild(line); el.appendChild(go); box.appendChild(el);
  }
  var css = document.createElement('style');
  css.textContent = '.rcd{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 12px;margin-top:14px;padding:6px;font-size:12px;font-weight:700;line-height:1.6;color:#5c4733;text-decoration:none}' +
    '.rcd b{word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;flex:0 0 100%;text-align:center;padding:5px 8px;margin-bottom:3px;border:2px solid #4a3524;border-radius:10px;background:#ffd23f;color:#4a3524;font-weight:900}';
  function look() {
    var now = !ov.classList.contains('hidden');
    if (now === up) return;
    up = now;
    var old = ov.querySelector('.rcd'); if (old) old.remove();
    if (now) setTimeout(count, 0);   // 結果の文字が決まってから
  }
  new MutationObserver(look).observe(ov, { attributes: true, attributeFilter: ['class'] });
  look();
})(window);
