// data-icon のある要素の先頭にアイコンを差し込む。
//
// 1人用3本では各ページに同じ数行を書いていたが、11本に広げるので1か所にまとめた。
// 二重に差さないよう、処理した要素には印を付ける。
(function () {
  function fill(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      if (el.dataset.iconDone) return;
      // data-icon="名前" または data-icon="名前:大きさ"
      var parts = el.dataset.icon.split(':');
      var name = parts[0];
      var px = parts[1] ? +parts[1] : (el.classList.contains('icon-btn') ? 17 : 15);
      var svg = window.bgIcon ? window.bgIcon(name, px) : '';
      if (!svg) return;
      el.insertAdjacentHTML('afterbegin', svg);
      el.dataset.iconDone = '1';
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { fill(); });
  } else {
    fill();
  }
  window.bgFillIcons = fill;      // あとから作った要素にも使えるように
})();
