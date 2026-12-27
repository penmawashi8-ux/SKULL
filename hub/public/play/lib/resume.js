// ゲームの進行を保存して、別タブや再読み込みのあとも続きから遊べるようにする。
//
// 経緯: /play/ 配下のゲームは対戦の状態を画面の中（JSの変数）だけに持っていた。
// ボドゲ広場のゲームページには iframe で埋め込んでおり、そこに
// 「別タブで大きく開く」のリンクがある。押すと新しいタブでゲームを開き直すので、
// 遊んでいた途中の盤面がそのたびに消えていた。同じことが再読み込みでも起きる。
//
// 埋め込み元（boardgamecat.com）とゲーム本体は同じオリジンなので、
// localStorage に置けば別タブからそのまま読める。
// 別オリジンに置いたゲーム（競馬など）は hub 側の postMessage で引き継いでいる。
//
// 各ゲームは「何を保存するか」と「どう戻すか」だけを渡す。
// 保存してよい場面かどうかの判断も snapshot() 側の責任で、
// null を返せば保存を消す。おおむね次のときは null を返すことになる:
//   ・通信対戦中（相手との接続は持ち越せない）
//   ・決着済み（終わった盤面を復元しても意味がない）
//   ・演出の待ち中や相手の手番（復元しても誰も指さないまま止まる）
(function (global) {
  /** これより古い保存は使わない。何日も前の対戦を勝手に再開されても分からない。 */
  var MAX_AGE_MS = 24 * 60 * 60 * 1000;

  /**
   * @param {string} name ゲームごとの名前。保存先のキーになる。
   * @param {{snapshot: function():(object|null), restore: function(object):boolean}} opts
   */
  global.BodogeResume = function (name, opts) {
    var KEY = 'bodoge_' + name + '_v1';
    // 同じ内容を書き直さないための控え。これがあるので短い間隔で見にいける。
    var last = null;

    var api = {
      /** いまの状態を保存する。保存すべきでない場面なら消す。 */
      save: function () {
        try {
          var data = opts.snapshot();
          // undefined は「いまは保存できないが、対局は続いている」（CPUの番や演出の途中）。
          // ここで消すと、CPUが考えている間に閉じた人の続きが無くなる。前の保存を残す。
          if (data === undefined) return;
          if (!data) {
            if (last !== null) { localStorage.removeItem(KEY); last = null; }
            return;
          }
          var body = JSON.stringify(data);
          if (body === last) return;
          localStorage.setItem(KEY, JSON.stringify({ savedAt: Date.now(), data: data }));
          last = body;
        } catch (e) {
          // プライベートウィンドウや容量超過では書けない。
          // 保存できなくても、このタブで遊ぶぶんには支障がない。
        }
      },

      /**
       * 状態を見張って保存する。
       *
       * 「どの関数が呼ばれたとき」を狙って保存しようとすると、
       * ゲームごとに演出の待ちや手番の進み方が違うため取りこぼす
       * （実際、神経衰弱では盤面の更新が演出中に呼ばれるので保存されなかった）。
       * 一定の間隔で見にいき、保存してよい場面になっていたら書く形にする。
       * 内容が変わっていないときは書かないので、呼ばれ続けても負担にならない。
       *
       * 画面を離れるときにも書く。「別タブで大きく開く」を押した直後に
       * 間隔の谷間だと、直前の一手が落ちるため。
       */
      watch: function (intervalMs) {
        setInterval(api.save, intervalMs || 300);
        document.addEventListener('visibilitychange', api.save);
        window.addEventListener('pagehide', api.save);
        api.save();
      },

      /** 保存を消す（メニューに戻ったときなど）。 */
      clear: function () {
        last = null;
        try { localStorage.removeItem(KEY); } catch (e) { /* 期限で無効になる */ }
      },

      /** 保存があれば戻す。戻せたら true。 */
      restore: function () {
        // 前に開いたとき、続きを戻している最中に固まって閉じられていたら、その続きは捨てる。
        // 残すと、開くたびに同じところで固まって二度と遊べなくなる。
        var TRY = KEY + '_try';
        var done = function () { try { localStorage.removeItem(TRY); } catch (e) { /* noop */ } };
        try {
          var raw = localStorage.getItem(KEY);
          if (!raw) return false;
          if (localStorage.getItem(TRY)) { localStorage.removeItem(KEY); done(); return false; }
          localStorage.setItem(TRY, '1');
          setTimeout(done, 300);
          window.addEventListener('pagehide', done);
          var parsed = JSON.parse(raw);
          if (!parsed || typeof parsed.savedAt !== 'number' || !parsed.data) return false;
          if (Date.now() - parsed.savedAt > MAX_AGE_MS) { localStorage.removeItem(KEY); return false; }
          // 戻せなかったとき（内容が古い形など）は残さない。
          // 残すと開くたびに同じ失敗を繰り返す。
          if (opts.restore(parsed.data)) return true;
          localStorage.removeItem(KEY);
          return false;
        } catch (e) {
          try { localStorage.removeItem(KEY); } catch (e2) { /* 期限で無効になる */ }
          return false;
        }
      },
    };

    return api;
  };
})(window);
