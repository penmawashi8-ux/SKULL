/* 記事ページ（/games/xxx）の iframe に埋め込まれたとき、
 * 枠の高さを「中身がちょうど収まる高さ」にしてもらう。
 *
 * もとは枠の高さが 68dvh 固定だった。スマホだとこれが 450px 前後にしかならず、
 * 盤がはみ出して下が切れる。切れたぶんは枠の中をスクロールすれば見えるが、
 * ページ側のスクロールと取り合いになって、指で触ると画面全体が動いてしまう。
 * 実測（幅390px）で21ゲーム中15ゲームがはみ出していた。
 *
 * そこで中身の高さを測って親に伝え、枠そのものを伸ばしてもらう。
 * 枠の中にスクロールが生まれないので、取り合いも起きない。
 *
 *   こちら → 親 : { type: 'bodoge:height', height: 620 }
 *
 * 親が対応していなければ何も起きない（今までどおり 68dvh のまま）。
 * 単独で開いているときは、そもそも何もしない。
 *
 * 高さを vh で決めている盤は無い（min-height:100dvh が body に付いているだけ）。
 * なので「枠の高さ → 中身の高さ」の向きの影響は無く、堂々巡りにはならない。
 * それでも事故が起きないよう上限（MAX）で止めてある。
 */
(function () {
  if (window.self === window.top) return;

  var MIN = 360;
  var MAX = 1000;   // メニューが長いゲーム（大富豪の44種など）はここで頭打ち。
                    // メニューは元から縦に読むものなので、枠の中で送って構わない
  var PAD = 10;     // 下の余白。1px足りずにスクロールが出るのを防ぐ

  document.documentElement.classList.add('in-frame');

  var sent = -1;
  var queued = false;
  var lastAt = 0;

  /** いま出ている画面の下端。表示中の .screen のうち、いちばん下まで使っている位置 */
  function contentHeight() {
    var bottom = 0;
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      // offsetParent が無い＝表示されていない（hidden）
      if (!el.offsetParent) continue;
      var r = el.getBoundingClientRect();
      var b = r.bottom + (window.scrollY || 0);
      if (b > bottom) bottom = b;
    }
    return bottom;
  }

  function send() {
    queued = false;
    var h = contentHeight();
    if (!h) return;
    h = Math.min(MAX, Math.max(MIN, Math.ceil(h) + PAD));
    if (Math.abs(h - sent) < 2) return;
    sent = h;
    try {
      window.parent.postMessage({ type: 'bodoge:height', height: h }, '*');
    } catch (e) { /* 親がいない・弾かれた。黙って諦める */ }
  }

  // 札を動かしている間など、中身は毎フレーム変わる。そのたびに測ると
  // 無駄な再レイアウトを挟むことになるので、120ms に1回までにする。
  function ask() {
    if (queued) return;
    queued = true;
    var wait = Math.max(0, 120 - (Date.now() - lastAt));
    setTimeout(function () {
      lastAt = Date.now();
      requestAnimationFrame(send);
    }, wait);
  }

  // 中身が変わるきっかけ: 画面の切り替え（menu ⇄ game）、盤の描き直し、幅の変化
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(ask);
    ro.observe(document.body);
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) ro.observe(screens[i]);
  }
  new MutationObserver(ask).observe(document.body, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['class'],
  });
  window.addEventListener('resize', ask);
  window.addEventListener('load', ask);

  // Webフォントが届くと行の高さが変わる。読み込み直後だけ、何回か測り直す
  ask();
  [120, 400, 1000, 2500].forEach(function (t) { setTimeout(ask, t); });
})();
