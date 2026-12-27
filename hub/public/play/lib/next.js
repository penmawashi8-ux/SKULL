// 対局が終わったあと、結果の画面の下に「つぎに遊ぶなら」を2つ出す。
// どのゲームも結果は #overlay の中の箱に出るので、それが開いたのを見て足す。
// 中身は next.json（scripts/build-next.mjs が作る）。読めなければ何も出さない。
(function () {
  'use strict';
  var ov = document.getElementById('overlay');
  if (!ov || !window.MutationObserver) return;
  var id = location.pathname.split('/').filter(Boolean)[1], data = null, asked = false;

  var css = document.createElement('style');
  css.textContent =
    '#overlay{overflow-y:auto}#overlay>div{margin:auto}' +
    '.nx{margin-top:16px;padding-top:12px;border-top:1px solid rgba(74,53,36,.25);text-align:left}' +
    '.nx-t{font-size:11px;font-weight:700;color:#5c4733;margin:0 0 7px;text-align:center}' +
    '.nx-r{display:flex;gap:8px}' +
    '.nx a{flex:1 1 0;min-width:0;display:block;padding:8px 9px;border:1.5px solid #4a3524;border-radius:12px;background:#fffaf0;color:#4a3524;text-decoration:none;-webkit-tap-highlight-color:transparent}' +
    '.nx a:active{background:#ffe9b0}' +
    '.nx b{display:flex;align-items:center;gap:6px;font-size:12px;line-height:1.3}' +
    '.nx img{width:26px;height:26px;border-radius:50%;flex-shrink:0}' +
    '.nx small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:10px;line-height:1.5;color:#5c4733;margin-top:4px}';
  document.head.appendChild(css);

  function shown(e) { return !!e && !e.classList.contains('hidden') && e.offsetWidth > 0; }
  /** まだ続きがある途中の結果（連戦の途中など）では出さない */
  function between() {
    var r = document.getElementById('retry-btn');
    return shown(document.getElementById('next-round-btn')) || (shown(r) && /^(次の|つぎの|相手を待)/.test(r.textContent.trim()));
  }
  function recent() {
    try { var a = JSON.parse(localStorage.getItem('bgc:recent-games') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function pick() {
    var old = recent(), all = (data && data[id]) || [];
    var fresh = all.filter(function (x) { return old.indexOf(x[0]) < 0; });
    return fresh.concat(all.filter(function (x) { return old.indexOf(x[0]) >= 0; })).slice(0, 2);
  }
  function draw() {
    var box = ov.firstElementChild, was = ov.querySelector('.nx');
    if (was) was.remove();
    if (!box || ov.classList.contains('hidden') || between()) return;
    var list = pick();
    if (!list.length) return;
    var el = document.createElement('div'), row = document.createElement('div'), t = document.createElement('p');
    el.className = 'nx'; row.className = 'nx-r'; t.className = 'nx-t'; t.textContent = 'つぎに遊ぶなら';
    list.forEach(function (x) {
      var a = document.createElement('a'), b = document.createElement('b'), i = document.createElement('img'), n = document.createElement('span'), s = document.createElement('small');
      a.href = '/games/' + x[0]; a.target = '_top';          // ゲームのページの枠の中でも、ページごと移る
      i.src = '/icons/' + x[0] + '.svg'; i.alt = ''; i.onerror = function () { i.remove(); };
      n.textContent = x[1]; s.textContent = x[2];
      b.appendChild(i); b.appendChild(n); a.appendChild(b); a.appendChild(s); row.appendChild(a);
    });
    el.appendChild(t); el.appendChild(row); box.appendChild(el);
  }
  function load() {
    if (data || asked) return;
    asked = true;
    fetch('/play/lib/next.json').then(function (r) { return r.json(); }).then(function (d) {
      data = d;
      // 結果が出てから時間がたって足すと、ボタンの位置が動いて押しまちがえる。遅れたら今回は出さない
      if (up && Date.now() - upAt < 250) draw();
    }).catch(function () { asked = false; });
  }
  function open() { if (data) draw(); else load(); }
  var up = false, upAt = 0;
  function look() {
    var now = !ov.classList.contains('hidden');
    if (now === up) return;
    up = now; upAt = Date.now();
    // 結果の文字とボタンが決まってから足す
    if (now) setTimeout(open, 0); else { var w = ov.querySelector('.nx'); if (w) w.remove(); }
  }
  new MutationObserver(look).observe(ov, { attributes: true, attributeFilter: ['class'] });
  look();
  setTimeout(load, 1200);          // 遊んでいるあいだに読んでおく
})();
