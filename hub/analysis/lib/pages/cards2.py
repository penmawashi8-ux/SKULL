import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
CROSS = r'''
  const esc = (t) => String(t).replace(/[&<>"]/g, '');
  const cross = (x, info, mid) => { const S = x.S, seat = (p) => '<div class="seat' + (x.phase === 'play' && !x.holding && E.actors(S).includes(p) ? ' on' : '') + (S.out === p ? ' rest' : '') + '">' + esc(x.names[p]) + '<small>' + info(p) + '</small></div>', at = (r) => [0, 1, 2, 3].find((p) => x.rel(p) === r);
    const t = S.last ? S.last.t : S.t, w = S.last ? S.last.w : -1;
    return '<div class="cross"><div style="grid-area:t">' + seat(at(2)) + '</div><div style="grid-area:l">' + seat(at(1)) + '</div><div style="grid-area:c" class="trick">' + (mid || t.map(([p, c]) => x.card(c, { cls: 'p' + x.rel(p) + (p === w ? ' hot' : '') })).join('')) + '</div><div style="grid-area:r">' + seat(at(3)) + '</div><div style="grid-area:b">' + seat(at(0)) + '</div></div>'; };
'''
LV = "levels: ['よわい', 'ふつう', 'つよい']"
write('euchre', 'ユーカー', '#2c5f7c', '#cfe3ec', '''
  <p class="goal">向かいの人と組んで、5回の勝負のうち<b>3回以上</b>取ります。先に5点で勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>9からAまでの24枚を使い、5枚ずつ配ります。残りの1枚を表にします。</li>
    <li>表の札のマークを<b>切り札</b>にするかを、順番に決めます。だれかが決めたら、親がその札を手札に入れて、1枚捨てます。</li>
    <li>全員がパスしたら、もう1周。今度は、ほかのマークを切り札に選べます。だれも選ばなければ配り直しです。</li>
    <li>1枚ずつ出して、いちばん強い札の人が取ります。最初の札と同じマークがあれば、必ず出します。</li>
  </ol>
  <h3>札の強さ</h3>
  <ul>
    <li>いちばん強いのは、<b>切り札のJ</b>。2番目は、<b>切り札と同じ色の、もう1枚のJ</b>です。このJは、切り札のなかまになります。</li>
    <li>そのあとは切り札の A・K・Q・10・9、そして最初の札のマークの A・K・Q・J・10・9 です。</li>
  </ul>
  <h3>点</h3>
  <ul>
    <li>切り札を決めた組が、3回か4回取ると<b>1点</b>、5回全部で<b>2点</b>。</li>
    <li>3回取れなければ、相手の組に<b>2点</b>入ります。</li>
    <li>「1人で戦う」を選ぶと、味方は休みます。5回全部取れば<b>4点</b>です。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Euchre;
''' + CROSS + r'''
  const SN = ['スペード', 'ハート', 'ダイヤ', 'クラブ'], team = (x, a) => (a === x.me % 2 ? 'あなたの組' : '相手の組'), ico = (x, s) => '<i class="su s' + s + '">' + x.suitSvg(s) + '</i>';
  const tab = (x, last) => '<table class="sumtable"><tr><th></th><th>取った</th><th>点</th></tr>' + [x.me % 2, 1 - x.me % 2].map((a) => '<tr' + (a === x.me % 2 ? ' class="me"' : '') + '><td>' + team(x, a) + '</td><td>' + (x.S.won[a] + x.S.won[a + 2]) + '回</td><td>' + (last && x.S.sum.add[0] === a ? '+' + x.S.sum.add[1] + ' → ' : '') + x.S.sc[a] + '</td></tr>').join('') + '</table>';
  const said = (x) => { const a = x.S.act; if (!a) return ''; const n = x.names[a[0]], m = String(a[1]); return m === 'no' ? n + 'はパス。' : m[0] === 'o' || m[0] === 's' ? n + 'が' + SN[x.S.tr] + 'を切り札に' + (m[m.length - 1] === 'a' ? '。1人で戦います。' : '。') : ''; };
  BGCards({
    id: 'euchre', en: 'Euchre', title: 'ユーカー', sub: 'Jがいちばん強い、2人組のトランプ。<br />5枚だけで戦うので、1回がすぐ終わります。',
    engine: E, ''' + LV + r''', unit: '点',
    options: [{ key: 'ally', name: '2人なら味方', tag: 'オンライン', def: false, desc: 'オンラインに2人だけで集まったとき、向かい合わせに座って、2人組でCPUの組と戦います。' }, { key: 'stick', name: '親は必ず決める', tag: '流れなし', def: false, desc: '2周目で全員がパスしてきたら、親はパスできません。配り直しがなくなります。' }, { key: 'long', name: '10点まで', tag: '長めの勝負', def: false, desc: '5点ではなく、10点まで続けます。' }],
    seatsFor: (n, o) => (n === 2 && o.ally ? [0, 2] : [0, 1, 2, 3].slice(0, n)),
    board: (x) => cross(x, (p) => (p === x.S.dealer ? '親・' : '') + (p === x.S.mk ? '決めた人・' : '') + (p === x.S.out ? 'お休み' : p % 2 === x.me % 2 ? (p === x.me ? '取った ' + x.S.won[p] : '味方 ' + x.S.won[p]) : '敵 ' + x.S.won[p]), x.S.ph === 'r1' || x.S.ph === 'r2' ? '<div class="up">' + x.card(x.S.ph === 'r1' ? x.S.up : -1) + '<small>' + (x.S.ph === 'r1' ? 'このマークを切り札に？' : SN[E.su(x.S.up)] + '以外から選ぶ') + '</small></div>' : '') + '<p class="tr">' + (x.S.tr < 0 ? '切り札は、まだ決まっていません' : '切り札 ' + ico(x, x.S.tr) + SN[x.S.tr]) + '</p>' + tab(x),
    hand(x) { const S = x.S, h = E.sort(S.h[x.me], S.tr >= 0 ? S.tr : S.ph === 'r1' ? E.su(S.up) : -1), L = S.ph === 'play' && x.can ? E.plays(h, S.t, S.tr) : null; return h.map((c) => x.card(c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : '') + (S.tr >= 0 && E.eff(c, S.tr) === S.tr ? ' tp' : '') })).join(''); },
    acts(x) {
      const S = x.S; if (!x.can) return []; const solo = x.sel[0] === 'solo', al = { k: 'solo', t: solo ? '1人で戦う（選択中）' : '1人で戦う', go: solo };
      if (S.ph === 'r1') return [{ k: 'o', t: SN[E.su(S.up)] + 'に決める', go: true }, { k: 'no', t: 'パス' }, al]; if (S.ph === 'r2') return [0, 1, 2, 3].filter((s) => s !== E.su(S.up)).map((s) => ({ k: 's' + s, t: SN[s], go: true })).concat(E.ok(S, x.me, 'no') ? [{ k: 'no', t: 'パス' }] : [], al); return [];
    },
    press(x, k) {
      const S = x.S; if (k === 'solo') return { sel: x.sel[0] === 'solo' ? [] : ['solo'] }; if (S.ph === 'r1' || S.ph === 'r2') return /^\d+$/.test(k) ? { bad: '先に、切り札を決めるかパスを選んでください' } : { move: k === 'no' ? k : k + (x.sel[0] === 'solo' ? 'a' : '') };
      if (S.ph === 'disc') return { move: 'd' + k }; const c = +k; return E.ok(S, x.me, c) ? { move: c } : { bad: '最初の札と同じマークを出してください（切り札と同じ色のJは、切り札です）' };
    },
    say(x) { const S = x.S; if (S.ph === 'end') return S.sum.void ? 'だれも決めなかったので、配り直します' : said(x) || x.names[S.last.w] + 'が取りました'; if (S.last) return x.names[S.last.w] + 'が取りました'; if (S.ph === 'disc') return said(x) + (x.can ? '捨てる1枚を選んでください' : x.names[S.turn] + 'が1枚捨てます'); if (S.ph !== 'play') return x.can ? 'どうしますか？' + (x.me === S.dealer && S.ph === 'r1' ? '（決めると、表の札はあなたの物）' : '') : said(x) + x.names[S.turn] + 'の番です'; return x.can ? (S.t.length ? 'あなたの番です' : 'あなたから出します') : S.t.length || S.k ? x.names[S.turn] + 'の番です' : said(x); },
    hold: (S, was) => (S.ph === 'end' ? 1500 : S.last ? 1000 : was.ph !== 'play' && S.ph === 'play' ? 900 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : a.ph === 'r1' || a.ph === 'r2' ? 'pick' : S.last ? 'collect' : 'place'), wait: (l, S) => (S.ph === 'play' ? 620 : 800),
    summary(x) { const S = x.S, m = S.sum; if (S.ph !== 'end' || m.void) return null; return { title: team(x, m.add[0]) + 'に' + m.add[1] + '点', html: '<p>' + x.names[S.mk] + 'が' + SN[S.tr] + 'に決めて' + (m.alone ? '1人で戦い' : '') + '、組で' + m.g + '回取りました。' + (m.g < 3 ? '3回に届かなかったので、相手の点です。' : m.g === 5 ? '全部取ったので、点が増えます。' : '') + '</p>' + tab(x, true) }; },
    title2: (r, me) => (r.team === me % 2 ? 'あなたの組の勝ち！' : 'あなたの組の負け…'),
    finalHtml: (r, x) => tab(x), note: (x) => '向かいの' + x.names[(x.me + 2) % 4] + 'が味方です。先に' + E.goal(x.opt) + '点で勝ち。緑の線の札が切り札です。',
  });
})();
''', '.trick { height: 136px; } .trick .p1, .trick .p3 { top: 37px; } .up { text-align: center; padding-top: 14px; } .trick .up .ct { position: relative; width: 54px; } .up small { display: block; font-size: 11px; font-weight: 700; margin-top: 5px; } .tr { text-align: center; font-weight: 700; font-size: 14px; margin: 8px 0 4px; } .su { display: inline-block; width: 15px; height: 15px; margin: 0 3px; vertical-align: -2px; } .su svg { width: 100%; height: 100%; } .s1, .s2 { color: #c1352f; } .su svg { fill: currentColor; } .ct.tp { border-bottom: 6px solid #1f6b52; } .seat.rest { opacity: .5; } #board .sumtable { margin: 2px 0 0; } #board .sumtable th, #board .sumtable td { padding: 3px 4px; } .hand { grid-template-columns: repeat(6, 1fr); }', ('trick.js',), 'cardtable')

write('napoleon', 'ナポレオン', '#5b3b7a', '#e2d6ee', '''
  <p class="goal">A・K・Q・J・10の<b>絵札20枚</b>を取り合います。「何枚取る」と宣言した1人が、<b>かくれた味方</b>と組んで、残りの全員と戦います。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>5人に10枚ずつ配り、2枚をふせて置きます。</li>
    <li>切り札のマークと、取る枚数を競ります。いちばん多く言った人が<b>ナポレオン</b>です。最低は13枚。同じ枚数なら、スペード・ハート・ダイヤ・クラブの順に強くなります。</li>
    <li>ナポレオンは札を1枚言います。それを持っている人が<b>副官</b>（味方）です。その札が出るまで、だれが副官かは分かりません。</li>
    <li>ナポレオンは、ふせた2枚を手札に入れて、いらない2枚を捨てます。</li>
    <li>ナポレオンから1枚ずつ出します。最初の札と同じマークがあれば、必ず出します。</li>
  </ol>
  <h3>札の強さ（上から）</h3>
  <ol>
    <li><b>スペードのA</b>（マイティ）</li>
    <li>切り札のJ（正ジャック）</li>
    <li>切り札と同じ色の、もう1枚のJ（裏ジャック）</li>
    <li>切り札の A・K・Q・10…2</li>
    <li>最初の札のマークの A・K・Q・J…2</li>
  </ol>
  <h3>点</h3>
  <ul>
    <li>宣言どおり取れたら、ナポレオン+2・副官+1・ほかの人−1。取れなければ、全部逆になります。</li>
    <li>自分の札を言うか、副官の札がふせた2枚にあると、ナポレオンは1人で戦います。点は+4か−4です。</li>
    <li>捨てた2枚に絵札があれば公開され、連合軍（ほかの人たち）の物になります。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>ジョーカーは使いません。パスした人は、その回の競りに戻れません。</li>
    <li>ナポレオンの組が20枚全部取っても、勝ちです。</li>
    <li>全員がパスしたら配り直します。5回で終わります。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Napoleon, esc = (t) => String(t).replace(/[&<>"]/g, ''), SN = ['スペード', 'ハート', 'ダイヤ', 'クラブ'], ico = (x, s) => '<i class="su s' + s + '">' + x.suitSvg(s) + '</i>', say = (b) => SN[E.suit(b)] + E.num(b) + '枚';
  const role = (x, p) => { const S = x.S; if (S.nap < 0) return S.bids[p] === null ? '考え中' : S.bids[p] < 0 ? 'パス' : say(S.bids[p]); if (p === S.nap) return '<b>ナポレオン</b>'; if ((S.show && p === S.adjP) || (S.ph === 'play' && p === x.me && p === S.adjP)) return '<b>副官</b>'; return S.show ? '連合軍' : '？'; };
  const seat = (x, p) => '<div class="seat q' + x.rel(p) + (x.phase === 'play' && !x.holding && E.actors(x.S).includes(p) ? ' on' : '') + (p === x.S.nap ? ' nap' : '') + '">' + esc(x.names[p]) + '<small>' + role(x, p) + '<br>' + (x.S.ph === 'play' || x.S.ph === 'end' ? '絵札 ' + x.S.got[p] + '・' : '') + x.S.sc[p] + '点</small></div>';
  const tot = (x) => { const S = x.S, k = S.show ? E.army(S) : S.got[S.nap] + (x.me === S.adjP && S.nap !== x.me ? S.got[x.me] : 0); return k; };
  const adjs = (x) => { const S = x.S, t = S.tr, o = [0, E.J(t), E.J2(t), t * 13, t * 13 + 12, t * 13 + 11, t * 13 + 9, t * 13 + 8, 13, 26, 39, 24]; return [...new Set(o)]; };
  const res = (x) => { const S = x.S; return '<p>' + x.names[S.nap] + '（ナポレオン）' + (S.sum.solo ? 'は1人で' : 'と' + x.names[S.adjP] + '（副官）は、') + say(S.hi) + 'に対して<b>' + S.sum.tot + '枚</b>取りました。</p><table class="sumtable"><tr><th></th><th>絵札</th><th>この回</th><th>合計</th></tr>' + [0, 1, 2, 3, 4].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + (p === S.nap ? '（ナ）' : p === S.adjP ? '（副）' : '') + '</td><td>' + S.got[p] + '</td><td>' + (S.sum.add[p] > 0 ? '+' : '') + S.sum.add[p] + '</td><td>' + S.sc[p] + '</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'napoleon', en: 'Napoleon', title: 'ナポレオン', sub: 'だれが味方か分からないまま戦う、日本育ちのトランプ。<br />5人で遊びます。足りない席にはCPUが入ります。',
    engine: E, ''' + LV + r''', unit: '点',
    options: [{ key: 'yoro', name: 'よろめき', tag: '追加ルール', def: false, desc: 'スペードのAと同じ回にハートのQが出ると、ハートのQが勝ちます。' }, { key: 'same', name: 'セイム2', tag: '追加ルール', def: false, desc: '5枚とも同じマークで、上から3番目までの役札が無いとき、2がいちばん強くなります。1回目の勝負だけは、使えません。' }, { key: 'long', name: '10回勝負', tag: '長めの勝負', def: false, desc: '5回ではなく、10回続けます。' }],
    board(x) {
      const S = x.S, t = S.last ? S.last.t : S.t, w = S.last ? S.last.w : -1; let mid = t.map(([p, c]) => x.card(c, { cls: 'q' + x.rel(p) + (p === w ? ' hot' : '') })).join('');
      if (S.ph === 'bid') mid = '<div class="call"><small>いまの最高</small><b>' + (S.hi ? say(S.hi) : 'まだ無し') + '</b></div>'; else if (S.ph === 'adj') mid = '<div class="call"><small>宣言</small><b>' + say(S.hi) + '</b><small>副官の札を選んでいます</small></div>'; else if (S.ph === 'swap') mid = '<div class="call"><small>副官の札</small>' + x.card(S.adj) + '</div>'; else if (S.ph === 'play' && !t.length && !S.k) mid = '<div class="call"><small>副官の札</small>' + x.card(S.adj) + '</div>';
      const pick = S.ph === 'adj' && x.can ? '<p class="cap">副官にする札を選んでください。持っている人が味方です。</p><div class="cand">' + adjs(x).map((c) => x.card(c, { key: 'a' + c, cls: 'mini' + (S.h[x.me].includes(c) ? ' dim' : c === E.want(S.h[x.me], S.tr) ? ' hot' : '') })).join('') + '</div>' : '';
      const inf = S.nap < 0 ? '' : '<div class="inf"><span>切り札 ' + ico(x, S.tr) + '</span><span>副官の札 ' + (S.adj < 0 ? '—' : ico(x, E.su(S.adj)) + x.cname(S.adj).split('の')[1]) + '</span><span>ナポレオン側 <b>' + tot(x) + '</b>/' + E.num(S.hi) + (S.show ? '' : '〜') + '</span></div>';
      return '<div class="pent">' + [1, 2, 3, 4].map((r) => seat(x, (x.me + r) % 5)).join('') + '<div class="mid5">' + mid + '</div>' + seat(x, x.me) + '</div>' + inf + pick;
    },
    hand(x) { const S = x.S, h = S.h[x.me], L = S.ph === 'play' && x.can ? E.plays(h, S.t) : null; return h.map((c) => x.card(c, { key: c, cls: (x.sel.includes(c) ? 'sel' : '') + (L ? (L.includes(c) ? ' ok' : ' dim') : '') + (S.tr >= 0 && (E.su(c) === S.tr || E.face(c, S.tr)) ? ' tp' : '') + (S.ph === 'swap' && x.me === S.nap && S.tal.includes(c) ? ' hot' : '') })).join(''); },
    acts(x) {
      const S = x.S; if (!x.can) return []; if (S.ph === 'swap') return [{ k: 'swap', t: x.sel.length < 2 ? 'あと' + (2 - x.sel.length) + '枚えらぶ' : 'この2枚を捨てる', go: x.sel.length === 2, off: x.sel.length < 2 }]; if (S.ph !== 'bid') return [];
      const up = x.sel[0] || 0, o = []; for (let s = 0; s < 4; s++) { let b = E.bid(Math.max(E.MIN, E.num(S.hi)), s); if (b <= S.hi) b += 4; b += up * 4; if (E.num(b) < 21) o.push({ k: 'b' + b, t: SN[s] + E.num(b), go: true }); } return o.concat({ k: 'up', t: up ? '枚数 +' + up : '枚数を上げる' }, { k: 'no', t: 'パス' });
    },
    press(x, k) {
      const S = x.S; if (k === 'up') { const u = (x.sel[0] || 0) + 1; return { sel: [u > 4 || Math.max(E.MIN, E.num(S.hi)) + u > 20 ? 0 : u] }; } if (S.ph === 'bid') return /^\d+$/.test(k) ? { bad: '先に、宣言するかパスを選んでください' } : { move: k };
      if (S.ph === 'adj') return k[0] === 'a' ? { move: k } : { bad: '副官の札は、上の札から選んでください' }; if (S.ph === 'swap') { if (k === 'swap') return x.sel.length === 2 ? { move: x.sel.slice() } : null; const c = +k; return { sel: x.sel.includes(c) ? x.sel.filter((y) => y !== c) : x.sel.concat(c).slice(-2) }; }
      const c = +k; return E.ok(S, x.me, c) ? { move: c } : { bad: '最初の札と同じマークを出してください' };
    },
    say(x) {
      const S = x.S, a = S.act, n = x.names[S.turn]; if (S.ph === 'end') return S.sum.void ? '全員がパスしたので、配り直します' : S.sum.win ? 'ナポレオン側の勝ち！' : '連合軍の勝ち！'; if (S.last) return x.names[S.last.w] + 'が取りました';
      if (S.ph === 'bid') return (a && a[0] !== x.me ? x.names[a[0]] + (a[1] === 'no' ? 'はパス。' : 'は' + say(+a[1].slice(1)) + '。') : '') + (x.can ? '何枚取れそうですか？' : n + 'の番です'); if (S.ph === 'adj') return x.can ? 'あなたがナポレオン！副官を決めます' : n + 'がナポレオンです'; if (S.ph === 'swap') return x.can ? '枠の2枚が加わりました。2枚捨てます' : n + 'が札を入れかえています';
      if (S.act && S.act[1] === S.adj && S.nap !== S.adjP) return '副官は' + x.names[S.adjP] + 'でした！'; return x.can ? (S.t.length ? 'あなたの番です' : 'あなたから出します') : n + 'の番です';
    },
    hold: (S, was) => (S.ph === 'end' ? (S.sum.void ? 1300 : 1700) : S.act && S.act[1] === S.adj && S.ph === 'play' ? 1500 : S.last ? 1100 : was.ph === 'swap' && S.ph === 'play' ? 1300 : was.ph === 'bid' && S.ph === 'adj' ? 1000 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : a.ph !== 'play' ? 'pick' : S.last ? 'collect' : 'place'), wait: (l, S) => (S.ph === 'play' ? 520 : 760),
    summary: (x) => (x.S.ph === 'end' && !x.S.sum.void ? { title: x.S.sum.win ? 'ナポレオン側の勝ち' : '連合軍の勝ち', html: res(x) } : null), finalHtml: (r, x, table) => res(x) + table(r),
    note: (x) => { const S = x.S; return S.ph === 'bid' ? '強い順に、スペードのA、切り札のJ、同じ色のJ。' : (S.nap === x.me ? '宣言した枚数を、副官と2人で取ります。' : x.me === S.adjP && S.ph === 'play' ? 'あなたは副官です。ほかの人は、まだ知りません。' : S.ph === 'play' ? 'あなたは連合軍です。ナポレオン側に絵札を渡さないようにします。' : '') + ' ' + (S.rd + (S.ph === 'end' ? 0 : 1)) + '/' + E.rounds(x.opt) + '回目'; },
  });
})();
''', '''
.pent { position: relative; height: 262px; } .pent .seat { position: absolute; width: 31%; min-width: 0; padding: 3px 2px; font-size: 11.500px; } .pent .seat small { font-size: 10.500px; }
.pent .q1 { left: 0; top: 98px; } .pent .seat.q2 { left: 14%; top: 0; } .pent .seat.q3 { right: 14%; top: 0; } .pent .seat.q4 { right: 0; top: 98px; } .pent .seat.q0 { left: 34.500%; bottom: 0; } .seat.nap { border-color: #5b3b7a; border-width: 3px; }
.mid5 { position: absolute; left: 50%; top: 62px; width: 128px; height: 136px; margin-left: -64px; } .mid5 > .ct { position: absolute; width: 40px; font-size: 16px; } .mid5 .q0 { left: 44px; bottom: -4px; top: auto; } .mid5 .q1 { left: 0; top: 58px; } .mid5 .q2 { left: 20px; top: 0; } .mid5 .q3 { left: 67px; top: 0; } .mid5 .q4 { left: 88px; top: 58px; }
.mid5 > .ct.q0 { z-index: 2; } .call { text-align: center; padding-top: 22px; } .call small { display: block; font-size: 11px; } .call b { font-size: 16px; } .call .ct { width: 46px; margin-top: 4px; }
.inf { display: flex; flex-wrap: wrap; justify-content: center; gap: 3px 12px; font-size: 13px; font-weight: 700; margin-top: 8px; } .inf b { font-size: 17px; } .su { display: inline-block; width: 14px; height: 14px; vertical-align: -2px; } .su svg { width: 100%; height: 100%; fill: currentColor; } .s1, .s2 { color: #c1352f; }
.cap { font-size: 13px; font-weight: 700; text-align: center; margin: 8px 0 6px; } .cand { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px 6px; } .ct.mini { width: 44px; font-size: 17px; } .ct.tp { border-bottom: 6px solid #5b3b7a; } .hand { grid-template-columns: repeat(6, 1fr); }
.ct-act .ctl-btn { flex: 1 1 28%; padding-left: 4px; padding-right: 4px; }
''', ('trick.js',), 'cardtable')

write('cribbage', 'クリベッジ', '#7a4a1f', '#f0ddc0', '''
  <p class="goal">札の<b>組み合わせ</b>で点を集めて、先に61点になったら勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>6枚ずつ配ります。2枚選んで捨てます。2人の捨てた4枚が「<b>クリブ</b>」で、あとで<b>親の点</b>になります。</li>
    <li>山の1枚を表にします。それがJなら、親に2点。</li>
    <li>子から交互に1枚ずつ出して、数をたしていきます。31を超えないように出し、出し方で点が付きます。絵札は10、Aは1です。</li>
    <li>全部出したら、手札4枚と表の札の5枚で点を数えます。子、親、クリブ（親の点）の順です。</li>
  </ol>
  <h3>出すときの点</h3>
  <ul>
    <li>合計がちょうど15か31：<b>2点</b>。ほかに出せる人がいなくて、最後に出した：<b>1点</b>。</li>
    <li>同じ数が続く：2枚で2点、3枚で6点、4枚で12点。</li>
    <li>続き数字が3枚以上：枚数と同じ点。順番は、ばらばらでもかまいません。</li>
  </ul>
  <h3>手札の点</h3>
  <ul>
    <li>合計15になる組み合わせ、1つにつき<b>2点</b>。同じ数の2枚、1組につき<b>2点</b>。</li>
    <li>続き数字は、3枚以上で枚数分の点。</li>
    <li>手札4枚が同じマークなら4点、表の札も同じなら5点。クリブは、5枚とも同じときだけ5点です。</li>
    <li>表の札と同じマークのJを持っていたら1点。</li>
    <li>数えるのは、全部このサイトがします。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Cribbage, esc = (t) => String(t).replace(/[&<>"]/g, ''), pts = (a) => a.reduce((x, y) => x + y[1], 0), list = (a) => a.map((y) => y[0] + ' ' + y[1] + '点').join('、');
  const track = (x) => { const g = E.goal(x.opt), X = (v) => 6 + v / g * 288; let h = ''; [x.me, x.me ^ 1].forEach((p, i) => { const y = 9 + i * 16, c = i ? '#2f6fb0' : '#c1352f'; h += '<line x1="6" x2="294" y1="' + y + '" y2="' + y + '" stroke="#b98a4e" stroke-width="7" stroke-linecap="round"/>'; for (let v = 0; v <= g; v += 5) h += '<circle cx="' + X(v) + '" cy="' + y + '" r="1.100" fill="#4a3524"/>'; h += '<circle cx="' + X(x.S.pre[p]) + '" cy="' + y + '" r="4" fill="' + c + '" opacity=".45"/><circle cx="' + X(x.S.sc[p]) + '" cy="' + y + '" r="5" fill="' + c + '" stroke="#2b1d12" stroke-width="1.200"/>'; }); return '<svg class="trk" viewBox="0 0 300 34" aria-hidden="true">' + h + '</svg>'; };
  const rows = (x) => { const S = x.S; return S.sum.rows.map((r) => '<div class="lay"><p><b>' + (r.crib ? 'クリブ（' + esc(x.names[r.p]) + '）' : esc(x.names[r.p])) + '：' + r.tot + '点</b></p><span class="mg">' + r.h.map((c) => x.card(c, { cls: 'mini' })).join('') + '</span><span class="mg up2">' + x.card(S.up, { cls: 'mini' }) + '</span><p class="pt">' + (r.parts.length ? list(r.parts) : '点の付く組み合わせはありません') + '</p></div>').join('') || '<p>出している途中で、勝負が決まりました。</p>'; };
  const sc = (x) => '<table class="sumtable">' + [x.me, x.me ^ 1].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + x.S.sc[p] + '点</td></tr>').join('') + '</table>';
  BGCards({
    id: 'cribbage', en: 'Cribbage', title: 'クリベッジ', sub: '「合わせて15」で点を集める、400年前からのトランプ。<br />むずかしい点の計算は、全部自動です。',
    engine: E, ''' + LV + r''', unit: '点',
    options: [{ key: 'long', name: '121点まで', tag: '正式な長さ', def: false, desc: '61点ではなく、121点まで続けます。昔からの正式な長さです。' }],
    board(x) {
      const S = x.S, o = x.me ^ 1, l = S.last, pl = l ? l.pile : S.pile, wh = l ? l.who : S.who, cnt = l ? l.cnt : S.cnt, seat = (p) => '<div class="seat' + (x.phase === 'play' && !x.holding && E.actors(S).includes(p) ? ' on' : '') + '">' + esc(x.names[p]) + '<small>' + (p === S.dealer ? '親' : '子') + '・<b>' + S.sc[p] + '</b>点</small></div>';
      return track(x) + '<div class="opp">' + seat(o) + '<div class="backs">' + S.h[o].map(() => x.card(-1, { cls: 'sm' })).join('') + '</div><div class="stt">' + (S.ph === 'disc' ? x.card(-1) : x.card(S.up)) + '<small>表の札</small></div></div>'
        + '<div class="pile">' + (S.ph === 'disc' ? '<p>' + (S.out[x.me] ? '相手が選ぶのを待っています' : 'クリブに入れる2枚を選びます。<br>クリブは<b>' + (S.dealer === x.me ? 'あなた' : '相手') + 'の点</b>になります') + '</p>' : pl.map((c, i) => x.card(c, { cls: wh[i] === x.me ? 'mine' : 'his' })).join('') || '<p>' + (S.ph === 'end' ? '' : '新しく0から始めます') + '</p>') + '</div>'
        + '<div class="opp">' + seat(x.me) + '<div class="cnt">' + (S.ph === 'disc' ? '' : '合計 <b>' + cnt + '</b>/31') + '</div></div>';
    },
    hand(x) { const S = x.S, L = S.ph === 'peg' && x.can ? E.plays(S.h[x.me], S.cnt) : null; return S.h[x.me].map((c) => x.card(c, { key: c, cls: (x.sel.includes(c) || (S.out[x.me] || []).includes(c) ? 'sel' : '') + (L ? (L.includes(c) ? ' ok' : ' dim') : '') })).join(''); },
    acts: (x) => (x.S.ph === 'disc' && x.can ? [{ k: 'go', t: x.sel.length < 2 ? 'あと' + (2 - x.sel.length) + '枚えらぶ' : 'この2枚をクリブへ', go: x.sel.length === 2, off: x.sel.length < 2 }] : []),
    keepSel: (sel, S, me) => (S.ph === 'disc' && !S.out[me] ? sel : []),
    press(x, k) { const S = x.S; if (S.ph === 'disc') { if (k === 'go') return x.sel.length === 2 ? { move: x.sel.slice() } : null; const c = +k; return { sel: x.sel.includes(c) ? x.sel.filter((y) => y !== c) : x.sel.concat(c).slice(-2) }; } return E.ok(S, x.me, +k) ? { move: +k } : { bad: '31を超えるので、その札は出せません' }; },
    say(x) { const S = x.S; if (S.ph === 'disc') return x.can ? '捨てる2枚を選んでください' : '相手が選んでいます…'; const e = S.ev ? x.names[S.ev.p] + 'に' + pts(S.ev.a) + '点（' + S.ev.a.map((y) => y[0]).join('、') + '）' : ''; if (S.ph === 'end') return e || '手札の点を数えます'; if (e) return e; return S.go >= 0 ? (S.go === x.me ? 'あなたは出せないので、相手が続けます' : '相手は出せません。続けて出せます') : x.can ? 'あなたの番です' : x.names[S.turn] + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 1300 : S.ev || S.last ? 1100 : S.go >= 0 ? 700 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : S.ev ? 'collect' : a.ph === 'disc' ? 'pick' : 'place'), wait: () => 750,
    summary: (x) => (x.S.ph === 'end' ? { title: '手札の点', html: rows(x) + sc(x) } : null), finalHtml: (r, x) => rows(x) + sc(x),
    note: (x) => (x.S.dealer === x.me ? 'あなたが親です。クリブは、あなたの点になります。' : '相手が親です。クリブは、相手の点になります。') + '先に' + E.goal(x.opt) + '点で勝ち。',
  });
})();
''', '''
.trk { display: block; width: 100%; margin-bottom: 8px; } .opp { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 48px; } .backs { display: flex; } .backs .ct { margin-left: -8px; } .stt { text-align: center; } .stt small { display: block; font-size: 10.500px; } .stt .ct { width: 42px; font-size: 17px; } .seat b { font-size: 16px; }
.pile { display: flex; justify-content: center; align-items: center; min-height: 88px; margin: 6px 0; padding-left: 14px; } .pile .ct { margin-left: -14px; width: 46px; } .pile .mine { transform: translateY(7px); box-shadow: 0 2px 0 2px #c1352f; } .pile .his { transform: translateY(-7px); box-shadow: 0 2px 0 2px #2f6fb0; } .pile p { font-size: 13px; text-align: center; line-height: 1.7; margin: 0; } .cnt { font-weight: 700; font-size: 14px; } .cnt b { font-size: 26px; }
.lay { text-align: left; font-size: 13px; } .lay p { margin: 5px 0 3px; } .lay .pt { font-size: 12px; } .ct.mini { width: 31px; font-size: 13px; border-width: 1.5px; border-radius: 4px; margin: 1px; } .mg { display: inline-block; background: #f0ddc0; border-radius: 6px; padding: 2px; margin-right: 6px; } .hand { grid-template-columns: repeat(6, 1fr); }
''', (), 'cardtable')

write('gofish', 'ゴーフィッシュ', '#1d6f8a', '#c9e6ee', '''
  <p class="goal">「3ある？」と聞いて札をもらい、同じ数を<b>4枚</b>そろえます。いちばん多くそろえた人が勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に5枚ずつ配ります。残りは山（池）です。</li>
    <li>自分の番に、<b>自分が持っている数</b>を1つ選び、だれか1人に「ある？」と聞きます。</li>
    <li>相手がその数を持っていたら、<b>全部</b>もらえます。続けて、もう1回聞けます。</li>
    <li>持っていなければ「ゴーフィッシュ！」。山から1枚引きます。引いた札が聞いた数なら、もう1回聞けます。ちがえば、次の人の番です。</li>
    <li>同じ数が4枚そろうと、自動で場に出ます。</li>
  </ol>
  <h3>だいじなこと</h3>
  <ul>
    <li>だれが何を聞いたかを、よく覚えておきます。聞いた人は、その数を<b>必ず1枚は持っています</b>。</li>
    <li>手札が無くなったら、番のはじめに山から1枚引きます。</li>
    <li>13組が全部そろったら終わりです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.GoFish, esc = (t) => String(t).replace(/[&<>"]/g, ''), RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const books = (b) => '<span class="bks">' + b.map((r) => '<i>' + RK[r] + '</i>').join('') + '</span>';
  const talk = (x, p) => { const a = x.S.act; if (!a || a.fill) return ''; if (p === a.p) return '<em class="bub">' + RK[a.r] + 'ある？</em>'; if (p === a.q) return '<em class="bub ' + (a.n ? 'yes' : 'fish') + '">' + (a.n ? 'はい、' + a.n + '枚' : 'ゴーフィッシュ！') + '</em>'; return ''; };
  const seat = (x, p) => { const S = x.S, t = x.can && p !== x.me && S.h[p].length; return '<' + (t ? 'button data-k="q' + p + '"' : 'div') + ' class="seat' + (x.phase === 'play' && S.turn === p ? ' on' : '') + (t && x.sel.length ? ' pickme' : '') + '">' + esc(x.names[p]) + '<small>' + (p === x.me ? '' : '手札 ' + S.h[p].length + '枚<br>') + 'そろえた ' + S.bk[p].length + '組</small>' + books(S.bk[p]) + '</' + (t ? 'button' : 'div') + '>'; };
  BGCards({
    id: 'gofish', en: 'Go Fish', title: 'ゴーフィッシュ', sub: '「7ある？」と聞いて集める、会話のトランプ。<br />4人で遊びます。足りない席にはCPUが入ります。',
    engine: E, ''' + LV + r''', unit: 'そろえた組',
    options: [{ key: 'memo', name: '聞いた数のメモ', tag: 'はじめての人に', def: false, desc: 'だれが何を持っていると分かっているかを、画面に出します。' }],
    board(x) {
      const S = x.S, a = S.act, memo = (p) => (x.opt.memo && p !== x.me ? '<small class="memo">' + (RK.filter((_, r) => S.kn[p][r]).join(' ') || '—') + '</small>' : '');
      return '<div class="fr">' + [1, 2, 3].map((r) => { const p = (x.me + r) % 4; return '<div>' + seat(x, p) + memo(p) + (talk(x, p) || '<em class="bub no"></em>') + '</div>'; }).join('') + '</div><div class="pond"><div class="wave">' + Array.from({ length: Math.min(9, Math.ceil(S.pool.length / 3.5)) }, (_, i) => '<span style="transform:rotate(' + ((i * 47) % 70 - 35) + 'deg)">' + x.card(-1, { cls: 'sm' }) + '</span>').join('') + '</div><b>山 ' + S.pool.length + '枚</b></div><div class="mebox">' + (talk(x, x.me) || '<em class="bub no"></em>') + seat(x, x.me) + (a && a.p === x.me && a.drew !== undefined ? '<div class="drew"><small>引いた札</small>' + x.card(a.drew, { cls: 'mini' + (a.hit ? ' hot' : '') }) + '</div>' : '') + '</div>';
    },
    hand(x) { const S = x.S, r = x.sel.length ? x.sel[0] : -1; return S.h[x.me].map((c) => x.card(c, { key: 'c' + c, cls: (E.rk(c) === r ? 'sel' : '') + (S.act && S.act.p === x.me && S.act.drew === c ? ' hot' : '') })).join(''); },
    acts: () => [],
    keepSel: (sel, S, me) => (S.turn === me && sel.length && E.cnt(S.h[me], sel[0]) ? sel : []),
    press(x, k) { if (k[0] === 'c') { const r = E.rk(+k.slice(1)); return { sel: x.sel[0] === r ? [] : [r] }; } if (!x.sel.length) return { bad: '先に、手札から聞きたい数を選んでください' }; return { move: [+k.slice(1), x.sel[0]] }; },
    say(x) { const S = x.S, a = S.act; let t = ''; if (a && !a.fill) { const n = x.names[a.p]; t = a.n ? n + 'は' + RK[a.r] + 'を' + a.n + '枚もらいました。' : a.hit ? n + 'は' + RK[a.r] + 'を引き当てました！' : ''; if (a.bk && a.bk.length) t = n + 'が' + a.bk.map((r) => RK[r]).join('と') + 'をそろえました！'; } if (x.holding) return t || (a && !a.fill ? 'ゴーフィッシュ！' : '…'); return x.can ? (x.sel.length ? RK[x.sel[0]] + 'を、だれに聞きますか？' : t + '聞きたい数を選んでください') : t + x.names[S.turn] + 'の番です'; },
    hold: (S) => (S.act && !S.act.fill ? 1250 : S.act && S.act.fill ? 500 : 0), sound: (a, S) => (S.act && S.act.bk && S.act.bk.length ? 'collect' : S.act && S.act.n ? 'place' : 'pick'), wait: () => 800,
    finalHtml: (r, x, table) => table(r) + '<div class="fin">' + [0, 1, 2, 3].filter((p) => x.S.bk[p].length).map((p) => '<p>' + esc(x.names[p]) + books(x.S.bk[p]) + '</p>').join('') + '</div>',
    note: (x) => '①手札の数をタップ → ②聞く相手をタップ。' + (x.opt.memo ? '名前の下は、持っていると分かっている数です。' : ''),
  });
})();
''', '''
.fr { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; align-items: start; } .fr .seat, .mebox .seat { width: 100%; min-width: 0; padding: 5px 3px; font-family: inherit; color: inherit; } button.seat { cursor: pointer; } .seat.pickme { box-shadow: 0 0 0 3px #f0b429; }
.bks { display: block; min-height: 19px; margin-top: 2px; } .bks i { display: inline-block; font-style: normal; font-size: 11px; font-weight: 700; background: #1d6f8a; color: #fff; border-radius: 4px; padding: 0 4px; margin: 1px; line-height: 16px; }
.bub { display: block; font-style: normal; font-size: 12px; font-weight: 700; background: #fff; border: 2px solid #4a3524; border-radius: 10px; padding: 3px 4px; margin: 5px auto 0; text-align: center; min-height: 18px; } .bub.yes { background: #d4efc9; } .bub.fish { background: #f9d9d0; font-size: 11px; } .bub.no { visibility: hidden; }
.pond { background: #8fcbdc; border: 2px solid #4a3524; border-radius: 50%; width: 62%; margin: 8px auto; padding: 8px 0; text-align: center; font-size: 13px; } .wave { min-height: 34px; } .wave span { display: inline-block; margin: 0 -3px; }
.mebox { display: grid; grid-template-columns: 1fr 1.300fr 1fr; gap: 6px; align-items: center; } .drew { text-align: center; } .drew small { display: block; font-size: 10.500px; } .ct.mini { width: 34px; font-size: 14px; } .memo { display: block; text-align: center; font-size: 11px; font-weight: 700; margin-top: 3px; } .fin p { text-align: left; font-size: 13px; margin: 4px 0; } .fin .bks { display: inline-block; margin-left: 6px; }
''', (), 'cardtable')

write('dobon', 'ドボン', '#b5472a', '#f8d8c4', '''
  <p class="goal">ほかの人が出した札の<b>数</b>を、自分の手札で作れたら「<b>ドボン！</b>」。出した人の負けです。失点がいちばん少ない人が勝ちます。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>5枚ずつ配ります。順番に、場の札と<b>同じマーク</b>か<b>同じ数</b>の札を1枚出します。</li>
    <li>出せないときや、出したくないときは、山から1枚引きます。引いたあとも、出せる札があれば出せます。</li>
    <li>だれかが札を出したとき、その数を自分の手札で作れると、ドボンできます。</li>
  </ol>
  <h3>数の作り方</h3>
  <ul>
    <li>手札が1枚：その数と同じ。</li>
    <li>手札が2枚：<b>たす・ひく・かける・わる</b>のどれか。</li>
    <li>手札が3枚から：全部たした数。</li>
    <li>Aは1、Jは11、Qは12、Kは13です。</li>
  </ul>
  <h3>特別な札</h3>
  <ul>
    <li><b>2</b>：次の人は2枚引いて休み。2を出せば、次の人へ4枚、6枚とふやせます。</li>
    <li><b>8</b>：いつでも出せて、次のマークを選べます。</li>
    <li><b>A</b>：次の人を1回飛ばします。</li>
  </ul>
  <h3>失点</h3>
  <ul>
    <li>ドボンされた人：手札の合計＋<b>30点</b>。2人から同時なら60点です。</li>
    <li><b>ドボン返し</b>：出した人も、残りの手札で同じ数を作れたら返せます。ドボンした人が、手札の合計＋60点。</li>
    <li>だれかが手札を出し切ったら、ほかの人は手札の合計が失点になります。最後の1枚にも、ドボンできます。</li>
    <li>5回で終わりです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Dobon, esc = (t) => String(t).replace(/[&<>"]/g, ''), SN = ['スペード', 'ハート', 'ダイヤ', 'クラブ'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], open = (S) => S.ph === 'end' && S.sum && !S.sum.void;
  const seat = (x, p) => { const S = x.S, d = S.don.includes(p), lost = open(S) && S.sum.add[p] > 0; return '<div class="seat' + (x.phase === 'play' && !x.holding && S.ph !== 'don' && E.actors(S).includes(p) ? ' on' : '') + (d ? ' don' : '') + (lost ? ' lost' : '') + '">' + esc(x.names[p]) + '<small>失点 ' + S.sc[p] + '</small></div>'; };
  const kind = (x) => { const m = x.S.sum, n = E.num(E.top(x.S)); if (m.void) return '長くなったので、この回は引き分けです。'; if (m.kind === 'out') return x.names[m.p] + 'が出し切りました！'; if (m.kind === 'ret') return x.names[m.p] + 'がドボン返し！'; return m.who.map((q) => x.names[q]).join('と') + 'が' + n + 'でドボン！'; };
  const res = (x) => { const S = x.S, m = S.sum, n = E.num(E.top(S)); return (m.kind === 'don' || m.kind === 'ret' ? '<div class="lay">' + m.who.concat(m.kind === 'ret' ? m.p : []).map((q) => '<p><b>' + esc(x.names[q]) + '</b>　' + E.make(S.h[q], n) + ' ＝ ' + n + '</p><span class="mg">' + S.h[q].map((c) => x.card(c, { cls: 'mini' })).join('') + '</span>').join('') + '<p>' + esc(x.names[m.p]) + 'が出した札</p><span class="mg">' + x.card(E.top(S), { cls: 'mini' }) + '</span></div>' : '') + '<table class="sumtable"><tr><th></th><th>この回</th><th>失点の合計</th></tr>' + [0, 1, 2, 3].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + (m.add[p] ? '+' + m.add[p] : '0') + '</td><td>' + S.sc[p] + '</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'dobon', en: 'Dobon', title: 'ドボン', sub: '相手の出した数を、手札の計算で作って「ドボン！」。<br />4人で遊びます。足りない席にはCPUが入ります。',
    engine: E, ''' + LV + r''', unit: '失点',
    options: [{ key: 'long', name: '10回勝負', tag: '長めの勝負', def: false, desc: '5回ではなく、10回の合計で競います。' }],
    board(x) {
      const S = x.S, me = x.me, h = S.h[me], w = []; if (h.length) for (let r = 1; r < 14; r++) { const m = E.make(h, r); if (m) w.push('<i>' + RK[r - 1] + (h.length > 1 ? '<small>' + m + '</small>' : '') + '</i>'); }
      return '<div class="fr">' + [1, 2, 3].map((r) => { const p = (me + r) % 4; return '<div>' + seat(x, p) + '<div class="backs">' + S.h[p].map((c) => (open(S) ? x.card(c, { cls: 'tiny' }) : x.card(-1, { cls: 'sm' }))).join('') + '</div></div>'; }).join('') + '</div><div class="mid"><div>' + (x.can && S.ph === 'play' && S.drew < 0 ? '<button class="ct back' + (E.plays(S, me).length ? '' : ' hot') + '" data-k="st" aria-label="山から引く"></button>' : x.card(S.pile.length ? -1 : -2)) + '<small>山 ' + S.pile.length + '枚</small></div><div>' + x.card(E.top(S), { cls: 'big' + (S.ph === 'don' || S.don.length ? ' hot' : '') }) + '<small>' + (S.by < 0 ? '最初の札' : esc(x.names[S.by])) + '</small></div><div class="now"><small>出せるマーク</small><b class="su s' + S.suit + '">' + x.suitSvg(S.suit) + '</b>' + (S.two ? '<em>' + S.two + '枚引く</em>' : '') + '</div></div><div class="mebar">' + seat(x, me) + '<div class="wt"><small>ドボンできる数</small>' + (w.join('') || '<span>なし（合計' + E.sum(h) + '）</span>') + '</div></div>';
    },
    hand(x) { const S = x.S, L = S.ph === 'play' && x.can ? E.plays(S, x.me) : null; return S.h[x.me].map((c) => x.card(c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : '') + (S.drew === c && x.can ? ' hot' : '') })).join(''); },
    acts(x) { const S = x.S; if (!x.can) return []; if (S.ph === 'don') return [{ k: 'D', t: 'ドボン！', go: true }, { k: 'no', t: '見のがす' }]; if (S.ph === 'ret') return [{ k: 'R', t: 'ドボン返し！', go: true }, { k: 'no', t: '返さない' }]; if (S.ph === 'suit') return SN.map((t, s) => ({ k: 'c' + s, t, go: true })); return S.drew < 0 ? [{ k: 'st', t: S.two ? S.two + '枚引く' : '1枚引く', go: !E.plays(S, x.me).length }] : [{ k: 'no', t: '出さない' }]; },
    press(x, k) { const S = x.S; if (/^\d+$/.test(k)) { if (S.ph !== 'play') return { bad: S.ph === 'suit' ? '次のマークを選んでください' : 'ドボンするかを、先に選んでください' }; return E.ok(S, x.me, 'p' + k) ? { move: 'p' + k } : { bad: S.two ? '2を出すか、' + S.two + '枚引いてください' : 'マークか数が同じ札を出してください' }; } return { move: k }; },
    say(x) { const S = x.S, a = S.act, n = x.names[S.turn]; if (S.ph === 'end') return kind(x); if (S.ph === 'don') return x.can ? 'ドボンできます！' : x.names[S.by] + 'が' + RK[E.rk(E.top(S))] + 'を出しました'; if (S.ph === 'ret') return x.can ? 'ドボンされました。でも、返せます！' : 'ドボン！ …まだ終わりません'; if (S.ph === 'suit') return x.can ? '次のマークを選んでください' : n + 'がマークを選びます'; const t = !a || a[0] === x.me ? '' : a[1] === 'st' ? x.names[a[0]] + 'は' + (a[2] || 0) + '枚引きました。' : a[1][0] === 'c' ? x.names[a[0]] + 'が' + SN[S.suit] + 'に変えました。' : ''; return x.can ? (S.two ? S.two + '枚引くか、2を出します' : S.drew >= 0 ? '引いた札で、出せるようになりました' : t + 'あなたの番です') : t + n + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 2000 : S.ph === 'ret' ? 1300 : 0), sound: (a, S, p, m) => (p < 0 ? 'deal' : S.ph === 'end' ? 'collect' : m[0] === 'p' ? 'place' : 'pick'), wait: (l, S) => (S.ph === 'don' ? 900 : 760),
    summary: (x) => (x.S.ph === 'end' ? { title: kind(x), html: res(x) } : null), finalHtml: (r, x, table) => '<p>' + kind(x) + '</p>' + res(x) + table(r),
    note: (x) => x.S.deal + 1 + '/' + E.rounds(x.opt) + '回目。失点が少ない人の勝ちです。自分が出す数を、相手に作られないように。',
  });
})();
''', '''
.fr { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; } .fr .seat { min-width: 0; padding: 4px 2px; } .backs { display: flex; flex-wrap: wrap; justify-content: center; margin-top: 5px; min-height: 32px; padding-left: 8px; } .backs .ct { margin-left: -8px; } .ct.tiny { width: 24px; font-size: 11px; border-width: 1.5px; border-radius: 3px; } .ct.tiny svg { margin-top: 0; }
.seat.don { background: #ffb39b; border-color: #b5472a; } .seat.lost { background: #e3d3bf; }
.mid { display: flex; justify-content: center; align-items: flex-start; gap: 20px; margin: 10px 0; text-align: center; } .mid small { display: block; font-size: 11px; margin-top: 4px; } .mid .ct { width: 58px; font-size: 23px; } .now { width: 74px; } .su { display: block; width: 32px; height: 32px; margin: 4px auto 0; } .su svg { width: 100%; height: 100%; fill: currentColor; } .s1, .s2 { color: #c1352f; } .now em { display: block; font-style: normal; font-weight: 900; font-size: 13px; color: #b3261e; margin-top: 3px; }
.mebar { display: flex; align-items: center; gap: 8px; } .wt { flex: 1; font-size: 12px; font-weight: 700; } .wt > small { display: block; font-size: 11px; font-weight: 500; } .wt i { display: inline-block; font-style: normal; background: #fffaf0; border: 1.5px solid #4a3524; border-radius: 6px; padding: 1px 6px; margin: 2px 3px 0 0; font-size: 14px; } .wt i small { font-size: 10px; font-weight: 500; margin-left: 4px; }
.lay { text-align: left; font-size: 13px; } .lay p { margin: 5px 0 3px; } .ct.mini { width: 31px; font-size: 13px; border-width: 1.5px; border-radius: 4px; margin: 1px; } .mg { display: inline-block; background: #f8d8c4; border-radius: 6px; padding: 2px; } .hand { grid-template-columns: repeat(6, 1fr); }
''', (), 'cardtable')
