import sys, os, re; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
D = os.path.dirname(os.path.abspath(__file__)); C3 = open(D + '/cards3.py').read(); CROSS = re.search(r"CROSS = r'''(.*?)'''", C3, re.S).group(1)
LV = "levels: ['よわい', 'ふつう', 'つよい']"
HEAD = r'''
  const esc = (t) => String(t).replace(/[&<>"]/g, ''), RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SN = ['スペード', 'ハート', 'ダイヤ', 'クラブ'], ico = (x, s) => '<i class="su s' + s + '">' + x.suitSvg(s) + '</i>';
  const on = (x, p) => (x.phase === 'play' && !x.holding && x.S.ph !== 'end' && (E.actors(x.S).includes(p) || (!E.actors(x.S).length && x.S.turn === p)) ? ' on' : ''), others = (x) => Array.from({ length: E.n - 1 }, (_, i) => (x.me + i + 1) % E.n), sg = (v) => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0');
  const who = (x, p) => (p === x.me ? 'あなた' : x.names[p]);
'''
SU = '.su { display: inline-block; width: 14px; height: 14px; vertical-align: -2px; margin: 0 1px; } .su svg { width: 100%; height: 100%; fill: currentColor; } .s1, .s2 { color: #c1352f; } '
FR = '.fr { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; } .fr .seat { min-width: 0; padding: 4px 2px; } .seat.oya { border-color: #c1352f; border-width: 3px; } .tag { display: inline-block; font-style: normal; font-size: 10px; font-weight: 900; background: #c1352f; color: #fff; border-radius: 6px; padding: 0 5px; margin-right: 3px; vertical-align: 1px; } '
DIE = r'''
  const D = '#33261b', DOT = [[], [[10, 10]], [[5.500, 5.500], [14.500, 14.500]], [[5.500, 5.500], [10, 10], [14.500, 14.500]], [[5.500, 5.500], [14.500, 5.500], [5.500, 14.500], [14.500, 14.500]], [[5.500, 5.500], [14.500, 5.500], [10, 10], [5.500, 14.500], [14.500, 14.500]], [[5.500, 5], [14.500, 5], [5.500, 10], [14.500, 10], [5.500, 15], [14.500, 15]]];
  const die = (v, c) => '<svg class="die ' + (c || '') + '" viewBox="0 0 20 20" aria-label="さいころ ' + v + '"><rect x="1" y="1" width="18" height="18" rx="4" fill="#fffaf0" stroke="' + D + '" stroke-width="1.300"/>' + DOT[v].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="' + (v === 1 ? 3 : 1.900) + '" fill="' + (v === 1 ? '#c1352f' : D) + '"/>').join('') + '</svg>';
'''

write('sevenbridge', 'セブンブリッジ', '#256b8f', '#cde6f1', '''
  <p class="goal">手札を組にして、先に無くした人が上がりです。残った札が点になるので、<b>合計の点が少ない人</b>の勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に7枚ずつ配ります。自分の番に、山から1枚引き（自動です）、1枚捨てます。</li>
    <li>捨てる前に、手札の組を場に出せます。組は、<b>同じ数を3枚以上</b>か、<b>同じマークで続く数を3枚以上</b>です。</li>
    <li>1回でも組を出した人は、場にある組（人のものでもよい）に、合う札を<b>付け札</b>できます。</li>
    <li>手札が無くなったら上がりです。</li>
  </ol>
  <h3>7は特別</h3>
  <ul>
    <li>7は、<b>1枚だけ</b>でも出せます。「6・7」「7・8」や、7が2枚の、<b>2枚の組</b>も出せます。</li>
    <li>そのかわり、だれかが上がったときに7を持っていると、点が<b>2倍</b>になります。</li>
  </ul>
  <h3>ポンとチー</h3>
  <ul>
    <li><b>ポン</b>：だれかが捨てた札と同じ数を2枚持っていれば、もらって組を出せます。</li>
    <li><b>チー</b>：<b>すぐ前の人</b>が捨てた札と、手札2枚で続く数になるとき、もらって組を出せます。ポンのほうが先です。</li>
    <li>はじめの1周は、どちらもできません。</li>
  </ul>
  <h3>点</h3>
  <ul>
    <li>A・10・J・Q・K は10点、ほかは数字どおりです。</li>
    <li>それまで何も出していなかった人が、<b>いきなり全部出して上がる</b>と、ほかの3人の点は2倍になります。</li>
    <li>4回の合計で競います。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>Q・K・A と A・2・3 は続きます。K・A・2 は続きません。</li>
    <li>山が無くなったら、捨て札を1度だけ切り直します。もう一度無くなったら、そこで点を数えます。</li>
    <li>組や付け札だけで手札が無くなったときは、捨てずに上がれます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.SevenBridge;''' + HEAD + r'''  let order = 0;
  const open = (S) => S.ph === 'end', seat = (x, p) => { const S = x.S; return '<div class="seat' + on(x, p) + '">' + esc(x.names[p]) + '<small>手札 ' + S.h[p].length + '・' + S.sc[p] + '点' + (S.open[p] ? '' : '<br />まだ出していない') + '</small></div>'; };
  const cs = (x) => x.sel.map(Number), lay = (x) => (x.can && x.S.ph === 'play' && x.sel.length === 1 && x.S.open[x.me] ? x.S.tab.map((t, i) => (E.fits(t, +x.sel[0]) ? i : -1)).filter((i) => i >= 0) : []);
  const res = (x) => { const m = x.S.sum; return '<table class="sumtable"><tr><th></th><th>残った札</th><th>この回</th><th>合計</th></tr>' + [0, 1, 2, 3].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + (m.w === p ? '<br /><small>上がり</small>' : '') + '</td><td class="mg">' + x.S.h[p].map((c) => x.card(c, { cls: 'tiny' })).join('') + '</td><td>' + m.add[p] + (m.w !== p && (m.sev[p] || m.first) ? '<br /><small>' + (m.sev[p] ? '7あり2倍' : '') + (m.sev[p] && m.first ? '・' : '') + (m.first ? 'いきなり2倍' : '') + '</small>' : '') + '</td><td>' + x.S.sc[p] + '</td></tr>').join('') + '</table>'; };
  const kindT = (x) => { const m = x.S.sum; return m.w < 0 ? '山が無くなりました' : who(x, m.w) + (m.w === x.me ? 'の上がり！' : 'が上がりました') + (m.first ? 'いきなり全部！' : ''); };
  BGCards({
    id: 'sevenbridge', en: 'Seven Bridge', title: 'セブンブリッジ', sub: '7は1枚で出せる。でも持ったままだと2倍。<br />日本生まれの、手札を無くすトランプです。4人で遊びます。',
    engine: E, ''' + LV + r''', keepSel: (sel, S, me) => sel.filter((c) => S.h[me].includes(+c)),
    options: [{ key: 'long', name: '8回勝負', tag: '長めの勝負', def: false, desc: '4回ではなく、8回の合計で競います。' }],
    board(x) {
      const S = x.S, L = lay(x), t = S.disc[S.disc.length - 1];
      return '<div class="fr">' + others(x).map((p) => seat(x, p)).join('') + '</div><div class="mid"><div>' + x.card(-1, {}) + '<small>山 ' + S.pile.length + '枚</small></div><div class="' + (S.ph === 'claim' ? 'cl' : '') + '">' + (t === undefined ? '<span class="ct none"></span>' : x.card(t, {})) + '<small>' + (S.from >= 0 ? esc(who(x, S.from)) + 'の捨て札' : 'はじめの札') + '</small></div></div><div class="tabs">' + (S.tab.length ? S.tab.map((m, i) => '<' + (L.includes(i) ? 'button data-k="t' + i + '" class="ml can"' : 'span class="ml"') + '><span class="mc">' + m.c.map((c) => x.card(c, { cls: 'tiny' })).join('') + '</span><small>' + esc(who(x, m.by)) + '</small></' + (L.includes(i) ? 'button' : 'span') + '>').join('') : '<small class="no">まだ、だれも組を出していません</small>') + '</div>' + seat(x, x.me);
    },
    hand: (x) => x.S.h[x.me].slice().sort(order ? E.by2 : E.by).map((c) => x.card(c, { key: c, cls: (x.sel.includes(String(c)) ? 'sel' : '') + (c === x.S.got && x.S.turn === x.me && x.S.ph === 'play' ? ' ok' : '') })).join(''),
    acts(x) {
      const S = x.S; if (!x.can) return []; if (S.ph === 'claim') { const nm = (a) => a.map((c) => RK[E.rk(c)]).join('・'); return (E.pon(S, x.me) ? [{ k: 'P', t: 'ポン', go: true }] : []).concat(E.chis(S, x.me).map((a) => ({ k: 'C' + a.join(), t: 'チー（' + nm(a) + 'と）', go: true })), [{ k: 'no', t: 'もらわない' }]); }
      const a = cs(x), k = a.length ? E.kind(a) : null; return [{ k: 'meld', t: '組を出す', go: !!k, off: !k }, { k: 'drop', t: '捨てる', go: a.length === 1 && !k, off: a.length !== 1 }, { k: 'sort', t: order ? 'マーク順' : '数の順' }];
    },
    press(x, k) {
      const S = x.S; if (k === 'sort') { order ^= 1; return { sel: x.sel }; } if (S.ph === 'claim') return E.ok(S, x.me, k) ? { move: k } : { bad: 'ポンかチーをするか、選んでください' }; const a = cs(x);
      if (k === 'meld') return { move: 'm' + a.join() }; if (k === 'drop') return { move: 'x' + a[0] }; if (k[0] === 't') return { move: 'a' + a[0] + '>' + k.slice(1) }; return { sel: x.sel.includes(k) ? x.sel.filter((z) => z !== k) : x.sel.concat([k]) };
    },
    say(x) {
      const S = x.S, a = S.act, n = x.names[S.turn]; if (open(S)) return kindT(x); let w = ''; if (a && a[0] !== undefined) { const q = a[0] < 0 ? S.turn : a[0], z = who(x, q); if (a[1] === 'P' || a[1] === 'C') w = z + 'が' + (a[1] === 'P' ? 'ポン！ ' : 'チー！ '); else if (q !== x.me) w = a[1] === 'm' ? z + 'が組を出しました。' : a[1] === 'a' ? z + 'が付け札。' : ''; }
      if (S.ph === 'claim') return x.can ? x.cname(E.top(S)) + 'をもらえます' : 'もらう人がいるか、待っています'; if (S.ph === 'draw') return n + 'の番です'; if (!x.can) return w + n + 'の番です'; const c = cs(x); return w + (c.length > 1 && !E.kind(c) ? 'その札では組になりません' : lay(x).length ? '光っている組に付けられます' : c.length ? '組を出すか、1枚捨てます' : '札を選んでください');
    },
    hold: (S) => (S.ph === 'end' ? 1700 : S.act && (S.act[1] === 'P' || S.act[1] === 'C') ? 900 : 0), sound: (a, S, p, m) => (m === 'd' ? 'pick' : m === 'next' ? 'deal' : m === 'no' ? '' : S.ph === 'end' || /^[PCma]/.test(m) ? 'collect' : 'place'), wait: (l, S) => (S.ph === 'claim' ? 450 : 720),
    summary: (x) => (open(x.S) ? { title: kindT(x), html: res(x) } : null), finalHtml: (r, x, table) => res(x) + table(r),
    note: (x) => x.S.deal + 1 + '/' + E.rounds(x.opt) + '回目。点は少ないほうが勝ちです。緑のふちは、いま引いた札です。',
  });
})();
''', FR + SU + '''.mid { display: flex; justify-content: center; gap: 22px; margin: 10px 0 6px; text-align: center; } .mid small { display: block; font-size: 11px; font-weight: 700; margin-top: 3px; } .mid .cl .ct { box-shadow: 0 0 0 4px #f0b429; }
.tabs { display: flex; flex-wrap: wrap; gap: 6px; min-height: 62px; padding: 6px; border-radius: 12px; background: rgba(37, 107, 143, .15); margin-bottom: 8px; align-content: flex-start; } .ml { display: inline-block; text-align: center; padding: 3px 4px; border: 2px solid transparent; border-radius: 8px; background: rgba(255, 250, 240, .7); font: inherit; color: inherit; } .ml small { display: block; font-size: 10px; font-weight: 700; } .ml.can { border-color: #f0b429; background: #fff0c4; cursor: pointer; } .mc { display: inline-flex; gap: 1px; } .no { font-size: 12px; margin: auto; } .ct.tiny { width: 23px; font-size: 11px; border-width: 1.5px; border-radius: 3px; } .ct.tiny svg { margin-top: 0; } .mg .ct.tiny { width: 20px; font-size: 10px; } #acts { flex-wrap: wrap; } #acts .ctl-btn { flex: 1 1 28%; }
''', (), 'cardtable')

write('poker', 'ドローポーカー', '#1f5f4a', '#cdeadb', '''
  <p class="goal">5枚で役を作り、<b>勝負するか、おりるか</b>を選びます。お金もチップも使いません。8回の点の合計で競います。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に5枚ずつ配ります。親の次の人から順に、いらない札を<b>1回だけ</b>取りかえます。何枚でもかまいません。</li>
    <li>何枚かえたかは、みんなに見えます。</li>
    <li>順番に「<b>勝負</b>」か「<b>おりる</b>」を言います。</li>
    <li>「勝負」と言った人だけで手札をくらべ、いちばん強い人が勝ちです。</li>
  </ol>
  <h3>点</h3>
  <ul>
    <li>おりた人は<b>−1点</b>。勝負して負けた人は<b>−2点</b>。その点が全部、勝った人に入ります。</li>
    <li>ほかの3人がおりたら、親は何もしなくても勝ちです。</li>
  </ul>
  <h3>役（強い順）</h3>
  <ul>
    <li><b>ロイヤルストレートフラッシュ</b>：同じマークの A・K・Q・J・10</li>
    <li><b>ストレートフラッシュ</b>：同じマークで、続く5枚</li>
    <li><b>フォーカード</b>：同じ数が4枚</li>
    <li><b>フルハウス</b>：同じ数が3枚と2枚</li>
    <li><b>フラッシュ</b>：同じマークが5枚</li>
    <li><b>ストレート</b>：続く5枚</li>
    <li><b>スリーカード</b>：同じ数が3枚</li>
    <li><b>ツーペア</b>：同じ数の2枚が2組</li>
    <li><b>ワンペア</b>：同じ数が2枚</li>
  </ul>
  <h3>同じ役のとき</h3>
  <ul>
    <li>役の数が大きいほうの勝ち。数は A がいちばん強く、2 がいちばん弱いです。それも同じなら、残りの札でくらべます。</li>
    <li>全部同じなら、いちばん大事な札のマークで、スペード、ハート、ダイヤ、クラブの順に決めます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Poker;''' + HEAD + r'''
  const open = (S) => S.ph === 'end', role = (h) => E.NAME[E.cat(h)], shown = (S, p) => open(S) && S.go[p] === 1 && !S.sum.alone;
  const seat = (x, p) => { const S = x.S; return '<div class="seat' + on(x, p) + (S.d === p ? ' oya' : '') + (S.go[p] === -1 ? ' off' : '') + (open(S) && S.sum.w === p ? ' win' : '') + '">' + (S.d === p ? '<i class="tag">親</i>' : '') + esc(x.names[p]) + '<small>' + sg(S.sc[p]) + '点・' + (S.dr[p] < 0 ? 'まだ' : S.dr[p] + '枚かえた') + '</small><small class="st ' + (S.go[p] === 1 ? 'y' : '') + '">' + (S.go[p] === 1 ? '勝負' : S.go[p] === -1 ? 'おりた' : '') + (shown(S, p) ? '：' + role(S.h[p]) : '') + '&nbsp;</small></div>'; };
  const res = (x) => { const m = x.S.sum; return '<table class="sumtable"><tr><th></th><th>手札</th><th>この回</th><th>合計</th></tr>' + [0, 1, 2, 3].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td class="mg">' + (shown(x.S, p) || p === x.me ? x.S.h[p].map((c) => x.card(c, { cls: 'tiny' })).join('') + '<br /><small>' + role(x.S.h[p]) + (x.S.go[p] === -1 ? '（おりた）' : '') + '</small>' : '<small>' + (x.S.go[p] === -1 ? 'おりた' : 'ひとりだけ残った') + '</small>') + '</td><td>' + sg(m.add[p]) + '</td><td>' + sg(x.S.sc[p]) + '</td></tr>').join('') + '</table>'; };
  const kind = (x) => { const m = x.S.sum; return who(x, m.w) + (m.w === x.me ? 'の勝ち！' : 'の勝ち') + (m.alone ? '（ほかはおりました）' : '（' + role(x.S.h[m.w]) + '）'); };
  BGCards({
    id: 'poker', en: 'Draw Poker', title: 'ドローポーカー', sub: '1回だけ取りかえて、勝負か、おりるか。<br />お金もチップも使わない、4人のポーカーです。',
    engine: E, ''' + LV + r''',
    options: [{ key: 'long', name: '16回勝負', tag: '長めの勝負', def: false, desc: '8回ではなく、16回の合計で競います。' }],
    board(x) { const S = x.S, me = x.me; return '<div class="fr">' + others(x).map((p) => '<div>' + seat(x, p) + '<div class="backs">' + S.h[p].map((c) => (shown(S, p) ? x.card(c, { cls: 'tiny' }) : x.card(-1, { cls: 'sm' }))).join('') + '</div></div>').join('') + '</div><div class="mebar">' + seat(x, me) + '<div class="wt">いまの手<b>' + role(S.h[me]) + '</b></div></div>'; },
    hand: (x) => x.S.h[x.me].map((c) => x.card(c, { key: c, cls: x.sel.includes(String(c)) ? 'sel' : '' })).join(''),
    acts: (x) => (!x.can ? [] : x.S.ph === 'draw' ? [{ k: 'go', t: x.sel.length ? x.sel.length + '枚とりかえる' : 'とりかえない', go: true }] : [{ k: 'y', t: '勝負', go: true }, { k: 'n', t: 'おりる（−1点）' }]),
    press(x, k) { if (k === 'go') return { move: 'd' + x.sel.join() }; if (k === 'y' || k === 'n') return { move: k }; if (x.S.ph !== 'draw') return { bad: '「勝負」か「おりる」を選んでください' }; return { sel: x.sel.includes(k) ? x.sel.filter((z) => z !== k) : x.sel.concat([k]) }; },
    say(x) { const S = x.S, a = S.act, n = x.names[S.turn]; if (open(S)) return kind(x); const w = a && a[0] !== x.me ? x.names[a[0]] + (a[1] === 'd' ? 'は' + (a[2] ? a[2] + '枚かえました。' : 'かえませんでした。') : a[1] === 'y' ? 'は「勝負」。' : 'はおりました。') : ''; return x.can ? w + (S.ph === 'draw' ? 'いらない札を選んでください' : '勝負しますか？') : w + n + 'の番です'; },
    hold: (S, was) => (S.ph === 'end' ? 2400 : 0), sound: (a, S, p, m) => (p < 0 ? 'deal' : S.ph === 'end' ? 'collect' : m === 'n' ? 'pick' : 'place'), wait: () => 950,
    summary: (x) => (open(x.S) ? { title: kind(x), html: res(x) } : null), finalHtml: (r, x, table) => res(x) + table(r),
    note: (x) => x.S.deal + 1 + '/' + E.rounds(x.opt) + '回目。おりると−1点、勝負して負けると−2点です。',
  });
})();
''', FR + SU + '''.backs { display: flex; justify-content: center; margin-top: 5px; min-height: 34px; padding-left: 8px; } .backs .ct { margin-left: -8px; } .ct.tiny { width: 24px; font-size: 11px; border-width: 1.5px; border-radius: 3px; } .ct.tiny svg { margin-top: 0; } .mg { white-space: nowrap; } .mg .ct.tiny { width: 21px; font-size: 10px; } .seat.off { opacity: .55; } .seat.win { background: #ffd273; } .seat .st { font-weight: 900; font-size: 11px; } .seat .st.y { color: #b3261e; }
.mebar { display: flex; align-items: center; gap: 8px; margin-top: 14px; } .mebar .seat { flex: 1; } .wt { flex: 1; text-align: center; font-size: 12px; font-weight: 700; } .wt b { display: block; font-size: 17px; } #hand { grid-template-columns: repeat(5, 1fr); max-width: 340px; margin: 0 auto; } #hand .ct { max-width: 62px; font-size: 24px; } #acts { flex-wrap: wrap; }
''', (), 'cardtable')

write('whist', 'ホイスト', '#5a3f8a', '#e3daf3', '''
  <p class="goal">向かいの人と<b>組</b>になり、13回の取り合いで<b>7回以上</b>取ると点になります。先に<b>5点</b>取った組の勝ちです。ブリッジの先祖です。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に13枚ずつ配ります。親に<b>最後に配られた札</b>を見せて、そのマークを<b>切り札</b>にします。</li>
    <li>親の左どなりの人から、1枚ずつ出します。</li>
    <li>最初の札と<b>同じマーク</b>があれば、必ず出します。無ければ、何を出してもかまいません。</li>
    <li>切り札が出ていれば、いちばん強い切り札。出ていなければ、最初の札のマークでいちばん強い札の人が取り、次に出します。</li>
  </ol>
  <h3>強さと点</h3>
  <ul>
    <li>強さは A・K・Q・J・10…2 の順です。</li>
    <li>組で取った回数から<b>6を引いた数</b>が点です。7回なら1点、10回なら4点。6回以下なら0点です。</li>
  </ul>
  <h3>昔からの教え</h3>
  <ul>
    <li>2番目に出す人は<b>低い札</b>、3番目に出す人は<b>高い札</b>を出すのが基本とされています。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>切り札の絵札をそろえてもらえる点（オナーズ）は、数えません。</li>
    <li>オンラインに2人だけで集まったときは、敵どうしになります。設定で味方にできます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Whist;''' + HEAD + CROSS + r'''
  const team = (x, a) => (a === x.me % 2 ? 'あなたの組' : '相手の組');
  const tab = (x) => { const S = x.S, m = S.sum, a = x.me % 2; return '<table class="sumtable"><tr><th></th><th>取った回数</th><th>この回</th><th>合計</th></tr>' + [a, a ^ 1].map((t) => '<tr' + (t === a ? ' class="me"' : '') + '><td>' + team(x, t) + '</td><td>' + m.won[t] + '</td><td>' + sg(m.add[t]) + '</td><td>' + S.sc[t] + '</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'whist', en: 'Whist', title: 'ホイスト', sub: '7回以上取ったら点になる。ブリッジの先祖の、2人組のトランプ。<br />向かいの人が味方です。足りない席にはCPUが入ります。',
    engine: E, ''' + LV + r''', unit: '組の点',
    options: [{ key: 'long', name: '9点先取', tag: '昔の決まり', def: false, desc: '5点ではなく、9点を先に取った組の勝ちにします。' }, { key: 'ally', name: '2人なら味方', tag: 'オンライン', def: false, desc: 'オンラインに2人だけで集まったとき、向かい合わせに座って、2人組でCPUの組と戦います。' }],
    seatsFor: (n, o) => (n === 2 && o.ally ? [0, 2] : [0, 1, 2, 3].slice(0, n)),
    board: (x) => { const S = x.S, a = x.me % 2; return cross(x, (p) => (p % 2 === a ? (p === x.me ? '' : '味方') : '敵') + (S.d === p ? (p % 2 === a && p === x.me ? '' : '・') + '親' : '') + (p === S.d && S.h[p].includes(S.up) && p !== x.me ? '<br />' + ico(x, S.tr) + RK[S.up % 13] + 'を持つ' : '')) + '<div class="inf"><span>切り札 ' + ico(x, S.tr) + '<b>' + SN[S.tr] + '</b></span><span>取った数 <b>' + S.won[a] + '</b> 対 <b>' + S.won[a ^ 1] + '</b></span><span>点 <b>' + S.sc[a] + '</b> 対 <b>' + S.sc[a ^ 1] + '</b></span></div>'; },
    hand(x) { const S = x.S, h = S.h[x.me], L = S.ph === 'play' && x.can ? E.plays(h, S.t) : null; return h.map((c) => x.card(c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : '') + (E.su(c) === S.tr ? ' tp' : '') })).join(''); },
    acts: () => [], press: (x, k) => (E.ok(x.S, x.me, +k) ? { move: +k } : { bad: '最初の札と同じマークを出してください' }),
    say(x) { const S = x.S; if (S.last) return who(x, S.last.w) + 'が取りました'; return x.can ? (S.t.length ? 'あなたの番です' : 'あなたから出します') : x.names[S.turn] + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 1700 : S.last ? 1100 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : S.last ? 'collect' : 'place'), wait: () => 620,
    title2: (r, me) => (r.team === me % 2 ? 'あなたの組の勝ち！' : 'あなたの組の負け…'), summary: (x) => (x.S.ph === 'end' ? { title: (x.S.sum.add[x.me % 2] ? 'あなたの組が' + x.S.sum.add[x.me % 2] : '相手の組が' + x.S.sum.add[(x.me % 2) ^ 1]) + '点', html: tab(x) } : null), finalHtml: (r, x) => tab(x),
    note: (x) => E.goal(x.opt) + '点を先に取った組の勝ちです。下が太い札は、切り札です。',
  });
})();
''', SU + '.trick { height: 136px; } .trick .p1, .trick .p3 { top: 37px; } .inf { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; font-size: 13px; font-weight: 700; margin-top: 8px; } .inf b { font-size: 15px; } .ct.tp { border-bottom: 6px solid #5a3f8a; } @media (max-width: 345px) { .trick { width: 124px; } .trick .ct { width: 36px; font-size: 14px; } .trick .p0, .trick .p2 { left: 44px; } .cross .seat { min-width: 0; padding: 3px 4px; font-size: 11px; } }', ('trick.js',), 'cardtable')

write('oichokabu', 'おいちょかぶ', '#a3243b', '#f3d9dc', '''
  <p class="goal">札の数を足して、<b>1の位が9</b>に近い人の勝ちです。親と、3人の子が1対1でくらべます。お金は使わず、点だけで競います。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>花札の1月から10月までの40枚を使います。<b>月の数</b>が、その札の数です。</li>
    <li>2枚ずつ配ります。たとえば 8 と 5 なら 13 なので、1の位の<b>3</b>です。</li>
    <li>子から順に、もう1枚引くかを決めます。<b>3以下なら必ず引き、7以上なら引けません</b>。4・5・6のときだけ、自分で選べます。</li>
    <li>3枚目は、みんなに見えるように置きます。最後に親が引くかを決め、全員の札を開けます。</li>
  </ol>
  <h3>勝ち負けと点</h3>
  <ul>
    <li>9がいちばん強く、0がいちばん弱いです。勝った子は親から<b>1点</b>もらい、負けた子は親に<b>1点</b>わたします。同じ数なら引き分けです。</li>
    <li><b>アラシ</b>（3枚とも同じ数）：9よりも強く、<b>3点</b>。3が3枚なら<b>5点</b>。</li>
    <li><b>シッピン</b>（子の、はじめの2枚が4と1）：その場で勝ち。<b>2点</b>。</li>
    <li><b>クッピン</b>（親の、はじめの2枚が9と1）：その場で親の勝ち。3人から<b>2点</b>ずつ。シッピンにも勝ちます。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>親は1回ごとに、左どなりへ回ります。12回の合計で競います。</li>
    <li>役の点は、土地によってちがいます。ここでは上のとおりに決めました。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.OichoKabu;''' + HEAD + r'''
  const YOMI = ['ブタ', 'ピン', 'ニゾウ', 'サンタ', 'ヨツヤ', 'ゴケ', 'ロッポウ', 'シチケン', 'オイチョ', 'カブ'], open = (S) => S.ph === 'end';
  const hk = (c, cls) => '<span class="hk ' + (cls || '') + '" aria-label="' + (c < 0 ? '裏の札' : E.num(c)) + '"><svg><use href="#k' + (c < 0 ? 'back' : c) + '"/></svg><b>' + (c < 0 ? '' : E.num(c)) + '</b></span>';
  const word = (S, p) => { const h = S.h[p]; return E.storm(h) ? 'アラシ' : p === S.d && E.kuppin(h) ? 'クッピン' : p !== S.d && E.shippin(h) ? 'シッピン' : E.sum(h) + '（' + YOMI[E.sum(h)] + '）'; };
  const see = (x, p) => p === x.me || open(x.S) || x.S.done[p] === 2;
  const seat = (x, p) => { const S = x.S, m = S.sum; return '<div class="pl' + (p === x.me ? ' mine' : '') + '"><div class="seat' + on(x, p) + (S.d === p ? ' oya' : '') + '">' + (S.d === p ? '<i class="tag">親</i>' : '') + esc(x.names[p]) + '<small>合計 ' + sg(S.sc[p]) + '点</small></div><div class="hd">' + S.h[p].map((c, i) => hk(see(x, p) || i === 2 ? c : -1)).join('') + '</div><p class="wd">' + (see(x, p) ? '<b>' + word(S, p) + '</b>' : S.done[p] ? (S.h[p].length > 2 ? '1枚引いた' : '引かない') : '&nbsp;') + (open(S) ? ' <span class="' + (m.add[p] > 0 ? 'pl1' : m.add[p] < 0 ? 'mi1' : '') + '">' + sg(m.add[p]) + '</span>' : '') + '</p></div>'; };
  const res = (x) => { const S = x.S, m = S.sum; return '<table class="sumtable"><tr><th></th><th>数</th><th>この回</th><th>合計</th></tr>' + [0, 1, 2, 3].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + (S.d === p ? '<i class="tag">親</i>' : '') + esc(x.names[p]) + '</td><td>' + word(S, p) + '</td><td>' + sg(m.add[p]) + '</td><td>' + sg(S.sc[p]) + '</td></tr>').join('') + '</table>'; };
  const kind = (x) => { const v = x.S.sum.add[x.me]; return E.kuppin(x.S.h[x.S.d]) ? '親のクッピン！' : v > 0 ? 'この回は +' + v + '点！' : v < 0 ? 'この回は −' + -v + '点' : 'この回は 0点'; };
  BGCards({
    id: 'oichokabu', en: 'Oicho-Kabu', title: 'おいちょかぶ', sub: '足して「9」がいちばん強い、花札の遊び。<br />もう1枚引くか、止めるか。お金は使わず、点だけで競います。',
    engine: E, ''' + LV + r''',
    options: [{ key: 'long', name: '24回勝負', tag: '長めの勝負', def: false, desc: '12回ではなく、24回の合計で競います。' }],
    board: (x) => '<div class="fr">' + others(x).map((p) => seat(x, p)).join('') + '</div>' + seat(x, x.me), hand: () => '',
    acts: (x) => (x.can ? [{ k: 'h', t: 'もう1枚引く', go: true }, { k: 's', t: '引かない' }] : []), press: (x, k) => ({ move: k }),
    say(x) { const S = x.S, a = S.act, f = E.forced(S.h[S.turn]); if (open(S)) return kind(x); if (S.turn === x.me) { const v = E.sum(S.h[x.me]); return x.can ? 'いま ' + v + '。もう1枚引きますか？' : 'いま ' + v + '。' + (f === 'h' ? '3以下なので、必ず引きます' : '7以上なので、引けません'); } return (a && a[0] !== x.me ? x.names[a[0]] + (a[1] === 'h' ? 'は1枚引きました。' : 'は引きませんでした。') : '') + x.names[S.turn] + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 2200 : 0), sound: (a, S, p, m) => (m === 'next' ? 'deal' : S.ph === 'end' ? 'collect' : m === 'h' ? 'place' : 'pick'), wait: () => 800,
    summary: (x) => (open(x.S) ? { title: kind(x), html: res(x) } : null), finalHtml: (r, x, table) => res(x) + table(r),
    note: (x) => x.S.deal + 1 + '/' + E.rounds(x.opt) + '回目・' + (x.S.d === x.me ? 'あなたが親です。3人とくらべます。' : '親は' + x.names[x.S.d] + 'です。'),
  });
})();
''', FR + '''.hk { display: inline-block; position: relative; width: 34px; line-height: 0; border-radius: 6px; } .hk svg { width: 100%; aspect-ratio: 60 / 96; display: block; } .hk b { display: block; font-size: 14px; line-height: 1.3; text-align: center; min-height: 18px; } .hd { display: flex; justify-content: center; gap: 3px; margin-top: 6px; min-height: 73px; } .wd { font-size: 12px; font-weight: 700; text-align: center; margin: 2px 0 0; min-height: 34px; line-height: 1.4; } .wd span { font-size: 15px; font-weight: 900; } .pl1 { color: #1f6b4f; } .mi1 { color: #b3261e; }
.pl.mine { margin-top: 8px; padding: 10px; border-radius: 12px; background: rgba(163, 36, 59, .12); } .mine .seat { max-width: 200px; margin: 0 auto; } .mine .hk { width: 66px; } .mine .hk b { font-size: 20px; } .mine .hd { gap: 8px; min-height: 134px; } .mine .wd { font-size: 16px; min-height: 24px; } .mine .wd span { font-size: 19px; margin-left: 8px; } #hand.hidden { display: none; } @media (max-width: 345px) { .hk { width: 27px; } }
''', ('hana.js',), 'cardtable')

write('chinchiro', 'チンチロリン', '#7a4a1c', '#f3dfc2', '''
  <p class="goal">さいころを3つふって、出た目で<b>親と子</b>が勝負します。お金は使わず、点だけで競います。</p>
  <h3>目の決まり方</h3>
  <ul>
    <li>3つのうち<b>2つが同じ目</b>なら、残りの1つが自分の目です。「3・3・5」なら5です。</li>
    <li>そろわなければ、ふり直します。<b>3回</b>ふってもだめなら「目なし」です。</li>
    <li><b>アラシ</b>（3つとも同じ）、<b>シゴロ</b>（4・5・6）、<b>ヒフミ</b>（1・2・3）は、特別な目です。</li>
  </ul>
  <h3>すすめかた</h3>
  <ol>
    <li>親が先にふります。次のときは、子がふる前に決まります。<br /><b>親の勝ち</b>：アラシ、シゴロ、6の目。<br /><b>親の負け</b>：ヒフミ、1の目、目なし。</li>
    <li>親の目が2〜5なら、子が順にふって、親とくらべます。大きいほうの勝ち、同じなら引き分けです。</li>
    <li>勝てば<b>1点</b>もらい、負ければ1点わたします。アラシで勝つと<b>3点</b>、シゴロで勝つと<b>2点</b>。ヒフミを出すと2点わたします。</li>
  </ol>
  <h3>ふり直し（このサイトの決まり）</h3>
  <ul>
    <li>目が出ても、まだふれる回数が残っていれば、<b>止めずにふり直せます</b>。前の目は消えます。目なしになるかもしれない、かけ引きです。</li>
    <li>設定の「昔どおり」を入れると、目が出た所で決まります。</li>
  </ul>
  <h3>そのほか</h3>
  <ul>
    <li>親は1回ごとに回ります。8回の合計で競います。役の点は土地によってちがい、ここでは上のとおりです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Chinchiro;''' + HEAD + DIE + r'''
  const open = (S) => S.ph === 'end', word = (r) => ({ storm: r.v === 1 ? 'ピンゾロ' : r.v + 'のアラシ', sigo: 'シゴロ', hifu: 'ヒフミ', pt: r.v + 'の目', none: '目なし' }[r.k]);
  const seat = (x, p) => { const S = x.S, r = S.res[p], m = S.sum, d = S.all[p]; return '<div class="pl' + (p === x.me ? ' mine' : '') + '"><div class="seat' + on(x, p) + (S.d === p ? ' oya' : '') + '">' + (S.d === p ? '<i class="tag">親</i>' : '') + esc(x.names[p]) + '<small>合計 ' + sg(S.sc[p]) + '点</small></div><div class="dd">' + (d ? d.map((v) => die(v)).join('') : '') + '</div><p class="wd"><b>' + (r ? word(r) : '&nbsp;') + '</b>' + (open(S) ? ' <span class="' + (m.add[p] > 0 ? 'pl1' : m.add[p] < 0 ? 'mi1' : '') + '">' + sg(m.add[p]) + '</span>' : '') + '</p></div>'; };
  const bowl = (x) => { const S = x.S, d = S.dice, P = [[34, 40, -14], [66, 34, 20], [52, 66, 8]], s = S.k; return '<div class="bowl"><svg viewBox="0 0 100 100" aria-label="どんぶり"><circle cx="50" cy="52" r="47" fill="' + D + '" opacity=".35"/><circle cx="50" cy="50" r="47" fill="#f6ecd8" stroke="' + D + '" stroke-width="2"/><circle cx="50" cy="50" r="41" fill="none" stroke="#2f6fb0" stroke-width="2.500"/><circle cx="50" cy="50" r="35" fill="#fffaf0" stroke="#d9c6a0" stroke-width="1"/></svg>' + (d ? d.map((v, i) => '<span class="dr" style="left:' + (P[i][0] + (s * 7 + i * 5) % 7 - 3) + '%;top:' + (P[i][1] + (s * 5 + i * 3) % 7 - 3) + '%;--r:' + (P[i][2] + s * 37 % 50 - 25) + 'deg">' + die(v) + '</span>').join('') : '') + '</div>'; };
  const res = (x) => { const S = x.S, m = S.sum; return '<table class="sumtable"><tr><th></th><th>目</th><th>この回</th><th>合計</th></tr>' + [0, 1, 2, 3].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + (S.d === p ? '<i class="tag">親</i>' : '') + esc(x.names[p]) + '</td><td>' + (S.res[p] ? word(S.res[p]) : 'ふらずに決まり') + '</td><td>' + sg(m.add[p]) + '</td><td>' + sg(S.sc[p]) + '</td></tr>').join('') + '</table>'; };
  const kind = (x) => { const S = x.S, d = S.res[S.d]; return S.sum.flat ? '親は' + word(d) + (S.sum.add[S.d] > 0 ? '。親の勝ち！' : '。子の勝ち！') : '親の目は' + d.v + 'でした'; };
  BGCards({
    id: 'chinchiro', en: 'Chinchirorin', title: 'チンチロリン', sub: 'どんぶりに、さいころを3つ。止めるか、ふり直すか。<br />お金は使わず、点だけで競います。4人で遊びます。',
    engine: E, ''' + LV + r''',
    options: [{ key: 'pure', name: '昔どおり', tag: 'ふり直しなし', def: false, desc: '目が出たら、そこで決まります。運だけの勝負になります。' }, { key: 'long', name: '16回勝負', tag: '長めの勝負', def: false, desc: '8回ではなく、16回の合計で競います。' }],
    board: (x) => '<div class="fr">' + others(x).map((p) => seat(x, p)).join('') + '</div><div class="low">' + bowl(x) + seat(x, x.me) + '</div>', hand: () => '',
    acts(x) { const S = x.S; if (!x.can) return []; if (S.ph === 'roll') return [{ k: 'r', t: S.n ? 'もう一度ふる（あと' + (3 - S.n) + '回）' : 'さいころをふる', go: true }]; return [{ k: 'k', t: word(E.read(S.dice)) + 'で止める', go: true }, { k: 'r', t: 'ふり直す（あと' + (3 - S.n) + '回）' }]; }, press: (x, k) => ({ move: k }),
    say(x) { const S = x.S, a = S.act; if (open(S)) return kind(x); const w = who(x, S.turn), dv = S.res[S.d] && S.turn !== S.d ? '親は' + S.res[S.d].v + 'の目。' : ''; if (S.ph === 'pick') return w + 'は' + word(E.read(S.dice)) + (x.can ? '。止めますか？' : ''); if (S.n) return w + 'は目が出ません。もう一度'; const l = a && a[0] !== S.turn && S.res[a[0]] ? who(x, a[0]) + 'は' + word(S.res[a[0]]) + '。' : ''; return (a && a[0] === S.d ? '' : l) + dv + (x.can ? 'あなたの番です' : x.names[S.turn] + 'の番です'); },
    hold: (S, was) => (S.ph === 'end' ? 2300 : was && S.turn !== was.turn ? 900 : 0), sound: (a, S, p, m) => (m === 'next' ? 'deal' : S.ph === 'end' ? 'collect' : m === 'r' ? 'deal' : 'place'), wait: () => 850,
    summary: (x) => (open(x.S) ? { title: kind(x), html: res(x) } : null), finalHtml: (r, x, table) => res(x) + table(r),
    note: (x) => x.S.deal + 1 + '/' + E.rounds(x.opt) + '回目・' + (x.S.d === x.me ? 'あなたが親です。' : '親は' + x.names[x.S.d] + 'です。') + 'アラシ3点、シゴロ2点、ヒフミは2点わたします。',
  });
})();
''', FR + '''.die { width: 24px; } .dd { display: flex; justify-content: center; gap: 2px; margin-top: 6px; min-height: 26px; } .wd { font-size: 12px; font-weight: 700; text-align: center; margin: 2px 0 0; min-height: 20px; } .wd span { font-size: 15px; font-weight: 900; } .pl1 { color: #1f6b4f; } .mi1 { color: #b3261e; }
.low { display: grid; grid-template-columns: 1.2fr 1fr; gap: 8px; align-items: center; margin-top: 8px; } .bowl { position: relative; } .bowl > svg { width: 100%; display: block; } .dr { position: absolute; width: 23%; transform: translate(-50%, -50%) rotate(var(--r)); } .dr .die { width: 100%; display: block; } .mine .die { width: 34px; } .mine .dd { min-height: 38px; } .mine .wd { font-size: 16px; } .mine .wd span { font-size: 19px; } #hand.hidden { display: none; } #acts { flex-wrap: wrap; }
''', (), 'cardtable')
