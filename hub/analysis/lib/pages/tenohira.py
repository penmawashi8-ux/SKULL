import sys; sys.path.insert(0,'/home/user/SKULL/hub/analysis/lib'); from page import write
write('tenohira','てのひら将棋','#a13d63','#f6d7e1','''
  <p class="goal">相手の<b>王</b>を詰ませるか、自分の王が<b>いちばん奥の段</b>に着いたら勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>3×4マスの小さな盤で、王・金・銀・歩を1枚ずつ使います。先手から交互に指します。</li>
    <li>相手の駒がいるマスへ動くと取れて、自分の持ち駒になります。</li>
    <li>持ち駒は、自分の番に、空いているマスへ打てます。</li>
    <li>王を取られそうになったら（王手）、必ず防ぎます。防げなければ詰みで負けです。</li>
  </ol>
  <h3>駒の動き</h3>
  <ul>
    <li><b>王</b>：まわり8マスに1歩。</li>
    <li><b>金</b>：ななめ後ろ以外の6マスに1歩。</li>
    <li><b>銀</b>：前の3マスと、ななめ後ろの2マスに1歩。この将棋では成りません。</li>
    <li><b>歩</b>：前に1歩。いちばん奥の段に入ると「と」に成り、金と同じ動きになります。</li>
  </ul>
  <h3>だいじなきまり</h3>
  <ul>
    <li><b>トライ</b>：王が奥の段に入ると、その場で勝ちです。取られるマスへは入れません。</li>
    <li>歩を、自分の歩がある列に打つこと（二歩）、いちばん奥に打つこと、打って詰ませること（打ち歩詰め）はできません。</li>
    <li>自分の番に、指せる手が1つもなければ負けです。</li>
    <li>同じ局面が4回出たら、引き分けです。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.Tenohira, V = BGShogiView(E);
  BGTable(Object.assign(V, {
    id: 'tenohira', en: 'Pocket Shogi', title: 'てのひら将棋', sub: '3×4マス、駒は4種類だけ。<br />3分で終わる、いちばん小さな将棋です。',
    engine: E, engineUrl: '/play/tenohira/engine.js', cols: 3, rows: 4, sides: ['先手', '後手'], levels: ['よわい', 'ふつう', 'つよい', '最強'],
    options: [{ key: 'hint', name: '駒の動きを印で見せる', tag: 'はじめての人向け', local: true, def: true, desc: '駒の文字のまわりに、動ける向きの印をつけます。' }],
    sq: (c) => (c < 3 || c > 8 ? 'goal' : ''),
    note: () => '王が、いちばん奥の段に入っても勝ちです（トライ）。',
  }));
})();
''','''
.board-wrap { width: 68%; margin-left: auto; margin-right: auto; }
.sq.goal { fill: #f4d9ae; }
''',('search.js','shogi-core.js'))
