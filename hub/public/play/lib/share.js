// 結果画面に「シェア」ボタンを足す。
//
// 遊び終わった瞬間がいちばん人に言いたくなるところなのに、
// その場に外へ持ち出す口が無かった。スコアを出した人がそのまま
// 貼れるようにする。
//
// ページ側に書き足すものは無い。結果画面の見出し（#result-title）と
// 本文（#result-text）、それにページの題から文章を組み立てる。
// 1本ずつ文面を書くと、ゲームを足すたびに書き忘れるため。
//
// 送り先はスマホなら端末の共有（LINEやXなど何でも選べる）、
// PCならXの投稿画面。URLは遊んだページではなく紹介ページ（/games/<id>）。
// 記事の中（iframe）で遊んでいても、貼られるのは人が読めるページになる。
(function () {
  'use strict'

  var ORIGIN = 'https://boardgamecat.com'

  var CSS = [
    '.bgs-row{margin-top:10px;}',
    '.bgs-btn{width:100%;padding:12px;border-radius:13px;cursor:pointer;font-family:inherit;',
    '  font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:7px;',
    '  background:var(--card,#fffaf0);color:var(--ink,#4a3524);',
    '  border:2.5px solid var(--ink,#4a3524);box-shadow:3px 3px 0 rgba(74,53,36,0.3);}',
    '.bgs-btn:active{transform:translate(2px,2px);box-shadow:0 0 0;}',
    '.bgs-done{font-size:12px;text-align:center;margin-top:7px;color:var(--ink-mid,#5c4733);}',
  ].join('\n')

  /** /play/<id>/ から、人に見せる紹介ページのURLを作る。 */
  function gameUrl() {
    var m = location.pathname.match(/\/play\/([^/]+)\//)
    return m ? ORIGIN + '/games/' + m[1] : ORIGIN
  }

  /** ページの題から、ゲームの名前だけ取り出す（「マインスイーパ｜ボドゲ広場」→「マインスイーパ」）。 */
  function gameName() {
    return (document.title || '').split('｜')[0].trim()
  }

  /** 結果画面の見出しと本文から、そのまま貼れる文章を作る。 */
  function buildText() {
    var t = (document.getElementById('result-title') || {}).textContent || ''
    var b = (document.getElementById('result-text') || {}).textContent || ''
    t = t.replace(/\s+/g, ' ').trim()
    b = b.replace(/\s+/g, ' ').trim()
    var name = gameName()
    var head = name ? name + ' ' + t : t
    return (b ? head + '\n' + b : head) + '\n#ボドゲ広場'
  }

  function share(text, url) {
    if (navigator.share) {
      // スマホ。LINEでもXでも、端末が出す一覧から選べる
      return navigator.share({ text: text, url: url }).catch(function () {})
    }
    var u = 'https://x.com/intent/post?text=' + encodeURIComponent(text)
          + '&url=' + encodeURIComponent(url)
    window.open(u, '_blank', 'noopener')
    return Promise.resolve()
  }

  function init() {
    var overlay = document.getElementById('overlay')
    var result = overlay && overlay.querySelector('.result')
    var row = result && result.querySelector('.result-row')
    // 結果の見出しと本文がそろっている画面だけ。札ゲームの結果表には出さない
    if (!row || !document.getElementById('result-title') || !document.getElementById('result-text')) return

    var style = document.createElement('style')
    style.textContent = CSS
    document.head.appendChild(style)

    var wrap = document.createElement('div')
    wrap.className = 'bgs-row'
    var btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'bgs-btn'
    btn.id = 'bgs-btn'
    btn.innerHTML = (window.bgIcon ? window.bgIcon('share', 16) : '') + '<span>この結果をシェア</span>'
    wrap.appendChild(btn)
    row.parentNode.insertBefore(wrap, row.nextSibling)

    btn.addEventListener('click', function () {
      share(buildText(), gameUrl())
    })
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
