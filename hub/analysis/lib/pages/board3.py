import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
LV = "levels: ['よわい', 'ふつう', 'つよい', '最強']"
MUST = '.must { fill: none; stroke: #f0b429; stroke-width: 1.6; pointer-events: none; }'
write('chaturanga', 'チャトランガ', '#8a4b2a', '#f3dcc0', '''
  <p class="goal">相手の<b>王</b>を逃げられなくするか、王だけの<b>はだか</b>にしたら勝ちです。</p>
  <h3>駒の動き</h3>
  <ul>
    <li><b>王</b>：まわり8マスに1歩。</li>
    <li><b>大臣</b>：ななめに1歩だけ。チェスのクイーンの先祖ですが、とても弱い駒です。</li>
    <li><b>車</b>（車輪の絵）：たてと横に、どこまでも。いちばん強い駒です。</li>
    <li><b>馬</b>：2マス進んで横に1マス。間に駒があっても飛びこえます。</li>
    <li><b>象</b>：ななめにちょうど2マス。間の駒は飛びこえます。となりのマスには行けません。</li>
    <li><b>兵</b>：前に1歩。取るときは、ななめ前です。最初の2歩はありません。奥まで行くと<b>大臣</b>に変わります。</li>
  </ul>
  <h3>勝ち負け</h3>
  <ul>
    <li>王手を防げなくなったら負けです。</li>
    <li>王のほかの駒を全部取られたら負けです。ただし、次の手で相手の最後の1つを取り返せるなら、引き分けになります。</li>
    <li>チェスとちがい、動かせる手が無くなったほうは<b>負け</b>です。</li>
    <li>同じ局面が3回出たとき、駒を取らず兵も進めない手が70手ずつ続いたときは、引き分けです。</li>
  </ul>
  <h3>このルールについて</h3>
  <ul>
    <li>インドのチャトランガは、細かい決まりが残っていません。すぐあとの時代の「シャトランジ」の記録に合わせています。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Chaturanga, NAME = ['', '兵', '馬', '象', '車', '大臣', '王'], sq = (c) => 'abcdefgh'[c & 7] + (8 - (c >> 3));
  const BASE = '<path d="M4.600 18.300h10.800v-1.500c0-.9-.8-1.500-1.700-1.500H6.300c-.9 0-1.700.6-1.700 1.500Z"/>';
  const ART = [null,
    '<path d="M7 15.300c.2-2 1-3.300 1.300-4.700a3.300 3.300 0 1 1 3.400 0c.3 1.400 1.100 2.700 1.300 4.700Z"/>',
    '<path d="M6.400 15.300c0-3.200 2.600-4.300 2.700-6.300-1.200.9-2.200 1.700-3.500 1.800L4.300 9.300c1.100-1.500 1.900-3 2.500-4.300.5-1.100 1.500-1.800 2.700-2L9.900 1.400l1.700 1.700c2.600.7 3.900 3.300 3.900 6.300 0 2.400-1 3.900-1 5.900Z"/><circle class="eye" cx="9" cy="5.900" r=".7"/>',
    '<path d="M6.800 4.300C4.300 2.900 2 4.600 2.300 8c.3 2.900 2.500 4.400 4.700 3.600Z"/><path d="M13.200 4.300C15.700 2.900 18 4.600 17.700 8c-.3 2.900-2.500 4.400-4.700 3.600Z"/><path d="M6.300 7.400C6.300 4.600 7.800 3 10 3s3.700 1.600 3.700 4.400c0 1.800-.8 3.200-1.900 4v3.900H8.200v-3.900c-1.100-.8-1.900-2.200-1.900-4Z"/><path class="cut" d="M8.600 12.500h2.800M8.600 14h2.800"/><circle class="eye" cx="8.300" cy="7.600" r=".7"/><circle class="eye" cx="11.700" cy="7.600" r=".7"/>',
    '<circle cx="10" cy="9.200" r="6.600"/><circle class="in" cx="10" cy="9.200" r="4.400"/><path class="spk" d="M10 4.800v8.800M5.600 9.200h8.800M6.900 6.100l6.200 6.200M13.100 6.100l-6.200 6.200"/><circle cx="10" cy="9.200" r="1.300"/>',
    '<path d="M6.200 15.300 7 11.400h6l.8 3.900Z"/><path d="M4.900 9.600C4.900 6 7 3.800 10 3.800s5.100 2.200 5.100 5.800c0 1.300-.9 2-2.200 2H7.100c-1.300 0-2.200-.7-2.200-2Z"/><path class="cut" d="M5.300 9.200C8 9 11 7.600 12.600 4.600"/><circle cx="10" cy="2.700" r="1.300"/>',
    '<path d="M6.300 15.300 4.300 6l3.200 2.700L10 3.400l2.500 5.300L15.700 6l-2 9.300Z"/><path class="cut" d="M6.300 12.600h7.400"/><circle cx="4.300" cy="5.200" r="1.200"/><circle cx="10" cy="2.500" r="1.300"/><circle cx="15.700" cy="5.200" r="1.200"/>'];
  BGTable({
    id: 'chaturanga', en: 'Chaturanga', title: 'チャトランガ', sub: 'チェスと将棋の先祖といわれる、古いインドの盤ゲーム。<br />象と戦車が、まだ昔の動きをします。',
    engine: E, engineUrl: '/play/chaturanga/engine.js', cols: 8, rows: 8, look: 'ash', sides: ['白', '黒'], ''' + LV + r''',
    at: (S, c) => S[c],
    piece: (p) => '<g class="cp ' + (p > 8 ? 'b' : 'w') + '" transform="translate(1 .7) scale(.9)">' + ART[p & 7] + BASE + '</g>',
    above: (x, xy) => { let h = ''; for (const c of [0, 3, 4, 7, 24, 27, 28, 31, 32, 35, 36, 39, 56, 59, 60, 63]) if (!x.S[c]) { const p = xy(c); h += '<path class="mk" d="M' + (p[0] + 5) + ' ' + (p[1] + 5) + 'l10 10m0-10l-10 10"/>'; } return h; },
    check: (S) => (E.inCheck(S) ? E.king(S, S[64]) : -1),
    took: (S, N, m) => !!S[m >> 6],
    alert: ({ S }) => (E.inCheck(S) ? '王手です！' : ''),
    why: ({ S }, c) => (S[c] && S[c] >> 3 === S[64] ? (E.inCheck(S) ? '王手を防ぐ手しか指せません' : 'その駒は、いま動けません') : ''),
    moveName: (m, S) => NAME[S[m & 63] & 7] + 'を' + sq(m >> 6) + 'へ' + ((S[m & 63] & 7) === 1 && (m >> 9 === 0 || m >> 9 === 7) ? '（大臣に変身）' : ''),
    info: ({ S }, p) => '残り ' + [4, 2, 3, 5, 1].map((q) => { const n = S.slice(0, 64).filter((x) => x === q + p * 8).length; return n ? NAME[q] + (n > 1 ? n : '') : ''; }).filter(Boolean).join(' ') || '王だけ',
    note: ({ S, mode, mySide }) => (S[65] >= 100 ? 'あと' + Math.ceil((140 - S[65]) / 2) + '手ずつ、駒を取らず兵も進まないと、引き分けになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '黒' : '白') + 'です。') + '×は、昔の盤にあった印です。動きには関係ありません。'),
    reason: (r, W, O) => ({ mate: O + 'の王は、もう逃げられません。', stale: O + 'は、動かせる手がありません。', bare: O + 'の駒が、王だけになりました。', both: 'おたがいに、王だけになりました。', rep: '同じ局面が3回出ました。', long: '70手ずつ、駒を取らず兵も進みませんでした。' }[r.why]),
  });
})();
''', '.cp { stroke-width: 1; stroke-linejoin: round; stroke-linecap: round; } .cp.w { fill: #fffaf0; stroke: #3a2a1c; } .cp.b { fill: #7a2f1d; stroke: #2b120a; } .cp .cut, .cp .spk { fill: none; } .cp.b .cut { stroke: #f6dcc0; } .cp .in { fill: #f3d9a8; } .cp.b .in { fill: #d79a63; } .cp.b .eye { fill: #f6dcc0; stroke: none; } .cp.w .eye { fill: #3a2a1c; stroke: none; } .board-wrap.ash .sq { fill: #f0d9b0; stroke: #8a5a35; stroke-width: .6; } .board-wrap.ash .sq.last { fill: #ffe27a; } .mk { stroke: #8a5a35; stroke-width: .8; opacity: .45; pointer-events: none; }', ('search.js',))

write('brazilian', 'ブラジル式チェッカー', '#1f6b4f', '#d3e8d6', '''
  <p class="goal">相手の駒を<b>全部取る</b>か、<b>動けなくしたら</b>勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>白から始めます。使うのは、濃い色のマスだけです。</li>
    <li>ふつうの駒は、ななめ前に1マス進みます。</li>
    <li>ななめのとなりに相手の駒がいて、その向こうが空いていれば、飛びこえて取ります。<b>後ろ向きにも取れます。</b></li>
    <li>飛んだ先からまた取れるなら、続けて飛びます。通るマスを順にタップしてください。</li>
  </ol>
  <h3>英米式とのちがい</h3>
  <ul>
    <li>取れるときは必ず取り、しかも<b>いちばん多く取れる手</b>しか選べません。</li>
    <li><b>王さま</b>は、ななめにどこまでも走れます。遠くの駒も取れて、その向こうの好きなマスに止まれます。</li>
    <li>王さまになれるのは、いちばん奥の段で<b>止まった</b>ときだけです。取りながら通りすぎても、なれません。</li>
    <li>取った駒は、動き終わってからまとめて消えます。同じ駒を2回飛ぶことはできません。</li>
  </ul>
  <h3>引き分け</h3>
  <ul>
    <li>同じ局面が3回出たとき。おたがい20手ずつ、王さまだけが動いて、何も取らなかったとき。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Brazilian, sq = (c) => 'ABCDEFGH'[c & 7] + (8 - (c >> 3)), cnt = (S, p, k) => S.slice(0, 64).filter((x) => x && x >> 2 === p && (!k || (x & 3) === k)).length;
  BGTable({
    id: 'brazilian', en: 'Brazilian Draughts', title: 'ブラジル式チェッカー', sub: '王さまが盤のはしからはしまで走る、切れ味のするどいチェッカー。<br />「いちばん多く取る」決まりが、わなになります。',
    engine: E, engineUrl: '/play/brazilian/engine.js', cols: 8, rows: 8, look: 'light', sides: ['白', '黒'], ''' + LV + r''',
    options: [{ key: 'free', name: '取り方は自由', tag: 'やさしい', def: false, desc: 'いちばん多く取れる手でなくても、取る手ならどれを選んでもよくします。取れるときに必ず取るのは、同じです。' }],
    at: (S, c) => S[c],
    piece: (p) => { const w = !(p >> 2), a = w ? '#fffaf0' : '#2d4a3c', b = w ? '#3a2a1c' : '#12241b', l = w ? '#c9ad84' : '#7fa08c'; return '<ellipse cx="10" cy="11.200" rx="7.600" ry="7.200" fill="' + b + '"/><circle cx="10" cy="9.800" r="7.400" fill="' + a + '" stroke="' + b + '" stroke-width=".9"/><circle cx="10" cy="9.800" r="5.200" fill="none" stroke="' + l + '" stroke-width=".9"/>' + ((p & 3) === 2 ? '<path d="M6.400 12.600 5.600 7.600l2.500 1.900L10 6.400l1.900 3.100 2.500-1.900-.8 5Z" fill="#f0b429" stroke="' + b + '" stroke-width=".7" stroke-linejoin="round"/>' : ''); },
    above(x, xy) {
      if (x.phase !== 'play' || x.sel.length || (x.mode !== 'pvp' && E.turn(x.S) !== x.mySide)) return ''; const L = E.legal(x.S, x.H, x.opt); if (!L.length || !(L[0] >> 12)) return '';
      return [...new Set(L.map((m) => m & 63))].map((c) => { const p = xy(c); return '<circle class="must" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="9"/>'; }).join('');
    },
    took: (S, N, m) => m >> 12 > 0,
    alert: ({ S }, L) => { if (!L.length || !(L[0] >> 12)) return ''; const n = Math.max(...L.map((m) => E.info(S, m).cap.length)); return n > 1 ? n + '個取れる手があります（必ず取ります）' : '取れる駒があります（必ず取ります）'; },
    why({ S, H, opt }, c) { if (!S[c] || S[c] >> 2 !== S[64]) return ''; const L = E.legal(S, H, opt); return L.length && L[0] >> 12 ? (opt.free ? '取れるときは、取る手しか指せません' : 'いちばん多く取れる手しか指せません') : 'その駒は、いま動けません'; },
    moveName(m, S) { const j = E.info(S, m); return sq(j.path[0]) + 'から' + sq(j.path[j.path.length - 1]) + 'へ' + (j.cap.length ? '。' + j.cap.length + '個取りました' : ''); },
    info: ({ S }, p) => '残り ' + cnt(S, p) + '個' + (cnt(S, p, 2) ? '（王さま' + cnt(S, p, 2) + '）' : ''),
    note: ({ S, mode, mySide }) => (S[65] >= 20 ? 'あと' + Math.ceil((40 - S[65]) / 2) + '手ずつ、王さまだけが動くと引き分けになります。' : mode === 'pvp' ? '' : 'あなたは' + (mySide ? '黒' : '白') + 'です。下から上へ進みます。'),
    reason: (r, W, O) => ({ all: O + 'の駒が、なくなりました。', stuck: O + 'は、動かせる駒がありません。', rep: '同じ局面が3回出ました。', twenty: '20手ずつ、王さまだけが動きました。' }[r.why]),
  });
})();
''', MUST, ('search.js',))

write('tablut', 'タブルート', '#3d5a80', '#d5e0ec', '''
  <p class="goal">守りは、まん中の<b>王さま</b>を盤のはしまで逃がせば勝ち。攻めは、王さまを<b>つかまえれば</b>勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>攻めは16個、守りは8個と王さまです。攻めから始めます。</li>
    <li>どの駒も、たてか横にどこまでも進めます。ほかの駒は飛びこえられません。</li>
    <li>相手の駒を、自分の駒で<b>両側からはさむ</b>と取れます。ななめでは取れません。</li>
    <li>自分から間に入った駒は、取られません。</li>
  </ol>
  <h3>玉座（まん中の×）</h3>
  <ul>
    <li>玉座には、王さましか入れません。ほかの駒は、通りぬけることもできません。</li>
    <li>空いた玉座は「かべ」になり、玉座と敵の駒にはさまれても取られます。</li>
  </ul>
  <h3>王さまのつかまえ方</h3>
  <ul>
    <li>玉座にいるとき：4方を全部ふさぐ。</li>
    <li>玉座のとなりにいるとき：残りの3方をふさぐ。</li>
    <li>それより外：ふつうの駒と同じで、両側からはさむ。</li>
  </ul>
  <h3>逃げ道の合図</h3>
  <ul>
    <li>次の手で王さまがはしに出られるとき、画面で知らせます。昔の人は、道が1本なら「ライチ」、2本なら「トゥイチュ」と言って知らせました。</li>
    <li>同じ局面が3回出たとき、50手ずつ何も取らなかったときは、引き分けです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Tablut, sq = (c) => 'ABCDEFGHI'[c % 9] + (9 - ((c / 9) | 0)), cnt = (S, k) => S.slice(0, 81).filter((x) => x === k).length, CAMP = new Set([3, 4, 5, 13, 27, 36, 45, 37, 35, 44, 53, 43, 75, 76, 77, 67]);
  BGTable({
    id: 'tablut', en: 'Tablut', title: 'タブルート', sub: '王さまを逃がす側と、つかまえる側。人数のちがう2組が戦う、<br />北の国の古い盤ゲームです。',
    engine: E, engineUrl: '/play/tablut/engine.js', cols: 9, rows: 9, look: 'taf', sides: ['攻め', '守り'], ''' + LV + r''',
    sq: (c) => (c === E.C ? 'throne' : E.EDGE[c] && !CAMP.has(c) ? 'exit' : CAMP.has(c) ? 'camp' : ''),
    at: (S, c) => S[c],
    piece(p) {
      if (p === 1) return '<circle cx="10" cy="10.900" r="7" fill="#0f1a28"/><circle cx="10" cy="9.800" r="7" fill="#33475f" stroke="#0f1a28" stroke-width=".9"/><path d="M6.500 7.500 10 5.500l3.500 2v3.400c0 1.900-1.700 3.100-3.500 3.900-1.800-.8-3.500-2-3.500-3.900Z" fill="#6d87a6" stroke="#0f1a28" stroke-width=".7"/>';
      const k = p === 3; return '<circle cx="10" cy="10.900" r="' + (k ? 8.300 : 7) + '" fill="#4a3524"/><circle cx="10" cy="9.800" r="' + (k ? 8.300 : 7) + '" fill="' + (k ? '#ffd873' : '#fff8ea') + '" stroke="#4a3524" stroke-width=".9"/>' + (k ? '<path d="M5.600 13.600 4.700 7l2.900 2.300L10 5l2.400 4.300L15.300 7l-.9 6.600Z" fill="#b3261e" stroke="#4a3524" stroke-width=".8" stroke-linejoin="round"/>' : '<circle cx="10" cy="9.800" r="3.600" fill="none" stroke="#b98d5c" stroke-width="1.200"/>');
    },
    above(x, xy) { const p = xy(E.C); return x.S[E.C] ? '' : '<path class="thx" d="M' + (p[0] + 4) + ' ' + (p[1] + 4) + 'l12 12m0-12l-12 12"/>'; },
    took: (S, N, m) => E.took(S, m).length > 0,
    alert({ S }) { const n = E.ways(S); if (!n) return ''; return S[81] ? '王さまが外に出られます！' : n > 1 ? '王さまの逃げ道が' + n + '本あります！' : '王さまの逃げ道が1本あります！ふさいでください'; },
    why: ({ S }, c) => (S[c] && (S[c] > 1 ? 1 : 0) === S[81] ? 'その駒は、いま動けません' : ''),
    moveName(m, S) { const n = E.took(S, m).length; return (S[m & 127] === 3 ? '王さまを' : '駒を') + sq(m >> 7) + 'へ' + (n ? '。' + n + '個取りました' : ''); },
    info: ({ S }, p) => (p ? '残り ' + cnt(S, 2) + '個と王さま' : '残り ' + cnt(S, 1) + '個'),
    note: ({ S, mode, mySide }) => (S[82] >= 70 ? 'あと' + Math.ceil((100 - S[82]) / 2) + '手ずつ、駒を取らないと引き分けになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '守り。王さまを、はしの明るいマスへ逃がします。' : '攻め。王さまを、はしに出さずにつかまえます。'))),
    reason: (r, W, O) => ({ king: '王さまが、つかまりました。', out: '王さまが、盤のはしに逃げました。', stuck: O + 'は、動かせる駒がありません。', rep: '同じ局面が3回出ました。', long: '50手ずつ、駒を取りませんでした。' }[r.why]),
  });
})();
''', '.board-wrap.taf .sq { fill: #ecd9ae; } .board-wrap.taf .sq.exit { fill: #dcebc4; } .board-wrap.taf .sq.camp { fill: #c9d3de; } .board-wrap.taf .sq.throne { fill: #d79a63; } .board-wrap.taf .sq.last { fill: #ffe27a; } .thx { stroke: #6b3d1c; stroke-width: 1.4; pointer-events: none; }', ('search.js',))

write('chinesecheckers', 'チャイニーズチェッカー', '#7b3f8c', '#ead8ef', '''
  <p class="goal">自分の玉10個を、向かいの<b>三角の陣</b>へ先に全部運んだら勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>1回の番に、玉を1つだけ動かします。</li>
    <li>となりの空いた穴へ、<b>1歩</b>動けます。6つの向きの、どれでもかまいません。</li>
    <li>となりに玉があって、その向こうが空いていれば、<b>飛びこえ</b>られます。自分の玉も相手の玉も飛べます。</li>
    <li>飛んだ先でまた飛べるなら、<b>何回でも</b>続けられます。着きたい穴を1回タップするだけで、とちゅうは自動で進みます。</li>
  </ol>
  <h3>だいじなこと</h3>
  <ul>
    <li>飛びこえた玉は、取られません。盤の玉は、最後まで減りません。</li>
    <li>1歩動いてから飛ぶことや、飛んでから1歩動くことはできません。</li>
    <li>玉を1列に並べて「はしご」を作ると、後ろの玉が一気に進めます。</li>
  </ul>
  <h3>じゃまをしたとき</h3>
  <ul>
    <li>相手が自分の陣に玉を残していても、残りの穴を全部うめ、そのうち6つ以上が自分の玉なら勝ちです。いつまでも居すわって負けをのばすことは、できません。</li>
    <li>150手ずつ指しても決まらないときは、引き分けです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.ChineseCheckers, pair = (x) => { const a = E.AT[x.last[0]], b = E.AT[x.last[1]]; return a | b << 7; };
  const tri = (xy, a, b, c, k) => { const P = [a, b, c].map((i) => xy(E.GRID[i])).map(([x, y]) => [x + 10, y + 10]), m = [0, 1].map((j) => (P[0][j] + P[1][j] + P[2][j]) / 3); return '<path class="tri ' + k + '" d="M' + P.map((p) => p.map((v, j) => (m[j] + (v - m[j]) * 1.38).toFixed(1)).join(' ')).join('L') + 'Z"/>'; };
  BGTable({
    id: 'chinesecheckers', en: 'Chinese Checkers', title: 'チャイニーズチェッカー', sub: '玉をぴょんぴょん飛ばして、星の反対側へ引っこし。<br />道を作るのがうまい人が勝ちます。',
    engine: E, engineUrl: '/play/chinesecheckers/engine.js', cols: 25, rows: 17, cw: 10, ch: 17.3, pad: 6, look: 'star6', sides: ['赤', '青'], ''' + LV + r''',
    skip: (c) => E.AT[c] === undefined,
    under(x, xy) {
      const g = E.GRID, at = (r, c) => E.AT[r * 25 + c]; let h = tri(xy, at(0, 12), at(3, 9), at(3, 15), 'b') + tri(xy, at(16, 12), at(13, 9), at(13, 15), 'r') + tri(xy, at(4, 0), at(4, 6), at(7, 3), 'n') + tri(xy, at(4, 18), at(4, 24), at(7, 21), 'n') + tri(xy, at(12, 0), at(12, 6), at(9, 3), 'n') + tri(xy, at(12, 18), at(12, 24), at(9, 21), 'n');
      let d = ''; for (let i = 0; i < 121; i++) for (const j of E.N1[i]) if (j > i) { const a = xy(g[i]), b = xy(g[j]); d += 'M' + (a[0] + 10) + ' ' + (a[1] + 10) + 'L' + (b[0] + 10) + ' ' + (b[1] + 10); } h += '<path class="net" d="' + d + '"/>';
      for (let i = 0; i < 121; i++) { const p = xy(g[i]); h += '<circle class="hole" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="5.600"/>'; } return h;
    },
    at: (S, c) => S[E.AT[c]],
    piece: (p) => '<circle cx="10" cy="10.900" r="7.600" fill="#2b1d12" opacity=".5"/><circle cx="10" cy="10" r="7.600" fill="' + (p === 1 ? '#d2402f' : '#2f6fb0') + '" stroke="#2b1d12" stroke-width=".8"/><circle cx="7.600" cy="7.400" r="2.100" fill="#fff" opacity=".7"/>',
    above(x, xy) { if (x.H.length < 2 || x.last.length < 2) return ''; const P = E.path(x.H[x.H.length - 2], pair(x)).map((i) => xy(E.GRID[i])).map(([a, b]) => (a + 10) + ' ' + (b + 10)); return '<path class="trail" d="M' + P.join('L') + '"/>'; },
    took: () => false,
    why: ({ S }, c) => (S[E.AT[c]] === S[121] + 1 ? 'その玉は、いま動けません' : ''),
    moveName(m, S) { const p = E.path(S, m), n = p.length - 1; return n === 1 && E.N1[p[0]].includes(p[1]) ? '1歩動かしました' : n > 1 ? n + '回続けて飛びました' : '1回飛びました'; },
    info: ({ S }, p) => '着いた玉 ' + E.GOAL[p].filter((i) => S[i] === p + 1).length + '/10・残り <b>' + E.need(S, p) + '歩</b>分',
    note: ({ S, mode, mySide }) => (S[122] >= 240 ? 'あと' + Math.ceil((E.LIMIT - S[122]) / 2) + '手ずつで、引き分けになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '青' : '赤') + 'です。') + '上の三角をめざします。「残り」は、1歩ずつ進んだときの歩数です。'),
    reason: (r, W, O) => ({ all: W + 'の玉が、全部向こうの陣に着きました。', block: W + 'が、空いている穴を全部うめました。', stuck: O + 'は、動かせる玉がありません。', long: '150手ずつ指しても、決まりませんでした。' }[r.why]),
  });
})();
''', '.board-wrap.star6 { background: #efdcb8; } .board-wrap.star6 .sq { fill: transparent; stroke: none; } .tri { stroke: #4a3524; stroke-width: .8; stroke-linejoin: round; } .tri.r { fill: #f3b8a8; } .tri.b { fill: #b8d2ec; } .tri.n { fill: #f3e6c8; } .net { stroke: #b98d5c; stroke-width: .7; } .hole { fill: #fff8ea; stroke: #8a6a4c; stroke-width: .9; } .trail { fill: none; stroke: #f0b429; stroke-width: 2.4; stroke-linejoin: round; stroke-linecap: round; opacity: .9; pointer-events: none; } .board-wrap.star6 .selring { fill: rgba(143, 208, 180, .8); rx: 10px; }', ('search.js',))

write('dominoes', 'ドミノ', '#44546a', '#dbe2ea', '''
  <p class="goal">同じ数どうしをつないで、手持ちの牌を<b>先に出し切った組</b>が勝ちます。向かいの人が味方です。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>28枚の牌を、4人で7枚ずつ分けます。山は残りません。</li>
    <li>1回目は<b>6と6の牌</b>を持つ人から始めます。2回目からは、前の回に勝った人が、好きな牌で始めます。</li>
    <li>列の<b>右はしか左はし</b>と同じ数がある牌を、1枚つなぎます。</li>
    <li>つなげる牌が無いときだけ、パスします。パスは自動で進みます。</li>
  </ol>
  <h3>回の終わりと点</h3>
  <ul>
    <li>だれかが7枚を出し切ったら、その回は終わりです。<b>相手の組の2人</b>に残った牌の目を全部たした数が、点になります。</li>
    <li>4人ともつなげなくなったら、手札の目が<b>少ない組</b>の勝ちです。同じなら、その回を始めた人の組が勝ちます。</li>
    <li>先に100点になった組が、勝負に勝ちます。設定で200点にできます。</li>
  </ul>
  <h3>だいじなこと</h3>
  <ul>
    <li>どの数も、牌は7枚ずつあります。何枚出たかを数えると、相手が持たない数が分かります。</li>
    <li>だれかがパスしたら、その人は両はしの数を1枚も持っていません。画面に「無い数」として出ます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Dominoes, esc = (t) => String(t).replace(/[&<>"]/g, ''), team = (x, a) => (a === x.me % 2 ? 'あなたの組' : '相手の組');
  const PIP = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 3, 6, 2, 5, 8]];
  // 牌の半分。lie が真なら、横に寝かせた向き
  const half = (n, x, y, lie) => PIP[n].map((i) => { let a = i % 3, b = (i / 3) | 0; if (lie) [a, b] = [b, 2 - a]; return '<circle cx="' + (x + 2.3 + a * 2.7) + '" cy="' + (y + 2.3 + b * 2.7) + '" r="1.050"/>'; }).join('');
  const tile = (a, b, x1, y1, x2, y2, cls) => { const lie = y1 === y2, x = Math.min(x1, x2), y = Math.min(y1, y2), w = lie ? 20 : 10, h = lie ? 10 : 20; return '<g class="dm ' + (cls || '') + '"><rect x="' + (x + 0.35) + '" y="' + (y + 0.35) + '" width="' + (w - 0.7) + '" height="' + (h - 0.7) + '" rx="1.600"/><path d="' + (lie ? 'M' + (x + 10) + ' ' + (y + 1.6) + 'v6.800' : 'M' + (x + 1.6) + ' ' + (y + 10) + 'h6.800') + '"/>' + half(a, x1, y1, lie) + half(b, x2, y2, lie) + '</g>'; };
  // 列はヘビのように折れながら進む。14マスごとに1段下がり、折れ目の牌は縦になる
  const cell = (k) => { const s = Math.floor(k / 14), o = k % 14, r = s % 2; return o === 13 ? [r ? 0 : 120, (2 * s + 1) * 10] : [(r ? 12 - o : o) * 10, 2 * s * 10]; };
  const line = (x) => { const S = x.S, n = S.line.length; if (!n) return ''; let off = 17 - S.left; if (off < 0) off = 0; if (off + n > 34) off = 34 - n; const a = S.act, hot = a && a[1] !== 'no' ? parseInt(a[1], 10) : -1; return S.line.map(([p, q, c], i) => { const u = cell((off + i) * 2), v = cell((off + i) * 2 + 1); return tile(p, q, u[0], u[1], v[0], v[1], c === hot ? 'hot' : ''); }).join(''); };
  const seat = (x, p) => { const S = x.S; return '<div class="seat' + (x.phase === 'play' && !x.holding && S.ph !== 'end' && S.turn === p ? ' on' : '') + '">' + esc(x.names[p]) + '<small>' + (p === x.me ? '' : p % 2 === x.me % 2 ? '味方・' : '敵・') + '残り <b>' + S.h[p].length + '</b>枚' + (S.no[p].length && S.ph !== 'end' ? '<br>無い数 ' + S.no[p].slice().sort().join('・') : '') + '</small></div>'; };
  const at = (x, r) => (x.me + r) % 4, sc = (x) => '<table class="sumtable">' + [x.me % 2, 1 - x.me % 2].map((a) => '<tr' + (a === x.me % 2 ? ' class="me"' : '') + '><td>' + team(x, a) + '</td><td>' + x.S.sc[a] + '点</td></tr>').join('') + '</table>';
  const mini = (h) => '<span class="row">' + h.map((c) => '<svg viewBox="0 0 10 20">' + tile(E.T[c][0], E.T[c][1], 0, 0, 0, 10) + '</svg>').join('') + '</span>';
  const last = (x) => { const S = x.S, m = S.sum; return '<p>' + (m.q >= 0 ? esc(x.names[m.q]) + 'が出し切りました。' : 'だれもつなげなくなりました。残りの目は、' + team(x, x.me % 2) + ' ' + m.t[x.me % 2] + '、相手の組 ' + m.t[1 - x.me % 2] + 'です。') + '<b>' + team(x, m.a) + 'に' + m.add + '点。</b></p>' + [0, 1, 2, 3].map((r) => at(x, r)).filter((p) => S.h[p].length).map((p) => '<div class="lft"><small>' + esc(x.names[p]) + ' ' + m.v[p] + '</small>' + mini(S.h[p]) + '</div>').join('') + sc(x); };
  BGCards({
    id: 'dominoes', en: 'Dominoes', title: 'ドミノ', sub: '並べて倒すのではなく、つないで遊ぶのが本当のドミノ。<br />向かいの人と組んで、数のつながりを読み合います。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい'], unit: '点',
    options: [{ key: 'ally', name: '2人なら味方', tag: 'オンライン', def: false, desc: 'オンラインに2人だけで集まったとき、向かい合わせに座って、2人組でCPUの組と戦います。' }, { key: 'long', name: '200点まで', tag: '長めの勝負', def: false, desc: '100点ではなく、200点まで続けます。' }],
    seatsFor: (n, o) => (n === 2 && o.ally ? [0, 2] : [0, 1, 2, 3].slice(0, n)),
    board(x) { const S = x.S; return '<div class="tops">' + seat(x, at(x, 1)) + seat(x, at(x, 2)) + seat(x, at(x, 3)) + '</div><svg class="dline" viewBox="-1 -1 132 92" aria-label="ドミノの列">' + line(x) + '</svg><div class="ends"><span>左はし <b>' + (S.ends ? S.ends[0] : '—') + '</b></span><span class="tsc">' + team(x, x.me % 2) + ' <b>' + S.sc[x.me % 2] + '</b> 対 <b>' + S.sc[1 - x.me % 2] + '</b></span><span>右はし <b>' + (S.ends ? S.ends[1] : '—') + '</b></span></div>'; },
    hand(x) { const S = x.S, L = x.can ? E.plays(S, x.me) : [], can = (c) => L.some((m) => parseInt(m, 10) === c); return S.h[x.me].map((c) => '<button class="dt' + (x.sel[0] === c ? ' sel' : '') + (x.can ? (can(c) ? ' ok' : ' dim') : '') + '" data-k="' + c + '" aria-label="' + E.T[c].join('と') + '"><svg viewBox="0 0 10 20">' + tile(E.T[c][0], E.T[c][1], 0, 0, 0, 10) + '</svg></button>').join(''); },
    acts: (x) => (x.can && x.sel.length ? [{ k: 'L', t: '左はし（' + x.S.ends[0] + '）へ', go: true }, { k: 'R', t: '右はし（' + x.S.ends[1] + '）へ', go: true }] : []),
    press(x, k) {
      const S = x.S; if (k === 'L' || k === 'R') return x.sel.length ? { move: x.sel[0] + k } : null; const c = +k, M = E.plays(S, x.me).filter((m) => parseInt(m, 10) === c);
      if (!M.length) return { bad: S.line.length ? 'その牌は、両はしの数（' + S.ends[0] + 'と' + S.ends[1] + '）につながりません' : '1回目は、6と6の牌から始めます' }; if (M.length === 1) return { move: M[0] }; if (S.ends[0] === S.ends[1]) return { move: c + 'R' }; return { sel: x.sel[0] === c ? [] : [c] };
    },
    say(x) {
      const S = x.S, a = S.act; if (S.ph === 'end') return S.sum.q >= 0 ? x.names[S.sum.q] + 'が出し切りました！' : 'だれもつなげません'; if (x.sel.length) return 'どちらのはしに、つなぎますか？'; const p = a && a[1] === 'no' ? x.names[a[0]] + 'はパス。' : '';
      if (!E.actors(S).length) return x.names[S.turn] + 'は、つなげる牌がありません'; return p + (x.can ? (S.line.length ? 'あなたの番です' : S.win < 0 ? '6と6の牌から始めます' : 'あなたから始めます') : x.names[S.turn] + 'の番です');
    },
    hold: (S) => (S.ph === 'end' ? 1600 : 0), sound: (a, S, p, m) => (m === 'next' ? 'deal' : m === 'no' ? 'pick' : S.ph === 'end' ? 'collect' : 'place'), wait: () => 850,
    summary: (x) => (x.S.ph === 'end' ? { title: team(x, x.S.sum.a) + 'の勝ち', html: last(x) } : null),
    title2: (r, me) => (r.team === me % 2 ? 'あなたの組の勝ち！' : 'あなたの組の負け…'), finalHtml: (r, x) => last(x),
    note: (x) => '向かいの' + x.names[(x.me + 2) % 4] + 'が味方です。先に' + E.goal(x.opt) + '点で勝ち。どの数の牌も、7枚ずつあります。',
  });
})();
''', '''
.tops { display: flex; justify-content: space-between; gap: 5px; } .tops .seat { flex: 1; min-width: 0; padding: 3px 2px; } .seat b { font-size: 14px; } .dline { display: block; width: 100%; height: auto; margin: 8px 0 4px; }
.dm rect { fill: #fffdf6; stroke: #2b1d12; stroke-width: .7; } .dm path { stroke: #8a7a66; stroke-width: .6; fill: none; } .dm circle { fill: #22303c; } .dm.hot rect { fill: #ffe9a8; stroke: #d08a10; stroke-width: 1; }
.ends { display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 700; } .ends b { font-size: 21px; } .ends .tsc { font-size: 12px; } .ends .tsc b { font-size: 16px; }
.hand { grid-template-columns: repeat(7, 1fr); } .dt { background: none; border: none; padding: 2px; cursor: pointer; border-radius: 8px; touch-action: manipulation; } .dt svg { display: block; width: 100%; max-width: 40px; margin: 0 auto; } .dt.ok { box-shadow: 0 0 0 2px #1f6b4f; background: #cfe6dc; } .dt.dim { opacity: .5; } .dt.sel { transform: translateY(-7px); box-shadow: 0 0 0 3px #f0b429; }
.lft { display: flex; align-items: center; gap: 6px; margin: 4px 0; text-align: left; } .lft small { width: 82px; font-weight: 700; } .row { display: inline-flex; gap: 2px; } .row svg { width: 15px; }
''', ('trick.js',), 'cardtable')
