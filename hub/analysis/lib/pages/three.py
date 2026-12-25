import sys; sys.path.insert(0,'/home/user/SKULL/hub/analysis/lib'); from page import write
write('checkers','チェッカー','#a5402f','#f4d6c8','''
  <p class="goal">相手の駒を<b>全部取る</b>か、<b>動けなくしたら</b>勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>黒から始めて、交互に1つずつ動かします。使うのは、濃い色のマスだけです。</li>
    <li>駒は、ななめ前に1マス進みます。</li>
    <li>ななめ前に相手の駒がいて、その向こうが空いていれば、飛びこえて取ります。</li>
    <li>飛んだ先からまた取れるときは、続けて飛びます。行き先を順にタップしてください。</li>
  </ol>
  <h3>だいじなきまり</h3>
  <ul>
    <li><b>取れるときは、必ず取ります。</b>取り方がいくつかあるときは、どれを選んでもかまいません。</li>
    <li>いちばん奥の段に着くと「王さま」になり、ななめ後ろへも動けます。</li>
    <li>取りながら奥に着いたときは、そこで番が終わります。</li>
  </ul>
  <h3>引き分け</h3>
  <ul>
    <li>同じ局面が3回出たとき。</li>
    <li>おたがい40手ずつ、駒を取らず、ふつうの駒も進まなかったとき。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.Checkers;
  const sq = (c) => 'ABCDEFGH'[c & 7] + (8 - (c >> 3)), cnt = (S, p) => S.slice(0, 64).filter((x) => x && x >> 2 === p).length;
  BGTable({
    id: 'checkers', en: 'Checkers', title: 'チェッカー', sub: 'ななめに飛びこえて、相手の駒を取る。<br />取れるときは必ず取る、が勝負の分かれ目です。',
    engine: E, engineUrl: '/play/checkers/engine.js', cols: 8, rows: 8, look: 'light', sides: ['黒', '白'], levels: ['よわい', 'ふつう', 'つよい', '最強'],
    at: (S, c) => S[c],
    piece: (p) => { const w = p >> 2, a = w ? '#fffaf0' : '#3a2a1c', b = w ? '#3a2a1c' : '#1c130c', l = w ? '#c9ad84' : '#8a6a4c'; return '<ellipse cx="10" cy="11.2" rx="7.6" ry="7.200" fill="' + b + '"/><circle cx="10" cy="9.800" r="7.400" fill="' + a + '" stroke="' + b + '" stroke-width=".9"/><circle cx="10" cy="9.800" r="5.200" fill="none" stroke="' + l + '" stroke-width=".9"/>' + ((p & 3) === 2 ? '<path d="M6.400 12.600 5.600 7.600l2.500 1.900L10 6.400l1.900 3.100 2.500-1.900-.8 5Z" fill="#f0b429" stroke="' + b + '" stroke-width=".7" stroke-linejoin="round"/>' : ''); },
    above(x, xy) {                                   // 取らないといけない駒に、しるしを付ける
      if (x.phase !== 'play' || x.sel.length || (x.mode !== 'pvp' && E.turn(x.S) !== x.mySide)) return '';
      const L = E.legal(x.S); if (!L.length || !(L[0] >> 6 & 15)) return '';
      return [...new Set(L.map((m) => m & 63))].map((c) => { const p = xy(c); return '<circle class="must" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="9"/>'; }).join('');
    },
    took: (S, N, m) => (m >> 6 & 15) > 0,
    alert: (x, L) => (L.length && L[0] >> 6 & 15 ? '取れる駒があります（必ず取ります）' : ''),
    why({ S }, c) { const L = E.legal(S); return S[c] && S[c] >> 2 === S[64] && L.length && L[0] >> 6 & 15 ? '取れるときは、取る手しか指せません' : ''; },
    moveName(m) { const st = E.steps(m), n = m >> 6 & 15; return sq(st[0]) + 'から' + sq(st[st.length - 1]) + 'へ' + (n ? '。' + n + '個取りました' : ''); },
    info: ({ S }, p) => '残り ' + cnt(S, p) + '個',
    note: ({ S, mode, mySide }) => (S[65] >= 50 ? 'あと' + Math.ceil((80 - S[65]) / 2) + '手ずつ、このまま動きがないと引き分けになります。' : mode === 'pvp' ? '' : 'あなたは' + (mySide ? '白' : '黒') + 'です。下から上へ進みます。'),
    reason: (r, W, O) => ({ all: O + 'の駒が、なくなりました。', stuck: O + 'は、動かせる駒がありません。', rep: '同じ局面が3回出ました。', forty: '40手ずつ、駒を取らず、ふつうの駒も進みませんでした。' }[r.why]),
  });
})();
''','.must { fill: none; stroke: #f0b429; stroke-width: 1.6; pointer-events: none; }',('search.js',))

write('hasami','はさみ将棋','#2f6f73','#cfe6e2','''
  <p class="goal">相手の駒を<b>はさんで取り</b>、<b>先に5枚</b>取るか、<b>3枚差</b>をつけたら勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>先手は「歩」、後手は「と」を9枚ずつ使います。先手から交互に1枚ずつ動かします。</li>
    <li>駒は、たてと横に、どこまでも進めます。ほかの駒は飛びこえられません。</li>
    <li>動かした駒と自分の駒で、相手の駒をたてか横にはさむと取れます。</li>
    <li>並んでいる2枚以上も、すき間なくはさめば、まとめて取れます。</li>
  </ol>
  <h3>だいじなきまり</h3>
  <ul>
    <li><b>自分から間に入った駒は、取られません。</b></li>
    <li>ななめにはさんでも、取れません。</li>
    <li>盤のかどにいる駒は、たてと横のとなり2マスをふさぐと取れます。</li>
    <li>3枚差がついても、相手が次の手で取り返して差が縮まれば、まだ続きます。</li>
  </ul>
  <h3>引き分けなど</h3>
  <ul>
    <li>同じ局面が4回出たとき、300手をこえたときは、引き分けにします。</li>
    <li>「さいごの1枚まで」にすると、相手を残り1枚にするまで続けます。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.Hasami;
  BGTable({
    id: 'hasami', en: 'Hasami Shogi', title: 'はさみ将棋', sub: 'たてと横にはさんで取る、昔からの遊び。<br />駒の動きは1つだけなので、すぐに始められます。',
    engine: E, engineUrl: '/play/hasami/engine.js', cols: 9, rows: 9, sides: ['先手', '後手'], levels: ['よわい', 'ふつう', 'つよい', '最強'],
    options: [{ key: 'all', name: 'さいごの1枚まで', tag: '長めの勝負', def: false, desc: '5枚先取・3枚差では終わらず、相手を残り1枚にするまで続けます。' }],
    at: (S, c) => S[c],
    piece(p, x) { const up = (p === 1) === (x.view === 0); return '<g transform="' + (up ? '' : 'rotate(180 10 10) ') + 'translate(.6 .5) scale(.94)"><path d="M10 1.300 16.400 4.600 18.100 18.300H1.900L3.600 4.600Z" fill="' + (p === 1 ? '#fff6dc' : '#ffd9cc') + '" stroke="#4a3524" stroke-width="0.8" stroke-linejoin="round"/><text x="10" y="14.800" font-size="10.600" fill="' + (p === 1 ? '#2b1d12' : '#b3261e') + '">' + (p === 1 ? '歩' : 'と') + '</text></g>'; },
    took: (S, N) => { const a = E.count(S), b = E.count(N); return a[0] + a[1] > b[0] + b[1]; },
    moveName(m, S) { const t = m >> 7, k = E.takes(S.slice(0, 81), S[81], m & 127, t).length; return (9 - t % 9) + '一二三四五六七八九'[Math.floor(t / 9)] + 'へ' + (k ? '。' + k + '枚取りました' : ''); },
    info({ S }, p) { const n = 9 - E.count(S)[p ^ 1]; return '取った駒 ' + n + '枚'; },
    alert({ S, opt }) { const n = E.count(S), t = S[81], me = 9 - n[t ^ 1], he = 9 - n[t]; return !opt.all && he - me >= 3 ? '3枚差です！ここで取り返さないと負けます' : ''; },
    note: ({ opt }) => (opt.all ? '相手を残り1枚にしたら勝ちです。' : '先に5枚取るか、3枚差をつけたら勝ちです。'),
    reason: (r, W, O) => ({ five: W + 'が、先に5枚取りました。', three: W + 'が、3枚差をつけました。', all: O + 'の駒が、残り1枚になりました。', stuck: O + 'は、動かせる駒がありません。', rep: '同じ局面が4回出ました。', long: '長くなったので、引き分けにします。' }[r.why]),
  });
})();
''','',('search.js',))

write('go9','9路囲碁','#3b4a6b','#d5dced','''
  <p class="goal">最後に、自分の石と、石で囲んだ場所の<b>合計が多いほう</b>が勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>黒から始めて、線が交わる所に、交互に1つずつ石を置きます。置いた石は動かしません。</li>
    <li>石のたて・横のとなりにある空いた点を、全部ふさぐと、その石を取れます。つながった石は、まとめて数えます。</li>
    <li>もう打つ所がないと思ったら「パス」を押します。</li>
    <li>続けて2人がパスしたら終わりです。陣地は、自動で数えます。</li>
  </ol>
  <h3>打てない所</h3>
  <ul>
    <li>置いたとたんに、自分の石が取られる形になる所。ただし、置いたことで相手の石を取れるなら打てます。</li>
    <li>前に出たのと、まったく同じ盤にもどる所（コウ）。ほかの所へ1手打てば、また打てるようになります。</li>
  </ul>
  <h3>数え方</h3>
  <ul>
    <li>盤に残った自分の石の数と、自分だけで囲んだ点の数を足します。取った石の数は、足しません。</li>
    <li>先に打つ黒が有利なので、白に7目を足します（コミ）。同じ数なら引き分けです。</li>
    <li>もう助からない石は、終わったときに自動で取りのぞきます。まぎらわしいときは、パスの前に、実際に取っておくと確かです。自分の陣地に打っても、損にはなりません。</li>
    <li>300手まで進んだときは、そこで数えます。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.Go9, co = (i) => '１２３４５６７８９'[i % 9] + 'の' + '一二三四五六七八九'[Math.floor(i / 9)];
  BGTable({
    id: 'go9', en: 'Go 9x9', title: '9路囲碁', sub: '小さな盤で打つ、10分ほどの囲碁。<br />陣地は自動で数えるので、数え方を知らなくても遊べます。',
    engine: E, engineUrl: '/play/go9/engine.js', cols: 9, rows: 9, look: 'cross', oneTap: true, pass: true, sides: ['黒', '白'], levels: ['よわい', 'ふつう', 'つよい', '最強'],
    options: [{ key: 'nokomi', name: 'コミなし', tag: '黒が楽になる', def: false, desc: '白に足す7目をなくします。力に差があるときは、教わるほうが黒を持つと、ちょうどよくなります。' }],
    under() { let h = ''; for (let i = 0; i < 9; i++) { const p = 10 + i * 20; h += '<path class="gl" d="M10 ' + p + 'H170M' + p + ' 10V170"/>'; } for (const [a, b] of [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]]) h += '<circle class="star" cx="' + (10 + a * 20) + '" cy="' + (10 + b * 20) + '" r="1.6"/>'; return h; },
    at: (S, c) => S[c],
    piece: (p, x, c) => { const dead = x.over && x.over.j && x.over.j.dead.includes(c); return '<g' + (dead ? ' opacity=".38"' : '') + '><circle cx="10" cy="10.700" r="9.100" fill="#4a3524" opacity=".45"/><circle cx="10" cy="10" r="9.100" fill="' + (p === 1 ? '#2b2320' : '#fffdf6') + '" stroke="#2b1d12" stroke-width=".6"/><path d="M5.200 7.600A6 6 0 0 1 9 4.500" fill="none" stroke="' + (p === 1 ? '#8b7f78' : '#d9cdb8') + '" stroke-width="1.200" stroke-linecap="round"/></g>'; },
    above(x, xy) {
      let h = '';
      if (x.over && x.over.j) x.over.j.map.forEach((v, c) => { if (v && !(x.S[c] === v)) { const p = xy(c); h += '<rect x="' + (p[0] + 6.500) + '" y="' + (p[1] + 6.500) + '" width="7" height="7" rx="1" fill="' + (v === 1 ? '#2b2320' : '#fffdf6') + '" stroke="#2b1d12" stroke-width=".7"/>'; } });
      else if (x.last.length && x.S[82] === 0) { const p = xy(x.last[0]); h += '<circle class="lastmark" cx="' + (p[0] + 10) + '" cy="' + (p[1] + 10) + '" r="4"/>'; }
      return h;
    },
    why({ S, H }, c) { return S[c] ? '' : E.legal(S).includes(c) ? 'コウなので、すぐには打てません。先にほかの所へ打ってください' : 'そこは、置いたとたんに取られる形なので打てません'; },
    took: (S, N) => N[83] + N[84] > S[83] + S[84],
    moveName: (m, S, H) => (m === 81 ? 'パスしました' : co(m) + 'へ'),
    alert: ({ S, mode }) => (S[82] === 1 ? 'あなたもパスすると、終わって数えます'.replace('あなたも', mode === 'pvp' ? '続けて' : 'あなたも') : ''),
    info: ({ S, over }, p) => (over && over.j ? (p ? over.j.w + (over.j.komi ? ' ＋ コミ' + over.j.komi + ' ＝ ' + (over.j.w + over.j.komi) : '') : over.j.b) + '目' : '取った石 ' + S[83 + p] + '個'),
    note: ({ opt, over }) => (over && over.j ? '四角の印は、陣地です。うすい石は、助からない石として取りのぞきました。' : opt.nokomi ? 'コミなしです。打つ所がなくなったら「パス」。' : '白にコミ7目が付きます。打つ所がなくなったら「パス」。'),
    reason: (r) => '黒 ' + r.j.b + '目、白 ' + (r.j.w + r.j.komi) + '目' + (r.j.komi ? '（コミ7をふくむ）' : '') + '。' + (r.j.diff ? Math.abs(r.j.diff) + '目差です。' : ''),
  });
})();
''','.board-wrap.cross .last { fill: transparent !important; }')
