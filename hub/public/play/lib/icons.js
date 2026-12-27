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
    // そうなっている（チェック）
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    // 旗を立てる（マインスイーパの印）
    flag: '<path d="M6 21.5V3"/><path d="M6 4h10.5l-2.6 3.6L16.5 11.5H6z"/>',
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
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9L20 8.5"/><path d="M20 3.5v5h-5"/>',
    flip: '<path d="M12 3v18" stroke-dasharray="2.5 2.5"/><path d="M9 6 3 18h6zM15 6l6 12h-6z"/>',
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
    // ── 見出し ──
    // あそびかた
    gamepad: '<path d="M7.5 9.5h9a4.5 4.5 0 0 1 4.4 3.6l.7 3.4a2.2 2.2 0 0 1-4 1.7l-1.6-2.4H8l-1.6 2.4a2.2 2.2 0 0 1-4-1.7l.7-3.4A4.5 4.5 0 0 1 7.5 9.5Z"/>'
           + '<path d="M7 12v2.4"/><path d="M5.8 13.2h2.4"/><circle cx="16.2" cy="12.6" r=".9"/><circle cx="18" cy="14.4" r=".9"/>',
    // CPU
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2.5"/><rect x="10" y="10" width="4" height="4" rx="1"/>'
       + '<path d="M9.5 3.5v2.5"/><path d="M14.5 3.5v2.5"/><path d="M9.5 18v2.5"/><path d="M14.5 18v2.5"/>'
       + '<path d="M3.5 9.5H6"/><path d="M3.5 14.5H6"/><path d="M18 9.5h2.5"/><path d="M18 14.5h2.5"/>',
    // オンライン対戦
    globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2"/>'
         + '<path d="M12 3.4c2.3 2.4 3.5 5.4 3.5 8.6s-1.2 6.2-3.5 8.6c-2.3-2.4-3.5-5.4-3.5-8.6S9.7 5.8 12 3.4Z"/>',
    // 人数
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.4 19.4a5.8 5.8 0 0 1 11.2 0"/>'
         + '<path d="M16 5.8a3.2 3.2 0 0 1 0 5.8"/><path d="M17.4 14.6a5.8 5.8 0 0 1 3.2 4.8"/>',
    // 記憶力
    brain: '<path d="M12 5.2a3.1 3.1 0 0 0-5.6 1.3A3 3 0 0 0 4.6 11a3 3 0 0 0 1.5 4.6A3 3 0 0 0 12 18Z"/>'
         + '<path d="M12 5.2a3.1 3.1 0 0 1 5.6 1.3A3 3 0 0 1 19.4 11a3 3 0 0 1-1.5 4.6A3 3 0 0 1 12 18Z"/>'
         + '<path d="M12 5.2V18"/>',
    // 自分だけのルールを作る
    tools: '<path d="M14.5 6.2a3.8 3.8 0 0 1 5 5l-9 9a2.1 2.1 0 0 1-3-3Z"/><path d="M13 8l3 3"/>'
         + '<path d="M8.2 4.2 10 6l-2 2-1.8-1.8a2.5 2.5 0 1 1 2-2Z"/>',

    // ── ボタン ──
    // 招待URLをコピー
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 5.5h-9a2 2 0 0 0-2 2v9"/>',
    // 部屋を作る
    key: '<circle cx="8" cy="12" r="3.6"/><path d="M11.6 12H21"/><path d="M17.5 12v3.2"/><path d="M20 12v2.2"/>',
    // 野良マッチ
    dice: '<rect x="4" y="4" width="16" height="16" rx="3.2"/><circle cx="9" cy="9" r="1.1"/>'
        + '<circle cx="15" cy="15" r="1.1"/><circle cx="12" cy="12" r="1.1"/>',
    // 失格・ゲームオーバー・オリジナルルールの目印
    bolt: '<path d="M13.4 2.8 5.6 13.4h5.2l-.6 7.8 7.8-10.6h-5.2Z"/>',
    // メニューへもどる
    back: '<path d="M20 12H4.6"/><path d="M10.4 5.6 4 12l6.4 6.4"/>',
    // 別タブで開く
    external: '<path d="M14 4.6h5.4V10"/><path d="M19.4 4.6 11.6 12.4"/>'
            + '<path d="M18 14.2v4.2a1.8 1.8 0 0 1-1.8 1.8H5.6a1.8 1.8 0 0 1-1.8-1.8V7.8A1.8 1.8 0 0 1 5.6 6h4.2"/>',
    // 記事
    book: '<path d="M4.4 5.4A2 2 0 0 1 6.4 3.4h4.2a2 2 0 0 1 1.4.6V19a2 2 0 0 0-1.4-.6H4.4Z"/>'
        + '<path d="M19.6 5.4a2 2 0 0 0-2-2h-4.2a2 2 0 0 0-1.4.6V19a2 2 0 0 1 1.4-.6h6.2Z"/>',
    // お知らせ
    bell: '<path d="M18 9.4a6 6 0 1 0-12 0c0 5-2 6.4-2 6.4h16s-2-1.4-2-6.4Z"/><path d="M13.7 19.4a2 2 0 0 1-3.4 0"/>',
    // メニューを開く
    menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
    // 所要時間
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/>',

    // ── 結果 ──
    // 勝ち（王冠）
    crown: '<path d="M4 17.4 2.9 7.3l4.8 3.3L12 4.4l4.3 6.2 4.8-3.3-1.1 10.1Z"/><path d="M4.6 20.2h14.8"/>',
    // 引き分け
    draw: '<path d="M4 9.5h16"/><path d="M4 14.5h16"/>',
    // 負け
    down: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.6v6.6"/><path d="M9.2 11.6 12 14.4l2.8-2.8"/>',
    // 通信が切れた
    signal: '<path d="M3.4 8.8a12 12 0 0 1 6.4-3.3"/><path d="M6.6 12.4a7.6 7.6 0 0 1 3.4-2"/>'
          + '<circle cx="12" cy="17.4" r="1.4"/><path d="M3.4 3.4 20.6 20.6"/>',

    // ── 札 ──
    // 伏せ札・手札
    hand: '<rect x="3.6" y="8.2" width="8" height="11.4" rx="1.8" transform="rotate(-12 7.6 13.9)"/>'
        + '<rect x="12.4" y="8.2" width="8" height="11.4" rx="1.8" transform="rotate(12 16.4 13.9)"/>',

    // はじめる
    play: '<path d="M8 5.2v13.6l11-6.8Z"/>',
    // 音が鳴る / 音を消している
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M16 9.2a4 4 0 0 1 0 5.6"/>'
         + '<path d="M18.8 6.4a8 8 0 0 1 0 11.2"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M16.5 10l5 4"/><path d="M21.5 10l-5 4"/>',
    // メニューの見出し: ローカルルール
    star:'<path d="M12 3.5l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 17.3 6.7 20.2l1.1-6.1L3.4 9.9l6-.8Z"/>',
    // 結果をシェアする
    share: '<path d="M4 12v6.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V12"/>'
         + '<path d="M12 15.5V3.5"/><path d="M7.8 7.7 12 3.5l4.2 4.2"/>',
    // あそびかた（遊んでいる最中でも開ける説明）
    help: '<circle cx="12" cy="12" r="8.8"/>'
        + '<path d="M9.5 9.4a2.6 2.6 0 1 1 3.4 2.5c-.6.2-.9.8-.9 1.4v.6"/>'
        + '<circle cx="12" cy="17" r="1"/>',
    // 名前でさがす
    search: '<circle cx="10.5" cy="10.5" r="6.3"/><path d="M15.2 15.2 20.5 20.5"/>',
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
