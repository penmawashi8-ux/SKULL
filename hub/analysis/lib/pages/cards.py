import sys; sys.path.insert(0,'/home/user/SKULL/hub/analysis/lib'); from page import write
CROSS=r'''
  // 4人の席と、まん中に出た札
  const cross = (x, info, mid) => { const S = x.S, seat = (p) => '<div class="seat' + (x.phase === 'play' && !x.holding && E.actors(S).includes(p) ? ' on' : '') + '">' + esc(x.names[p]) + '<small>' + info(p) + '</small></div>', at = (r) => [0, 1, 2, 3].find((p) => x.rel(p) === r);
    const t = S.last ? S.last.t : S.t, w = S.last ? S.last.w : -1;
    return '<div class="cross"><div style="grid-area:t">' + seat(at(2)) + '</div><div style="grid-area:l">' + seat(at(1)) + '</div><div style="grid-area:c" class="trick">' + (mid || t.map(([p, c]) => x.card(c, { cls: 'p' + x.rel(p) + (p === w ? ' hot' : '') })).join('')) + '</div><div style="grid-area:r">' + seat(at(3)) + '</div><div style="grid-area:b">' + seat(at(0)) + '</div></div>'; };
  const esc = (t) => String(t).replace(/[&<>"]/g, '');
'''
write('hearts','ハーツ','#b3324a','#f7d5da','''
  <p class="goal">ハートとスペードのQを<b>取らないように</b>逃げるゲームです。点が<b>いちばん少ない人</b>が勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に13枚ずつ配ります。はじめに、いらない札を3枚選んで渡します。渡す相手は、左・右・向かい・渡さない、の順に変わります。</li>
    <li>クラブの2を持っている人から始めて、1人1枚ずつ出します。</li>
    <li>最初の人と同じマークの札があれば、必ず出します。なければ、どの札を出してもかまいません。</li>
    <li>最初のマークでいちばん強い札を出した人が、4枚を取ります。強さは A がいちばん上で、K、Q、J、10…2 の順です。</li>
    <li>取った人が、次の1枚目を出します。13回くり返したら、点を数えます。</li>
  </ol>
  <h3>点の数え方</h3>
  <ul>
    <li>ハートは1枚につき<b>1点</b>、スペードのQは<b>13点</b>。ほかの札は0点です。</li>
    <li>26点を全部1人で取ると「ムーン」。取った人は0点で、ほかの3人に26点ずつ付きます。</li>
    <li>だれかが50点になったら終わりです（「100点まで」にもできます）。</li>
  </ul>
  <h3>だいじなきまり</h3>
  <ul>
    <li>だれかがハートを出すまで、1枚目にハートは出せません。</li>
    <li>1回目には、点の付く札を出せません（ほかに出す札が無いときは出せます）。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.Hearts, DIR = ['', '左の人', '向かいの人', '右の人'];
'''+CROSS+r'''
  BGCards({
    id: 'hearts', en: 'Hearts', title: 'ハーツ', sub: '点の札を取らないように、押しつけ合うトランプ。<br />4人で遊びます。足りない席にはCPUが入ります。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい'], unit: '失点',
    options: [{ key: 'long', name: '100点まで', tag: '長めの勝負', def: false, desc: 'だれかが50点ではなく、100点になるまで続けます。' }],
    board: (x) => cross(x, (p) => 'この回 ' + x.S.got[p] + '点<br>合計 ' + x.S.sc[p] + '点', x.S.ph === 'pass' ? '<p style="text-align:center;font-weight:700;font-size:13px;margin-top:46px;line-height:1.7">' + DIR[x.S.dir] + 'へ<br>3枚渡します</p>' : ''),
    hand(x) { const S = x.S, h = S.h[x.me], ps = S.ph === 'pass', mine = ps ? S.ps[x.me] : null, L = !ps && x.can ? E.plays(h, S.t, S.br, S.k) : null; return h.map((c) => x.card(c, { key: c, cls: (x.sel.includes(c) || (mine && mine.includes(c)) ? 'sel' : '') + (L ? (L.includes(c) ? ' ok' : ' dim') : '') + (S.in && S.k === 0 && S.in[x.me].includes(c) ? ' hot' : '') })).join(''); },
    acts: (x) => (x.S.ph === 'pass' && !x.S.ps[x.me] ? [{ k: 'pass', t: x.sel.length < 3 ? 'あと' + (3 - x.sel.length) + '枚えらぶ' : 'この3枚を渡す', go: x.sel.length === 3, off: x.sel.length < 3 }] : []),
    press(x, k) {
      if (x.S.ph === 'pass') { if (k === 'pass') return { move: x.sel.slice() }; const c = +k; return { sel: x.sel.includes(c) ? x.sel.filter((y) => y !== c) : x.sel.concat(c).slice(-3) }; }
      const c = +k; if (E.ok(x.S, x.me, c)) return { move: c };
      const t = x.S.t; return { bad: t.length && E.su(c) !== E.su(t[0][1]) && x.S.h[x.me].some((y) => E.su(y) === E.su(t[0][1])) ? '最初の札と同じマークを出してください' : x.S.k === 0 ? (t.length ? '1回目に、点の付く札は出せません' : 'クラブの2から始めます') : 'ハートは、だれかが出したあとでないと、1枚目に出せません' };
    },
    say(x) { const S = x.S; if (S.ph === 'pass') return S.ps[x.me] ? 'ほかの人が選ぶのを待っています…' : 'いらない札を3枚選んでください'; if (S.last) return x.names[S.last.w] + 'が取りました' + ((v) => (v ? '（' + v + '点）' : ''))(S.last.t.reduce((a, y) => a + E.pts(y[1]), 0)); return x.can ? (S.t.length ? 'あなたの番です' : 'あなたから出します') : x.names[S.turn] + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 1500 : S.last ? 1100 : S.in && S.k === 0 && !S.t.length ? 1200 : 0),
    sound: (a, S, p, m) => (p < 0 ? 'deal' : S.last ? (S.last.t.some((y) => E.pts(y[1])) ? 'bad' : 'collect') : 'place'),
    keepSel: (s, S, me) => (S.ph === 'pass' && !S.ps[me] ? s : []),
    summary(x) { const S = x.S; if (S.ph !== 'end') return null; return { title: S.sum.moon >= 0 ? x.names[S.sum.moon] + 'のムーン！' : S.deal + 1 + '回目の点', html: '<table class="sumtable"><tr><th></th><th>この回</th><th>合計</th></tr>' + S.sc.map((v, p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>+' + S.sum.add[p] + '</td><td>' + v + '</td></tr>').join('') + '</table>' }; },
    note: (x) => (x.opt.long ? '100' : '50') + '点の人が出たら終わり。点が少ない人の勝ちです。',
  });
})();
''','',('trick.js',),'cardtable')

write('spades','スペード','#2f4f7f','#d3deee','''
  <p class="goal">向かいの人と組んで、<b>宣言した回数だけ</b>札を取るゲームです。先に200点になった組が勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に13枚ずつ配ります。向かいに座った2人が味方です。</li>
    <li>手札を見て、自分が何回取れそうかを順番に宣言します。組の宣言は、2人の合計です。</li>
    <li>1人1枚ずつ出します。最初の人と同じマークがあれば、必ず出します。</li>
    <li>最初のマークでいちばん強い札が勝ちます。ただし<b>スペードは切り札</b>で、どのマークにも勝ちます。</li>
    <li>13回くり返したら、点を数えます。</li>
  </ol>
  <h3>点の数え方</h3>
  <ul>
    <li>宣言どおり取れたら、宣言1回につき<b>10点</b>。取れなければ、同じだけ引かれます。</li>
    <li>多く取ったぶん（バッグ）は1回1点。ただし、10回たまるごとに<b>100点</b>引かれます。</li>
    <li><b>0回</b>の宣言（ニル）は、1回も取らなければ100点、1回でも取ると100点引かれます。味方の宣言は、別に数えます。</li>
    <li>片方がマイナス200点になったときも終わりです。「500点まで」にもできます。</li>
  </ul>
  <h3>だいじなきまり</h3>
  <ul>
    <li>だれかがスペードを出すまで、1枚目にスペードは出せません。</li>
    <li>オンラインで2人だけのときは、となり（敵どうし）に座ります。「2人なら味方」にすると、組んでCPUと戦えます。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.Spades;
'''+CROSS+r'''
  const team = (x, p) => (p % 2 === x.me % 2 ? 'あなたの組' : '相手の組'), nm = (b) => (b === 0 ? 'ニル' : b + '回');
  BGCards({
    id: 'spades', en: 'Spades', title: 'スペード', sub: '何回取れるかを先に宣言して、2人組で戦うトランプ。<br />足りない席にはCPUが入ります。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい'], unit: '点',
    options: [{ key: 'ally', name: '2人なら味方', tag: 'オンライン', def: false, desc: 'オンラインに2人だけで集まったとき、向かい合わせに座って、2人組でCPUの組と戦います。' }, { key: 'long', name: '500点まで', tag: '長めの勝負', def: false, desc: '200点ではなく、500点まで続けます。' }],
    seatsFor: (n, o) => (n === 2 && o.ally ? [0, 2] : [0, 1, 2, 3].slice(0, n)),
    board: (x) => cross(x, (p) => (x.S.bid[p] === null ? '宣言まえ' : '宣言 ' + nm(x.S.bid[p])) + '<br>取った ' + x.S.won[p] + '回') + '<table class="sumtable" style="margin:8px 0 0"><tr><th></th><th>宣言</th><th>取った</th><th>バッグ</th><th>点</th></tr>' + [x.me % 2, 1 - x.me % 2].map((a) => '<tr' + (a === x.me % 2 ? ' class="me"' : '') + '><td>' + team(x, a) + '</td><td>' + ((x.S.bid[a] || 0) + (x.S.bid[a + 2] || 0)) + '</td><td>' + (x.S.won[a] + x.S.won[a + 2]) + '</td><td>' + x.S.bag[a] + '</td><td>' + x.S.sc[a] + '</td></tr>').join('') + '</table>',
    hand(x) { const S = x.S, h = S.h[x.me], L = S.ph === 'play' && x.can ? E.plays(h, S.t, S.br, S.k) : null; return h.map((c) => x.card(c, { key: c, cls: L ? (L.includes(c) ? 'ok' : 'dim') : '' })).join(''); },
    acts: (x) => (x.S.ph === 'bid' && x.can ? Array.from({ length: 10 }, (_, i) => ({ k: 'b' + i, t: i ? String(i) : 'ニル', go: i === E.bidding(x.S, x.me, 3) })) : []),
    press(x, k) { if (x.S.ph === 'bid') return k[0] === 'b' ? { move: +k.slice(1) } : { bad: '先に、何回取れそうかを選んでください' }; const c = +k; if (E.ok(x.S, x.me, c)) return { move: c }; const t = x.S.t; return { bad: t.length ? '最初の札と同じマークを出してください' : 'スペードは、だれかが出したあとでないと、1枚目に出せません' }; },
    say(x) { const S = x.S; if (S.ph === 'bid') return x.can ? '何回取れそうですか？（色つきが目安）' : x.names[S.turn] + 'が考えています…'; if (S.last) return x.names[S.last.w] + 'が取りました'; return x.can ? (S.t.length ? 'あなたの番です' : 'あなたから出します') : x.names[S.turn] + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 1500 : S.last ? 1100 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : a.ph === 'bid' ? 'pick' : S.last ? 'collect' : 'place'),
    summary(x) { const S = x.S; if (S.ph !== 'end') return null; return { title: S.deal + 1 + '回目の点', html: '<table class="sumtable"><tr><th></th><th>宣言</th><th>取った</th><th>この回</th><th>合計</th></tr>' + [x.me % 2, 1 - x.me % 2].map((a) => '<tr' + (a === x.me % 2 ? ' class="me"' : '') + '><td>' + team(x, a) + '</td><td>' + nm(S.bid[a]) + '＋' + nm(S.bid[a + 2]) + '</td><td>' + (S.won[a] + S.won[a + 2]) + '回</td><td>' + (S.sum.add[a] > 0 ? '+' : '') + S.sum.add[a] + '</td><td>' + S.sc[a] + '</td></tr>').join('') + '</table>' + (S.sum.pen[0] || S.sum.pen[1] ? '<p style="font-size:13px">バッグが10回たまって、' + [0, 1].filter((a) => S.sum.pen[a]).map((a) => team(x, a)).join('と') + 'から100点引かれました。</p>' : '') }; },
    title2: (r, me) => (r.team === me % 2 ? 'あなたの組の勝ち！' : 'あなたの組の負け…'),
    finalHtml: (r, x) => '<table class="sumtable"><tr><th></th><th>点</th></tr>' + [x.me % 2, 1 - x.me % 2].map((a) => '<tr' + (a === x.me % 2 ? ' class="me"' : '') + '><td>' + team(x, a) + '</td><td>' + r.score[a] + '</td></tr>').join('') + '</table>',
    note: (x) => '向かいの' + x.names[(x.me + 2) % 4] + 'が味方です。先に' + (x.opt.long ? 500 : 200) + '点で勝ち。',
  });
})();
''','.ct-act .ctl-btn { flex: 0 0 auto; min-width: 17%; } #board .sumtable th, #board .sumtable td { padding: 2px 4px; font-size: 12px; } .trick { height: 136px; } .trick .p1, .trick .p3 { top: 37px; }',('trick.js',),'cardtable')

write('ginrummy','ジンラミー','#1f6b52','#cde6da','''
  <p class="goal">手札10枚で<b>組</b>を作り、余った札の点を相手より小さくします。先に100点取ったら勝ちです。</p>
  <h3>組になる形</h3>
  <ul>
    <li>同じ数を3枚か4枚（例：7・7・7）。</li>
    <li>同じマークの続いた数を3枚以上（例：ハートの4・5・6）。Aは、2の下だけにつながります。</li>
  </ul>
  <h3>すすめかた</h3>
  <ol>
    <li>自分の番に、山から1枚引くか、捨て札のいちばん上を取ります。</li>
    <li>いらない札を1枚捨てます。捨て札から取った札は、その番には捨てられません。</li>
    <li>組にならない札の点が<b>10点以下</b>になったら、捨てるときに「ノック」できます。Aは1点、2〜10は数のとおり、J・Q・Kは10点です。</li>
    <li>ノックされた側は、余った札を相手の組につなげて減らせます。自動で、いちばん得な形にします。</li>
  </ol>
  <h3>点の数え方</h3>
  <ul>
    <li>ノックした側の余りが小さければ、その<b>差</b>が点になります。</li>
    <li>余りが0の「ジン」なら、相手の余り＋<b>25点</b>。相手は、つなげて減らせません。</li>
    <li>ノックされた側の余りが、同じか小さければ「アンダーカット」。ノックされた側に、差＋<b>25点</b>が入ります。</li>
    <li>山の残りが2枚になったら、その回は引き分けで、配り直します。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.GinRummy, esc = (t) => String(t).replace(/[&<>"]/g, '');
  const group = (x, k) => k.melds.map((m) => '<span class="mg">' + m.map((c) => x.card(c, { cls: 'mini' })).join('') + '</span>').join('') + (k.rest.length ? '<span class="mg off">' + k.rest.map((c) => x.card(c, { cls: 'mini' })).join('') + '</span>' : '');
  const show = (x) => { const e = x.S.end, q = e.p ^ 1; return '<div class="lay"><p><b>' + esc(x.names[e.p]) + '</b>（' + (e.gin ? 'ジン' : '余り ' + e.k.dead + '点') + '）</p>' + group(x, e.k) + '<p><b>' + esc(x.names[q]) + '</b>（余り ' + e.d.dead + '点）</p>' + group(x, e.d) + (e.d.off && e.d.off.length ? '<p>つなげた札</p><span class="mg">' + e.d.off.map((c) => x.card(c, { cls: 'mini' })).join('') + '</span>' : '') + '</div>'; };
  const res = (x) => { const e = x.S.end; return e.w < 0 ? '山が無くなりました。この回は引き分けです。' : x.names[e.w] + 'に' + e.add + '点（' + (e.gin ? 'ジン' : e.under ? 'アンダーカット' : 'ノック') + '）'; };
  BGCards({
    id: 'ginrummy', en: 'Gin Rummy', title: 'ジンラミー', sub: '10枚の手札で組を作る、2人用トランプの名作。<br />組にならない札の点は、いつも画面に出ます。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい'], unit: '点',
    options: [{ key: 'one', name: '1回勝負', tag: '短め', def: false, desc: '100点まで続けず、1回の勝ち負けで終わります。' }],
    board(x) {
      const S = x.S, o = x.me ^ 1, on = x.can && S.ph !== 'disc', top = S.disc[S.disc.length - 1];
      return '<div class="opp"><div class="seat' + (!x.can && x.phase === 'play' && S.turn === o ? ' on' : '') + '">' + esc(x.names[o]) + '<small>' + S.sc[o] + '点</small></div><div class="backs">' + S.h[o].map(() => x.card(-1, { cls: 'sm' })).join('') + '</div></div>'
        + '<div class="mid"><div>' + (on && S.ph === 'draw' ? '<button class="ct back hot" data-k="st" aria-label="山から引く"></button>' : x.card(-1)) + '<small>山 ' + S.stock.length + '枚</small></div><div>' + (top === undefined ? x.card(-2) : x.card(top, on && !S.only ? { key: 'up', cls: 'hot' } : {})) + '<small>捨て札</small></div></div>'
        + '<div class="opp"><div class="seat' + (x.can ? ' on' : '') + '">あなた<small>' + S.sc[x.me] + '点</small></div><span class="dead">組にならない札 <b>' + E.best(S.h[x.me]).dead + '点</b></span></div>';
    },
    hand(x) { const S = x.S, h = S.h[x.me], k = E.best(h), col = new Map(); k.melds.forEach((m, i) => m.forEach((c) => col.set(c, i % 3))); return k.melds.flat().concat(k.rest).map((c) => x.card(c, { key: c, cls: (x.sel[0] === c ? 'sel' : '') + (col.has(c) ? ' m' + col.get(c) : '') + (c === S.new && x.can ? ' hot' : '') + (c === S.got && x.can ? ' dim' : '') })).join(''); },
    acts(x) {
      const S = x.S; if (!x.can) return []; if (S.ph === 'first') return [{ k: 'up', t: '捨て札を取る', go: true }, { k: 'no', t: '取らない' }]; if (S.ph === 'draw') return [{ k: 'st', t: '山から引く', go: true }].concat(S.only ? [] : [{ k: 'up', t: '捨て札を取る' }]);
      const c = x.sel[0], kn = c !== undefined && E.ok(S, x.me, 'k' + c), d = kn ? E.best(S.h[x.me].filter((y) => y !== c)).dead : 0; return [{ k: 'd', t: 'これを捨てる', go: c !== undefined && !kn, off: c === undefined }, { k: 'k', t: kn ? (d ? '捨ててノック（余り' + d + '点）' : 'ジン！') : 'ノック', go: kn, off: !kn }];
    },
    press(x, k) { const S = x.S; if (k === 'd' || k === 'k') return x.sel.length ? { move: k + x.sel[0] } : null; if (/^\d+$/.test(k)) { if (S.ph !== 'disc') return { bad: S.ph === 'first' ? '捨て札を取るか、選んでください' : '先に、山か捨て札から1枚取ってください' }; if (+k === S.got) return { bad: 'いま取った札は、この番には捨てられません' }; return { sel: x.sel[0] === +k ? [] : [+k] }; } return E.ok(S, x.me, k) ? { move: k } : null; },
    say(x) { const S = x.S; if (S.ph === 'end') return res(x); if (x.can) return S.ph === 'first' ? '最初の1枚を取りますか？' : S.ph === 'draw' ? '1枚取ってください' : '捨てる札を選んでください'; const a = S.act; return (a && a[0] !== x.me ? x.names[a[0]] + (a[1] === 'up' ? 'が捨て札を取りました' : a[1] === 'st' ? 'が山から引きました' : '') : x.names[S.turn] + 'の番です'); },
    hold: (S) => (S.ph === 'end' ? 900 : 0), sound: (a, S, p, m) => (p < 0 ? 'deal' : S.ph === 'end' ? 'collect' : m === 'no' ? 'pick' : m === 'up' || m === 'st' ? 'pick' : 'place'),
    summary: (x) => (x.S.ph === 'end' ? { title: x.S.end.w < 0 ? '引き分け' : res(x), html: (x.S.end.w < 0 ? '<p>山が残り2枚になりました。配り直します。</p>' : show(x)) + '<table class="sumtable"><tr><td>あなた</td><td>' + x.S.sc[x.me] + '点</td></tr><tr><td>' + esc(x.names[x.me ^ 1]) + '</td><td>' + x.S.sc[x.me ^ 1] + '点</td></tr></table>' } : null),
    finalHtml: (r, x, table) => '<p>' + res(x) + '</p>' + show(x) + table(r),
    note: (x) => '色の線が付いた札は、組になっています。' + (x.opt.one ? '1回勝負です。' : '先に100点で勝ち。'), wait: () => 900,
  });
})();
''','''
.opp { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.backs { display: flex; } .backs .ct { margin-left: -8px; }
.mid { display: flex; justify-content: center; gap: 26px; margin: 12px 0; text-align: center; } .mid small { display: block; font-size: 11px; margin-top: 4px; } .mid .ct { width: 58px; font-size: 23px; }
.dead { font-size: 13px; font-weight: 700; } .dead b { font-size: 18px; }
.ct.m0 { border-bottom: 6px solid #1f6b52; } .ct.m1 { border-bottom: 6px solid #2f6fb0; } .ct.m2 { border-bottom: 6px solid #b0672f; }
.lay { text-align: left; font-size: 13px; } .lay p { margin: 6px 0 3px; } .ct.mini { width: 27px; font-size: 12px; border-width: 1.5px; border-radius: 4px; margin: 1px; } .ct.mini svg { margin-top: 1px; }
.mg { display: inline-block; background: #cde6da; border-radius: 6px; padding: 2px; margin: 0 5px 4px 0; } .mg.off { background: #f3d9cf; }
''',(),'cardtable')

write('speed','スピード','#c4541d','#fbdcc4','''
  <p class="goal">自分の札を<b>先に全部</b>出した人が勝ちです。順番はありません。出せる人から、どんどん出します。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>赤い札と黒い札に分けて、26枚ずつ持ちます。手前に4枚、表向きに並べます。</li>
    <li>合図で、まん中の台に1枚ずつめくります。</li>
    <li>台の札より<b>1つ大きいか、1つ小さい</b>札を、手前から出せます。マークは関係ありません。KとAもつながります。</li>
    <li>出したら、あいた所に山から自動で1枚入ります。</li>
    <li>2人とも出せなくなったら、自動で、台にもう1枚ずつめくります。山が無い人は、手前の札が1枚、台に出ます。</li>
  </ol>
  <h3>そうさ</h3>
  <ul>
    <li>手前の札を押すと、出せる台へ飛んでいきます。両方に出せるときは、次につながりやすいほうへ出ます。</li>
    <li>2人が同じ台に出そうとしたときは、早かったほうだけが出せます。</li>
  </ul>
''',r'''
(() => {
  'use strict';
  const E = window.Speed, esc = (t) => String(t).replace(/[&<>"]/g, ''), W = [0, 3000, 1900, 1200, 750];
  BGCards({
    id: 'speed', en: 'Speed', title: 'スピード', sub: '順番なしの早い者勝ち。<br />台の札と1つちがいの数を、どんどん重ねます。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい', '最強'], unit: '残り', live: true, wait: (l) => W[l] * (0.7 + Math.random() * 0.6),
    options: [{ key: 'hint', name: '出せる札を光らせる', tag: 'はじめての人向け', def: true, desc: '出せる札に緑の枠を付けます。慣れたら切ると、目の速さの勝負になります。' }],
    board(x) {
      const S = x.S, o = x.me ^ 1, row = (p) => S.f[p].map((c) => x.card(c < 0 ? -2 : c)).join('');
      return '<div class="sp"><div class="seat">' + esc(x.names[o]) + '<small>残り ' + E.left(S, o) + '枚</small></div><div class="r4">' + row(o) + '</div></div><div class="mid">' + [0, 1].map((k) => { const i = x.me ? 1 - k : k; return x.card(S.c[i] < 0 ? -1 : S.c[i], { cls: S.by[i] === x.me ? 'ok' : S.by[i] === o ? 'hot' : '' }); }).join('') + '</div><div class="sp"><div class="seat on">あなた<small>残り ' + E.left(S, x.me) + '枚</small></div><div class="pil">' + (S.pile[x.me].length ? x.card(-1, { cls: 'sm' }) + ' 山 ' + S.pile[x.me].length + '枚' : '山は、もうありません') + '</div></div>';
    },
    hand(x) { const L = new Set(x.phase === 'play' ? E.list(x.S, x.me).map((m) => m >> 1) : []); return x.S.f[x.me].map((c, i) => (c < 0 ? x.card(-2) : x.card(c, { key: i, cls: x.opt.hint && L.has(i) ? 'ok' : '' }))).join(''); },
    acts: () => [],
    press(x, k) { const L = E.list(x.S, x.me).filter((m) => m >> 1 === +k); if (!L.length) return { bad: '台の札と、1つちがいの数だけ出せます' }; if (L.length === 1) return { move: L[0] }; const v = (m) => { const T = E.apply(x.S, x.me, m); return E.chain(T.f[x.me], T.c, 3); }; return { move: v(L[0]) >= v(L[1]) ? L[0] : L[1] }; },
    say: (x) => (x.S.c[0] < 0 ? '用意…' : x.can ? '出せる札があります！' : E.auto(x.S) ? '2人とも出せません。せーの…' : '台が変わるのを待っています…'),
    hold: () => 0, sound: (a, S, p, m, me) => (p < 0 ? 'deal' : p === me ? 'place' : 'pick'),
    note: () => '緑の枠はあなた、黄色の枠は相手が出した札です。',
  });
})();
''','''
.sp { display: flex; align-items: center; justify-content: space-between; gap: 8px; } .r4 { display: flex; gap: 4px; } .r4 .ct { width: 46px; }
.mid { display: flex; justify-content: center; gap: 28px; margin: 18px 0; } .mid .ct { width: 84px; font-size: 34px; } .pil { font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 6px; }
.hand { grid-template-columns: repeat(4, 1fr); gap: 8px; } .hand .ct { max-width: 86px; font-size: 31px; }
.ct-act { display: none; }
''',(),'cardtable')
