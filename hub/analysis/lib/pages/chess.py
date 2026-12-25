import sys; sys.path.insert(0,'/home/user/SKULL/hub/analysis/lib'); from page import write
write('chess','チェス','#4f6b3a','#e2ebcf','''
  <p class="goal">相手の<b>キング</b>を、どこにも逃げられなくしたら勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>白から始めて、交互に1手ずつ動かします。駒をタップすると、行けるマスに印が出ます。</li>
    <li>相手の駒がいるマスへ動くと、その駒を取れます。取った駒は、もう使いません。</li>
    <li>次にキングを取れる手を「チェック」といいます。チェックされたら、必ず防ぎます。</li>
    <li>チェックをどうやっても防げなければ「チェックメイト」で、かけた側の勝ちです。</li>
  </ol>
  <h3>駒の動き</h3>
  <ul>
    <li><b>キング</b>（十字のかんむり）：まわり8マスに1歩。</li>
    <li><b>クイーン</b>（とがったかんむり）：たて・横・ななめに、どこまでも。</li>
    <li><b>ルーク</b>（お城）：たてと横に、どこまでも。</li>
    <li><b>ビショップ</b>（ぼうし）：ななめに、どこまでも。</li>
    <li><b>ナイト</b>（馬）：2マス進んで横に1マス。ほかの駒を飛びこえられます。</li>
    <li><b>ポーン</b>（小さい駒）：前に1歩。最初の1回だけ2歩でもよく、取るときは、ななめ前です。いちばん奥まで行くと、クイーンなどに変わります。</li>
  </ul>
  <h3>特別な手</h3>
  <ul>
    <li><b>キャスリング</b>：キングとルークの間が空いていて、どちらもまだ動いていなければ、キングを横へ2マス動かせます。ルークは、反対側へ自動で動きます。</li>
    <li><b>アンパッサン</b>：相手のポーンが2歩進んで自分のポーンの真横に来たら、次の手にかぎり、1歩だけ進んだものとして取れます。</li>
  </ul>
  <h3>引き分け</h3>
  <ul>
    <li><b>ステイルメイト</b>：チェックされていないのに、指せる手がないとき。</li>
    <li>同じ局面が3回出たとき、駒を取らずポーンも動かさない手が50手ずつ続いたとき、おたがいに詰ませる駒が残っていないとき。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.Chess, NAME = ['', 'ポーン', 'ナイト', 'ビショップ', 'ルーク', 'クイーン', 'キング'];
  // 駒の絵。20×20 の中に、台座と体を描く
  const BASE = '<path d="M4.6 18.3h10.8v-1.5c0-.9-.8-1.5-1.7-1.5H6.3c-.9 0-1.7.6-1.7 1.5Z"/>';
  const ART = [null,
    '<path d="M7.2 15.3c.3-2.3 1.4-3.6 1.6-5H7.6V8.9h1A2.9 2.9 0 1 1 11.4 8.9h1v1.4h-1.2c.2 1.4 1.3 2.7 1.6 5Z"/>',
    '<path d="M6.4 15.3c0-3.2 2.6-4.3 2.7-6.3-1.200.9-2.200 1.700-3.500 1.800L4.300 9.300c1.100-1.500 1.900-3 2.500-4.300.5-1.100 1.500-1.800 2.700-2L9.900 1.400l1.700 1.700c2.600.7 3.900 3.300 3.900 6.300 0 2.400-1 3.900-1 5.900Z"/><circle class="eye" cx="9" cy="5.900" r=".7"/>',
    '<path d="M7 15.3c0-1.300.8-1.700 1-2.900H7V11h1C6.700 9.900 6 8.700 6 7.400c0-2 2.200-3.300 3.300-4.300a1.200 1.200 0 1 1 1.400 0c1.100 1 3.300 2.300 3.300 4.300 0 1.300-.7 2.500-2 3.600h1v1.400h-1c.2 1.200 1 1.600 1 2.900Z"/><path class="cut" d="M10.800 5.200 9 8.300"/>',
    '<path d="M6.500 15.300 7 8.600 5.300 7.200V2.800h2.200v1.500h1.400V2.800h2.200v1.500h1.400V2.800h2.200v4.400L13 8.600l.5 6.700Z"/><path class="cut" d="M7.300 8.700h5.400"/>',
    '<path d="M6.300 15.300 4 6.300l3 3.200.300-5.200 2 4.600.7-5.300.7 5.300 2-4.600.3 5.200 3-3.200-2.300 9Z"/><g class="orb"><circle cx="4" cy="5.700" r="1"/><circle cx="7.300" cy="3.700" r="1"/><circle cx="12.700" cy="3.700" r="1"/><circle cx="16" cy="5.700" r="1"/><circle cx="10" cy="2.700" r="1"/></g><path class="cut" d="M6.300 12.800h7.400"/>',
    '<path d="M6.300 15.300c-.2-1.700-2-2.800-2-5 0-1.900 1.400-3.100 3-3.100 1 0 1.700.4 2 1V6H7.600V4.400h1.700V2.700h1.400v1.700h1.700V6h-1.700v2.200c.3-.6 1-1 2-1 1.600 0 3 1.200 3 3.100 0 2.200-1.800 3.300-2 5Z"/><path class="cut" d="M6.500 12.800h7M10 8.300v3"/>'];
  const sq = (c) => 'abcdefgh'[c & 7] + (8 - (c >> 3));
  BGTable({
    id: 'chess', en: 'Chess', title: 'チェス', sub: '世界中で遊ばれている、王さま取りのボードゲーム。<br />駒をタップすると、行けるマスが光ります。',
    engine: E, engineUrl: '/play/chess/engine.js', cols: 8, rows: 8, look: 'light', sides: ['白', '黒'], levels: ['よわい', 'ふつう', 'つよい', '最強'],
    options: [{ key: 'coord', name: 'マスの名前', tag: 'おぼえたい人向け', local: true, def: false, desc: '盤のはしに、a〜h と 1〜8 の目もりを出します。本や動画の「e4」などが、どこのことか分かります。' }],
    at: (S, c) => S[c],
    piece: (p) => '<g class="cp ' + (p > 8 ? 'b' : 'w') + '" transform="translate(1 .7) scale(.9)">' + ART[p & 7] + BASE + '</g>',
    check: (S) => (E.inCheck(S) ? E.king(S, S[64]) : -1),
    above(x, xy) {
      if (!x.show('coord')) return '';
      let h = ''; for (let i = 0; i < 8; i++) { const a = xy(x.view ? 7 - i + 0 : 56 + i), b = xy(x.view ? 7 + 8 * i : 8 * i); h += '<text class="co" x="' + (a[0] + 17.6) + '" y="' + (a[1] + 19) + '">' + 'abcdefgh'[x.view ? 7 - i : i] + '</text><text class="co" x="' + (b[0] + 1.8) + '" y="' + (b[1] + 5) + '">' + (8 - i) + '</text>'; }
      return h;
    },
    choose: (ms) => ({ title: 'どの駒に変わりますか？', text: 'ポーンが、いちばん奥に着きました。', items: ms.map((m) => ({ x: m >> 12, label: NAME[m >> 12] })) }),
    took: (S, N) => { let a = 0, b = 0; for (let i = 0; i < 64; i++) { if (S[i]) a++; if (N[i]) b++; } return b < a; },
    alert: (x) => (E.inCheck(x.S) ? 'チェックです！キングを守ってください' : ''),
    moveName(m, S) {
      const p = S[m & 63] & 7, f = m & 63, t = m >> 6 & 63;
      if (p === 6 && Math.abs(f - t) === 2) return 'キャスリング';
      return NAME[p] + 'を' + sq(t) + 'へ' + (m >> 12 ? '（' + NAME[m >> 12] + 'に変身）' : '');
    },
    info({ S }, p) {                         // 取った駒の数と、その差
      const n0 = [0, 8, 2, 2, 2, 1], v = [0, 1, 3, 3, 5, 9]; let s = '', d = 0;
      for (let q = 5; q > 0; q--) { const mine = S.slice(0, 64).filter((x) => x === q + p * 8).length, his = S.slice(0, 64).filter((x) => x === q + (p ^ 1) * 8).length; d += (mine - his) * v[q]; const n = Math.max(0, n0[q] - his); if (n) s += '<span class="tk"><svg viewBox="0 0 20 20"><g class="cp ' + (p ? 'w' : 'b') + '">' + ART[q] + BASE + '</g></svg>' + (n > 1 ? n : '') + '</span>'; }
      return s + (d > 0 ? ' <b class="adv">+' + d + '</b>' : '') || '<span class="empty">取った駒は、ここに出ます</span>';
    },
    note: ({ S, mode, mySide }) => (S[67] >= 60 ? 'あと' + Math.ceil((100 - S[67]) / 2) + '手ずつ、駒を取らずポーンも動かないと、引き分けになります。' : mode === 'pvp' ? '' : 'あなたは' + (mySide ? '黒' : '白') + 'です。駒の右の数字は、取った駒の点の差です。'),
    reason: (r, W, O) => (r.why === 'mate' ? O + 'のキングが、逃げられなくなりました（チェックメイト）。' : r.why === 'stale' ? 'チェックされていないのに、指せる手がありません（ステイルメイト）。' : r.why === 'rep' ? '同じ局面が3回出ました。' : r.why === 'fifty' ? '50手ずつ、駒を取らずポーンも動きませんでした。' : 'おたがいに、詰ませる駒が残っていません。'),
  });
})();
''','''
.cp { stroke-width: 1; stroke-linejoin: round; stroke-linecap: round; }
.cp.w { fill: #fffaf0; stroke: #3a2a1c; }
.cp.b { fill: #3a2a1c; stroke: #1c130c; }
.cp .cut { fill: none; }
.cp.b .cut { stroke: #f3e3c3; }
.cp.b .eye { fill: #f3e3c3; stroke: none; }
.cp.w .eye { fill: #3a2a1c; stroke: none; }
.co { font-size: 4.4px; font-weight: 700; fill: #4a3524; pointer-events: none; text-anchor: middle; }
.tk { display: inline-flex; align-items: center; font-size: 11px; margin-right: 3px; }
.tk svg { width: 21px; height: 21px; }
.stand .adv { font-size: 13px; }
.promo-row button { width: 100px !important; }
''',('search.js',))
