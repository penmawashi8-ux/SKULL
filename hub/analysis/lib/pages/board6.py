import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
LV = "levels: ['よわい', 'ふつう', 'つよい', '最強']"

write('nim', '石取りゲーム', '#4a5d3a', '#dfe8cf', '''
  <p class="goal">4列に並んだ石を、かわりばんこに取ります。<b>最後の1個を取ったほうが負け</b>です。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>自分の番に、<b>どれか1つの列</b>をえらび、好きな数だけ取ります。1個でも、列の全部でもかまいません。</li>
    <li>2つの列から同時に取ることはできません。パスもできません。</li>
    <li>最後の1個を取ることになった人の負けです。</li>
  </ol>
  <h3>操作</h3>
  <ul>
    <li>石をタップすると、<b>その石から右の全部</b>に印がつきます。もう一度同じ石をタップすると取ります。</li>
  </ul>
  <h3>設定</h3>
  <ul>
    <li><b>最後を取ったら勝ち</b>：勝ち負けを逆にします。</li>
    <li><b>石の数をくじで決める</b>：1・3・5・7個ではなく、毎回ちがう形から始めます。</li>
  </ul>
  <h3>コツ</h3>
  <ul>
    <li>石が多い列が1つだけになったら、残りの「1個だけの列」の数を数えます。相手に<b>奇数個</b>の1個列だけを残せば勝ちです。</li>
    <li>いつもの1・3・5・7の形は、後手が正しく取れば必ず勝てます。</li>
  </ul>
''', '''
(() => {
  'use strict';
  const E = window.Nim, D = '#4a3524', off = (S, r) => (7 - S[5 + r]) >> 1, idx = (S, c) => { const r = Math.floor(c / 7), i = c % 7 - off(S, r); return i >= 0 && i < S[5 + r] ? [r, i] : null; };
  const stone = '<ellipse cx="10" cy="11.200" rx="8" ry="7" fill="' + D + '" opacity=".35"/><ellipse cx="10" cy="10" rx="8" ry="7" fill="#8d9aa0" stroke="' + D + '" stroke-width="1"/><path d="M4.500 8.500C6 5.500 9 4.500 11.500 4.800" fill="none" stroke="#e6ecee" stroke-width="1.300" stroke-linecap="round"/>';
  BGTable({
    id: 'nim', en: 'Nim', title: '石取りゲーム', sub: '好きな列から、好きな数だけ取る。最後の1個を取ったら負け。<br />ルールは10秒、必勝法は120年前に見つかっています。',
    engine: E, engineUrl: '/play/nim/engine.js', cols: 7, rows: 4, ch: 24, look: 'nim', noFlip: true, sides: ['先手', '後手'], ''' + LV + ''',
    options: [{ key: 'last', name: '最後を取ったら勝ち', tag: 'ちがう遊び方', def: false, desc: '最後の1個を取った人の勝ちにします。' }, { key: 'mix', name: '石の数をくじで決める', tag: '毎回ちがう形', def: false, desc: '4列の石の数を、対局ごとにくじで決めます（1列に1〜7個）。' }],
    under: ({ S }, xy) => { let h = ''; for (let c = 0; c < 28; c++) if (idx(S, c)) { const [x, y] = xy(c); h += '<ellipse cx="' + (x + 10) + '" cy="' + (y + 11) + '" rx="6.500" ry="5.500" class="hole"/>'; } return h; },
    at: (S, c) => { const z = idx(S, c); return z && z[1] < S[z[0]] ? 1 : 0; }, piece: () => stone,
    above: ({ S, sel }, xy) => { if (!sel.length) return ''; const [r, i] = idx(S, sel[0]); let h = ''; for (let k = i; k < S[r]; k++) { const [x, y] = xy(E.cellOf(S, r, k)); h += '<ellipse class="gone" cx="' + (x + 10) + '" cy="' + (y + 10) + '" rx="8.600" ry="7.800"/>'; } return h; },
    why: ({ S }, c) => (idx(S, c) ? 'その石は、もう取られています' : '石をタップしてください'),
    alert: ({ sel, S, opt }) => (sel.length ? S[idx(S, sel[0])[0]] - idx(S, sel[0])[1] + '個取ります。もう一度タップしてください。' : E.sum(S) === 1 && !opt.last ? '石は、あと1個です。' : ''),
    moveName: (m, S) => (m >> 3) + 1 + '列目から' + (S[m >> 3] - (m & 7)) + '個取りました',
    info: ({ S, opt }, p) => (p === 0 ? '残りの石 ' + E.sum(S) + '個' : opt.last ? '最後を取ったら勝ち' : '最後を取ったら負け'),
    note: ({ sel }) => (sel.length ? '印のついた石を取ります。別の石をタップすると、えらび直せます。' : '石をタップすると、そこから右の石をまとめてえらびます。'),
    reason: (r, W, O) => (r.why === 'took' ? W + 'が、最後の石を取りました。' : O + 'が、最後の石を取りました。'),
  });
})();
''', '.board-wrap.nim { background: #dfe8cf; } .nim .sq { fill: none; stroke: none; } .nim .selring, .nim .ring { display: none; } .hole { fill: none; stroke: #8a9a78; stroke-width: .7; stroke-dasharray: 1.600 1.600; } .gone { fill: rgba(240, 180, 41, .35); stroke: #b3261e; stroke-width: 1.500; pointer-events: none; }')

write('foxhounds', 'キツネと猟犬', '#a8501f', '#f6dcc4', '''
  <p class="goal">1ぴきの<b>きつね</b>と、4ひきの<b>猟犬</b>の勝負です。きつねは逃げきれば勝ち、猟犬は囲めば勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>色のこいマスだけを使います。きつねから始めて、交互に1つ動かします。</li>
    <li>きつねは、ななめに1マス、<b>前にもうしろにも</b>動けます。</li>
    <li>猟犬は、ななめ<b>前</b>に1マスだけ。うしろへはもどれません。1回に動くのは1ぴきです。</li>
    <li>駒を飛びこえることも、取ることもできません。</li>
  </ol>
  <h3>勝ち負け</h3>
  <ul>
    <li>きつねが、猟犬を<b>全部ぬいて</b>奥へ出たら、きつねの勝ちです。</li>
    <li>きつねが動けなくなったら、猟犬の勝ちです。</li>
  </ul>
  <h3>コツ</h3>
  <ul>
    <li>猟犬は、横に<b>すき間のない列</b>をくずさずに進むのが基本です。</li>
    <li>正しく動けば、猟犬が必ず勝てます。きつねは、相手のまちがいを待つ側です。</li>
  </ul>
''', '''
(() => {
  'use strict';
  const E = window.FoxHounds, D = '#4a3524';
  const fox = '<path d="M3 3L7 6.500H13L17 3L17 10C17 14 13 17.500 10 18C7 17.500 3 14 3 10Z" fill="#e8762c" stroke="' + D + '" stroke-width="1" stroke-linejoin="round"/><path d="M3.700 11C5.500 11 8 13 10 17.300C12 13 14.500 11 16.300 11C15.500 14.500 12.500 17 10 17.500C7.500 17 4.500 14.500 3.700 11Z" fill="#fff6e6"/><circle cx="7" cy="10" r="1.100" fill="' + D + '"/><circle cx="13" cy="10" r="1.100" fill="' + D + '"/><circle cx="10" cy="16.200" r="1.300" fill="' + D + '"/>';
  const dog = '<path d="M5 5C6 3 14 3 15 5L15.500 12C15 16 12.500 18 10 18C7.500 18 5 16 4.500 12Z" fill="#5b7ea8" stroke="' + D + '" stroke-width="1"/><path d="M5.200 4.600C2.500 4.600 1.500 8 2 12.500C3.500 13 5 11.500 5.300 9Z" fill="#33506f" stroke="' + D + '" stroke-width="1" stroke-linejoin="round"/><path d="M14.800 4.600C17.500 4.600 18.500 8 18 12.500C16.500 13 15 11.500 14.700 9Z" fill="#33506f" stroke="' + D + '" stroke-width="1" stroke-linejoin="round"/><ellipse cx="10" cy="14.200" rx="3.400" ry="2.900" fill="#eef3f8"/><ellipse cx="10" cy="12.800" rx="1.600" ry="1.100" fill="' + D + '"/><circle cx="7.500" cy="9.200" r="1" fill="' + D + '"/><circle cx="12.500" cy="9.200" r="1" fill="' + D + '"/>';
  const sq = (c) => 'ABCDEFGH'[c & 7] + (8 - (c >> 3));
  BGTable({
    id: 'foxhounds', en: 'Fox and Hounds', title: 'キツネと猟犬', sub: '1ぴき対4ひき。ぬけるか、囲むか。<br />100年以上前から、チェス盤で遊ばれてきた追いかけっこです。',
    engine: E, engineUrl: '/play/foxhounds/engine.js', cols: 8, rows: 8, look: 'fh', sides: ['きつね', '猟犬'], ''' + LV + ''',
    options: [{ key: 'mix', name: 'きつねの場所をくじで決める', tag: '毎回ちがう形', def: false, desc: 'きつねが始まるマスを、手前の列の4つからくじで決めます。' }],
    at: (S, c) => (c === S[4] ? 1 : S.slice(0, 4).includes(c) ? 2 : 0), piece: (p) => (p === 1 ? fox : dog),
    why: ({ S }, c) => (((c >> 3) + (c & 7)) % 2 === 0 ? '色のこいマスだけを使います' : S[5] ? (c === S[4] ? 'いまは猟犬の番です' : S.slice(0, 4).includes(c) ? 'その猟犬は、もう前へ進めません' : '動かす猟犬をタップしてください') : S.slice(0, 4).includes(c) ? 'いまは、きつねの番です' : 'きつねをタップしてください'),
    grab: true, moveName: (m) => sq(m & 63) + 'から' + sq(m >> 6) + 'へ動きました',
    info: ({ S }, p) => (p ? '囲めば勝ち' : '奥へぬければ勝ち'),
    note: ({ S, mode, mySide }) => (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '猟犬（4ひき）' : 'きつね') + 'です。') + (S[5] ? '猟犬は、前にしか進めません。' : 'きつねは、うしろにも動けます。'),
    reason: (r, W, O) => ({ past: 'きつねが、猟犬を全部ぬきました。', trap: 'きつねは、もう動けません。', stuck: '猟犬が、動けなくなりました。' }[r.why]),
  });
})();
''', '.fh .sq { fill: #fbeedd; } .fh .sq.dark { fill: #d9a066; } .fh .sq.last { fill: #ffe27a; } .stand p { width: 64px; }')

write('owari', 'オワリ', '#7a4a1e', '#f0dcc0', '''
  <p class="goal">西アフリカの種まきゲームです。相手の穴の種を<b>2個か3個</b>にして取ります。48個のうち、<b>25個</b>取れば勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>手前の6つが自分の穴です。どれか1つの種を全部つかみ、<b>左まわり</b>（反時計まわり）に1個ずつまきます。</li>
    <li>12個以上まくときは、もとの穴をとばします。</li>
    <li>最後の1個が<b>相手の穴</b>に入り、そこが<b>2個か3個</b>になったら、その種を取ります。1つ手前の穴も2個か3個なら、続けて取れます。</li>
  </ol>
  <h3>だいじな決まり</h3>
  <ul>
    <li>相手の穴が全部空のときは、<b>相手に種がとどく手</b>を打ちます。とどく手が無ければ、そこで終わりです。</li>
    <li>相手の種を<b>全部取ってしまう</b>手は、打てますが、1個も取れません。</li>
    <li>終わったとき盤に残った種は、その側の人のものになります。</li>
    <li>同じ形が3回出たとき、取らない手が100手続いたときも、そこで終わりにして数えます。</li>
  </ul>
  <h3>マンカラとのちがい</h3>
  <ul>
    <li>ゴールの穴には種をまきません。もう一度打てることもありません。相手の種を<b>数でねらう</b>遊びです。</li>
  </ul>
''', '''
(() => {
  'use strict';
  const E = window.Owari, D = '#4a3524', P = [[10, 10], [6.500, 8], [13.500, 12], [13.200, 7], [6.800, 13], [10, 5.500], [10, 14.500], [5, 10.500], [15, 9.500], [8, 11], [12, 9], [10, 8]];
  const seeds = (n) => { let h = ''; for (let i = 0; i < Math.min(n, 12); i++) h += '<ellipse cx="' + P[i][0] + '" cy="' + P[i][1] + '" rx="1.900" ry="1.600" fill="' + (i % 3 ? '#7f8f5a' : '#5f7040') + '" stroke="#2f3a1c" stroke-width=".4"/>'; return h + '<rect x="12.400" y="13.400" width="7.600" height="6.400" rx="3" fill="#fffaf0" stroke="' + D + '" stroke-width=".7"/><text x="16.200" y="18.300" font-size="5.200" fill="' + D + '">' + n + '</text>'; };
  const no = (p) => (p % 6) + 1 + '番の穴';
  BGTable({
    id: 'owari', en: 'Oware', title: 'オワリ', sub: 'アフリカの種まきゲーム。相手の穴を2個か3個にして取る。<br />2002年に、正しく打てば引き分けと分かりました。',
    engine: E, engineUrl: '/play/owari/engine.js', cols: 6, rows: 2, ch: 24, look: 'ow', oneTap: true, sides: ['先手', '後手'], ''' + LV + ''',
    under: (c0, xy) => { let h = ''; for (let c = 0; c < 12; c++) { const [x, y] = xy(c); h += '<circle class="pit' + (c0.last.includes(c) ? ' lt' : '') + '" cx="' + (x + 10) + '" cy="' + (y + 10) + '" r="9.200"/>'; } return h; },
    at: (S, c) => S[E.pit(c)], piece: (n) => seeds(n), took: (a, b) => a[12] + a[13] !== b[12] + b[13],
    why: ({ S }, c) => { const p = E.pit(c); return (p > 5 ? 1 : 0) !== S[14] ? '自分の側（手前の列）の穴をえらんでください' : !S[p] ? 'その穴は空です' : '相手に種がとどく穴をえらんでください'; },
    alert: ({ S }) => (S.slice((S[14] ^ 1) * 6, (S[14] ^ 1) * 6 + 6).every((x) => !x) ? '相手の穴が空です。種がとどく手を打ってください。' : ''),
    moveName: (m, S) => { const N = E.apply(S, m), g = N[12 + S[14]] - S[12 + S[14]]; return no(m) + 'をまき' + (g ? '、' + g + '個取りました' : 'ました'); },
    info: ({ S }, p) => '取った種 <b class="big">' + S[12 + p] + '</b>個',
    note: ({ mode }) => (mode === 'pvp' ? '' : '手前の列があなたの穴です。') + '種は左まわりに1個ずつまきます。25個取れば勝ちです。',
    reason: (r, W, O, { S }) => { const t = E.total(S), s = Math.max(...t) + '対' + Math.min(...t) + '。'; return { most: W + 'が、半分より多く取りました。', even: '24個ずつ取りました。', end: '打てる穴が無くなりました。' + s, rep: '取り合いが進まないので、ここで数えました。' + s }[r.why]; },
  });
})();
''', '.board-wrap.ow { background: #b98450; } .ow .sq { fill: none; stroke: none; } .pit { fill: #8f6135; stroke: #4a3524; stroke-width: .8; } .pit.lt { fill: #a87a3e; stroke: #ffe27a; stroke-width: 1.200; } .stand .info .big { font-size: 18px; } .stand { min-height: 44px; }', ('search.js',))

write('dots', '点と箱', '#2b5d8a', '#d3e4f2', '''
  <p class="goal">点と点を線でつなぎ、<b>箱を多く囲んだほう</b>が勝ちです。130年以上前に数学者が紹介した、紙とえんぴつの陣取りです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>となりあう2つの点のあいだをタップして、線を1本引きます。</li>
    <li>箱の<b>4本目の線</b>を引いた人が、その箱をもらいます。だれが引いた線でもかまいません。</li>
    <li>箱をもらった人は、<b>続けてもう1本</b>引きます。取れるかぎり続きます。</li>
    <li>20個の箱のうち、11個取れば勝ちです。10個ずつなら引き分けです。</li>
  </ol>
  <h3>コツ</h3>
  <ul>
    <li>箱の<b>3本目</b>を引くと、相手に取られます。はじめは、3本目にならない所を引きます。</li>
    <li>引ける所が無くなると、箱が<b>つながった列</b>を、だれかが開けることになります。</li>
    <li>長い列をもらうときは、<b>最後の2個をわざと残す</b>手があります。相手は2個もらうかわりに、次の列を開けることになります。</li>
  </ul>
''', '''
(() => {
  'use strict';
  const E = window.Dots, CO = ['#d2553f', '#2f6fae'], EC = new Map(); for (let e = 0; e < E.NE; e++) EC.set(E.cell(e), e);
  const line = (c, xy, cls, col) => { const [x, y] = xy(c), h = Math.floor(c / 9) % 2 === 0; return '<line class="' + cls + '"' + (col ? ' stroke="' + col + '"' : '') + ' x1="' + (h ? x - 10 : x + 10) + '" y1="' + (h ? y + 10 : y - 10) + '" x2="' + (h ? x + 30 : x + 10) + '" y2="' + (h ? y + 10 : y + 30) + '"/>'; };
  BGTable({
    id: 'dots', en: 'Dots and Boxes', title: '点と箱', sub: '線を1本ずつ引いて、箱を囲む陣取り。<br />かんたんなのに、最後の数手で大どんでん返しがあります。',
    engine: E, engineUrl: '/play/dots/engine.js', cols: 9, rows: 11, look: 'db', oneTap: true, noFlip: true, sides: ['先手', '後手'], ''' + LV + ''',
    under: ({ S }, xy) => { let h = ''; S.b.forEach((p, b) => { if (p) { const [x, y] = xy((Math.floor(b / 4) * 2 + 1) * 9 + (b % 4) * 2 + 1); h += '<rect x="' + (x - 10) + '" y="' + (y - 10) + '" width="40" height="40" fill="' + CO[p - 1] + '" opacity=".38"/>' + (p === 1 ? '<circle cx="' + (x + 10) + '" cy="' + (y + 10) + '" r="7" fill="none" stroke="' + CO[0] + '" stroke-width="2.400"/>' : '<path d="M' + (x + 4) + ' ' + (y + 4) + 'l12 12M' + (x + 16) + ' ' + (y + 4) + 'l-12 12" stroke="' + CO[1] + '" stroke-width="2.400" stroke-linecap="round"/>'); } }); return h; },
    at: () => 0, piece: () => '',
    above: ({ S, last }, xy) => { let h = ''; for (const [c, e] of EC) h += S.e[e] ? line(c, xy, 'ln' + (last.includes(c) ? ' lt' : ''), CO[S.e[e] - 1]) : line(c, xy, 'gh'); for (let r = 0; r < 11; r += 2) for (let k = 0; k < 9; k += 2) { const [x, y] = xy(r * 9 + k); h += '<circle class="pt" cx="' + (x + 10) + '" cy="' + (y + 10) + '" r="3.200"/>'; } return h; },
    took: (a, b) => a.b.join() !== b.b.join(),
    why: ({ S }, c) => (EC.has(c) ? 'そこには、もう線があります' : '点と点のあいだをタップしてください'),
    alert: ({ S, H }) => (H.length > 1 && H[H.length - 2].t === S.t ? '箱を取ったので、もう1本引けます。' : ''),
    moveName: (m, S) => { const N = E.apply(S, m), g = N.b.filter(Boolean).length - S.b.filter(Boolean).length; return '線を引' + (g ? 'いて、箱を' + g + '個取りました' : 'きました'); },
    info: ({ S }, p) => '<b class="big" style="color:' + CO[p] + '">' + (p ? '×' : '○') + ' ' + E.score(S)[p] + '</b>箱',
    note: () => '点と点のあいだをタップすると、線を引きます。11箱取れば勝ちです。',
    reason: (r, W, O, { S }) => { const s = E.score(S); return Math.max(...s) + '箱対' + Math.min(...s) + '箱。' + (r.why === 'most' ? '半分より多く取りました。' : ''); },
  });
})();
''', '.board-wrap.db { background: #fffdf6; } .db .sq { fill: none; stroke: none; } .ln { stroke-width: 4; stroke-linecap: round; pointer-events: none; } .ln.lt { stroke-width: 6; } .gh { stroke: #c9d5de; stroke-width: 1.200; stroke-dasharray: 2 2.500; pointer-events: none; } .pt { fill: #4a3524; pointer-events: none; } .stand .info .big { font-size: 18px; } .stand { min-height: 44px; }')
