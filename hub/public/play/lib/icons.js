// ゲーム画面で使うアイコン。
//
// 以前はボタンや見出しに絵文字（🔄 ↩ ✕ 👀 🂠 🆘 ⭐ など）を直接置いていたが、
// 絵文字の見た目は端末まかせで、iOS・Android・PCでまったく別の絵になる。
// 線の太さも色も揃わず、自分のサイトの画面に見えない。
// 太さと色をこちらで決められるよう、線画のSVGに差し替える。
//
// 色は currentColor。置いた場所の文字色をそのまま使うので、
// ボタンの状態（無効・選択中）に合わせて勝手に追従する。
(function (global) {
  const P = {
    // 山札をまぜ直す（おかわりシャッフル）
    shuffle: '<path d="M3 7h3.2c1 0 2 .5 2.6 1.4l5.4 7.2c.6.9 1.6 1.4 2.6 1.4H21"/>'
           + '<path d="M3 17h3.2c1 0 2-.5 2.6-1.4l5.4-7.2c.6-.9 1.6-1.4 2.6-1.4H21"/>'
           + '<path d="M18 4l3 3-3 3"/><path d="M18 14l3 3-3 3"/>',
    // 1手もどす
    undo: '<path d="M4 9h11a5 5 0 0 1 0 10h-6"/><path d="M8 5L4 9l4 4"/>',
    // 閉じる・メニューへ
    close: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    // のぞき見
    eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/>',
    // 山札から配る
    // 山札から配る（札の束から1枚出ていく）
    deal: '<rect x="2.5" y="8" width="10" height="13" rx="2"/>'
        + '<path d="M6.5 5.4 14.4 3.9a2 2 0 0 1 2.34 1.6l.5 2.6"/>'
        + '<path d="M16 15h5.5"/><path d="M19 12.5 21.5 15 19 17.5"/>',
    // お助けセル（臨時の置き場がひとつ増える）
    addcell: '<rect x="3" y="4" width="11" height="16" rx="2"/><path d="M19 8v8"/><path d="M15 12h8"/>',
    // 山札を戻す（空になった山札）
    recycle: '<path d="M4 12a8 8 0 0 1 13.7-5.6L21 9"/><path d="M21 4v5h-5"/>'
           + '<path d="M20 12a8 8 0 0 1-13.7 5.6L3 15"/><path d="M3 20v-5h5"/>',
    // クリア
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v1a4 4 0 0 0 3 3.9"/>'
          + '<path d="M17 6h3v1a4 4 0 0 1-3 3.9"/><path d="M10 19h4"/><path d="M12 14v5"/>'
          + '<path d="M8 21h8"/>',
    // メニューの見出し: 山札・カード
    cards: '<rect x="3" y="6" width="11" height="15" rx="2"/>'
         + '<path d="M8 3.6 17.6 2a2 2 0 0 1 2.3 1.6l1.9 11"/>',
    // メニューの見出し: むずかしさ
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    // はじめる
    play: '<path d="M8 5.2v13.6l11-6.8Z"/>',
    // 音が鳴る / 音を消している
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M16 9.2a4 4 0 0 1 0 5.6"/>'
         + '<path d="M18.8 6.4a8 8 0 0 1 0 11.2"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M16.5 10l5 4"/><path d="M21.5 10l-5 4"/>',
    // メニューの見出し: ローカルルール
    star:'<path d="M12 3.5l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 17.3 6.7 20.2l1.1-6.1L3.4 9.9l6-.8Z"/>',
  }

  /**
   * SVG文字列を返す。
   * @param {string} name P のキー
   * @param {number} size 1辺の大きさ(px)
   */
  global.bgIcon = function (name, size) {
    const d = P[name]
    if (!d) return ''
    const s = size || 18
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" '
         + 'stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" '
         + 'aria-hidden="true" focusable="false">' + d + '</svg>'
  }

  /** 要素の中身をアイコンにする。数字を添えたいときは text を渡す。 */
  global.bgSetIcon = function (el, name, size, text) {
    if (!el) return
    el.innerHTML = global.bgIcon(name, size) + (text ? '<span class="ic-n">' + text + '</span>' : '')
  }
})(window)
