import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
LV = "levels: ['よわい', 'ふつう', 'つよい', '最強']"
CROSS = '.board-wrap.cross .sq.last { fill: #ffe27a; } .board-wrap.cross .sq.chk { fill: #f2a08e; }'
write('xiangqi', '中国象棋', '#9c2f2a', '#f4d3c9', '''
  <p class="goal">相手の<b>帥（将）</b>を、逃げられなくしたら勝ちです。駒は線の<b>交わった所</b>に置きます。</p>
  <h3>駒の動き</h3>
  <ul>
    <li><b>車</b>：たてか横に、どこまでも。将棋の飛車と同じです。</li>
    <li><b>砲</b>：動くときは車と同じ。取るときだけ、<b>間に駒を1つはさんで</b>、その向こうを取ります。</li>
    <li><b>馬</b>：たてか横に1つ、続けてななめに1つ。となりに駒があると、その向きには進めません。</li>
    <li><b>相（象）</b>：ななめにちょうど2つ。川は渡れません。間に駒があると進めません。</li>
    <li><b>仕（士）</b>：ななめに1つ。×印の「宮」から出られません。</li>
    <li><b>帥（将）</b>：たてか横に1つ。宮から出られません。</li>
    <li><b>兵（卒）</b>：前に1つ。川を渡ると、横にも進めます。下がれません。</li>
  </ul>
  <h3>だいじなきまり</h3>
  <ul>
    <li>帥と将が、間に駒が無いまま<b>向かい合う手</b>は指せません。</li>
    <li>動かせる手が無くなったら、王手でなくても負けです。</li>
    <li>同じ局面が3回出たら引き分け。ただし、王手をかけ続けたほうがいれば、その人の負けです。</li>
    <li>おたがい60手ずつ、駒を取らなければ引き分けです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Xiangqi, K = [['', '帥', '仕', '相', '馬', '車', '砲', '兵'], ['', '将', '士', '象', '馬', '車', '砲', '卒']], ch = (p) => K[p >> 3][p & 7], NUM = '一二三四五六七八九十';
  const pos = (s) => '１２３４５６７８９'[8 - s % 9] + 'の' + NUM[(s / 9) | 0], lost = (S, p) => { const n = [0, 1, 2, 2, 2, 2, 2, 5]; for (let s = 0; s < 90; s++) if (S[s] && S[s] >> 3 === p) n[S[s] & 7]--; return n; };
  BGTable({
    id: 'xiangqi', en: 'Xiangqi', title: '中国象棋', sub: '「砲」が駒を飛びこえて取る、中国の将棋。<br />駒をタップすると、行ける所に印が出ます。',
    engine: E, engineUrl: '/play/xiangqi/engine.js', cols: 9, rows: 10, look: 'cross', sides: ['紅', '黒'], ''' + LV + r''',
    under() {
      const p = (i) => 10 + i * 20; let d = ''; for (let r = 0; r < 10; r++) d += 'M10 ' + p(r) + 'H170'; for (let c = 0; c < 9; c++) d += c % 8 ? 'M' + p(c) + ' 10V90M' + p(c) + ' 110V190' : 'M' + p(c) + ' 10V190';
      for (const y of [10, 150]) d += 'M70 ' + y + 'l40 40M110 ' + y + 'l-40 40'; let k = ''; for (const [r, cs] of [[2, [1, 7]], [7, [1, 7]], [3, [0, 2, 4, 6, 8]], [6, [0, 2, 4, 6, 8]]]) for (const c of cs) for (const a of [-1, 1]) if (c + a >= 0 && c + a < 9) for (const b of [-1, 1]) k += 'M' + (p(c) + a * 2) + ' ' + (p(r) + b * 5) + 'v' + -b * 3 + 'h' + a * 3;
      return '<path class="gl" d="' + d + k + '"/><text class="river" x="50" y="104.500">楚 河</text><text class="river" x="130" y="104.500">漢 界</text>';
    },
    at: (S, c) => S[c],
    piece(p) { const b = p >> 3, k = b ? '#23303a' : '#b3261e'; return '<circle cx="10" cy="10.900" r="8.800" fill="#4a3524" opacity=".5"/><circle cx="10" cy="10" r="8.800" fill="#fbeac8" stroke="' + k + '" stroke-width="1"/><circle cx="10" cy="10" r="7.200" fill="none" stroke="' + k + '" stroke-width=".5"/><text x="10" y="13.900" text-anchor="middle" font-size="10.800" font-weight="900" fill="' + k + '">' + ch(p) + '</text>'; },
    check: (S) => (E.inCheck(S) ? E.king(S, S[90]) : -1),
    alert: ({ S }) => (E.inCheck(S) ? '王手です！' : ''),
    why({ S }, c) { if (!S[c] || S[c] >> 3 !== S[90]) return ''; return E.inCheck(S) ? '王手を防ぐ手しか指せません' : 'その駒は、いま動けません'; },
    took: (S, N, m) => !!S[m >> 7],
    moveName: (m, S) => ch(S[m & 127]) + 'を' + pos(m >> 7) + 'へ',
    info({ S }, p) { const n = lost(S, p), a = []; for (const q of [5, 6, 4, 3, 2, 7]) if (n[q] > 0) a.push(ch(q + p * 8) + (n[q] > 1 ? '×' + n[q] : '')); return a.length ? '取られた駒 ' + a.join(' ') : '取られた駒は、ここに出ます'; },
    note: ({ S, mode, mySide }) => (S[91] >= 80 ? 'あと' + Math.ceil((120 - S[91]) / 2) + '手ずつ、駒を取らないと引き分けになります。' : mode === 'pvp' ? '' : 'あなたは' + (mySide ? '黒' : '紅') + 'です。まん中の「川」を渡ると、兵は横にも進めます。'),
    reason: (r, W, O) => ({ mate: O + 'の' + (r.w ? '帥' : '将') + 'は、もう逃げられません。', stuck: O + 'は、動かせる手がありません。', chase: O + 'が王手をかけ続けて、同じ局面が3回出ました。', rep: '同じ局面が3回出ました。', sixty: '60手ずつ、駒を取りませんでした。', poor: '攻められる駒が、両方とも無くなりました。' }[r.why]),
  });
})();
''', CROSS + ' .gl { fill: none; stroke: #4a3524; stroke-width: .7; } .river { font-size: 9px; font-weight: 700; fill: #8a6a3f; text-anchor: middle; }', ('search.js',))

write('jungle', '闘獣棋', '#2f6b4a', '#d2e8d3', '''
  <p class="goal">自分の駒を1つでも、相手の<b>巣</b>（いちばん奥のまん中）に入れたら勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>駒は、たてか横に1マス動きます。</li>
    <li>数字が<b>同じか小さい</b>相手の駒を取れます。強い順に、ぞう8・ライオン7・とら6・ひょう5・おおかみ4・いぬ3・ねこ2・ねずみ1です。</li>
    <li>いちばん弱い<b>ねずみ</b>だけは、いちばん強い<b>ぞう</b>を取れます。ぞうは、ねずみを取れません。</li>
  </ol>
  <h3>川とわな</h3>
  <ul>
    <li>川に入れるのは、ねずみだけです。川と岸のあいだでは、取り合えません。</li>
    <li>ライオンととらは、川を<b>飛びこえて</b>向こう岸へ行けます。間の川にねずみがいると、飛べません。</li>
    <li>巣のまわりの3マスは<b>わな</b>です。相手のわなに入った駒は、どんな弱い駒にも取られます。</li>
    <li>自分の巣には入れません。</li>
  </ul>
  <h3>引き分け</h3>
  <ul>
    <li>同じ局面が3回出たとき。おたがい50手ずつ、駒を取らなかったとき。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Jungle, NM = ['', 'ねずみ', 'ねこ', 'いぬ', 'おおかみ', 'ひょう', 'とら', 'ライオン', 'ぞう'], k = (p) => ((p - 1) & 7) + 1, own = (p) => (p > 8 ? 1 : 0), pos = (s) => 'ABCDEFG'[s % 7] + (9 - ((s / 7) | 0));
  const D = '#33261b', eye = (a, b) => '<circle cx="' + (10 - a) + '" cy="' + b + '" r=".85" fill="' + D + '"/><circle cx="' + (10 + a) + '" cy="' + b + '" r=".85" fill="' + D + '"/>', two = (f) => f(1) + f(-1), X = (s, x) => (10 + s * x).toFixed(1);
  const el = (x, y, rx, ry, f, ro) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '" stroke="' + D + '" stroke-width=".55"' + (ro ? ' transform="rotate(' + ro + ' ' + x + ' ' + y + ')"' : '') + '/>', pa = (d, f) => '<path d="' + d + '" fill="' + (f || 'none') + '" stroke="' + D + '" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round"/>';
  const FACE = [null,
    two((s) => el(X(s, 4.1), 6.9, 2.7, 2.7, '#f0b9b4')) + el(10, 10.8, 4.4, 4.1, '#b9b4ae') + eye(1.7, 10.2) + '<circle cx="10" cy="12.700" r=".9" fill="#e2766c"/>' + two((s) => pa('M' + X(s, 1.6) + ' 12.9l' + s * 3 + ' .4')),
    two((s) => pa('M' + X(s, 4.6) + ' 9.6L' + X(s, 4.4) + ' 4.6L' + X(s, 1.2) + ' 7Z', '#f2a95c')) + el(10, 10.7, 4.8, 4.2, '#f2a95c') + eye(1.9, 10.1) + '<path d="M9.300 11.900h1.400l-.7.9Z" fill="' + D + '"/>' + two((s) => pa('M' + X(s, 2.2) + ' 12l' + s * 3.2 + ' -.4M' + X(s, 2.2) + ' 12.900l' + s * 3.2 + ' .4')),
    el(10, 10.3, 4.6, 4.5, '#e9cfa4') + two((s) => el(X(s, 4.6), 9.4, 1.7, 3.3, '#8a5a35', s * -14)) + eye(1.8, 9.6) + el(10, 12.2, 2.2, 1.7, '#fff6e6') + '<ellipse cx="10" cy="11.500" rx="1.100" ry=".8" fill="' + D + '"/>',
    two((s) => pa('M' + X(s, 4.8) + ' 9.4L' + X(s, 4.2) + ' 3.900L' + X(s, 1.3) + ' 7Z', '#7f8a94')) + pa('M5.200 9.200Q10 4.800 14.800 9.200Q14.200 13 10 15.400Q5.800 13 5.200 9.200Z', '#7f8a94') + pa('M7.200 11.200Q10 9.600 12.800 11.200Q12.400 13.200 10 14.900Q7.600 13.200 7.200 11.200Z', '#f3f1ec') + eye(2.2, 9.5) + '<ellipse cx="10" cy="14.100" rx=".95" ry=".7" fill="' + D + '"/>',
    two((s) => el(X(s, 3.9), 6.7, 1.6, 1.6, '#e9b949')) + el(10, 10.6, 4.9, 4.4, '#f3cf62') + [[7.2, 8], [10, 7.3], [12.800, 8], [6, 10.600], [14, 10.600], [7, 13], [13, 13]].map(([a, b]) => '<circle cx="' + a + '" cy="' + b + '" r=".75" fill="#7a4a1c"/>').join('') + eye(1.9, 10.2) + el(10, 12.5, 1.9, 1.4, '#fff6e6') + '<ellipse cx="10" cy="12" rx=".9" ry=".6" fill="' + D + '"/>',
    two((s) => el(X(s, 3.9), 6.700, 1.7, 1.7, '#ee8a35')) + el(10, 10.6, 5, 4.5, '#ee8a35') + pa('M10 6.300v2M8.500 6.600l.3 1.500M11.500 6.600l-.3 1.500M5.200 10l1.700.3M5.500 12l1.600-.3M14.800 10l-1.700.3M14.500 12l-1.600-.3') + eye(1.9, 10) + el(10, 12.5, 2.1, 1.5, '#fff6e6') + '<ellipse cx="10" cy="12" rx=".95" ry=".65" fill="' + D + '"/>',
    Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return el((10 + Math.cos(a) * 4.8).toFixed(1), (10.2 + Math.sin(a) * 4.6).toFixed(1), 2, 2, '#a65f22'); }).join('') + el(10, 10.3, 4.2, 4, '#f3cf72') + eye(1.6, 9.7) + el(10, 12, 1.8, 1.3, '#fff6e6') + '<ellipse cx="10" cy="11.500" rx=".95" ry=".65" fill="' + D + '"/>',
    two((s) => el(X(s, 4.9), 9.3, 2.7, 3.6, '#8fa3b5')) + el(10, 9.3, 3.9, 4, '#a9bccb') + eye(1.7, 8.7) + pa('M8.900 10.500Q8.600 14.200 9.300 15.600Q10.300 16.400 11.900 15.400L11.500 14.500Q10.700 14.900 10.800 13.500L11.100 10.500', '#a9bccb'),
  ];
  BGTable({
    id: 'jungle', en: 'Jungle', title: '闘獣棋', sub: 'ぞう、ライオン、ねずみ…8匹の動物で、相手の巣をねらう。<br />ルールは5分で覚えられます。',
    engine: E, engineUrl: '/play/jungle/engine.js', cols: 7, rows: 9, sides: ['青', '赤'], ''' + LV + r''',
    sq: (c) => (E.WATER[c] ? 'water' : E.TR[c] >= 0 ? 'trap' : E.DEN.includes(c) ? 'den' : ''),
    under: () => '',
    at: (S, c) => S[c],
    piece(p) { const r = own(p), a = r ? '#c0392b' : '#2563a8'; return '<circle cx="10" cy="10.800" r="8.900" fill="' + D + '" opacity=".45"/><circle cx="10" cy="10" r="8.900" fill="' + (r ? '#fbdcd4' : '#d6e6f7') + '" stroke="' + a + '" stroke-width="1.300"/>' + FACE[k(p)] + '<circle cx="16" cy="4.300" r="3.100" fill="' + a + '"/><text x="16" y="6" text-anchor="middle" font-size="4.900" font-weight="900" fill="#fff">' + k(p) + '</text>'; },
    above(x, xy) { let h = ''; for (const c of [...E.DEN, ...Array.from({ length: 63 }, (_, i) => i).filter((i) => E.TR[i] >= 0)]) if (!x.S[c]) { const p = xy(c); h += '<text class="lab" x="' + (p[0] + 10) + '" y="' + (p[1] + 12.300) + '">' + (E.DEN.includes(c) ? '巣' : 'わな') + '</text>'; } return h; },
    why({ S }, c) { return S[c] && own(S[c]) === S[63] ? 'その駒は、いま動けません' : ''; },
    took: (S, N, m) => !!S[m >> 6],
    moveName: (m, S) => NM[k(S[m & 63])] + (S[m >> 6] ? 'で、' + NM[k(S[m >> 6])] + 'を取りました' : 'を' + pos(m >> 6) + 'へ'),
    info({ S }, p) { const has = new Set(); for (let s = 0; s < 63; s++) if (S[s] && own(S[s]) === p) has.add(k(S[s])); return '残り ' + [8, 7, 6, 5, 4, 3, 2, 1].map((q) => (has.has(q) ? '<b>' + q + '</b>' : '<s>' + q + '</s>')).join(' '); },
    note: ({ S, mode, mySide }) => (S[64] >= 70 ? 'あと' + Math.ceil((100 - S[64]) / 2) + '手ずつ、駒を取らないと引き分けになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '赤' : '青') + 'です。') + '数字が大きいほど強く、1のねずみだけが8のぞうを取れます。'),
    reason: (r, W, O) => ({ den: W + 'の駒が、相手の巣に入りました。', all: O + 'の駒が、なくなりました。', stuck: O + 'は、動かせる駒がありません。', rep: '同じ局面が3回出ました。', long: '50手ずつ、駒を取りませんでした。' }[r.why]),
  });
})();
''', '.sq { fill: #dfe8b4; } .sq.water { fill: #8fc6e6; } .sq.trap { fill: #e8c98c; } .sq.den { fill: #d79a63; } .sq.last { fill: #ffe27a; } .lab { font-size: 6px; font-weight: 700; fill: #6b4a2a; text-anchor: middle; } .stand .info b { font-size: 15px; margin: 0 1px; } .stand .info s { color: #b9a583; }', ('search.js',))

write('renju', '連珠', '#3b4a6b', '#d9dfee', '''
  <p class="goal">先に<b>5つ</b>並べたら勝ちです。先に打つ黒にだけ、打てない所（禁じ手）があります。</p>
  <h3>黒の禁じ手</h3>
  <ul>
    <li><b>三々</b>：1つ置いて、「三」が同時に2つできる手。三とは、あと1つで両はしの空いた四になる形です。</li>
    <li><b>四々</b>：1つ置いて、「四」が同時に2つできる手。</li>
    <li><b>長連</b>：6つ以上並ぶ手。</li>
    <li>ただし、同時に<b>ちょうど5つ</b>並ぶなら、打てて勝ちになります。</li>
  </ul>
  <h3>すすめかた</h3>
  <ol>
    <li>黒の1手目は、まん中。白の2手目は、そのまわり。黒の3手目は、まん中の5×5の中に打ちます。</li>
    <li>4手目からは、どこに打ってもかまいません。</li>
    <li>白には禁じ手がありません。6つ以上並べても勝ちです。</li>
  </ol>
  <h3>だいじなこと</h3>
  <ul>
    <li>禁じ手の所には<b>×</b>が出て、打てません。</li>
    <li>守らないと負ける所が禁じ手なら、黒は受けられません。白は、これをねらって勝てます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Renju, KJ = '一二三四五六七八九十', co = (c) => (c % 15 + 1) + 'の' + ((n) => (n > 10 ? '十' + KJ[n - 11] : KJ[n - 1]))(((c / 15) | 0) + 1), WHY = { three: '三々', four: '四々', over: '長連' };
  BGTable({
    id: 'renju', en: 'Renju', title: '連珠', sub: '禁じ手のある、本格的な五目並べ。<br />打てない所には×が出るので、覚えながら遊べます。',
    engine: E, engineUrl: '/play/renju/engine.js', cols: 15, rows: 15, look: 'cross', oneTap: true, sides: ['黒', '白'], ''' + LV + r''',
    options: [{ key: 'mark', name: '禁じ手に×を出す', tag: 'はじめての人に', def: true, local: true, desc: '黒の番に、打てない所を×で見せます。消しても、禁じ手には打てません。' }],
    under() { let h = ''; for (let i = 0; i < 15; i++) { const p = 10 + i * 20; h += '<path class="gl" d="M10 ' + p + 'H290M' + p + ' 10V290"/>'; } for (const [a, b] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]) h += '<circle class="star" cx="' + (10 + a * 20) + '" cy="' + (10 + b * 20) + '" r="2.200"/>'; return h; },
    at: (S, c) => S[c],
    piece: (p) => '<circle cx="10" cy="10.700" r="9" fill="#4a3524" opacity=".45"/><circle cx="10" cy="10" r="9" fill="' + (p === 1 ? '#2b2320' : '#fffdf6') + '" stroke="#2b1d12" stroke-width=".7"/><path d="M5.200 7.600A6 6 0 0 1 9 4.500" fill="none" stroke="' + (p === 1 ? '#8b7f78' : '#d9cdb8') + '" stroke-width="1.200" stroke-linecap="round"/>',
    above(x, xy) {
      let h = ''; const S = x.S, n = E.stones(S);
      if (x.last.length) { const p = xy(x.last[0]); h += '<circle class="lastmark" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="4"/>'; }
      if (x.phase === 'play' && (n === 1 || n === 2)) h += '<rect class="area" x="' + (150 - n * 20 - 10) + '" y="' + (150 - n * 20 - 10) + '" width="' + (n * 40 + 20) + '" height="' + (n * 40 + 20) + '"/>';
      if (x.phase === 'play' && !S[225] && n > 4 && x.show('mark')) for (let c = 0; c < 225; c++) if (E.foul(S, c)) { const p = xy(c); h += '<path class="ng" d="M' + (p[0] + 6) + ' ' + (p[1] + 6) + 'l8 8M' + (p[0] + 14) + ' ' + (p[1] + 6) + 'l-8 8"/>'; }
      if (x.over && x.over.why === 'five') { const m = S[226], c = S[m]; for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const go = (k) => { const o = []; let u = m % 15 + a * k, v = ((m / 15) | 0) + b * k; while (u >= 0 && v >= 0 && u < 15 && v < 15 && S[v * 15 + u] === c) { o.push(v * 15 + u); u += a * k; v += b * k; } return o; }, l = go(1).concat(m, go(-1)); if (l.length > 4) for (const s of l) { const p = xy(s); h += '<circle class="winr" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="9.500"/>'; } } }
      return h;
    },
    why({ S }, c) { if (S[c]) return ''; const n = E.stones(S); if (n < 3) return n === 1 ? '2手目は、まん中のまわり（枠の中）に打ちます' : '3手目は、まん中の5×5（枠の中）に打ちます'; const f = E.foul(S, c); return f ? 'そこは禁じ手（' + WHY[f] + '）なので、打てません' : ''; },
    moveName: (m) => co(m) + 'へ',
    alert({ S }) { return E.stones(S) === 0 ? 'まん中に打って始めます' : ''; },
    info: ({ opt }, p) => (p ? '禁じ手はありません' : '三々・四々・長連は打てません'),
    reason: (r, W) => ({ five: W + 'が5つ並べました。', full: '打つ所がなくなりました。', foul: '黒の打てる所がなくなりました。' }[r.why]),
  });
})();
''', '.ng { stroke: #c1352f; stroke-width: 1.8; stroke-linecap: round; pointer-events: none; } .area { fill: none; stroke: #c1352f; stroke-width: 1.6; stroke-dasharray: 5 3; pointer-events: none; } .winr { fill: none; stroke: #f0b429; stroke-width: 2.4; pointer-events: none; }', ('search.js',))

write('konane', 'コナネ', '#b8562f', '#f6d9c5', '''
  <p class="goal">相手の石を飛びこえて取ります。<b>飛べなくなったほうが負け</b>です。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>盤いっぱいに、黒と白の石が交互に並んでいます。</li>
    <li>黒が、まん中かかどの黒石を1つ取りのぞきます。白は、その空いた所のとなりの白石を1つ取りのぞきます。</li>
    <li>そのあとは交互に、自分の石で相手の石を1つ飛びこえて取ります。たてか横だけで、ななめには飛べません。</li>
    <li><b>同じ向き</b>なら、続けて飛べます。途中で止まってもかまいません。</li>
  </ol>
  <h3>だいじなこと</h3>
  <ul>
    <li>取った石の数は、勝ち負けに関係ありません。最後に飛んだ人の勝ちです。</li>
    <li>引き分けはありません。</li>
    <li>自分だけが飛べる所を残しておくと、あとで有利になります。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Konane, pos = (s) => 'ABCDEFGH'[s % 8] + (8 - ((s / 8) | 0)), cnt = (S, p) => S.slice(0, 64).filter((x) => x === p + 1).length, movers = (S, p) => { const T = S.slice(); T[64] = p; return new Set(E.legal(T).map((m) => m & 255)).size; };
  BGTable({
    id: 'konane', en: 'Konane', title: 'コナネ', sub: 'ハワイに伝わる石取りゲーム。<br />相手の石を飛びこえて、最後に動けた人の勝ちです。',
    engine: E, engineUrl: '/play/konane/engine.js', cols: 8, rows: 8, look: 'cross lava', sides: ['黒', '白'], ''' + LV + r''',
    options: [{ key: 'mark', name: '動ける石に印', tag: 'はじめての人に', def: true, local: true, desc: 'あなたの番に、飛べる石を枠で見せます。' }],
    under: () => Array.from({ length: 64 }, (_, i) => '<circle class="pit" cx="' + (10 + i % 8 * 20) + '" cy="' + (10 + ((i / 8) | 0) * 20) + '" r="6.500"/>').join(''),
    at: (S, c) => S[c],
    piece: (p) => { const b = p === 1; return '<ellipse cx="10" cy="11.100" rx="8" ry="7.500" fill="#1c130c" opacity=".55"/><path d="M2.300 10.400C2 6 5.800 2.500 10.400 2.600c4.600.1 7.600 3.300 7.300 7.500-.3 4.300-3.600 7.200-8 7.100-4.300-.1-7.100-2.800-7.400-6.800Z" fill="' + (b ? '#33292a' : '#fdf6e6') + '" stroke="' + (b ? '#0f0a08' : '#8f7a5e') + '" stroke-width=".7"/><path d="M5.400 7.700C6.400 5.700 8 4.800 10 4.700" fill="none" stroke="' + (b ? '#8a7d7b' : '#fff') + '" stroke-width="1.300" stroke-linecap="round"/>'; },
    above(x, xy) { const S = x.S; if (x.phase !== 'play' || x.sel.length || (x.mode !== 'pvp' && S[64] !== x.mySide)) return ''; if (S[65] > 1 && !x.show('mark')) return ''; const L = E.legal(S); return [...new Set(L.map((m) => (S[65] < 2 ? m & 127 : m & 255)))].map((c) => { const p = xy(c); return '<circle class="' + (S[65] < 2 ? 'pick' : 'must') + '" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="9"/>'; }).join(''); },
    alert: ({ S }) => (S[65] === 0 ? '枠の付いた黒石を、1つ取りのぞきます' : S[65] === 1 ? '枠の付いた白石を、1つ取りのぞきます' : ''),
    why: ({ S }, c) => (S[c] !== S[64] + 1 ? '' : S[65] < 2 ? 'はじめは、枠の付いた石から選びます' : 'その石は、いま飛べません'),
    took: () => true,
    moveName: (m, S) => (S[65] < 2 ? pos(m & 127) + 'の石を取りのぞきました' : pos(m & 255) + 'から' + pos(m >> 8) + 'へ。' + E.between(m, 8).length + '個取りました'),
    info: ({ S, phase }, p) => '石 ' + cnt(S, p) + '個' + (S[65] > 1 ? '・動ける石 <b>' + movers(S, p) + '個</b>' : ''),
    note: ({ mode, mySide }) => (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '白' : '黒') + 'です。') + '飛べなくなったほうが負けです。取った数は関係ありません。',
    reason: (r, W, O) => O + 'は、もう飛べる石がありません。',
  });
})();
''', '.board-wrap.lava { background: #6b4a39; } .pit { fill: #4a3126; } .board-wrap.cross .sq.last { fill: rgba(255, 210, 115, .35); } .must, .pick { fill: none; stroke: #f0b429; stroke-width: 1.5; pointer-events: none; } .pick { stroke-width: 2.4; } .dot { fill: #ffd273; }', ('search.js',))

write('pachisi', 'パチーシ', '#a5402f', '#f6dcc0', '''
  <p class="goal">自分の駒を、盤を1周させて、まん中に帰します。<b>向かいの人と組</b>になり、2人とも全部帰せば勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>貝を6つふります。表を向いた数で、進むマスが決まります。</li>
    <li>動かす駒を1つ選びます。自分の道を下って外に出たら、右まわり…ではなく<b>時計と反対まわり</b>に1周し、もとの道を上ってまん中へ帰ります。</li>
    <li><b>6・10・25</b>が出たら、もう1回ふれます。まん中で待っている駒を出せるのも、この目のときだけです。</li>
    <li>動かしたくないときは、動かさなくてもかまいません。</li>
  </ol>
  <h3>貝の目</h3>
  <ul>
    <li>表が0個で<b>25</b>、1個で<b>10</b>、2個で2、3個で3、4個で4、5個で5、6個で<b>6</b>。</li>
  </ul>
  <h3>取ると城</h3>
  <ul>
    <li>敵の駒がいるマスに止まると、その駒をまん中へ追い返して、もう1回ふれます。</li>
    <li>×印のマスは<b>城</b>です。城にいる駒は取られません。敵がいる城には止まれません。</li>
    <li>自分の駒が全部帰ったら、次からは味方の駒を動かします。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>はじめから、1人1つずつ駒が出ています。盤に自分の駒が無いときは、どの目でも1つ出せます。</li>
    <li>帰るときは、大きすぎる目でもかまいません。</li>
    <li>駒は1人2つ。設定で、昔ながらの4つにできます。</li>
  </ul>
'''.replace('右まわり…ではなく<b>時計と反対まわり</b>', '<b>時計と反対まわり</b>'), r'''
(() => {
  'use strict';
  const E = window.Pachisi, esc = (t) => String(t).replace(/[&<>"]/g, ''), COL = ['#e0a91b', '#2f7d4f', '#c43d33', '#3a6fb0'], CN = ['黄', '緑', '赤', '青'];
  // 盤は19×19の升目。手前の席から見た外まわりの道を作り、席のぶんだけ90度ずつ回す
  const P = []; for (let i = 0; i < 8; i++) P.push([18 - i, 10]); P[0] = [18, 9]; for (let i = 0; i < 8; i++) P[1 + i] = [18 - i, 10]; for (let i = 0; i < 8; i++) P[9 + i] = [10, 11 + i];
  const rot = ([r, c], k) => { for (; k > 0; k--) [r, c] = [18 - c, r]; return [r, c]; };
  const xy = (code, me) => { let a, p; if (code < 68) { p = (code / 17) | 0; a = P[code % 17]; } else { p = ((code - 100) / 10) | 0; a = [11 + (code - 100) % 10, 9]; } return rot(a, (p - me + 4) % 4); };
  const CODES = Array.from({ length: 68 }, (_, i) => i).concat([0, 1, 2, 3].flatMap((p) => Array.from({ length: 7 }, (_, i) => 100 + p * 10 + i)));
  const ctr = (p, me, j) => { const [r, c] = rot([10.2, 8.45 + j * 0.37], (p - me + 4) % 4); return [r, c]; };
  const pawn = (x, y, p, o) => '<g' + (o.k !== undefined ? ' data-k="' + o.k + '" class="can" role="button" aria-label="駒を動かす"' : '') + ' transform="translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')">' + (o.k !== undefined ? '<circle cx="5" cy="5" r="7.500" fill="#fff" opacity=".01"/><circle class="halo" cx="5" cy="5" r="5.600"/>' : '') + '<circle cx="5" cy="5.500" r="' + (o.r || 4) + '" fill="#33261b" opacity=".5"/><circle cx="5" cy="5" r="' + (o.r || 4) + '" fill="' + COL[p] + '" stroke="#33261b" stroke-width=".8"/>' + (o.back ? '<path d="M3 6.300 5 3.500l2 2.800Z" fill="#fff"/>' : '<circle cx="4" cy="3.900" r="1" fill="#fff" opacity=".75"/>') + (o.n > 1 ? '<text x="5" y="7" text-anchor="middle" font-size="5.500" font-weight="900" fill="#fff" stroke="#33261b" stroke-width="1.200" paint-order="stroke">' + o.n + '</text>' : '') + '</g>';
  const shells = (S) => (S.sh ? '<span class="shells">' + S.sh.map((u) => '<svg viewBox="0 0 20 14"><ellipse cx="10" cy="7" rx="9" ry="6" fill="' + (u ? '#fff6e2' : '#d8b27a') + '" stroke="#4a3524" stroke-width="1.300"/>' + (u ? '<path d="M3 7h14M5 5.300v3.400M8 5v4M11 5v4M14 5.300v3.400" stroke="#4a3524" stroke-width="1.100"/>' : '<path d="M5 4.500Q10 2.500 14 4.500" stroke="#fff" stroke-width="1.300" fill="none"/>') + '</svg>').join('') + '</span>' : '');
  const team = (x, a) => (a === x.me % 2 ? 'あなたの組' : '相手の組');
  BGCards({
    id: 'pachisi', en: 'Pachisi', title: 'パチーシ', sub: '貝をふって進む、インドの古いすごろく。<br />4人で遊びます。足りない席にはCPUが入ります。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい'], unit: '帰した駒',
    options: [{ key: 'solo', name: 'ひとりずつ競争', tag: '組にならない', def: false, desc: '向かいの人とも敵になります。自分の駒を先に全部帰した人が1位です。' }, { key: 'four', name: '駒を4つずつ', tag: '長めの勝負', def: false, desc: '昔からの数です。2つのときの倍ほど時間がかかります。' }, { key: 'ally', name: '2人なら味方', tag: 'オンライン', def: false, desc: 'オンラインに2人だけで集まったとき、向かい合わせに座って、2人組でCPUの組と戦います。' }],
    seatsFor: (n, o) => (n === 2 && o.ally ? [0, 2] : [0, 1, 2, 3].slice(0, n)),
    board(x) {
      const S = x.S, me = x.me; let h = '<rect x="80" y="80" width="30" height="30" rx="2" fill="#fff0cf" stroke="#4a3524"/>';
      for (const c of CODES) { const [r, k] = xy(c, me), cs = E.castle(c), own = c >= 100 ? ((c - 100) / 10) | 0 : c % 17 === 0 ? c / 17 : -1; h += '<rect x="' + k * 10 + '" y="' + r * 10 + '" width="10" height="10" fill="' + (own >= 0 ? COL[own] : '#fffaf0') + '"' + (own >= 0 ? ' fill-opacity=".38"' : '') + ' stroke="#4a3524" stroke-width=".7"/>' + (cs ? '<path d="M' + (k * 10 + 1.5) + ' ' + (r * 10 + 1.5) + 'l7 7m0-7l-7 7" stroke="#4a3524" stroke-width=".9" opacity=".6"/>' : ''); }
      const L = x.can && S.ph === 'move' ? E.moves(S) : [], ow = E.owner(S, S.turn); let last = '';
      if (S.act && S.act[1] === 'm' && S.act[5] < E.HOME) { const [r, k] = xy(E.cell(S.act[2], S.act[5]), me); last = '<rect x="' + k * 10 + '" y="' + r * 10 + '" width="10" height="10" fill="#ffd273" opacity=".8"/>'; }
      h += last; const at = {}; let pw = '';
      for (let p = 0; p < 4; p++) { let j = 0; const grp = {}; S.pos[p].forEach((z, i) => { if (z === E.HOME) return; if (z < 0) { const [r, k] = ctr(p, me, j++); pw += pawn(k * 10 + 1.8, r * 10 - 1.5, p, { r: 2.5, k: L.includes(i) || (ow === p && S.pos[p].findIndex((y) => y === z) !== i && L.includes(S.pos[p].findIndex((y) => y === z))) ? i : undefined }); return; } (grp[z] = grp[z] || []).push(i); });
        for (const z in grp) { const c = E.cell(p, +z), q = (at[c] = at[c] || []); q.push({ p, z: +z, i: grp[z], k: p === ow ? grp[z].find((i) => L.includes(i)) : undefined }); } }
      for (const c in at) { const [r, k] = xy(+c, me); at[c].forEach((g, n) => { const d = at[c].length > 1 ? (n % 2 ? 2 : -2) : 0; pw += pawn(k * 10 + d, r * 10 + (n > 1 ? 2 : 0), g.p, { n: g.i.length, back: g.z > 40, k: g.k }); }); }
      const seat = (p) => '<div class="seat s' + x.rel(p) + (x.phase === 'play' && S.turn === p ? ' on' : '') + '" style="border-color:' + COL[p] + '">' + esc(x.names[p]) + '<small>' + CN[p] + '・' + (S.opt0.solo ? '' : p % 2 === me % 2 ? (p === me ? '' : '味方・') : '敵・') + '帰した ' + S.pos[p].filter((z) => z === E.HOME).length + '/' + S.pos[p].length + '</small></div>';
      return '<div class="pcb">' + [0, 1, 2, 3].map(seat).join('') + '<svg viewBox="-1 -1 192 192" aria-label="盤">' + h + pw + '</svg></div><div class="throw">' + (S.up >= 0 ? shells(S) + '<b>' + S.v + '</b>' + (E.grace(S.v) ? '<span>もう1回</span>' : '') : '<span>貝をふって始めます</span>') + '</div>';
    },
    hand: () => '',
    acts: (x) => (!x.can ? [] : x.S.ph === 'roll' ? [{ k: 'r', t: '貝をふる', go: true }] : [{ k: 'no', t: '動かさない' }]),
    press(x, k) { const m = k === 'r' || k === 'no' ? k : +k; if (E.ok(x.S, x.me, m)) return { move: m }; const S = x.S; if (S.ph === 'move' && Number.isInteger(m)) { const q = E.owner(S, x.me), j = E.moves(S).find((i) => S.pos[q][i] === S.pos[q][m]); if (j !== undefined) return { move: j }; } return { bad: S.ph === 'roll' ? '先に、貝をふってください' : 'その駒は、いま動かせません' }; },
    say(x) {
      const S = x.S, a = S.act, n = x.names[S.turn]; if (S.ph === 'move') { if (!E.moves(S).length) return (S.turn === x.me ? '' : n + 'は') + S.v + '。動かせる駒がありません'; return x.can ? S.v + 'が出ました。動かす駒を選んでください' + (E.owner(S, x.me) !== x.me ? '（味方の駒）' : '') : n + 'は' + S.v; }
      const hit = a && a[1] === 'm' && a[6] ? x.names[a[0]] + 'が駒を追い返しました！' : ''; return x.can ? hit + (a && a[0] === x.me ? 'もう1回ふれます' : 'あなたの番です') : hit || n + 'の番です';
    },
    hold: (S) => (S.act && S.act[1] === 'm' && S.act[6] ? 900 : 0), sound: (a, S, p, m) => (m === 'r' ? 'deal' : S.act[6] ? 'collect' : S.act[1] === 'm' ? 'place' : 'pick'), wait: (l, S) => (S.ph === 'roll' ? 420 : 560),
    title2: (r, me) => (r.team === undefined ? (r.rank[me] === 0 ? 'あなたの勝ち！' : r.rank[me] + 1 + '位でした') : r.team === me % 2 ? 'あなたの組の勝ち！' : 'あなたの組の負け…'),
    finalHtml: (r, x, table) => (r.team === undefined ? table(r) : '<table class="sumtable"><tr><th></th><th>帰した駒</th></tr>' + [x.me % 2, 1 - x.me % 2].map((a) => '<tr' + (a === x.me % 2 ? ' class="me"' : '') + '><td>' + team(x, a) + '</td><td>' + (r.score[a] + r.score[a + 2]) + '</td></tr>').join('') + '</table>'),
    note: (x) => '×は城で、取られません。白い三角の付いた駒は、帰り道です。' + (x.opt.solo ? '' : '向かいの' + x.names[(x.me + 2) % 4] + 'が味方です。'),
  });
})();
''', '''
.pcb { position: relative; } .pcb svg { width: 100%; height: auto; display: block; } .pcb .seat { position: absolute; width: 36%; min-width: 0; padding: 3px 4px; border-width: 3px; }
.pcb .s0 { left: 0; bottom: 0; } .pcb .s1 { right: 0; bottom: 0; } .pcb .s2 { right: 0; top: 0; } .pcb .s3 { left: 0; top: 0; }
.can { cursor: pointer; } .halo { fill: none; stroke: #f0b429; stroke-width: 1.8; animation: hl 1s infinite alternate; } @keyframes hl { to { stroke: #fff; } }
.throw { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 34px; margin-top: 8px; font-size: 13px; font-weight: 700; } .throw b { font-size: 24px; } .shells { display: inline-flex; gap: 4px; } .shells svg { width: 26px; }
''', (), 'cardtable')
