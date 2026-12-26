import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
LV = "levels: ['よわい', 'ふつう', 'つよい']"
HEAD = r'''
  const esc = (t) => String(t).replace(/[&<>"]/g, ''), SN = ['スペード', 'ハート', 'ダイヤ', 'クラブ'], ico = (x, s) => '<i class="su s' + s + '">' + x.suitSvg(s) + '</i>';
'''
CROSS = r'''
  const cross = (x, info, mid) => { const S = x.S, seat = (p) => '<div class="seat' + (x.phase === 'play' && !x.holding && S.ph !== 'end' && S.turn === p ? ' on' : '') + '">' + esc(x.names[p]) + '<small>' + info(p) + '</small></div>', at = (r) => [0, 1, 2, 3].find((p) => x.rel(p) === r);
    const t = S.last ? S.last.t : S.t, w = S.last ? S.last.w : -1;
    return '<div class="cross"><div style="grid-area:t">' + seat(at(2)) + '</div><div style="grid-area:l">' + seat(at(1)) + '</div><div style="grid-area:c" class="trick">' + (mid || t.map(([p, c]) => x.card(c, { cls: 'p' + x.rel(p) + (p === w ? ' hot' : '') })).join('')) + '</div><div style="grid-area:r">' + seat(at(3)) + '</div><div style="grid-area:b">' + seat(at(0)) + '</div></div>'; };
'''
SU = '.su { display: inline-block; width: 14px; height: 14px; vertical-align: -2px; margin: 0 1px; } .su svg { width: 100%; height: 100%; fill: currentColor; } .s1, .s2 { color: #c1352f; } '

write('twotenjack', 'ツーテンジャック', '#8c3b4a', '#f4d5d6', '''
  <p class="goal">プラスの札を集めて、<b>スペードのマイナス札</b>を人に押しつけます。3回の合計がいちばん多い人の勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に4枚ずつ配り、残りは山にします。切り札は、1回目がクラブ、2回目がダイヤ、3回目がハートです。</li>
    <li>1枚ずつ出して、いちばん強い札の人が4枚とも取ります。最初の札と同じマークがあれば、必ず出します。</li>
    <li>取った人から順に、山から1枚ずつ引いて、手札を4枚にもどします。山が無くなったら、残りの札だけで続けます。</li>
    <li>52枚を全部使い切ったら、取った札の点を数えます。</li>
  </ol>
  <h3>札の強さ</h3>
  <ul>
    <li>いちばん強いのは<b>スペードのA</b>。次が切り札、その次が最初の札のマークです。同じマークの中では A・K・Q・J・10…2 の順です。</li>
  </ul>
  <h3>点</h3>
  <ul>
    <li>切り札の <b>2・10・J</b>：1枚で<b>+10</b>。切り札の Q・K・A：+5。</li>
    <li>スペードの <b>2・10・J</b>：1枚で<b>−10</b>。Q・K：−5。<b>A：−15</b>。</li>
    <li>残り2つのマークの 10・J・Q・K・A：+1。ほかの札は0点です。</li>
    <li>スペードのマイナス札6枚を<b>全部1人で取る</b>と、−55点が+55点に変わります。設定で、なくすこともできます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.TwoTenJack;
''' + HEAD + CROSS + r'''
  const sg = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), now = (S, p) => E.points(S.got[p], S.tr, S.opt0), bad = (S, p) => S.got[p].filter((c) => E.BAD.includes(c)).length;
  const tab = (x) => { const S = x.S; return (S.sum.flip >= 0 ? '<p>' + esc(x.names[S.sum.flip]) + 'が、スペードのマイナス札を全部集めました。−55点が+55点に変わります！</p>' : '') + '<table class="sumtable"><tr><th></th><th>この回</th><th>合計</th></tr>' + [0, 1, 2, 3].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + sg(S.sum.add[p]) + '</td><td>' + sg(S.sc[p]) + '</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'twotenjack', en: 'Two-Ten-Jack', title: 'ツーテンジャック', sub: '同じ「2・10・J」が、切り札なら宝、スペードなら毒。<br />明治の本にも載っている、日本のトランプです。',
    engine: E, ''' + LV + r''', unit: '点',
    options: [{ key: 'flip', name: 'マイナス全部で逆転', tag: '大逆転あり', def: true, desc: 'スペードのマイナス札6枚を1人で全部取ると、−55点が+55点に変わります。' }, { key: 'long', name: '6回勝負', tag: '長めの勝負', def: false, desc: '3回ではなく、6回続けます。' }],
    board: (x) => cross(x, (p) => 'この回 <b>' + sg(now(x.S, p)) + '</b><br>合計 ' + sg(x.S.sc[p]) + (bad(x.S, p) > 2 ? '<br>毒' + bad(x.S, p) + '枚' : '')) + '<div class="inf"><span>切り札 ' + ico(x, x.S.tr) + '<b>' + SN[x.S.tr] + '</b></span><span>山 <b>' + x.S.pile.length + '</b>枚</span><span>' + (x.S.deal + 1) + '/' + E.rounds(x.opt) + '回目</span></div>',
    hand(x) { const S = x.S, h = S.h[x.me], L = S.ph === 'play' && x.can ? E.plays(h, S.t) : null; return h.map((c) => { const v = E.pt(c, S.tr); return '<div class="hc">' + x.card(c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : '') + (E.su(c) === S.tr ? ' tp' : '') }) + '<small class="' + (v > 0 ? 'pl' : v < 0 ? 'mi' : '') + '">' + (v ? sg(v) : '0') + '</small></div>'; }).join(''); },
    acts: () => [],
    press: (x, k) => (E.ok(x.S, x.me, +k) ? { move: +k } : { bad: '最初の札と同じマークを出してください' }),
    say(x) { const S = x.S; if (S.last) return x.names[S.last.w] + 'が取りました（' + (S.last.v ? sg(S.last.v) + '点' : '0点') + '）'; return x.can ? (S.t.length ? 'あなたの番です' : 'あなたから出します') : x.names[S.turn] + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 1700 : S.last ? 1150 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : S.last ? (S.last.v < -9 ? 'bad' : 'collect') : 'place'), wait: () => 620,
    summary: (x) => (x.S.ph === 'end' ? { title: x.S.deal + 1 + '回目の点', html: tab(x) } : null), finalHtml: (r, x, table) => tab(x) + table(r),
    note: () => '札の下の数字は、その札の点です。4人の点を合わせると、いつも0になります。',
  });
})();
''', SU + '.trick { height: 136px; } .trick .p1, .trick .p3 { top: 37px; } .seat b { font-size: 14px; } .inf { display: flex; justify-content: center; gap: 4px 14px; font-size: 13px; font-weight: 700; margin-top: 8px; } .inf b { font-size: 15px; } .hand { grid-template-columns: repeat(4, 1fr); max-width: 300px; margin: 0 auto; } .hc { text-align: center; } .hc .ct { max-width: 62px; font-size: 24px; } .hc small { display: block; font-size: 13px; font-weight: 700; margin-top: 7px; } .hc .pl { color: #1f6b4f; } .hc .mi { color: #b3261e; } .ct.tp { border-bottom: 6px solid #1f6b4f; }@media (max-width: 345px) { .trick { width: 124px; } .trick .ct { width: 36px; font-size: 14px; } .trick .p0, .trick .p2 { left: 44px; } .cross .seat { min-width: 0; padding: 3px 4px; font-size: 11px; } .cross .seat small { font-size: 9.500px; } .dum .ct.mini { width: 25px; font-size: 11px; } .dum .n5 .ct { margin-right: -5px; } } ', ('trick.js',), 'cardtable')

write('goninkan', 'ゴニンカン', '#2f5f8a', '#cfe1f0', '''
  <p class="goal">A・K・Q・Jの<b>絵札16枚</b>を、2人の組と3人の組で取り合います。2人の組は、<b>9枚</b>取れば勝ちです。</p>
  <h3>組の決まり方</h3>
  <ul>
    <li><b>切り札のA</b>を持つ人と、<b>ジョーカー</b>を持つ人が「関係」の2人組。残りの3人が「無関係」の組です。だれが関係かは、最初に全員に見せます。</li>
    <li>切り札は、クラブ、ダイヤ、ハート、スペードの順に、1回ごとに変わります。4回で終わりです。</li>
  </ul>
  <h3>すすめかた</h3>
  <ol>
    <li>50枚を5人に10枚ずつ配ります。2の札は、スペードだけを使います。</li>
    <li>切り札のAを持つ人が、自分から出す（<b>行く</b>）か、味方から出してもらう（<b>来い</b>）かを選びます。</li>
    <li>1枚ずつ出して、いちばん強い札の人が取ります。最初の札と同じマークがあれば、必ず出します。</li>
    <li>強さは、ジョーカー、切り札、最初の札のマークの順。同じマークでは A・K・Q・J・10…です。</li>
  </ol>
  <h3>ジョーカー</h3>
  <ul>
    <li>同じマークを持っていても、いつでも出せます。ただし<b>最初の回と最後の回</b>には出せません。</li>
    <li>手札が2枚になっても残っていたら、必ず出します。</li>
    <li>自分から始めるときに出すなら、みんなが出すマークを決められます。</li>
  </ul>
  <h3>点</h3>
  <ul>
    <li>関係が勝つと、関係の2人が+3点、無関係の3人が−2点。負けると、逆になります。</li>
    <li>絵札を16枚全部取るか、1枚も取れなかったときは、点が2倍になります。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>青森の大会では、勝った組がそのまま2戦め・3戦めへ進みます。ここでは分かりやすいように、1回ごとに組を作り直します。</li>
    <li>1人が切り札のAとジョーカーの両方を持ったら、配り直します。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Goninkan;
''' + HEAD + r'''
  const cd = (x, c, o) => { o = o || {}; if (c !== E.JK) return x.card(c, o); const t = o.key !== undefined ? 'button data-k="' + o.key + '"' : 'span'; return '<' + t + ' aria-label="ジョーカー" class="ct jk ' + (o.cls || '') + '"><svg viewBox="0 0 20 20"><path d="M3 13.500C1.500 9 3 6 5.500 5.500 6.500 7.500 8 8.500 10 4c2 4.500 3.500 3.500 4.500 1.500C17 6 18.500 9 17 13.500Z"/><circle cx="3" cy="6.500" r="1.500"/><circle cx="10" cy="3" r="1.500"/><circle cx="17" cy="6.500" r="1.500"/><path d="M4 15h12v2.500H4Z"/></svg><em>JOKER</em></' + t.split(' ')[0] + '>'; };
  const sg = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), side = (S, p) => (E.inn(S, p) ? '関係' : '無関係'), out = (S) => S.won.reduce((a, b) => a + b, 0) - E.pics(S);
  const seat = (x, p) => { const S = x.S; return '<div class="seat q' + x.rel(p) + (x.phase === 'play' && !x.holding && S.ph !== 'end' && S.turn === p ? ' on' : '') + (E.inn(S, p) ? ' kan' : '') + '">' + esc(x.names[p]) + '<small><b>' + side(S, p) + '</b><br>絵札 ' + S.won[p] + '・' + sg(S.sc[p]) + '点</small></div>'; };
  const tab = (x) => { const S = x.S, m = S.sum; return '<p>' + esc(x.names[S.a]) + 'と' + esc(x.names[S.j]) + 'の「関係」は、絵札を<b>' + m.n + '枚</b>取りました。' + (m.win ? '9枚に届いたので、関係の勝ちです。' : '9枚に届かず、無関係の勝ちです。') + (m.x > 1 ? '点は2倍になります。' : '') + '</p><table class="sumtable"><tr><th></th><th>組</th><th>この回</th><th>合計</th></tr>' + [0, 1, 2, 3, 4].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + side(S, p) + '</td><td>' + sg(m.add[p]) + '</td><td>' + sg(S.sc[p]) + '</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'goninkan', en: 'Gonin-kan', title: 'ゴニンカン', sub: '青森の津軽で大会も開かれてきた、5人のトランプ。<br />2人対3人で、絵札を取り合います。',
    engine: E, ''' + LV + r''', unit: '点',
    options: [{ key: 'long', name: '8回勝負', tag: '長めの勝負', def: false, desc: '4回ではなく、8回続けます。切り札が2周します。' }],
    board(x) {
      const S = x.S, t = S.last ? S.last.t : S.t, w = S.last ? S.last.w : -1, ld = S.last ? S.last.lead : S.lead; let mid = t.map(([p, c]) => cd(x, c, { cls: 'q' + x.rel(p) + (p === w ? ' hot' : '') })).join('');
      if (S.ph === 'lead') mid = '<div class="call"><small>切り札のA</small><b>' + esc(x.names[S.a]) + '</b><small>ジョーカー</small><b>' + esc(x.names[S.j]) + '</b><small>この2人が「関係」</small></div>';
      const n = E.pics(S), o = out(S), bar = '<div class="bar"><i style="width:' + n / 16 * 100 + '%"></i><i class="o" style="width:' + o / 16 * 100 + '%"></i><u></u></div><div class="inf"><span>関係 <b>' + n + '</b>/9</span><span>切り札 ' + ico(x, S.tr) + '</span>' + (t.length && t[0][1] === E.JK ? '<span>指定 ' + ico(x, ld) + '</span>' : '') + '<span>無関係 <b>' + o + '</b>/8</span></div>';
      return '<div class="pent">' + [1, 2, 3, 4].map((r) => seat(x, (x.me + r) % 5)).join('') + '<div class="mid5">' + mid + '</div>' + seat(x, x.me) + '</div>' + bar;
    },
    hand(x) { const S = x.S, h = S.h[x.me], L = S.ph === 'play' && x.can ? E.plays(h, S.t, S.lead, S.k) : null; return h.map((c) => cd(x, c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : '') + (E.su(c) === S.tr ? ' tp' : '') + (x.sel[0] === c ? ' sel' : '') })).join(''); },
    acts(x) { const S = x.S; if (!x.can) return []; if (S.ph === 'lead') return [{ k: 'iku', t: '行く（自分から出す）', go: true }, { k: 'koi', t: '来い（味方から出す）', go: true }]; return x.sel[0] === E.JK ? [0, 1, 2, 3].map((s) => ({ k: 'j' + s, t: SN[s], go: s === S.tr })) : []; },
    press(x, k) {
      const S = x.S; if (S.ph === 'lead') return /^\d+$/.test(k) ? { bad: '先に、「行く」か「来い」を選んでください' } : { move: k }; if (k[0] === 'j') return { move: k }; const c = +k;
      if (c === E.JK && !S.t.length && E.plays(S.h[x.me], S.t, S.lead, S.k).includes(c)) return { sel: x.sel[0] === c ? [] : [c] }; if (E.ok(S, x.me, c)) return { move: c };
      if (c === E.JK) return { bad: S.k ? 'ジョーカーは、最後の回には出せません' : 'ジョーカーは、最初の回には出せません' }; return { bad: S.h[x.me].includes(E.JK) && S.h[x.me].length === 2 ? '手札が2枚になったので、ジョーカーを出します' : '最初の札と同じマークを出してください' };
    },
    say(x) {
      const S = x.S, n = x.names[S.turn]; if (S.ph === 'end') return S.sum.win ? '関係の勝ち！' : '無関係の勝ち！'; if (S.last) return x.names[S.last.w] + 'が取りました（絵札' + S.last.v + '枚）'; if (x.sel[0] === E.JK) return 'みんなに出してもらうマークを選びます';
      if (S.ph === 'lead') return x.can ? 'あなたが切り札のA。どちらから出しますか？' : n + 'が、出す順番を決めています'; const a = S.act && S.act[1] === 'iku' ? '「行く」。' : S.act && S.act[1] === 'koi' ? '「来い」。' : ''; return a + (x.can ? (S.t.length ? 'あなたの番です' : 'あなたから出します') : n + 'の番です');
    },
    hold: (S) => (S.ph === 'end' ? 1700 : S.last ? 1100 : S.act && S.ph === 'play' && !S.t.length ? 700 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : a.ph === 'lead' ? 'pick' : S.last ? 'collect' : 'place'), wait: (l, S) => (S.ph === 'lead' ? 1500 : 520),
    summary: (x) => (x.S.ph === 'end' ? { title: x.S.sum.win ? '関係の勝ち' : '無関係の勝ち', html: tab(x) } : null), finalHtml: (r, x, table) => tab(x) + table(r),
    note: (x) => { const S = x.S; return (E.inn(S, x.me) ? '味方は' + x.names[x.me === S.a ? S.j : S.a] + 'です。2人で絵札を9枚取ります。' : 'あなたは無関係。3人で絵札を8枚取れば勝ちです。') + ' ' + (S.deal + 1) + '/' + E.rounds(x.opt) + '回目'; },
  });
})();
''', SU + '''
.pent { position: relative; height: 262px; } .pent .seat { position: absolute; width: 31%; min-width: 0; padding: 3px 2px; font-size: 11.500px; } .pent .seat small { font-size: 10.500px; } .seat.kan { border-color: #2f5f8a; border-width: 3px; } .seat.kan small b { color: #2f5f8a; }
.pent .q1 { left: 0; top: 98px; } .pent .seat.q2 { left: 14%; top: 0; } .pent .seat.q3 { right: 14%; top: 0; } .pent .seat.q4 { right: 0; top: 98px; } .pent .seat.q0 { left: 34.500%; bottom: 0; }
.mid5 { position: absolute; left: 50%; top: 62px; width: 128px; height: 136px; margin-left: -64px; } .mid5 > .ct { position: absolute; width: 40px; font-size: 16px; } .mid5 .q0 { left: 44px; bottom: -4px; top: auto; z-index: 2; } .mid5 .q1 { left: 0; top: 58px; } .mid5 .q2 { left: 20px; top: 0; } .mid5 .q3 { left: 67px; top: 0; } .mid5 .q4 { left: 86px; top: 58px; }
.call { text-align: center; padding-top: 16px; } .call small { display: block; font-size: 11px; } .call b { font-size: 14px; }
@media (max-width: 345px) { .mid5 { width: 104px; margin-left: -52px; } .mid5 > .ct { width: 34px; font-size: 13px; } .mid5 .q0 { left: 35px; } .mid5 .q2 { left: 14px; } .mid5 .q3 { left: 56px; } .mid5 .q4 { left: 70px; } }
.bar { position: relative; display: flex; justify-content: space-between; height: 13px; border: 2px solid #4a3524; border-radius: 9px; background: #fffaf0; overflow: hidden; margin-top: 8px; } .bar i { background: #2f5f8a; } .bar i.o { background: #c98a3a; } .bar u { position: absolute; left: 56.250%; top: 0; bottom: 0; width: 2px; background: #4a3524; }
.inf { display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 700; margin-top: 4px; } .inf b { font-size: 18px; } .hand { grid-template-columns: repeat(5, 1fr); } .ct.tp { border-bottom: 6px solid #2f5f8a; }
.ct.jk { color: #7b3f8c; } .ct.jk svg { width: 66%; margin: 0; } .ct.jk em { font-size: 8px; font-style: normal; letter-spacing: 0; margin-top: 3px; }
''', ('trick.js',), 'cardtable')

write('minibridge', 'ミニブリッジ', '#1f5d57', '#cfe5df', '''
  <p class="goal">向かいの人と組んで、13回の勝負のうち「何回取る」と<b>約束した回数</b>を取るゲームです。4回の合計点で勝ち負けが決まります。</p>
  <h3>約束を決めるまで</h3>
  <ol>
    <li>4人に13枚ずつ配ります。A=4点、K=3点、Q=2点、J=1点と数えて、全員が自分の点を言います。</li>
    <li>合計が多い組が攻めです。その2人の片方が<b>宣言者</b>、もう1人が<b>ダミー</b>になります。</li>
    <li>ダミーの手札を、全員に見えるように広げます。</li>
    <li>宣言者は2人の手札26枚を見て、<b>切り札のマーク</b>（なしも選べます）と、取る回数の約束を決めます。</li>
  </ol>
  <h3>札の出し方</h3>
  <ul>
    <li>宣言者の左の人から出します。最初の札と同じマークがあれば、必ず出します。</li>
    <li>ダミーの札も、宣言者が選びます。ダミーの人は見ているだけです。</li>
  </ul>
  <h3>約束の回数</h3>
  <ul>
    <li><b>ふつう</b>：7回。どのマークでも同じです。</li>
    <li><b>ゲーム</b>：切り札なしは9回、スペードとハートは10回、ダイヤとクラブは11回。</li>
    <li><b>スモールスラム</b>は12回、<b>グランドスラム</b>は13回です。</li>
  </ul>
  <h3>点</h3>
  <ul>
    <li>6回を超えた1回につき、スペードとハートは30点、ダイヤとクラブは20点。切り札なしは30点で、最初の1回だけ40点です。</li>
    <li>約束を守ると、ふつうは50点、ゲームは300点がたされます。スモールスラムは、さらに500点、グランドスラムは1000点です。</li>
    <li>守れないと、足りない1回につき50点が相手に入ります。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>点が20点ずつに分かれたときは、配り直します。</li>
    <li>はじめの設定では、あなたの組が攻めるとき、いつもあなたが宣言者です。設定を切ると、組の中で点の多い人になります。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.MiniBridge;
''' + HEAD + CROSS + r'''
  const DN = SN.concat('切り札なし'), GN = ['ふつう', 'ゲーム', 'スモールスラム', 'グランドスラム'], team = (x, a) => (a === x.me % 2 ? 'あなたの組' : '相手の組'), con = (S) => DN[S.con[0]] + 'で' + E.need(...S.con) + '回', role = (S, p) => (p === S.decl ? '宣言者' : p === S.dum ? 'ダミー' : '守り');
  const sc = (x) => '<table class="sumtable">' + [x.me % 2, 1 - x.me % 2].map((a) => '<tr' + (a === x.me % 2 ? ' class="me"' : '') + '><td>' + team(x, a) + '</td><td>' + x.S.sc[a] + '点</td></tr>').join('') + '</table>';
  const res = (x) => { const m = x.S.sum; return '<p>' + team(x, m.a) + 'は、' + con(x.S) + 'の約束に対して<b>' + m.n + '回</b>取りました。' + (m.v > 0 ? '約束を守って、' + m.v + '点です。' : m.need - m.n + '回足りず、' + team(x, 1 - m.a) + 'に' + -m.v + '点入ります。') + '</p>' + sc(x); };
  const dummy = (x) => { const S = x.S, p = S.dum, on = x.can && S.ph === 'play' && S.turn === p, L = on ? E.plays(S.h[p], S.t) : []; if (p === x.me || S.ph === 'end') return ''; return '<p class="cap">' + (p % 2 === x.me % 2 ? '味方' : '相手') + '（' + esc(x.names[p]) + '）の広げた手札' + (on ? '：ここから1枚選びます' : '') + '</p><div class="dum' + (on ? ' on' : '') + '">' + [0, 1, 3, 2].map((s) => { const c = S.h[p].filter((y) => E.su(y) === s); return '<div class="n' + c.length + '">' + (c.length ? c.map((y) => x.card(y, { key: y, cls: 'mini' + (on ? (L.includes(y) ? ' ok' : ' dim') : '') })).join('') : '<small>' + SN[s] + 'なし</small>') + '</div>'; }).join('') + '</div>'; };
  BGCards({
    id: 'minibridge', en: 'Mini Bridge', title: 'ミニブリッジ', sub: 'むずかしい競りをなくした、入門用のブリッジ。<br />味方の手札を広げて、2人分の札を1人で操ります。',
    engine: E, ''' + LV + r''', unit: '点',
    options: [{ key: 'mine', name: 'いつも自分が宣言者', tag: 'ひとり向け', def: true, desc: 'あなたの組が攻めるとき、点に関係なくあなたが宣言者になります。オンラインで3人以上が集まるときは、切るのがおすすめです。' }, { key: 'ally', name: '2人なら味方', tag: 'オンライン', def: false, desc: 'オンラインに2人だけで集まったとき、向かい合わせに座って、2人組でCPUの組と戦います。' }, { key: 'long', name: '8回勝負', tag: '長めの勝負', def: false, desc: '4回ではなく、8回続けます。' }],
    seatsFor: (n, o) => (n === 2 && o.ally ? [0, 2] : [0, 1, 2, 3].slice(0, n)),
    board(x) {
      const S = x.S, mid = S.ph === 'con' ? '<div class="call"><small>攻めは</small><b>' + team(x, S.decl % 2) + '</b><small>2人で' + (S.hcp[S.decl] + S.hcp[S.dum]) + '点</small></div>' : ''; const a = S.decl % 2;
      return cross(x, (p) => '<b>' + S.hcp[p] + '点</b>・' + role(S, p), mid) + '<div class="inf">' + (S.con ? '<span>' + (S.tr < 4 ? ico(x, S.tr) : '') + con(S) + '</span><span>攻め <b>' + S.won[a] + '</b>/' + E.need(...S.con) + '</span><span>守り <b>' + S.won[1 - a] + '</b></span>' : '<span>約束を決めるところです</span>') + '</div>' + dummy(x);
    },
    hand(x) { const S = x.S, on = S.ph === 'play' && x.can && S.turn === x.me, L = on ? E.plays(S.h[x.me], S.t) : null; return S.h[x.me].map((c) => x.card(c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : S.ph === 'play' && x.can ? 'dim' : '') + (E.su(c) === S.tr ? ' tp' : '') })).join(''); },
    acts(x) {
      const S = x.S; if (S.ph !== 'con' || !x.can) return []; const d = x.sel[0], n = (s) => S.h[S.decl].concat(S.h[S.dum]).filter((c) => E.su(c) === s).length; if (d === undefined) return [0, 1, 2, 3].map((s) => ({ k: 'd' + s, t: SN[s] + ' ' + n(s) + '枚' })).concat({ k: 'd4', t: '切り札なし' });
      return [0, 1, 2, 3].map((g) => ({ k: 'g' + g, t: GN[g] + '（' + E.need(d, g) + '回）', go: g < 2 })).concat({ k: 'back', t: 'マークを選び直す' });
    },
    press(x, k) {
      const S = x.S; if (S.ph === 'con') { if (k[0] === 'd') return { sel: [+k[1]] }; if (k === 'back') return { sel: [] }; if (k[0] === 'g' && x.sel.length) return { move: 'c' + x.sel[0] + k[1] }; return { bad: '先に、下のボタンで約束を決めてください' }; }
      const c = +k; if (E.ok(S, x.me, c)) return { move: c }; if (!S.h[S.turn].includes(c)) return { bad: S.turn === x.me ? '今は、自分の手札から出します' : '今は、広げた手札から出します' }; return { bad: '最初の札と同じマークを出してください' };
    },
    say(x) {
      const S = x.S; if (S.ph === 'end') return S.sum.v > 0 ? '約束を守りました！' : '約束の回数に届きませんでした'; if (S.last) return x.names[S.last.w] + 'が取りました'; if (S.ph === 'con') return x.can ? (x.sel.length ? DN[x.sel[0]] + 'で、何回取りますか？' : '切り札のマークを選んでください') : x.names[S.decl] + 'が約束を決めています';
      const go = !S.k && !S.t.length ? con(S) + 'の約束です。' : ''; return go + (x.can ? (S.turn === x.me ? 'あなたの番です' : '広げた手札から出してください') : x.names[S.turn] + 'の番です');
    },
    hold: (S, was) => (S.ph === 'end' ? 1700 : S.last ? 1000 : was.ph === 'con' && S.ph === 'play' ? 1300 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : a.ph === 'con' ? 'pick' : S.last ? 'collect' : 'place'), wait: (l, S) => (S.ph === 'con' ? 1100 : 560),
    summary: (x) => (x.S.ph === 'end' ? { title: x.S.deal + 1 + '回目：' + (x.S.sum.v > 0 ? '約束どおり' : '約束やぶり'), html: res(x) } : null),
    title2: (r, me) => (r.team === me % 2 ? 'あなたの組の勝ち！' : 'あなたの組の負け…'), finalHtml: (r, x) => res(x),
    note: (x) => { const S = x.S; return S.ph === 'con' && x.can ? '目安は、2人で25点あればゲーム、8枚以上あるスペードかハートが切り札の候補です。' : '向かいの' + x.names[(x.me + 2) % 4] + 'が味方です。' + (S.deal + 1) + '/' + E.rounds(x.opt) + '回目・あなたの組 ' + S.sc[x.me % 2] + '点、相手 ' + S.sc[1 - x.me % 2] + '点'; },
  });
})();
''', SU + '.trick { height: 112px; } .trick .p1, .trick .p3 { top: 25px; } .trick .ct { width: 40px; font-size: 16px; } .seat small b { font-size: 12px; } .inf { display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; margin-top: 7px; } .inf b { font-size: 17px; } .call { text-align: center; padding-top: 32px; } .call small { display: block; font-size: 11px; } .call b { font-size: 16px; } .cap { font-size: 12px; font-weight: 700; margin: 8px 0 4px; text-align: center; } .dum { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; background: #fffaf0; border: 2px solid #4a3524; border-radius: 10px; padding: 6px; } .dum.on { background: #fff0c4; border-color: #f0b429; } .dum > div { display: flex; min-height: 44px; } .dum .ct { margin-right: 3px; } .dum .n5 .ct { margin-right: -3px; } .dum .n6 .ct { margin-right: -8px; } .dum .n7 .ct { margin-right: -12px; } .dum .n8 .ct, .dum .n9 .ct { margin-right: -16px; } .dum .n10 .ct, .dum .n11 .ct, .dum .n12 .ct, .dum .n13 .ct { margin-right: -21px; } .dum small { font-size: 11px; } .ct.mini { width: 32px; font-size: 14px; border-width: 1.5px; border-radius: 4px; } .ct.tp { border-bottom: 5px solid #1f5d57; } .ct-act .ctl-btn { flex: 1 1 28%; padding-left: 4px; padding-right: 4px; }@media (max-width: 345px) { .trick { width: 124px; } .trick .ct { width: 36px; font-size: 14px; } .trick .p0, .trick .p2 { left: 44px; } .cross .seat { min-width: 0; padding: 3px 4px; font-size: 11px; } .cross .seat small { font-size: 9.500px; } .dum .ct.mini { width: 25px; font-size: 11px; } .dum .n5 .ct { margin-right: -5px; } } ', ('trick.js',), 'cardtable')

write('casino', 'カシノ', '#a0641f', '#f6e1bd', '''
  <p class="goal">手札の1枚で、場の札を<b>取り集める</b>ゲームです。札の枚数や、特別な札で点が付き、先に11点で勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>2人に4枚ずつ配り、場に4枚を表で並べます。</li>
    <li>自分の番に、手札を1枚使って、次のどれか1つをします。</li>
    <li>手札が無くなったら、また4枚ずつ配ります。場にはたしません。52枚を使い切ったら点を数えます。</li>
  </ol>
  <h3>できること</h3>
  <ul>
    <li><b>取る</b>：手札と<b>同じ数</b>の札や、<b>たして同じ数</b>になる札を取ります。いくつも一度に取れます。8なら、場の8と、5+3と、6+2を全部取れます。</li>
    <li><b>積む</b>：手札を場の札に重ねて、合計の数を決めます。手札に9があるとき、場の4に5を重ねて「9」にすれば、次の番に9で取れます。</li>
    <li><b>置く</b>：何もできないか、したくないときは、1枚を場に置きます。</li>
  </ul>
  <h3>だいじなきまり</h3>
  <ul>
    <li>Aは1です。J・Q・Kは、同じ絵の札だけを取れます。</li>
    <li>積んだ札は、その数の札でしか取れません。<b>相手にも取られます。</b></li>
    <li>自分が積んだ札があるうちは、「置く」はできません。</li>
    <li>最後に場に残った札は、最後に取った人の物になります。</li>
  </ul>
  <h3>点</h3>
  <ul>
    <li>取った枚数が多い：<b>3点</b>（26枚ずつなら無し）。スペードが多い：1点。</li>
    <li>ダイヤの10：<b>2点</b>。スペードの2：1点。Aは1枚で1点。</li>
    <li>場の札を全部取る「総取り」：1回で1点。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>すでに積んである札に、さらに重ねて数を変えることはできません。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Casino, RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
''' + HEAD + r'''
  // 選んだものは「h札」「f札」（手札・場の札）として持つ
  const hc = (x) => { const s = x.sel.find((k) => k[0] === 'h'); return s ? +s.slice(1) : -1; }, fs = (x) => x.sel.filter((k) => k[0] === 'f').map((k) => +k.slice(1));
  const val = (x) => { const c = hc(x), f = fs(x); return E.num(c) + f.reduce((a, i) => a + E.num(i), 0); };
  const seat = (x, p) => { const S = x.S; return '<div class="seat' + (x.phase === 'play' && !x.holding && S.ph !== 'end' && S.turn === p ? ' on' : '') + '">' + esc(x.names[p]) + '<small>取った札 <b>' + S.got[p].length + '</b>枚・総取り ' + S.sw[p] + '</small></div>'; };
  const tab = (x) => { const S = x.S, a = [x.me, 1 - x.me]; return '<table class="sumtable"><tr><th></th>' + a.map((p) => '<th>' + esc(x.names[p]) + '</th>').join('') + '</tr>' + S.sum.rows[0].map((r, i) => '<tr><td>' + r[0] + '</td>' + a.map((p) => { const y = S.sum.rows[p][i]; return '<td>' + (y[1] ? y[1] + ' ' : '') + (y[2] ? '<b>+' + y[2] + '</b>' : y[1] ? '' : '—') + '</td>'; }).join('') + '</tr>').join('') + '<tr class="me"><td>この回</td>' + a.map((p) => '<td><b>' + S.sum.add[p] + '点</b></td>').join('') + '</tr><tr><td>合計</td>' + a.map((p) => '<td><b>' + S.sc[p] + '点</b></td>').join('') + '</tr></table>'; };
  const did = (x) => { const a = x.S.act; if (!a) return ''; const n = x.names[a.p]; return a.k === 't' ? n + 'が' + x.cname(a.c) + 'を置きました。' : a.k === 'b' ? n + 'が' + a.v + 'に積みました。' : n + 'が' + x.cname(a.c) + 'で' + a.got.length + '枚取りました' + (a.sweep ? '。総取り！' : '。'); };
  BGCards({
    id: 'casino', en: 'Cassino', title: 'カシノ', sub: '場の札を、たし算で取り集めるヨーロッパのトランプ。<br />「積む」と「取る」のかけ引きが、この遊びの心ぞうです。',
    engine: E, ''' + LV + r''', unit: '点',
    options: [{ key: 'long', name: '21点まで', tag: '長めの勝負', def: false, desc: '11点ではなく、21点まで続けます。' }],
    board(x) {
      const S = x.S, f = fs(x), o = 1 - x.me, a = S.act, on = x.can, tb = S.tb.map((y) => { const k = 'f' + y.c[0], s = f.includes(y.c[0]) ? ' sel' : '', nw = a && y.c.includes(a.c) && a.k !== 'c' ? ' hot' : ''; if (!y.v) return x.card(y.c[0], { key: k, cls: s + nw }); return '<button class="bld' + s + nw + '" data-k="' + k + '" aria-label="積んだ' + y.v + '">' + y.c.map((c) => x.card(c, { cls: 'mini' })).join('') + '<b>' + y.v + '</b><small>' + (y.by === x.me ? 'あなた' : '相手') + '</small></button>'; }).join('');
      return '<div class="opp">' + seat(x, o) + '<div class="backs">' + S.h[o].map(() => x.card(-1, { cls: 'sm' })).join('') + '</div><div class="stt">山 <b>' + S.deck.length + '</b></div></div><div class="fld' + (on ? ' on' : '') + '">' + (tb || '<p>場に札がありません</p>') + '</div>' + (x.holding && a && a.k === 'c' ? '<p class="cap">' + [a.c].concat(a.got).map((c) => x.card(c, { cls: 'mini' + (c === a.c ? ' hot' : '') })).join(' ') + '</p>' : '') + '<div class="opp">' + seat(x, x.me) + '<div class="stt">点 <b>' + S.sc[x.me] + '</b> 対 <b>' + S.sc[o] + '</b></div></div>';
    },
    hand: (x) => x.S.h[x.me].map((c) => x.card(c, { key: 'h' + c, cls: x.sel.includes('h' + c) ? 'sel' : '' })).join(''),
    acts(x) {
      if (!x.can) return []; const c = hc(x), f = fs(x); if (c < 0) return [{ k: 'none', t: '手札を1枚えらんでください', off: true }]; const S = x.S; if (!f.length) { const T = E.takes(S.tb, E.num(c)).filter((a) => a.length); return [{ k: 't', t: '場に置く', off: !E.ok(S, x.me, 't' + c) }].concat(T.length ? [{ k: 'auto', t: '取れる札を選ぶ', go: true }] : []); }
      const v = val(x), cap = E.ok(S, x.me, 'c' + c + ':' + f.join()), b = E.ok(S, x.me, 'b' + c + ':' + v + ':' + f.join()); return [{ k: 'c', t: '取る（' + f.length + '山）', go: cap, off: !cap }, { k: 'b', t: v <= 10 ? '積んで' + v + 'にする' : '積む', go: b, off: !b }];
    },
    press(x, k) {
      const S = x.S, c = hc(x), f = fs(x); if (k[0] === 'h') return { sel: (x.sel.includes(k) ? [] : [k]).concat(x.sel.filter((y) => y[0] === 'f')) }; if (k[0] === 'f') return { sel: x.sel.includes(k) ? x.sel.filter((y) => y !== k) : x.sel.concat(k) };
      if (k === 'auto') { const w = (a) => a.reduce((s, i) => s + E.item(S, i).c.length * 2 + E.item(S, i).c.reduce((q, z) => q + (E.su(z) ? 0 : 1) + (E.rk(z) ? 0 : 6) + (z === 35 ? 12 : 0), 0), 0), T = E.takes(S.tb, E.num(c)).filter((a) => a.length).sort((a, b) => w(b) - w(a)); return { sel: ['h' + c].concat(T[0].map((i) => 'f' + i)) }; }
      const m = k === 't' ? 't' + c : k === 'c' ? 'c' + c + ':' + f.join() : 'b' + c + ':' + val(x) + ':' + f.join(), y = E.why(S, x.me, m); return y ? { bad: y } : { move: m };
    },
    say(x) {
      const S = x.S, a = S.act; if (S.ph === 'end') return did(x) + (a.rest ? '残りの' + a.rest.length + '枚は、' + x.names[S.taker] + 'の物です' : ''); if (x.holding) return did(x); if (!x.can) return x.names[S.turn] + 'の番です'; const c = hc(x), f = fs(x);
      if (c >= 0 && f.length) { const v = val(x), cap = E.why(S, x.me, 'c' + c + ':' + f.join()), b = E.why(S, x.me, 'b' + c + ':' + v + ':' + f.join()); return !cap ? '取れます' + (b ? '' : '（積むこともできます）') : !b ? v + 'に積めます' : v <= 10 && !f.some((i) => E.item(S, i).v) && b.startsWith('手札に') ? b : cap; }
      if (c >= 0) return '取る札か、重ねる札を場から選びます'; return (a && a.p !== x.me ? did(x) : '') + (a && a.deal ? '新しく4枚ずつ配りました。' : '') + 'あなたの番です';
    },
    hold: (S) => (S.ph === 'end' ? 1900 : !S.act ? 0 : S.act.k === 'c' ? 1350 : S.act.k === 'b' ? 900 : 350), sound: (a, S, p) => (p < 0 || !S.act ? 'deal' : S.act.k === 'c' ? 'collect' : 'place'), wait: () => 900,
    summary: (x) => (x.S.ph === 'end' ? { title: 'この回の点', html: tab(x) } : null), finalHtml: (r, x) => tab(x),
    note: (x) => '点になる札：ダイヤの10（2点）、スペードの2、A。先に' + E.goal(x.opt) + '点で勝ち。',
  });
})();
''', SU + '''
.opp { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 46px; } .backs { display: flex; } .backs .ct { margin-left: -6px; } .stt { font-size: 13px; font-weight: 700; } .stt b { font-size: 18px; } .seat b { font-size: 14px; }
.fld { display: flex; flex-wrap: wrap; gap: 9px 7px; justify-content: center; align-items: center; min-height: 164px; margin: 8px 0; padding: 10px 4px; border-radius: 12px; background: #e9c98d; border: 2px dashed #a0641f; } .fld p { font-size: 13px; } .cap { text-align: center; margin: 0 0 8px; }
.ct.mini { width: 34px; font-size: 14px; border-width: 1.5px; border-radius: 4px; } .bld { position: relative; display: inline-flex; align-items: center; background: #fff0c4; border: 2px solid #4a3524; border-radius: 9px; padding: 5px 26px 14px 5px; cursor: pointer; font-family: inherit; color: #4a3524; } .bld .mini + .mini { margin-left: -17px; } .bld b { position: absolute; right: 5px; top: 12px; font-size: 21px; } .bld small { position: absolute; left: 0; right: 0; bottom: 1px; font-size: 9.500px; font-weight: 700; } .bld.sel { box-shadow: 0 0 0 3px #f0b429; transform: translateY(-5px); } .bld.hot { box-shadow: 0 0 0 3px #f0b429; }
.hand { grid-template-columns: repeat(4, 1fr); max-width: 280px; margin: 0 auto; } .hand .ct { max-width: 58px; font-size: 23px; } #sum-body .sumtable td, #sum-body .sumtable th { padding: 4px; }
''', (), 'cardtable')

write('crazyeights', 'クレイジーエイト', '#b0452f', '#fbd9c6', '''
  <p class="goal">手札を先に出し切って、<b>相手の手札の点</b>をもらいます。合計100点で勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>2人に7枚ずつ配り、山の1枚を表にします。</li>
    <li>表の札と<b>同じマーク</b>か<b>同じ数</b>の札を、1枚出します。</li>
    <li>出せる札が無ければ、<b>出せる札が来るまで</b>山から引きます。出せるときは、引けません。</li>
    <li>山が無くなったら、出せない人はパスします。2人とも出せなくなったら、その回は終わりです。</li>
  </ol>
  <h3>8の札</h3>
  <ul>
    <li><b>8</b>は、どんな札の上にも出せます。出した人が、次のマークを決めます。</li>
    <li>そのかわり、手札に残ると1枚で<b>50点</b>も取られます。</li>
  </ul>
  <h3>点</h3>
  <ul>
    <li>相手の手札に残った札の点が、出し切った人に入ります。8は50点、J・Q・Kは10点、ほかは数字どおりです。</li>
    <li>2人とも出せずに終わったときは、手札の点が少ないほうが、差の分だけもらいます。</li>
  </ul>
  <h3>ページワン・ドボンとのちがい</h3>
  <ul>
    <li>特別な札は8だけです。言わなければいけない言葉も、割りこみもありません。2人の読み合いだけで勝負します。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.CrazyEights;
''' + HEAD + r'''
  const seat = (x, p) => { const S = x.S; return '<div class="seat' + (x.phase === 'play' && !x.holding && S.ph !== 'end' && S.turn === p ? ' on' : '') + '">' + esc(x.names[p]) + '<small>手札 <b>' + S.h[p].length + '</b>枚・<b>' + S.sc[p] + '</b>点</small></div>'; };
  const tab = (x) => { const S = x.S, m = S.sum; return '<p>' + (m.w < 0 ? '2人とも出せず、手札の点も同じでした。点は動きません。' : m.block ? '2人とも出せなくなりました。手札の点が少ない' + esc(x.names[m.w]) + 'に、差の<b>' + m.add + '点</b>が入ります。' : esc(x.names[m.w]) + 'が出し切りました。<b>' + m.add + '点</b>もらいます。') + '</p>' + [x.me, 1 - x.me].filter((p) => S.h[p].length).map((p) => '<p class="lft"><small>' + esc(x.names[p]) + ' ' + m.v[p] + '点</small><br>' + S.h[p].map((c) => x.card(c, { cls: 'mini' })).join('') + '</p>').join('') + '<table class="sumtable">' + [x.me, 1 - x.me].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + S.sc[p] + '点</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'crazyeights', en: 'Crazy Eights', title: 'クレイジーエイト', sub: '8はいつでも出せる、でも残すと50点の大やけど。<br />2人で読み合う、アメリカ生まれのトランプです。',
    engine: E, ''' + LV + r''', unit: '点',
    options: [{ key: 'long', name: '200点まで', tag: '長めの勝負', def: false, desc: '100点ではなく、200点まで続けます。' }],
    board(x) { const S = x.S, o = 1 - x.me, t = E.top(S); return '<div class="opp">' + seat(x, o) + '<div class="backs">' + S.h[o].slice(0, 14).map(() => x.card(-1, { cls: 'sm' })).join('') + '</div></div><div class="mid"><button class="stk" data-k="st" aria-label="山から引く">' + x.card(S.pile.length ? -1 : -2, { cls: 'big' + (x.can && E.ok(S, x.me, 'st') ? ' hot' : '') }) + '<small>山 ' + S.pile.length + '枚</small></button><div class="stk">' + x.card(t, { cls: 'big' }) + '<small>場の札</small></div><div class="stk now"><i class="su s' + S.suit + '">' + x.suitSvg(S.suit) + '</i><small>いまのマーク</small></div></div><div class="opp">' + seat(x, x.me) + '</div>'; },
    hand(x) { const S = x.S, L = x.can ? E.plays(S, x.me) : null; return S.h[x.me].map((c) => x.card(c, { key: c, cls: (x.sel[0] === c ? 'sel' : '') + (L ? (L.includes(c) ? ' ok' : ' dim') : '') + (E.rk(c) === 7 ? ' wild' : '') })).join(''); },
    acts(x) { const S = x.S; if (!x.can) return []; if (x.sel.length) return [0, 1, 2, 3].map((s) => ({ k: 's' + s, t: SN[s], go: s === E.many(S.h[x.me].filter((c) => c !== x.sel[0])) })); return E.ok(S, x.me, 'st') ? [{ k: 'st', t: '山から引く', go: true }] : []; },
    press(x, k) {
      const S = x.S; if (k === 'st') return E.ok(S, x.me, 'st') ? { move: 'st' } : { bad: '出せる札があるので、引けません' }; if (k[0] === 's') return x.sel.length ? { move: 'p' + x.sel[0] + k } : null; const c = +k;
      if (!E.plays(S, x.me).includes(c)) return { bad: '出せるのは、' + SN[S.suit] + (E.rk(E.top(S)) === 7 ? '' : 'か、同じ数の札') + 'か、8です' }; if (E.rk(c) !== 7) return { move: 'p' + c }; if (S.h[x.me].length === 1) return { move: 'p' + c + 's' + E.su(c) }; return { sel: x.sel[0] === c ? [] : [c] };
    },
    say(x) {
      const S = x.S, a = S.act, n = a && x.names[a[0]]; if (S.ph === 'end') return S.sum.block ? '2人とも出せません' : n + 'が出し切りました！'; if (x.sel.length) return '次のマークを選んでください'; if (!E.actors(S).length) return x.names[S.turn] + 'は出せないので、パスします';
      const d = !a || a[0] === x.me ? '' : a[1] === 'st' ? '' : a[1] === 'no' ? n + 'はパス。' : E.rk(a[2]) === 7 ? n + 'は8で' + SN[S.suit] + 'に変えました。' : ''; if (!x.can) return a && a[1] === 'st' && a[0] === S.turn ? n + 'が' + a[2] + '枚引きました' : x.names[S.turn] + 'の番です'; return d + (E.plays(S, x.me).length ? 'あなたの番です' : '出せる札がありません。山から引いてください');
    },
    hold: (S) => (S.ph === 'end' ? 1600 : 0), sound: (a, S, p, m) => (m === 'next' ? 'deal' : m === 'st' || m === 'no' ? 'pick' : S.ph === 'end' ? 'collect' : 'place'), wait: (l, S) => (S.act && S.act[1] === 'st' && S.act[0] === S.turn ? 420 : 850),
    summary: (x) => (x.S.ph === 'end' ? { title: x.S.sum.w < 0 ? '引き分けの回' : x.names[x.S.sum.w] + 'の勝ち', html: tab(x) } : null), finalHtml: (r, x) => tab(x),
    note: (x) => '8を手札に残すと50点取られます。先に' + E.goal(x.opt) + '点で勝ち。',
  });
})();
''', SU + '.opp { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 48px; } .backs { display: flex; padding-left: 10px; } .backs .ct { margin-left: -9px; } .seat b { font-size: 15px; } .mid { display: flex; justify-content: center; align-items: center; gap: 20px; margin: 12px 0; } .stk { background: none; border: none; font-family: inherit; color: inherit; text-align: center; padding: 0; cursor: pointer; } .stk small { display: block; font-size: 11px; font-weight: 700; margin-top: 6px; } .ct.big { width: 66px; font-size: 27px; } .now .su { display: block; width: 50px; height: 50px; margin: 0 auto; padding: 9px; box-sizing: border-box; background: #fffaf0; border: 2px solid #4a3524; border-radius: 50%; } .ct.wild { background: #ffe9a8; } .ct.dim.wild { background: #e9d9a8; } .ct.mini { width: 31px; font-size: 13px; border-width: 1.5px; border-radius: 4px; margin: 1px; } .lft { text-align: left; margin: 4px 0; } .lft small { font-weight: 700; }', ('trick.js',), 'cardtable')
