import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
LV = "levels: ['よわい', 'ふつう', 'つよい', '最強']"
CROSS = '.board-wrap.cross .sq.last { fill: #ffe27a; } .board-wrap.cross .sq.chk { fill: #f2a08e; } .gl { fill: none; stroke: #4a3524; stroke-width: .7; }'

write('makruk', 'マークルック', '#b0561f', '#f8dfc2', '''
  <p class="goal">相手の<b>クン</b>（王）を、逃げられなくしたら勝ちです。</p>
  <h3>駒の動き</h3>
  <ul>
    <li><b>クン</b>（王）：まわり8マスに1歩。</li>
    <li><b>メット</b>（種の形）：ななめに1歩だけ。</li>
    <li><b>コーン</b>（とがった塔）：ななめに1歩か、まっすぐ前に1歩。将棋の<b>銀</b>と同じです。</li>
    <li><b>マー</b>（馬）：2マス進んで横に1マス。間に駒があっても飛びこえます。</li>
    <li><b>ルア</b>（舟）：たてと横に、どこまでも。いちばん強い駒です。</li>
    <li><b>ビア</b>（貝）：前に1歩。取るときは、ななめ前です。3段目から始まります。</li>
  </ul>
  <h3>貝が裏返る</h3>
  <ul>
    <li>貝は、相手の貝がはじめに並んでいた段（自分から見て6段目）まで進むと<b>裏返り</b>、メットと同じ動きになります。</li>
  </ul>
  <h3>引き分けと、手の数え</h3>
  <ul>
    <li>王手でないのに動かせる手が無いときは、引き分けです。</li>
    <li>盤から貝が無くなると、手の数えが始まります。両方に王以外の駒があるうちは、<b>64手</b>ずつです。</li>
    <li>片方が王だけになると、相手に残った強い駒で決まる手数で数え直します。舟2つで8手、舟1つで16手、コーン2つで22手、馬2つで32手、コーン1つで44手、ほかは64手。ここから<b>盤に残っている駒の数</b>を引いた手数のうちに詰ませられなければ、引き分けです。</li>
    <li>同じ局面が3回出たとき、駒を取らず貝も進めない手が70手ずつ続いたときも、引き分けです。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>本場では、数えたい人が声に出して数えます。ここでは自動で数えます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Makruk, NAME = ['', '貝', '馬', 'コーン', '舟', 'メット', 'クン', '裏返った貝'], sq = (c) => 'abcdefgh'[c & 7] + (8 - (c >> 3));
  const ART = [null,
    '<ellipse cx="10" cy="13.300" rx="6.200" ry="4.200"/><path class="cut" d="M5.600 12.300Q10 9.500 14.400 12.300M10 10.500v5.600M7.700 11.200v4.700M12.300 11.200v4.700"/>',
    '<path d="M5 17.500h10.400v-1.800H5Z"/><path d="M6.200 15.700c0-3.200 2.600-4.300 2.700-6.300-1.200.9-2.200 1.700-3.500 1.800L4.100 9.700c1.100-1.500 1.900-3 2.500-4.300.5-1.100 1.500-1.800 2.700-2l.4-1.600 1.700 1.700c2.600.7 3.900 3.300 3.900 6.300 0 2.400-.9 3.900-.9 5.900Z"/><circle class="eye" cx="8.800" cy="6.300" r=".7"/>',
    '<path d="M4 17.500h12l-.7-2.300H4.700Z"/><path d="M4.900 15.200C5.300 11 7.800 9.200 8.700 6.300h2.600c.9 2.900 3.400 4.700 3.800 8.900Z"/><path class="cut" d="M6.300 12.300h7.400"/><path d="M8.500 6.300 10 2l1.500 4.300Z"/>',
    '<path d="M2.600 10.200c2.200 1 12.600 1 14.800 0-.4 4-2.200 6.900-7.400 6.900s-7-2.900-7.400-6.900Z"/><path d="M6.700 10.700V7.200h6.600v3.500"/><path class="cut" d="M4.300 13.200h11.400"/><path d="M9.200 7.200V3.400h1.600v3.800Z"/>',
    '<path d="M5 17.500h10l-.6-2H5.600Z"/><path d="M5.800 15.500c-.6-3.400 1.900-4.700 4.200-7.400 2.300 2.700 4.800 4 4.200 7.400Z"/><circle cx="10" cy="7" r="1.400"/>',
    '<path d="M3.700 17.700h12.600l-.8-2.400h-11Z"/><path d="M4.900 15.300C5.200 11.400 8 9.500 8.500 6.600h3c.5 2.900 3.300 4.800 3.600 8.700Z"/><path class="cut" d="M6.200 12.500h7.600M7.700 9.700h4.600"/><path d="M8 6.600h4L10 .9Z"/><circle cx="10" cy="4.700" r=".8" class="eye"/>',
    '<ellipse cx="10" cy="13.300" rx="6.200" ry="4.200"/><path d="M10 9.900 11 12l2.300.3-1.700 1.600.4 2.300-2-1.100-2 1.100.4-2.300-1.700-1.600L9 12Z" fill="#f0b429"/>'];
  BGTable({
    id: 'makruk', en: 'Makruk', title: 'マークルック', sub: 'タイで今もさかんな、将棋とチェスの親せき。<br />将棋の「銀」とそっくりな駒がいます。',
    engine: E, engineUrl: '/play/makruk/engine.js', cols: 8, rows: 8, look: 'ash', sides: ['白', '黒'], ''' + LV + r''',
    at: (S, c) => S[c],
    piece: (p) => '<g class="cp ' + (p > 8 ? 'b' : 'w') + '" transform="translate(1 .4) scale(.9)">' + ART[p & 7] + '</g>',
    check: (S) => (E.inCheck(S) ? E.king(S, S[64]) : -1),
    took: (S, N, m) => !!S[m >> 6],
    alert: ({ S }) => (E.inCheck(S) ? '王手です！' : ''),
    why: ({ S }, c) => (S[c] && S[c] >> 3 === S[64] ? (E.inCheck(S) ? '王手を防ぐ手しか指せません' : 'その駒は、いま動けません') : ''),
    moveName: (m, S) => NAME[S[m & 63] & 7] + 'を' + sq(m >> 6) + 'へ' + ((S[m & 63] & 7) === 1 && m >> 9 === (S[64] ? 5 : 2) ? '（裏返った）' : ''),
    info: ({ S }, p) => '残り ' + [4, 2, 3, 5, 7, 1].map((q) => { const n = S.slice(0, 64).filter((x) => x === q + p * 8).length; return n ? (q === 7 ? '裏貝' : NAME[q]) + (n > 1 ? n : '') : ''; }).filter(Boolean).join(' ') || 'クンだけ',
    note: ({ S, mode, mySide }) => (S[66] ? '<b>数え中</b>：あと' + Math.max(0, Math.ceil(S[67] / 2)) + '手ずつのうちに詰まないと、引き分けです。' : S[65] >= 100 ? 'あと' + Math.ceil((140 - S[65]) / 2) + '手ずつ、駒を取らず貝も進まないと、引き分けになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '黒' : '白') + 'です。') + '貝は6段目まで進むと裏返り、ななめに1歩動く駒になります。'),
    reason: (r, W, O) => ({ mate: O + 'のクンは、もう逃げられません。', stale: '王手ではないのに、動かせる手がありません。', both: 'おたがいに、クンだけになりました。', board: '貝が無くなってから64手ずつ、詰みませんでした。', piece: '決められた手数のうちに、詰みませんでした。', rep: '同じ局面が3回出ました。', long: '70手ずつ、駒を取らず貝も進みませんでした。' }[r.why]),
  });
})();
''', '.cp { stroke-width: 1; stroke-linejoin: round; stroke-linecap: round; } .cp.w { fill: #fffaf0; stroke: #3a2a1c; } .cp.b { fill: #6d2f2a; stroke: #270d0a; } .cp .cut { fill: none; } .cp.b .cut { stroke: #f6dcc0; } .cp.b .eye { fill: #f6dcc0; stroke: none; } .cp.w .eye { fill: #3a2a1c; stroke: none; } .board-wrap.ash .sq { fill: #f0d9b0; stroke: #8a5a35; stroke-width: .6; } .board-wrap.ash .sq.last { fill: #ffe27a; }', ('search.js',))

write('janggi', 'チャンギ', '#2f7a5b', '#d5ebdc', '''
  <p class="goal">相手の<b>王</b>（楚・漢）を、逃げられなくしたら勝ちです。駒は線の<b>交わった所</b>に置きます。</p>
  <h3>駒の動き</h3>
  <ul>
    <li><b>車</b>：たてか横に、どこまでも。</li>
    <li><b>包</b>：たてか横に、駒を<b>ちょうど1つ飛びこえて</b>進みます。動くだけのときも、飛びこえる駒がいります。包は包を飛びこえられず、包で包は取れません。</li>
    <li><b>馬</b>：たてか横に1つ、続けてななめに1つ。</li>
    <li><b>象</b>：たてか横に1つ、続けてななめに2つ。馬も象も、通り道に駒があると進めません。</li>
    <li><b>士</b>と<b>王</b>：線にそって1つ。×印の「宮」から出られません。</li>
    <li><b>兵・卒</b>：前か横に1つ。はじめから横に動けます。下がれません。</li>
    <li>宮の中の<b>ななめの線</b>は、車・包・兵卒も使えます。</li>
  </ul>
  <h3>中国象棋とちがうところ</h3>
  <ul>
    <li>川がありません。象も兵も、盤のどこへでも行けます。</li>
    <li>動かしたくないときは、<b>パス</b>で休めます。王手をかけられているときは休めません。</li>
  </ul>
  <h3>点で決まるとき</h3>
  <ul>
    <li>引き分けはありません。<b>2人が続けて休む</b>、同じ局面が3回出る、50手ずつ駒を取らない。このどれかで、残った駒の点の多いほうが勝ちです。</li>
    <li>車13・包7・馬5・象3・士3・兵卒2。後手の<b>漢</b>には、先手の得をうめる<b>1.5点</b>が足されます。</li>
  </ul>
  <h3>設定</h3>
  <ul>
    <li><b>馬と象の並び</b>：本場では、対局のたびに馬と象の順を選びます。入れると、並びがくじで決まります。</li>
    <li><b>向かい合いで決まる</b>：王と王が間に何も無いまま向かい合い、次の手でも離れなかったら、そこで点を数えます。昔ながらの決まりです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Janggi, K = [['', '楚', '士', '象', '馬', '車', '包', '卒'], ['', '漢', '士', '象', '馬', '車', '包', '兵']], ch = (p) => K[p >> 3][p & 7], NUM = '一二三四五六七八九十';
  const pos = (s) => '１２３４５６７８９'[8 - s % 9] + 'の' + NUM[(s / 9) | 0], pt = (S, p) => E.pts(S)[p], R = ['', 9.2, 6.600, 7.700, 7.700, 8.300, 7.700, 6.600];
  const oct = (r) => 'M' + Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return (10 + Math.cos(a) * r * 1.05).toFixed(1) + ' ' + (10 + Math.sin(a) * r * 1.05).toFixed(1); }).join('L') + 'Z';
  BGTable({
    id: 'janggi', en: 'Janggi', title: 'チャンギ', sub: '川のない、韓国の将棋。「包」は駒を飛びこえないと動けません。<br />先手は楚、後手は漢です。',
    engine: E, engineUrl: '/play/janggi/engine.js', cols: 9, rows: 10, look: 'cross', pass: true, sides: ['楚', '漢'], ''' + LV + r''',
    options: [{ key: 'mix', name: '馬と象の並びを変える', tag: 'くじ', def: false, desc: '本場では、馬と象の順を対局のたびに選びます。入れると、おたがいの並びがくじで決まります。' }, { key: 'bik', name: '向かい合いで決まる', tag: '昔ながら', def: false, desc: '王と王が、間に駒の無いまま向かい合い、次の手でも離れなければ、その場で点を数えて勝ち負けを決めます。' }],
    under() { const p = (i) => 10 + i * 20; let d = ''; for (let r = 0; r < 10; r++) d += 'M10 ' + p(r) + 'H170'; for (let c = 0; c < 9; c++) d += 'M' + p(c) + ' 10V190'; for (const y of [10, 150]) d += 'M70 ' + y + 'l40 40M110 ' + y + 'l-40 40'; return '<path class="gl" d="' + d + '"/>'; },
    at: (S, c) => S[c],
    piece(p) { const b = p >> 3, q = p & 7, k = b ? '#b3261e' : '#1f6b4f', r = R[q], f = r * 1.18; return '<path d="' + oct(r) + '" transform="translate(0 .9)" fill="#4a3524" opacity=".5"/><path d="' + oct(r) + '" fill="#fbeac8" stroke="' + k + '" stroke-width="1.100"/><text x="10" y="' + (10 + f * 0.36).toFixed(1) + '" text-anchor="middle" font-size="' + f.toFixed(1) + '" font-weight="900" fill="' + k + '">' + ch(p) + '</text>'; },
    check: (S) => (E.inCheck(S) ? E.king(S, S[90]) : -1),
    alert: ({ S, opt }) => (E.inCheck(S) ? '王手です！' : S[92] === 1 ? '相手は休みました。あなたも休むと、点の多いほうが勝ちです' : opt && opt.bik && E.face(S) ? '王が向かい合いました。このままなら、点で決まります' : ''),
    why({ S }, c) { if (!S[c] || S[c] >> 3 !== S[90]) return ''; return E.inCheck(S) ? '王手を防ぐ手しか指せません' : (S[c] & 7) === 6 ? '包は、駒を1つ飛びこえないと動けません' : 'その駒は、いま動けません'; },
    took: (S, N, m) => m !== 'pass' && !!S[m >> 7],
    moveName: (m, S) => (m === 'pass' ? '休みました' : ch(S[m & 127]) + 'を' + pos(m >> 7) + 'へ'),
    info: ({ S }, p) => '点 ' + pt(S, p) + (p ? '（うち後手の分1.5）' : ''),
    note: ({ S, mode, mySide }) => (S[91] >= 70 ? 'あと' + Math.ceil((100 - S[91]) / 2) + '手ずつ、駒を取らないと、点の多いほうが勝ちになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '漢（赤）' : '楚（緑）') + 'です。') + '宮のななめの線は、車・包・兵卒も通れます。'),
    reason: (r, W, O) => (r.why === 'mate' ? O + 'の王は、もう逃げられません。' : { bik: '王が向かい合ったままになりました。', pass: '2人続けて休みました。', fifty: '50手ずつ、駒を取りませんでした。', rep: '同じ局面が3回出ました。' }[r.why] + '点は、楚 ' + r.v[0] + '・漢 ' + r.v[1] + ' です。'),
  });
})();
'''.replace("const pos =", "const pos ="), CROSS, ('search.js',))

write('baghchal', 'バグチャル', '#a8541c', '#f9dfbd', '''
  <p class="goal">4頭の<b>トラ</b>と20匹の<b>ヤギ</b>のたたかいです。トラはヤギを<b>5匹食べれば</b>勝ち。ヤギは4頭のトラを全部<b>動けなくすれば</b>勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>トラは四すみから始めます。ヤギは、はじめは盤にいません。</li>
    <li>ヤギの番には、空いた点に<b>1匹ずつ置きます</b>。20匹を全部置くまで、置いたヤギは動かせません。</li>
    <li>トラの番には、線にそって<b>1つ動く</b>か、となりのヤギをまっすぐ<b>飛びこえて食べます</b>。向こうの点が空いていないと飛べません。</li>
    <li>ヤギを全部置いたら、ヤギも線にそって1つずつ動きます。</li>
  </ol>
  <h3>だいじなこと</h3>
  <ul>
    <li>ななめの線がある点と、ない点があります。線の無い向きへは動けません。</li>
    <li>食べられるときに、食べなくてもかまいません。1回に食べられるのは1匹です。</li>
    <li>トラはトラを飛びこえられません。ヤギは、だれも飛びこえられません。</li>
  </ul>
  <h3>引き分け</h3>
  <ul>
    <li>同じ局面が3回出たとき。ヤギを全部置いてから50手ずつ、1匹も食べられなかったとき。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.BaghChal, sq = (c) => 'ABCDE'[c % 5] + (5 - ((c / 5) | 0)), D = '#33261b';
  const LINES = (() => { const p = (c) => [10 + c % 5 * 24, 10 + ((c / 5) | 0) * 24].join(' '); let d = ''; for (let a = 0; a < 25; a++) for (const b of E.ADJ[a]) if (b > a) d += 'M' + p(a) + 'L' + p(b); return d; })();
  const TIGER = '<circle cx="4.700" cy="4.600" r="2.200" fill="#ee8a35" stroke="' + D + '" stroke-width=".7"/><circle cx="15.300" cy="4.600" r="2.200" fill="#ee8a35" stroke="' + D + '" stroke-width=".7"/><circle cx="10" cy="10.400" r="8" fill="#ee8a35" stroke="' + D + '" stroke-width="1"/><path d="M10 2.600v3.200M7.300 3.200l.6 2.600M12.700 3.200l-.6 2.600M2.300 9.200l3 .5M2.600 12.400l2.900-.4M17.700 9.200l-3 .5M17.400 12.400l-2.900-.4" stroke="' + D + '" stroke-width="1.100" stroke-linecap="round"/><ellipse cx="10" cy="13.600" rx="3.700" ry="2.700" fill="#fff6e6" stroke="' + D + '" stroke-width=".6"/><ellipse cx="10" cy="12.300" rx="1.400" ry=".9" fill="' + D + '"/><circle cx="7" cy="9.200" r="1" fill="' + D + '"/><circle cx="13" cy="9.200" r="1" fill="' + D + '"/>';
  const GOAT = '<path d="M6.600 6.200C4.600 5 4.300 3 5 1.300c.7 1.800 2 2.700 3.500 3.300ZM13.400 6.200c2-1.200 2.300-3.200 1.600-4.900-.7 1.800-2 2.700-3.500 3.300Z" fill="#c9a86a" stroke="' + D + '" stroke-width=".7"/><path d="M5.900 8.300 2.300 7.500c.2 2 1.600 2.900 3.600 2.700ZM14.100 8.300l3.600-.8c-.2 2-1.600 2.900-3.600 2.700Z" fill="#fff" stroke="' + D + '" stroke-width=".7"/><path d="M10 3.800c3 0 4.600 2 4.400 4.900-.2 3.600-1.900 6.900-4.400 6.900s-4.200-3.300-4.400-6.900C5.400 5.800 7 3.800 10 3.800Z" fill="#fff" stroke="' + D + '" stroke-width="1"/><path d="M8.700 15.300 10 18.400l1.300-3.100Z" fill="#e9dcc3" stroke="' + D + '" stroke-width=".7"/><circle cx="8" cy="8.700" r=".9" fill="' + D + '"/><circle cx="12" cy="8.700" r=".9" fill="' + D + '"/><path d="M9.100 12.700h1.800" stroke="' + D + '" stroke-width=".9" stroke-linecap="round"/>';
  BGTable({
    id: 'baghchal', en: 'Bagh Chal', title: 'バグチャル', sub: 'ネパールの「トラとヤギ」。人数も動きもちがう、2つの軍の勝負です。<br />先手はヤギ、後手はトラです。',
    engine: E, engineUrl: '/play/baghchal/engine.js', cols: 5, rows: 5, cw: 24, ch: 24, look: 'cross', sides: ['ヤギ', 'トラ'], ''' + LV + r''',
    under: () => '<path class="gl" d="' + LINES + '"/>',
    at: (S, c) => S[c],
    piece: (p) => (p === 2 ? TIGER : GOAT),
    above(x, xy) { const S = x.S; if (x.phase !== 'play') return ''; const o = new Set(); for (let s = 0; s < 25; s++) if (S[s] === 2) for (const [m, t] of E.JMP[s]) if (S[m] === 1 && !S[t]) o.add(m); return [...o].map((c) => { const p = xy(c); return '<circle class="must" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="9.300"/>'; }).join(''); },
    took: (S, N, m) => N[27] > S[27],
    alert({ S }) { const n = E.threat(S); return n && !S[25] ? 'トラが' + n + '匹をねらっています' : ''; },
    why: ({ S }, c) => (!S[25] && S[26] ? (S[c] ? 'ヤギを全部置くまでは、動かせません。空いた点に置いてください' : '') : S[c] === S[25] + 1 ? (S[25] ? 'そのトラは、いま動けません' : 'そのヤギは、いま動けません') : ''),
    moveName: (m, S) => (m >= 1000 ? 'ヤギを' + sq(m - 1000) + 'に置きました' : (S[m & 31] === 2 ? 'トラを' : 'ヤギを') + sq(m >> 5) + 'へ' + (E.over(m) >= 0 ? '。1匹食べました' : '')),
    info: ({ S }, p) => (p ? '食べたヤギ ' + S[27] + '/5・動けないトラ ' + E.shut(S) + '頭' : 'これから置く ' + S[26] + '匹・取られた ' + S[27] + '匹'),
    note: ({ S, mode, mySide }) => (S[28] >= 70 ? 'あと' + Math.ceil((100 - S[28]) / 2) + '手ずつ、食べられないと引き分けになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? 'トラです。' : 'ヤギです。') ) + (S[26] ? 'ヤギの番は、空いた点をタップして置きます。' : 'ヤギも動けるようになりました。') + '黄色い輪は、いま食べられるヤギです。'),
    reason: (r) => ({ five: 'トラが、ヤギを5匹食べました。', shut: '4頭のトラが、全部動けなくなりました。', stuck: 'ヤギは、動かせる手がありません。', rep: '同じ局面が3回出ました。', long: '50手ずつ、1匹も食べられませんでした。' }[r.why]),
  });
})();
''', CROSS + ' .must { fill: none; stroke: #f0b429; stroke-width: 1.8; pointer-events: none; }', ('search.js',))

write('musashi', '十六むさし', '#5b4a8c', '#e2dcf2', '''
  <p class="goal"><b>子</b>16個で<b>親</b>1つを追いかける、江戸時代の盤ゲームです。子は親を<b>動けなくすれば</b>勝ち。親は子を減らして、<b>4個以下</b>にすれば勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>親はまん中、子はまわりに並びます。親から始めます。</li>
    <li>親も子も、線にそって、となりの空いた点へ1つ動きます。</li>
    <li>親が動いて、2つの子の<b>ちょうどまん中に入る</b>と、両どなりの子を2つとも取れます。まっすぐ向かい合う2つだけです。何組もいっぺんに取れることもあります。</li>
    <li>子は、親を取れません。まわりをふさいで、動けなくします。</li>
  </ol>
  <h3>牛部屋</h3>
  <ul>
    <li>下の三角の所を「<b>牛部屋</b>」といいます。入り口は、四角の下の辺のまん中1か所だけ。親を追いこむと、出口をふさぐだけで勝てます。</li>
  </ul>
  <h3>引き分けはありません</h3>
  <ul>
    <li>同じ局面が3回出るか、60手ずつ子が取られないままなら、追いこめなかったことになり、<b>親の勝ち</b>です。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>昔の遊びなので、決まりは土地によって少しずつちがいます。「何個まで減ったら親の勝ちか」と、くり返しの数え方は、このサイトで決めました。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Musashi, GRID = Array(49).fill(-1); E.XY.forEach(([x, y], i) => { GRID[y * 7 + x + 1] = i; }); const CELL = E.XY.map(([x, y]) => y * 7 + x + 1);
  const name = (i) => (i > 24 ? '牛部屋の' + (i < 28 ? ['左上', '入り口', '右上'][i - 25] : ['左はし', '左', 'まん中', '右', '右はし'][i - 28]) : (i % 5 + 1) + 'の' + '一二三四五'[(i / 5) | 0]);
  const LINES = (() => { const p = (i) => [E.XY[i][0] * 22 + 32, E.XY[i][1] * 22 + 10].join(' '); let d = ''; for (let a = 0; a < 33; a++) for (const b of E.ADJ[a]) if (b > a) d += 'M' + p(a) + 'L' + p(b); return d; })();
  const near = (S) => { const f = S.indexOf(1); let n = 0; for (const x of E.ADJ[f]) if (!S[x]) n = Math.max(n, E.takes(S, x).length); return n; };
  BGTable({
    id: 'musashi', en: 'Juroku Musashi', title: '十六むさし', sub: '親1つを、16個の子で追いつめる。江戸の子どもも遊んだ盤ゲームです。<br />先に3本取った…とはならず、親はなかなかつかまりません。',
    engine: { ...E, steps: (m) => [CELL[m & 63], CELL[m >> 6]] }, engineUrl: '/play/musashi/engine.js', cols: 7, rows: 7, cw: 22, ch: 22, look: 'cross', noFlip: true, sides: ['親', '子'], ''' + LV + r''',
    skip: (c) => GRID[c] < 0,
    under: () => '<path class="gl" d="' + LINES + '"/>',
    at: (S, c) => S[GRID[c]] || 0,
    piece: (p) => (p === 1 ? '<circle cx="10" cy="10.900" r="8.700" fill="#33261b"/><circle cx="10" cy="10" r="8.700" fill="#c7372f" stroke="#33261b" stroke-width=".9"/><circle cx="10" cy="10" r="6.900" fill="none" stroke="#ffd873" stroke-width=".8"/><text x="10" y="13.700" text-anchor="middle" font-size="10" font-weight="900" fill="#fffaf0">親</text>' : '<circle cx="10" cy="10.900" r="6.600" fill="#33261b"/><circle cx="10" cy="10" r="6.600" fill="#fffaf0" stroke="#33261b" stroke-width=".9"/><circle cx="10" cy="10" r="3" fill="#5b4a8c"/>'),
    took: (S, N) => E.kids(N) < E.kids(S),
    alert({ S }) { const n = near(S); return !n ? '' : S[33] ? '親が、次に' + n + '個取れる形です' : n + '個取れる所があります'; },
    why: ({ S }, c) => (S[GRID[c]] === S[33] + 1 ? 'その駒は、いま動けません' : ''),
    moveName(m, S) { const n = S[33] ? 0 : E.takes(E.apply(S.map((v, i) => (i === 33 ? 1 : v)), m), m >> 6).length; return (S[33] ? '子を' : '親を') + name(m >> 6) + 'へ' + (n ? '。子を' + n + '個取りました' : ''); },
    info: ({ S }, p) => (p ? '残り ' + E.kids(S) + '個' : '取った子 ' + (16 - E.kids(S)) + '個'),
    note: ({ S, mode, mySide }) => (S[34] >= 80 ? 'あと' + Math.ceil((120 - S[34]) / 2) + '手ずつ、子が取られなければ、親の勝ちになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '子です。親を、下の三角（牛部屋）へ追いこみましょう。' : '親です。2つの子のまん中に入ると、両方取れます。')) + '子が4個以下になると、親の勝ちです。'),
    reason: (r) => ({ few: '子が' + '4個以下になりました。', shut: '親が、動けなくなりました。', stuck: '子は、動かせる手がありません。', rep: '同じ局面が3回出ました。追いこめなかったので、親の勝ちです。', long: '60手ずつ、子が取られませんでした。追いこめなかったので、親の勝ちです。' }[r.why]),
  });
})();
'''.replace('<br />先に3本取った…とはならず、親はなかなかつかまりません。', '<br />先手は親、後手は子です。').replace("'子が' + '4個", "'子が4個"), CROSS, ('search.js',))
