// あそびかたを、遊んでいる最中でも読めるようにする。
//
// これまでルールの説明はメニュー画面にしか無かった。
// 一度「ゲームスタート」を押すと、途中で「これ何するゲームだっけ」と
// 思っても戻る先が無く、メニューへ戻ると盤が消えてしまう。
// 初めてのゲームほどその状態になりやすい。
//
// そこで、各ページに <template id="rules-body"> であそびかたを置いてもらい、
// このファイルが
//   ・メニュー画面に「あそびかた」ボタン
//   ・遊んでいる画面の右上に「？」ボタン
// の2つを作って、同じ中身を重ねて表示する。盤はそのまま残る。
//
// ページ側に書いてもらうのは template ひとつだけ。
// 見た目（CSS）とボタンの差し込みは全部ここでやる。
(function () {
  'use strict'

  var CSS = [
    '.bgr-sheet{position:fixed;inset:0;z-index:60;display:flex;align-items:center;',
    '  justify-content:center;padding:16px;background:rgba(74,53,36,0.55);}',
    '.bgr-sheet[hidden]{display:none;}',
    '.bgr-panel{width:100%;max-width:480px;max-height:86dvh;display:flex;flex-direction:column;',
    '  background:var(--card,#fffaf0);color:var(--ink,#4a3524);',
    '  border:3px solid var(--ink,#4a3524);border-radius:20px;',
    '  box-shadow:6px 6px 0 var(--ink,#4a3524);overflow:hidden;}',
    '.bgr-head{display:flex;align-items:center;gap:8px;padding:14px 14px 12px 18px;',
    '  border-bottom:2.5px solid var(--ink,#4a3524);background:var(--g-pale,#f1ddae);}',
    '.bgr-title{font-family:"Zen Maru Gothic","Zen Kaku Gothic New",sans-serif;',
    '  font-size:17px;font-weight:900;flex:1;display:flex;align-items:center;gap:7px;}',
    '.bgr-close{width:34px;height:34px;flex-shrink:0;border-radius:11px;cursor:pointer;',
    '  background:var(--card,#fffaf0);color:var(--ink,#4a3524);',
    '  border:2px solid var(--ink,#4a3524);box-shadow:2px 2px 0 rgba(74,53,36,0.3);',
    '  display:inline-flex;align-items:center;justify-content:center;font-family:inherit;}',
    '.bgr-close:active{transform:translate(2px,2px);box-shadow:0 0 0;}',
    // 本文。スマホで指でスクロールできるように、ここだけ縦に流す
    '.bgr-body{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:16px 18px 20px;',
    '  user-select:text;-webkit-user-select:text;}',
    '.bgr-body h3{font-family:"Zen Maru Gothic","Zen Kaku Gothic New",sans-serif;',
    '  font-size:14px;font-weight:900;color:var(--ink,#4a3524);margin:20px 0 8px;',
    '  border-left:6px solid var(--ink,#4a3524);padding-left:9px;line-height:1.5;}',
    '.bgr-body h3:first-child{margin-top:0;}',
    '.bgr-body p{font-size:13px;line-height:1.85;color:var(--ink,#4a3524);margin:0 0 10px;}',
    '.bgr-body ol,.bgr-body ul{margin:0 0 10px;padding-left:1.4em;}',
    '.bgr-body li{font-size:13px;line-height:1.8;color:var(--ink,#4a3524);margin-bottom:6px;}',
    '.bgr-body b{font-weight:700;}',
    // ひとことでいうと、の囲み
    '.bgr-body .goal{background:var(--pop,#ffd277);border:2.5px solid var(--ink,#4a3524);',
    '  border-radius:14px;padding:12px 14px;margin:0 0 16px;font-size:13px;line-height:1.8;',
    '  font-weight:700;color:var(--ink,#4a3524);}',
    // 画面のボタンの説明
    '.bgr-body .keys{list-style:none;padding:0;}',
    '.bgr-body .keys li{display:flex;gap:10px;align-items:baseline;',
    '  border-top:1px solid rgba(74,53,36,0.18);padding:7px 0;margin:0;}',
    '.bgr-body .keys li:first-child{border-top:none;}',
    '.bgr-body .keys b{flex:0 0 7.2em;font-weight:700;}',
    '.bgr-body .note{font-size:12px;color:var(--ink-mid,#5c4733);line-height:1.8;}',
    // いま入っているローカルルール（メニューのつまみから作る）
    '.bgr-live ul{list-style:none;padding:0;margin:0;}',
    '.bgr-live li{font-size:13px;line-height:1.7;margin-bottom:5px;padding-left:1.3em;',
    '  position:relative;color:var(--ink,#4a3524);}',
    '.bgr-live li::before{content:"";position:absolute;left:0;top:0.55em;width:9px;height:9px;',
    '  border-radius:50%;background:var(--g-strong,#4a3524);',
    '  box-shadow:0 0 0 1.5px var(--ink,#4a3524);}',
    '.bgr-live li{font-weight:700;}',
    '.bgr-live li .rd{display:block;font-weight:400;font-size:12px;line-height:1.7;',
    '  color:var(--ink-mid,#5c4733);margin-top:1px;}',
    '.bgr-live .note.off{margin-top:8px;}',
    '.bgr-live li.off::before{background:transparent;}',
    // メニュー画面のボタン
    '.bgr-menu-btn{width:100%;margin-top:10px;padding:13px;border-radius:14px;cursor:pointer;',
    '  background:var(--card,#fffaf0);color:var(--ink,#4a3524);font-family:inherit;',
    '  border:2.5px solid var(--ink,#4a3524);box-shadow:3px 3px 0 rgba(74,53,36,0.3);',
    '  font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:7px;}',
    '.bgr-menu-btn:active{transform:translate(2px,2px);box-shadow:0 0 0;}',
  ].join('\n')

  function el(tag, cls) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    return e
  }

  function init() {
    var tpl = document.getElementById('rules-body')
    if (!tpl) return

    var style = document.createElement('style')
    style.textContent = CSS
    document.head.appendChild(style)

    // ── 重ねて出す紙 ──
    var sheet = el('div', 'bgr-sheet')
    sheet.id = 'bgr-sheet'
    sheet.hidden = true
    var panel = el('div', 'bgr-panel')
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
    panel.setAttribute('aria-label', 'あそびかた')

    var head = el('div', 'bgr-head')
    var title = el('span', 'bgr-title')
    title.innerHTML = (window.bgIcon ? window.bgIcon('help', 19) : '') + '<span>あそびかた</span>'
    var close = el('button', 'bgr-close')
    close.type = 'button'
    close.title = '閉じる'
    close.setAttribute('aria-label', 'あそびかたを閉じる')
    if (window.bgSetIcon) window.bgSetIcon(close, 'close', 17)
    head.appendChild(title)
    head.appendChild(close)

    var body = el('div', 'bgr-body')
    body.appendChild(tpl.content.cloneNode(true))
    if (window.bgFillIcons) window.bgFillIcons(body)

    // メニューで入り切りしたローカルルールを、開くたびに読み直して下に足す。
    // 「このゲーム、革命ありだったっけ」を遊びながら確かめられるようにする。
    var live = el('div', 'bgr-live')
    body.appendChild(live)

    function clean(node) {
      if (!node) return ''
      var c = node.cloneNode(true)
      // 「当サイトオリジナル」などの札とアイコンは名前ではないので落とす
      c.querySelectorAll('svg, .rule-tag, .orig, .cpu-only').forEach(function (x) { x.remove() })
      return c.textContent.replace(/\s+/g, ' ').trim()
    }
    function buildLive() {
      live.innerHTML = ''
      var menu = document.getElementById('menu')
      if (!menu) return
      var rows = menu.querySelectorAll('.rule-card, .rule-row')
      var on = [], off = []
      rows.forEach(function (row) {
        var t = row.querySelector('.toggle')
        if (!t || t.disabled) return
        var label = clean(row.querySelector('.rule-name, .rr-name'))
        if (!label) return
        var desc = clean(row.querySelector('.rule-desc, .rr-desc'))
        ;(t.classList.contains('on') ? on : off).push({ name: label, desc: desc })
      })
      if (!on.length && !off.length) return
      var h = el('h3')
      h.textContent = 'いま入っているローカルルール'
      live.appendChild(h)
      var ul = document.createElement('ul')
      // 入れてあるものは中身まで出す。切ってあるものは名前だけ
      on.forEach(function (r) {
        var li = document.createElement('li')
        li.appendChild(document.createTextNode(r.name))
        if (r.desc) {
          var d = el('span', 'rd')
          d.textContent = r.desc
          li.appendChild(d)
        }
        ul.appendChild(li)
      })
      if (on.length) live.appendChild(ul)
      else {
        var none = el('p', 'note')
        none.textContent = 'ローカルルールはどれも入れていません。基本のルールだけで遊んでいます。'
        live.appendChild(none)
      }
      // 切ってあるほうは数が多くなりがちなので、名前を1行にまとめる
      if (off.length) {
        var o = el('p', 'note off')
        o.textContent = '切ってあるもの: ' + off.map(function (r) { return r.name }).join('、')
        live.appendChild(o)
      }
      var p = el('p', 'note')
      p.textContent = '入り切りはメニュー画面で変えられます。変えたぶんは次のゲームから。'
      live.appendChild(p)
    }

    panel.appendChild(head)
    panel.appendChild(body)
    sheet.appendChild(panel)
    document.body.appendChild(sheet)

    var lastFocus = null

    function open() {
      if (!sheet.hidden) return
      lastFocus = document.activeElement
      buildLive()
      sheet.hidden = false
      body.scrollTop = 0
      close.focus()
    }
    function shut() {
      if (sheet.hidden) return
      sheet.hidden = true
      if (lastFocus && lastFocus.focus) lastFocus.focus()
    }

    close.addEventListener('click', shut)
    // 紙の外（暗いところ）を押したら閉じる。中を押したときは閉じない
    sheet.addEventListener('click', function (e) { if (e.target === sheet) shut() })

    // 開いている間はキー操作をゲームに渡さない。
    // 2048 は矢印キー、ナンプレは数字キーで動くので、
    // あそびかたを読みながら盤が動いてしまうのを止める。
    window.addEventListener('keydown', function (e) {
      if (sheet.hidden) return
      if (e.key === 'Tab') return            // 中のボタンを辿れるように残す
      e.stopPropagation()
      if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); shut() }
    }, true)

    // ── 遊んでいる画面のボタン ──
    // 置き場所は「音ボタンのとなり」。ゲームによって上（HUD）だったり
    // 下（メニューにもどるの行）だったりするが、音と同じ並びに置けば
    // どのゲームでも同じ場所を探せばよいことになる。
    // 札ゲームの #hud は毎手 innerHTML で描き直されるので、そこには入れない。
    var sfx = document.getElementById('sfx-btn')
    var host = sfx ? sfx.parentNode : document.querySelector('#game .hud')
    if (host) {
      var btn = el('button', 'icon-btn')
      btn.type = 'button'
      btn.id = 'bgr-hud-btn'
      btn.title = 'あそびかた'
      btn.setAttribute('aria-label', 'あそびかた')
      if (window.bgSetIcon) window.bgSetIcon(btn, 'help', 17)
      btn.addEventListener('click', open)
      if (sfx) host.insertBefore(btn, sfx)
      else host.appendChild(btn)
    }

    // ── メニュー画面のボタン ──
    var start = document.getElementById('start-btn')
    if (start && start.parentNode) {
      var mb = el('button', 'bgr-menu-btn')
      mb.type = 'button'
      mb.id = 'bgr-menu-btn'
      mb.innerHTML = (window.bgIcon ? window.bgIcon('help', 16) : '') + '<span>あそびかた</span>'
      mb.addEventListener('click', open)
      start.parentNode.insertBefore(mb, start.nextSibling)
    }

    window.bgRulesOpen = open
    window.bgRulesClose = shut
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
