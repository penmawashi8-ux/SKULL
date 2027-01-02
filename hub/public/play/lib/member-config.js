// 会員（Googleでログイン）のつなぎ先。
// ここに書く値は、ブラウザに見えてよい公開の番号だけ（守りは member/rules.json の決まりが行う）。
(function () {
  'use strict';
  // みんなに出すときに true にする。それまでは、記録のページを ?member=try で一度開いた端末だけに出す（?member=off でやめる）
  var OPEN = false, mine = false;
  try {
    var q = /[?&]member=(try|off)\b/.exec(location.search);
    if (q && q[1] === 'try') localStorage.setItem('bgc:trial', '1');
    if (q && q[1] === 'off') localStorage.removeItem('bgc:trial');
    mine = localStorage.getItem('bgc:trial') === '1';
  } catch (e) { /* 保存できない端末では出さない */ }
  window.BodogeMemberConfig = OPEN || mine ? {
    firebase: {
      apiKey: 'AIzaSyA0EeD2mAV2dz3aOKFpdTOWnBJJ2WfA2hY',
      authDomain: 'boardgamecat-6d448.firebaseapp.com',
      databaseURL: 'https://boardgamecat-6d448-default-rtdb.asia-southeast1.firebasedatabase.app',
      projectId: 'boardgamecat-6d448',
      appId: '1:592082210328:web:fe590cb76a73ba7466fd6d',
    },
  } : null;
})();
