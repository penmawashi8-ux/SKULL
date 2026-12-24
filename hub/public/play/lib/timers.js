// ゲームの進行に使う setTimeout を、まとめて止められるようにする。
//
// CPU が考えている最中にメニューへ戻っても、予約した「打つ」処理は残る。
// そのまますぐ新しく始めると、前のゲームの手が新しい盤に打たれてしまう
// （勝手に石が増える・手番が飛ぶ）。メニューへ戻るときに stop() を呼び、
// 残っている予約を全部捨てる。
//
// 使い方: ページの先頭で
//   const timers = BodogeTimers();
//   const setTimeout = timers.set, clearTimeout = timers.clear;
// とすると、そのページの setTimeout がそのまま対象になる。
(function (global) {
  'use strict';
  global.BodogeTimers = function () {
    var ids = new Set();
    return {
      set: function (fn, ms) {
        var id = global.setTimeout(function () { ids.delete(id); fn(); }, ms);
        ids.add(id);
        return id;
      },
      clear: function (id) { ids.delete(id); global.clearTimeout(id); },
      stop: function () { ids.forEach(function (id) { global.clearTimeout(id); }); ids.clear(); },
    };
  };
})(window);
