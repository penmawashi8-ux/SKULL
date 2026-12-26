import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
LV = "levels: ['よわい', 'ふつう', 'つよい', '最強']"
CROSS = '.board-wrap.cross .sq.last { fill: #ffe27a; } .gl { fill: none; stroke: #4a3524; stroke-width: .7; stroke-linecap: round; } .can1 { fill: none; stroke: #f0b429; stroke-width: 1.5; pointer-events: none; }'

write('fanorona', 'ファノロナ', '#1f6b6a', '#cfeae6', '''
  <p class="goal">マダガスカル島の盤ゲームです。1手で<b>何個もいっぺんに取れます</b>。相手の石を全部取れば勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>石は22個ずつ。白から始めます。</li>
    <li>石は、線にそって、となりの空いた点へ1つ動きます。ななめの線がある点と、ない点があります。</li>
    <li>動いた向きの線の上で、敵の石を取ります。取り方は2つです。
      <br /><b>近づいて取る</b>：動いた先の、すぐ前にいる敵を取る。
      <br /><b>離れて取る</b>：動く前に、すぐうしろにいた敵を取る。</li>
    <li>そのとき、とぎれずに並んでいる敵は<b>全部まとめて</b>取れます。</li>
  </ol>
  <h3>だいじなこと</h3>
  <ul>
    <li><b>取れるときは、必ず取ります。</b>どこにも取れる手が無いときだけ、ただ動かせます。</li>
    <li>取ったあと、同じ石でまだ取れるなら、続けて取れます。<b>やめてもかまいません</b>。</li>
    <li>続けて取るときは、同じ向きに続けて動けず、その番に通った点にももどれません。</li>
    <li>前とうしろの両方が取れるときは、どちらか一方を選びます。</li>
  </ul>
  <h3>引き分け</h3>
  <ul>
    <li>同じ局面が3回出たとき。50手ずつ、1つも取れなかったとき。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Fanorona, sq = (c) => 'abcdefghi'[c % 9] + (5 - ((c / 9) | 0)), D = '#33261b';
  const LINES = (() => { const p = (c) => [10 + c % 9 * 21, 10 + ((c / 9) | 0) * 21].join(' '); let d = ''; for (let a = 0; a < 45; a++) for (const b of E.TO[a]) if (b > a) d += 'M' + p(a) + 'L' + p(b); return d; })();
  const stone = (p) => '<circle cx="10" cy="10.800" r="7.800" fill="' + D + '" opacity=".45"/><circle cx="10" cy="10" r="7.800" fill="' + (p === 1 ? '#fffaf0' : '#3a3f45') + '" stroke="' + D + '" stroke-width="1"/><path d="M5.200 8.600a5.200 5.200 0 0 1 4-3.600" fill="none" stroke="' + (p === 1 ? '#d9cbb0' : '#8b939c') + '" stroke-width="1.300" stroke-linecap="round"/>';
  const ways = { 1: '近づいて取る', 2: '離れて取る' };
  BGTable({
    id: 'fanorona', en: 'Fanorona', title: 'ファノロナ', sub: 'マダガスカル島の盤ゲーム。<br />1手で5個、10個と取れる、ほかにない気持ちよさです。',
    engine: E, engineUrl: '/play/fanorona/engine.js', cols: 9, rows: 5, cw: 21, ch: 21, look: 'cross', sides: ['白', '黒'], ''' + LV + r''', pass: true, passLabel: 'ここで止める', grab: true,
    under: () => '<path class="gl" d="' + LINES + '"/>',
    at: (S, c) => S[c], piece: (p) => stone(p),
    choose: (ms, S) => ({ title: 'どちらの石を取りますか？', text: '両方いっぺんには取れません', items: ms.map((m) => ({ x: 3 - S[m & 63], label: ways[m >> 12] + '（' + E.taken(S, m).length + '個）' })) }),
    above(x, xy) { const S = x.S; if (x.phase !== 'play' || x.sel.length || (x.mode !== 'pvp' && S[45] !== x.mySide)) return ''; const L = E.legal(S); if (!L.some((m) => m >> 12)) return ''; return [...new Set(L.filter((m) => m !== 'pass').map((m) => m & 63))].map((c) => { const p = xy(c); return '<circle class="can1" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="9.200"/>'; }).join(''); },
    took: (S, N, m) => m !== 'pass' && m >> 12 > 0,
    alert: ({ S }, L) => (S[46] >= 0 ? 'まだ取れます。続けるか、ここで止めるかを選んでください' : L.some((m) => m >> 12) ? '取れる石があります' : ''),
    why: ({ S }, c) => (S[c] !== S[45] + 1 ? '' : E.legal(S).some((m) => m >> 12) ? '取れるときは、必ず取ります。黄色い輪の石を動かしてください' : 'その石は、いま動けません'),
    moveName: (m, S) => { if (m === 'pass') return '取るのを止めました'; const n = E.taken(S, m).length; return sq(m >> 6 & 63) + 'へ' + (n ? '。' + n + '個取りました' : ''); },
    info: ({ S }, p) => '残りの石 ' + E.count(S, p + 1) + '個',
    note: ({ S, mode, mySide }) => (S[49] >= 70 ? 'あと' + Math.ceil((100 - S[49]) / 2) + '手ずつ、取れないと引き分けになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '黒' : '白') + 'です。') + '黄色い輪の石で、敵を取れます。石をタップしてから、行き先をタップします。'),
    reason: (r, W, O) => ({ all: O + 'の石を、全部取りました。', stuck: O + 'は、動かせる石がありません。', rep: '同じ局面が3回出ました。', long: '50手ずつ、1つも取れませんでした。' }[r.why]),
  });
})();
''', CROSS, ('search.js',))

write('asalto', 'アサルト', '#8a3b2a', '#f5d8cc', '''
  <p class="goal">24人の<b>兵</b>が、2人の<b>将校</b>が守る要塞に攻めこみます。兵は要塞の9つの点を<b>全部うめる</b>か、将校を<b>2人とも動けなくすれば</b>勝ち。将校は、兵を<b>8人まで減らせば</b>勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>兵から始めます。色の付いた9つの点が要塞です。</li>
    <li>兵は、線にそって<b>前か、ななめ前</b>へ1つ動きます。うしろへはもどれません。左右の腕のいちばん上の段にいる兵だけは、要塞のほうへ横に動きます。</li>
    <li>将校は、線にそって、どの向きへも1つ動けます。</li>
    <li>将校は、となりの兵を<b>飛びこえて取れます</b>。向こうの点が空いているときだけです。続けて飛べるなら、続けて取ります。</li>
  </ol>
  <h3>だいじなこと</h3>
  <ul>
    <li><b>将校は、取れるときには必ず取ります。</b>兵は、わざと1人を取らせて、将校を要塞からさそい出せます。</li>
    <li>兵は、将校を取れません。まわりをふさいで動けなくします。</li>
    <li>兵が1人も動けなくなったら、将校の勝ちです。</li>
    <li>同じ局面が3回出るか、60手ずつ兵が取られないままなら、守り切ったとみて、将校の勝ちです。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>昔の決まりでは、将校が取り忘れると、その将校が盤から取りのぞかれました。ここでは、取り忘れができないようにしています。</li>
    <li>兵が横に動けるかどうかは、本によってちがいます。設定で「横にも動ける」形にできますが、兵がとても有利になります。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Asalto, D = '#33261b', CELL = E.XY.map(([r, c]) => r * 7 + c), GRID = Array(49).fill(-1); CELL.forEach((c, i) => { GRID[c] = i; });
  const p0 = (i) => [10 + E.XY[i][1] * 22, 10 + E.XY[i][0] * 22], LINES = (() => { let d = ''; for (let a = 0; a < 33; a++) for (const b of E.ADJ[a]) if (b > a) d += 'M' + p0(a).join(' ') + 'L' + p0(b).join(' '); return d; })();
  const name = (i) => (E.XY[i][0] + 1) + '段目の' + (E.FORT.includes(i) ? '要塞' : '点');
  const MAN = '<circle cx="10" cy="10.800" r="7.200" fill="' + D + '" opacity=".45"/><circle cx="10" cy="10" r="7.200" fill="#4f7fb5" stroke="' + D + '" stroke-width="1"/><circle cx="10" cy="7.900" r="2.300" fill="#fff6e2"/><path d="M5.900 14.300c.5-2.600 2-3.800 4.100-3.800s3.600 1.200 4.100 3.800" fill="#fff6e2"/>';
  const OFF = '<circle cx="10" cy="10.800" r="8.600" fill="' + D + '" opacity=".45"/><circle cx="10" cy="10" r="8.600" fill="#c8442f" stroke="' + D + '" stroke-width="1"/><circle cx="10" cy="9.400" r="2.500" fill="#fff6e2"/><path d="M5.200 15.300c.6-2.700 2.300-3.700 4.800-3.700s4.200 1 4.800 3.700" fill="#fff6e2"/><path d="M5.600 6.900 6.500 3.300 8.500 5 10 2.500 11.500 5l2-1.700.9 3.600Z" fill="#f0b429" stroke="' + D + '" stroke-width=".7" stroke-linejoin="round"/>';
  BGTable({
    id: 'asalto', en: 'Asalto', title: 'アサルト', sub: '24人で攻めるか、2人で守るか。<br />要塞をめぐる、ヨーロッパの盤ゲームです。',
    engine: { ...E, steps: (m) => [CELL[m & 63], CELL[m >> 6]] }, engineUrl: '/play/asalto/engine.js', cols: 7, rows: 7, cw: 22, ch: 22, look: 'cross', noFlip: true, sides: ['兵', '将校'], ''' + LV + r''', grab: false,
    options: [{ key: 'side', name: '兵は横にも動ける', tag: '兵が有利', def: false, desc: '兵が、どの点からでも横に動けるようになります。攻めるほうが、とても楽になります。' }],
    skip: (c) => GRID[c] < 0,
    under: () => '<rect class="fort" x="' + (2 * 22 - 2) + '" y="-1" width="68" height="68" rx="6"/><path class="gl" d="' + LINES + '"/>',
    at: (S, c) => S[GRID[c]], piece: (p) => (p === 2 ? OFF : MAN),
    above(x, xy) { const S = x.S; if (x.phase !== 'play') return ''; const o = new Set(); for (let s = 0; s < 33; s++) if (S[s] === 2) for (const m of E.jumps(S, s)) o.add(E.mid(m)); return [...o].map((i) => { const p = xy(CELL[i]); return '<circle class="can1" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="9"/>'; }).join(''); },
    took: (S, N, m) => E.men(N) < E.men(S),
    alert({ S }) { let n = 0; for (let s = 0; s < 33; s++) if (S[s] === 2) n += E.jumps(S, s).length; return !n ? '' : S[33] ? (S[34] >= 0 ? '続けて取れます' : '取れる兵がいます。必ず取ります') : '取られそうな兵がいます'; },
    why: ({ S, opt }, c) => { const i = GRID[c]; if (S[i] !== S[33] + 1) return ''; if (S[33]) return S.slice(0, 33).some((x, s) => x === 2 && E.jumps(S, s).length) ? '取れるときは、必ず取ります。黄色い輪の兵を飛びこえてください' : 'その将校は、いま動けません'; return 'その兵は、いま動けません。' + (opt.side ? '前・ななめ前・横に進めます' : '前か、ななめ前に進みます'); },
    moveName: (m, S) => (S[m & 63] === 2 ? '将校を' : '兵を') + name(m >> 6) + 'へ' + (E.mid(m) >= 0 ? '。1人取りました' : ''),
    info: ({ S }, p) => (p ? '兵をあと ' + Math.max(0, E.men(S) - 8) + '人取れば勝ち' : '兵 ' + E.men(S) + '人・要塞 ' + E.held(S) + '/9'),
    note: ({ S, mode, mySide }) => (S[35] >= 80 ? 'あと' + Math.ceil((120 - S[35]) / 2) + '手ずつ、兵が取られないと、将校の勝ちになります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '将校' : '兵') + 'です。') + '黄色い輪は、いま取られる兵です。'),
    reason: (r) => ({ few: '兵が8人まで減りました。', fort: '兵が、要塞の9つの点を全部うめました。', shut: '将校が、2人とも動けなくなりました。', stuck: '兵は、もう進める所がありません。将校が守り切りました。', rep: '同じ局面が3回出ました。将校が守り切りました。', long: '60手ずつ、兵が取られませんでした。将校が守り切りました。' }[r.why]),
  });
})();
''', CROSS + ' .fort { fill: #f0b429; opacity: .38; }', ('search.js',))

write('threemorris', 'スリーメンズモリス', '#6b3f73', '#ead8ee', '''
  <p class="goal">自分の駒<b>3つ</b>を、たて・横・ななめの1列に並べたら勝ちです。三目並べとちがって、<b>置いたあとに動かせます</b>。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>はじめは、空いた点に1つずつ、かわりばんこに置きます。駒は3つずつです。</li>
    <li>6つとも置いたら、自分の駒を1つ、<b>線にそってとなりの空いた点へ</b>動かします。</li>
    <li>先に3つ並べた人の勝ちです。置いている途中で並んでも勝ちです。</li>
    <li>動かせる駒が1つも無くなった人は、負けです。</li>
  </ol>
  <h3>引き分け</h3>
  <ul>
    <li>同じ局面が3回出たとき。50手ずつ動かしても、決まらないとき。</li>
  </ul>
  <h3>設定</h3>
  <ul>
    <li><b>先手はまん中に置けない</b>：はじめは入っています。先手が1手目にまん中を取ると、必ず勝てるからです。</li>
    <li><b>どこへでも動ける</b>：となりだけでなく、空いた点ならどこへでも動かせます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.ThreeMorris, D = '#33261b', sq = (c) => ['左上', '上', '右上', '左', 'まん中', '右', '左下', '下', '右下'][c];
  const LINES = 'M10 10H98V98H10ZM10 54H98M54 10V98M10 10 98 98M98 10 10 98';
  const pc = (p) => '<circle cx="10" cy="11" r="8.200" fill="' + D + '" opacity=".45"/><circle cx="10" cy="10" r="8.200" fill="' + (p === 1 ? '#f0b429' : '#5a4b9a') + '" stroke="' + D + '" stroke-width="1"/><circle cx="10" cy="10" r="4.600" fill="none" stroke="#fff6e2" stroke-width="1.300"/>' + (p === 1 ? '<circle cx="10" cy="10" r="1.600" fill="#fff6e2"/>' : '');
  BGTable({
    id: 'threemorris', en: "Three Men's Morris", title: 'スリーメンズモリス', sub: '3つ並べれば勝ち。でも、置いたあとに動かせます。<br />1分で終わる、三目並べの兄貴分です。',
    engine: E, engineUrl: '/play/threemorris/engine.js', cols: 3, rows: 3, cw: 44, ch: 44, look: 'cross tm', noFlip: true, sides: ['先手', '後手'], levels: ['よわい', 'ふつう', '最強'],
    options: [{ key: 'mid', name: '先手はまん中に置けない', tag: '公平', def: true, desc: '先手は、1手目だけ、まん中に置けません。切ると、先手が必ず勝てる形になります。' }, { key: 'free', name: 'どこへでも動ける', tag: 'ちがう遊び方', def: false, desc: '駒を動かすとき、となりでなくても、空いた点ならどこへでも行けます。' }],
    under: () => '<path class="gl" d="' + LINES + '"/>', at: (S, c) => S[c], piece: (p) => pc(p),
    alert({ S, opt }) { const n = E.legal([...S.slice(0, 9), S[9] ^ 1, S[10], 0], null, opt).filter((m) => E.win(E.apply([...S.slice(0, 9), S[9] ^ 1, S[10], 0], m), 2 - S[9])).length; return S[10] > 3 && n ? '相手は、次に3つ並びます！' : ''; },
    why: ({ S, opt }, c) => (S[10] < 6 ? (S[c] ? '空いた点に置いてください' : c === 4 ? '1手目は、まん中に置けません（設定で変えられます）' : '') : S[c] === S[9] + 1 ? 'その駒は、いま動けません' : ''),
    moveName: (m, S) => (m >= 200 ? sq(m - 200) + 'に置きました' : sq(m & 15) + 'から' + sq(m >> 4) + 'へ動かしました'),
    info: ({ S }, p) => (S[10] < 6 ? 'これから置く ' + (3 - Math.floor((S[10] + (p ? 0 : 1)) / 2)) + '個' : '動かす番です'),
    note: ({ S, mode, mySide }) => (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '後手（むらさき）' : '先手（黄色）') + 'です。') + (S[10] < 6 ? '空いた点をタップして置きます。' : '動かす駒をタップしてから、行き先をタップします。'),
    reason: (r, W, O) => ({ line: '3つ並びました。', stuck: O + 'は、動かせる駒がありません。', rep: '同じ局面が3回出ました。', long: '50手ずつ動かしても、決まりませんでした。' }[r.why]),
  });
})();
''', CROSS + ' .board-wrap.tm { max-width: 330px; margin-left: auto; margin-right: auto; }')

write('surakarta', 'スラカルタ', '#2f5d8a', '#d3e3f2', '''
  <p class="goal">ジャワ島の町の名が付いた盤ゲームです。駒は<b>角の輪</b>をぐるりと回って、相手を取ります。相手の駒を全部取れば勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>駒は12個ずつ。自分に近い2段に並びます。</li>
    <li>ふつうの手は、たて・横・ななめの、となりの空いた点へ1つ動かすだけです。このとき、相手は取れません。</li>
    <li><b>取る手</b>は、線の上をまっすぐ走ります。盤のはしまで行ったら、<b>角の輪を回って</b>別の線に入り、そのまま走り続けます。</li>
    <li>輪を<b>1つ以上</b>回ったあと、はじめにぶつかった駒が敵なら、取ってその点に止まります。</li>
  </ol>
  <h3>だいじなこと</h3>
  <ul>
    <li>輪を1つも回らずに、敵を取ることはできません。となりにいる敵でも、まっすぐには取れません。</li>
    <li>途中に駒があると、通れません。自分の駒でも同じです。</li>
    <li>輪は2種類あります。青い線どうし、赤い線どうしがつながっています。<b>四すみの4つの点</b>は輪につながらないので、そこの駒は取られず、取ることもできません。</li>
    <li>取れるときに、取らなくてもかまいません。</li>
  </ul>
  <h3>終わり方</h3>
  <ul>
    <li>40手ずつ、1つも取られないとき。同じ局面が3回出たとき。このときは、<b>残った駒が多いほう</b>の勝ちです。同じ数なら引き分けです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Surakarta, D = '#33261b', PAD = 33, sq = (c) => 'ABCDEF'[c % 6] + (6 - ((c / 6) | 0)), BL = '#2f6fb0', RD = '#cf4a34';
  const p0 = (i) => PAD + 10 + i * 20, A = p0(0), Z = p0(5);
  const loop = (k) => { const a = p0(k), z = p0(5 - k), r = k * 20; return 'M' + A + ' ' + a + 'A' + r + ' ' + r + ' 0 1 1 ' + a + ' ' + A + 'M' + z + ' ' + A + 'A' + r + ' ' + r + ' 0 1 1 ' + Z + ' ' + a + 'M' + Z + ' ' + z + 'A' + r + ' ' + r + ' 0 1 1 ' + z + ' ' + Z + 'M' + a + ' ' + Z + 'A' + r + ' ' + r + ' 0 1 1 ' + A + ' ' + z + 'M' + A + ' ' + a + 'H' + Z + 'M' + A + ' ' + z + 'H' + Z + 'M' + a + ' ' + A + 'V' + Z + 'M' + z + ' ' + A + 'V' + Z; };
  const pc = (p) => '<circle cx="10" cy="10.900" r="7.500" fill="' + D + '" opacity=".45"/><circle cx="10" cy="10" r="7.500" fill="' + (p === 1 ? '#fff6e2' : '#3b3f46') + '" stroke="' + D + '" stroke-width="1"/>' + (p === 1 ? '<path d="M10 4.700c-3 1.500-4.300 4.600-3.700 9.300M10 4.700c3 1.500 4.300 4.600 3.700 9.300M10 4.700V15" fill="none" stroke="#c9a86a" stroke-width="1" stroke-linecap="round"/>' : '<circle cx="7.700" cy="7.400" r="1.700" fill="#8b939c"/>');
  BGTable({
    id: 'surakarta', en: 'Surakarta', title: 'スラカルタ', sub: 'インドネシア・ジャワ島の盤ゲーム。<br />角の輪をぐるりと回って、思わぬ所から取りに行きます。',
    engine: E, engineUrl: '/play/surakarta/engine.js', cols: 6, rows: 6, pad: PAD, look: 'cross', sides: ['先手', '後手'], ''' + LV + r''',
    under(x, xy) {
      let h = '<path class="gl" d="M' + A + ' ' + A + 'H' + Z + 'V' + Z + 'H' + A + 'Z"/><path class="lp" stroke="' + BL + '" d="' + loop(1) + '"/><path class="lp" stroke="' + RD + '" d="' + loop(2) + '"/>';
      return h;
    },
    at: (S, c) => S[c], piece: (p) => pc(p),
    above(x, xy) {
      const H = x.H, S = x.S; if (H.length < 2 || x.phase === 'menu') return ''; const P = H[H.length - 2], [f, t] = x.last; let h = '';
      if (P[t] && P[f] && P[t] !== P[f]) {                       // いま取った道すじを、線でなぞる
        const o = []; E.hits(P, f, o); const w = o.filter((z) => z[0] === t).sort((a, b) => a[1].length - b[1].length)[0];
        if (w) { const q = [f].concat(w[1]).map((c) => xy(c).map((v) => v + 10)); let d = 'M' + q[0].join(' '); for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], far = Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1; if (far) { const r = Math.abs(a[0] - b[0]), m = PAD + 60, hor = Math.abs(a[0] - m) > 45 && Math.abs(a[0] - m) >= Math.abs(b[0] - m), cx = a[0] === A || a[0] === Z ? (hor ? a[0] : b[0]) : b[0], cy = cx === a[0] ? b[1] : a[1], cr = (a[0] - cx) * (b[1] - cy) - (a[1] - cy) * (b[0] - cx); d += 'A' + r + ' ' + r + ' 0 1 ' + (cr > 0 ? 0 : 1) + ' ' + b.join(' '); } else d += 'L' + b.join(' '); } h += '<path class="way" d="' + d + '"/>'; }
      } return h;
    },
    took: (S, N, m) => m >> 12 > 0,
    alert: ({ S }) => { const n = E.threat(S, S[36] ^ 1); return n ? 'ねらわれている駒が' + n + '個あります' : ''; },
    why: ({ S }, c) => (S[c] === S[36] + 1 ? 'その駒は、いま動けません' : ''),
    moveName: (m, S) => sq(m & 63) + 'から' + sq(m >> 6 & 63) + 'へ' + (m >> 12 ? '。輪を回って取りました' : ''),
    info: ({ S }, p) => '残りの駒 ' + E.count(S, p + 1) + '個',
    note: ({ S, mode, mySide }) => (S[37] >= 50 ? 'あと' + Math.ceil((E.LONG - S[37]) / 2) + '手ずつ取られないと、残った駒の数で決まります。' : (mode === 'pvp' ? '' : 'あなたは' + (mySide ? '黒' : '白') + 'です。') + '駒をタップすると、行ける点が光ります。取れる敵は、輪で囲まれます。'),
    reason: (r, W, O) => ({ all: O + 'の駒を、全部取りました。', stuck: O + 'は、動かせる駒がありません。', rep: '同じ局面が3回出ました。' + (r.w < 0 ? '残った駒は同じ数です。' : W + 'のほうが、駒が多く残りました。'), long: '40手ずつ、1つも取られませんでした。' + (r.w < 0 ? '残った駒は同じ数です。' : W + 'のほうが、駒が多く残りました。') }[r.why]),
  });
})();
''', CROSS + ' .lp { fill: none; stroke-width: 1.7; } .way { fill: none; stroke: #f0b429; stroke-width: 2.6; opacity: .9; stroke-linejoin: round; pointer-events: none; }', ('search.js',))

write('ludo', 'ルドー', '#2f7a4a', '#d3edd8', '''
  <p class="goal">自分の駒を全部、盤を1周させて、まん中に入れた人の勝ちです。4人で競います。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>さいころを1つふって、駒を1つ選び、目の数だけ進めます。</li>
    <li>待っている駒は、<b>6が出たとき</b>だけ、自分の色の出口に出せます。</li>
    <li>時計まわりに1周し、自分の色の道に入って、まん中まで進めば上がりです。上がるには、<b>ちょうどの目</b>がいります。</li>
    <li><b>6が出たら、もう1回</b>ふれます。ただし、3回続けて6が出ると、3回目は動かせず、番が終わります。</li>
  </ol>
  <h3>取ると、とりで</h3>
  <ul>
    <li>ほかの色の駒が1つだけいるマスに止まると、その駒を<b>ふり出しにもどせます</b>。</li>
    <li>同じ色の駒が2つ重なると<b>とりで</b>です。取られず、ほかの色の駒はその先へ通れません。</li>
    <li>自分の色の道に入った駒は、もう取られません。</li>
    <li>動かせる駒があるときは、必ず動かします。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>駒は1人2つ。設定で、昔ながらの4つにできます。4つのときは、3倍くらい時間がかかります。</li>
    <li>1人が上がった所で終わりです。2位から下は、駒の進んだ数で決めます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Ludo, esc = (t) => String(t).replace(/[&<>"]/g, ''), COL = ['#e0a91b', '#3a6fb0', '#c43d33', '#2f7d4f'], CN = ['黄', '青', '赤', '緑'], D = '#33261b';
  // 盤は15×15の升目。手前の席の出口（左下の腕）から時計まわりに13マスぶんを作り、席のぶんだけ90度ずつ回す
  const Q = [[13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0]];
  const rot = ([r, c], k) => { for (; k > 0; k--) [r, c] = [c, 14 - r]; return [r, c]; };
  const seatK = (p, me) => (p - me + 4) % 4, xy = (code, me) => { let a, p; if (code < 52) { p = (code / 13) | 0; a = Q[code % 13]; } else { p = ((code - 100) / 10) | 0; a = [13 - (code - 100) % 10, 7]; } return rot(a, seatK(p, me)); };
  const YARD = [[10.900, 1.900], [10.900, 3.600], [12.600, 1.900], [12.600, 3.600]], CODES = Array.from({ length: 52 }, (_, i) => i).concat([0, 1, 2, 3].flatMap((p) => Array.from({ length: 5 }, (_, i) => 100 + p * 10 + i)));
  const pawn = (x, y, p, o) => '<g' + (o.k !== undefined ? ' data-k="' + o.k + '" class="can" role="button" aria-label="駒を動かす"' : '') + ' transform="translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')">' + (o.k !== undefined ? '<circle cx="5" cy="5" r="7.500" fill="#fff" opacity=".01"/><circle class="halo" cx="5" cy="5" r="5.600"/>' : '') + '<ellipse cx="5" cy="8.500" rx="3.700" ry="1.700" fill="' + D + '" opacity=".5"/><path d="M1.700 8.200C2 6 3.300 5.300 3.700 4.500a2.300 2.300 0 1 1 2.600 0C6.700 5.300 8 6 8.300 8.200Z" fill="' + COL[p] + '" stroke="' + D + '" stroke-width=".8" stroke-linejoin="round"/>' + (o.n > 1 ? '<text x="5" y="8" text-anchor="middle" font-size="5.200" font-weight="900" fill="#fff" stroke="' + D + '" stroke-width="1.200" paint-order="stroke">' + o.n + '</text>' : '') + '</g>';
  const DOT = [[], [[10, 10]], [[5.500, 5.500], [14.500, 14.500]], [[5.500, 5.500], [10, 10], [14.500, 14.500]], [[5.500, 5.500], [14.500, 5.500], [5.500, 14.500], [14.500, 14.500]], [[5.500, 5.500], [14.500, 5.500], [10, 10], [5.500, 14.500], [14.500, 14.500]], [[5.500, 5], [14.500, 5], [5.500, 10], [14.500, 10], [5.500, 15], [14.500, 15]]];
  const die = (v) => '<svg class="die" viewBox="0 0 20 20" aria-label="さいころ ' + v + '"><rect x="1" y="1" width="18" height="18" rx="4" fill="#fffaf0" stroke="' + D + '" stroke-width="1.300"/>' + DOT[v].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="' + (v === 1 ? 3 : 1.900) + '" fill="' + (v === 1 ? '#c1352f' : D) + '"/>').join('') + '</svg>';
  BGCards({
    id: 'ludo', en: 'Ludo', title: 'ルドー', sub: '6が出たら出発。追いこして、追い返して、まん中をめざすすごろくです。<br />4人で遊びます。足りない席にはCPUが入ります。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい'], unit: '上がった駒',
    options: [{ key: 'four', name: '駒を4つずつ', tag: '長めの勝負', def: false, desc: '昔からの数です。2つのときの3倍ほど時間がかかります。' }],
    seatsFor: (n) => (n === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, n)),
    board(x) {
      const S = x.S, me = x.me; let h = '';
      for (let p = 0; p < 4; p++) { const [r, c] = rot([11.500, 2.500], seatK(p, me)); h += '<rect x="' + (c * 10 - 22) + '" y="' + (r * 10 - 22) + '" width="54" height="54" rx="8" fill="' + COL[p] + '" fill-opacity=".28" stroke="' + COL[p] + '" stroke-width="1.600"/>'; }
      for (const c of CODES) { const [r, k] = xy(c, me), own = c >= 100 ? ((c - 100) / 10) | 0 : c % 13 === 0 ? c / 13 : -1; h += '<rect x="' + k * 10 + '" y="' + r * 10 + '" width="10" height="10" fill="' + (own >= 0 ? COL[own] : '#fffaf0') + '"' + (own >= 0 ? ' fill-opacity=".5"' : '') + ' stroke="#4a3524" stroke-width=".7"/>'; }
      for (let p = 0; p < 4; p++) { const T = [[90, 60], [90, 90], [75, 75]].map(([r, c]) => { let a = [r, c]; for (let k = seatK(p, me); k > 0; k--) a = [a[1], 150 - a[0]]; return a[1] + ' ' + a[0]; }); h += '<path d="M' + T.join('L') + 'Z" fill="' + COL[p] + '" fill-opacity=".75" stroke="#4a3524" stroke-width=".7"/>'; const n = S.pos[p].filter((z) => z === E.HOME).length; if (n) { let a = [83.500, 75]; for (let k = seatK(p, me); k > 0; k--) a = [a[1], 150 - a[0]]; h += '<text x="' + a[1] + '" y="' + (a[0] + 2.500) + '" text-anchor="middle" font-size="7" font-weight="900" fill="#fff" stroke="' + D + '" stroke-width="1.300" paint-order="stroke">' + n + '</text>'; } }
      const L = x.can && S.ph === 'move' ? E.moves(S) : [], at = {}; let pw = '';
      if (S.act && S.act[1] === 'm' && S.act[5] < E.HOME) { const [r, k] = xy(E.cell(S.act[2], S.act[5]), me); h += '<rect x="' + k * 10 + '" y="' + r * 10 + '" width="10" height="10" fill="#ffd273" opacity=".85"/>'; }
      for (let p = 0; p < 4; p++) { const g = {}; S.pos[p].forEach((z, i) => { if (z === E.HOME) return; if (z < 0) { const [r, c] = rot(S.pos[p].length === 2 ? [11.750, i ? 3.600 : 1.900] : YARD[i], seatK(p, me)); pw += pawn(c * 10, r * 10, p, { k: p === S.turn && L.some((j) => S.pos[p][j] < 0) ? L.find((j) => S.pos[p][j] < 0) : undefined }); return; } (g[z] = g[z] || []).push(i); }); for (const z in g) { const c = E.cell(p, +z); (at[c] = at[c] || []).push({ p, i: g[z], k: p === S.turn ? g[z].find((i) => L.includes(i)) : undefined }); } }
      for (const c in at) { const [r, k] = xy(+c, me); at[c].forEach((g, n) => { const d = at[c].length > 1 ? (n % 2 ? 2 : -2) : 0; pw += pawn(k * 10 + d, r * 10 - 0.5, g.p, { n: g.i.length, k: g.k }); }); }
      const seat = (p) => '<div class="seat' + (x.phase === 'play' && S.turn === p ? ' on' : '') + '" style="border-color:' + COL[p] + '">' + esc(x.names[p]) + '<small>' + CN[p] + '・上がり ' + S.pos[p].filter((z) => z === E.HOME).length + '/' + S.pos[p].length + '</small></div>', s = [0, 1, 2, 3].map((k) => seat((me + k) % 4));
      return '<div class="lr">' + s[1] + s[2] + '</div><svg class="lb" viewBox="-1 -1 152 152" aria-label="盤">' + h + pw + '</svg><div class="lr">' + s[0] + s[3] + '</div><div class="throw">' + (S.v ? die(S.v) + '<b>' + esc(x.names[S.ph === 'move' ? S.turn : S.act[0]]) + 'の目</b>' : '<span>さいころをふって始めます</span>') + '</div>';
    },
    hand: () => '',
    acts: (x) => (x.can && x.S.ph === 'roll' ? [{ k: 'r', t: 'さいころをふる', go: true }] : []),
    press(x, k) { const m = k === 'r' ? k : +k; return E.ok(x.S, x.me, m) ? { move: m } : { bad: x.S.ph === 'roll' ? '先に、さいころをふってください' : 'その駒は、いま動かせません' }; },
    say(x) {
      const S = x.S, a = S.act, n = x.names[S.turn], w = S.turn === x.me ? '' : n + 'は'; if (S.ph === 'move') { if (E.lost(S)) return w + '6が3回続きました。番が終わります'; if (!E.moves(S).length) return w + S.v + '。動かせる駒がありません'; return x.can ? S.v + 'が出ました。動かす駒を選んでください' : n + 'は' + S.v; }
      const hit = a && a[1] === 'm' && a[6] ? x.names[a[0]] + 'が駒を追い返しました！' : a && a[1] === 'm' && a[5] === E.HOME ? x.names[a[0]] + 'の駒が上がりました！' : ''; return x.can ? hit + (a && a[0] === x.me && S.six ? '6が出たので、もう1回ふれます' : 'あなたの番です') : hit || n + 'の番です';
    },
    hold: (S) => (S.act && S.act[1] === 'm' && (S.act[6] || S.act[5] === E.HOME) ? 900 : 0), sound: (a, S, p, m) => (m === 'r' ? 'deal' : S.act[6] || S.act[5] === E.HOME ? 'collect' : S.act[1] === 'm' ? 'place' : 'pick'), wait: (l, S) => (S.ph === 'roll' ? 420 : 560),
    note: (x) => 'あなたは' + CN[x.me] + 'です。6で出発、時計まわりに進みます。数字の付いた駒は、2つ重なった「とりで」です。',
  });
})();
''', '''
.lb { width: 100%; max-width: 400px; height: auto; display: block; margin: 5px auto; } .lr { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .lr .seat { min-width: 0; padding: 3px 4px; border-width: 3px; }
.can { cursor: pointer; } .halo { fill: none; stroke: #f0b429; stroke-width: 1.8; animation: hl 1s infinite alternate; } @keyframes hl { to { stroke: #fff; } }
.throw { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; margin-top: 6px; font-size: 13px; font-weight: 700; } .die { width: 36px; }
''', (), 'cardtable')
