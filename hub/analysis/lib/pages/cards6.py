import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
HEAD = '''(() => {
  'use strict';
  const E = window.%s, esc = (t) => String(t).replace(/[&<>"]/g, '');
'''
SU = '.su { display: inline-block; width: 14px; height: 14px; vertical-align: -2px; margin: 0 1px; } .su svg { width: 100%; height: 100%; fill: currentColor; } .s1, .s2 { color: #c1352f; }'

write('gunjin', '軍人将棋', '#3f5a3a', '#dbe6cc', '''
  <p class="goal">相手の駒は<b>種類が見えません</b>。ぶつけて、勝ち負けから正体を推理し、<b>総司令部</b>を取れば勝ちです。明治時代からある日本の盤ゲームです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>はじめに、自分の23枚を好きな場所にならべます。2つの駒をタップすると入れかわります。</li>
    <li>かわりばんこに、駒を1つ動かします。相手の陣へは、まん中の2か所の<b>突入口</b>を通って入ります。</li>
    <li>相手の駒がいるマスに入ると、たたかいです。負けた駒が取り除かれ、相打ちなら両方消えます。駒の種類は、相手には教えません。</li>
  </ol>
  <h3>勝ち負け</h3>
  <ul>
    <li>相手の総司令部（いちばん奥のまん中）に、<b>少佐より上</b>の駒が入れば勝ちです。</li>
    <li>相手の動ける駒を全部なくしても勝ちです。</li>
    <li>80手つづけてたたかいが無いときは、引き分けです。</li>
  </ul>
  <h3>動き</h3>
  <ul>
    <li>ふつうの駒：前後左右に1マス。</li>
    <li><b>タンク・騎兵</b>：1マス。前へは2マス進むこともできます。</li>
    <li><b>工兵</b>：前後左右に何マスでも。駒は飛びこせません。</li>
    <li><b>飛行機</b>：前後に何マスでも。駒も境目も飛びこします。左右は1マス。</li>
    <li><b>地雷・軍旗</b>：動けません。</li>
  </ul>
  <h3>強さ</h3>
  <ul>
    <li>大将→中将→少将→大佐→中佐→少佐→大尉→中尉→少尉の順に強く、同じ駒は相打ちです。</li>
    <li><b>飛行機</b>：大将・中将・少将だけに負け、ほかには勝ちます。</li>
    <li><b>タンク</b>：大将・中将・少将・飛行機・工兵に負け、ほかには勝ちます。</li>
    <li><b>騎兵</b>：工兵とスパイにだけ勝ちます。</li>
    <li><b>工兵</b>：タンク・スパイ・地雷に勝ちます。</li>
    <li><b>スパイ</b>：大将にだけ勝ちます。</li>
    <li><b>地雷</b>：飛行機と工兵に負け、ほかとは相打ちです。</li>
    <li><b>軍旗</b>：すぐうしろの味方と同じ強さです。うしろに味方がいなければ、だれにも負けます。</li>
  </ul>
  <h3>ならべ方の決まり</h3>
  <ul>
    <li>突入口に面した2マスに、地雷と軍旗は置けません。軍旗は、いちばん奥の列にも置けません。</li>
    <li>強さや動きは地方やメーカーでちがいます。このサイトでは、23枚型の広く知られた決まりを使っています。</li>
  </ul>
''', HEAD % 'Gunjin' + '''
  const N = E.NAME, short = ['大将', '中将', '少将', '大佐', '中佐', '少佐', '大尉', '中尉', '少尉', '飛行機', 'タンク', '騎兵', '工兵', 'スパイ', '地雷', '軍旗'], P = E.NP;
  let lay = null, laySeed = null; const mine = (x) => { if (laySeed !== x.opt.seed) { laySeed = x.opt.seed; lay = E.layout(); } return lay; };
  const bits = (m) => N.map((_, k) => k).filter((k) => m >> k & 1), cls = (t) => (t < 3 ? 'g1' : t < 6 ? 'g2' : t < 9 ? 'g3' : t < 14 ? 'g4' : 'g5');
  /** 見える駒なら種類、相手の駒なら裏。種類が1つにしぼれたら、うすく出す */
  function face(x, i) { const S = x.S, own = Math.floor(i / P) === x.me; if (own || x.phase === 'over') return { t: short[S.ty[i]], c: (own ? 'my ' : 'en open ') + cls(S.ty[i]), a: (own ? '自分の' : '相手の') + N[S.ty[i]] }; const k = x.opt.hint ? bits(S.cand[i]) : []; return { t: k.length === 1 ? short[k[0]] + '?' : S.mv[i] ? '・' : '', c: 'en' + (k.length === 1 ? ' kn' : ''), a: '相手の駒' }; }
  const cellBtn = (key, f, more, wide) => '<button data-k="' + key + '" aria-label="' + f.a + '" class="gc ' + (wide ? 'hq ' : '') + more + '">' + (f.t !== undefined ? '<span class="gp ' + f.c + '">' + f.t + '</span>' : f.w || '') + '</button>';
  const gates = '<div class="riv"><i></i><b>突入口</b><i></i><i></i><b>突入口</b><i></i></div>';
  function grid(x) {
    const S = x.S, me = x.me, L = S.last, sel = x.sel[0] !== undefined && x.sel[0][0] !== 'i' ? +x.sel[0] : -1, to = sel >= 0 && S.b[sel] >= 0 ? E.reach(S.b, S.ty[S.b[sel]], sel, me) : []; let h = '';
    for (let r = 0; r < 8; r++) { h += '<div class="gr">'; for (let c = 0; c < 6; c++) { const R = me ? 7 - r : r, C = me ? 5 - c : c, end = r === 0 || r === 7; if (end && c === 3) continue; const q = E.cid(R, C), i = S.b[q], m = (q === sel || (i >= 0 && x.sel[0] === 'i' + i) ? ' sel' : '') + (to.includes(q) ? (i >= 0 ? ' hit' : ' to') : '') + (L && (L.to === q || L.f === q) ? ' lt' : ''); h += cellBtn(q, i >= 0 ? face(x, i) : { a: '空いたマス', w: end && c === 2 ? '<small>総司令部</small>' : '' }, m, end && c === 2); } h += '</div>' + (r === 3 ? gates : ''); }
    return h;
  }
  function setup(x) { const a = mine(x), S = x.S, done = S.set[x.me]; let h = '<p class="cap">あなたの陣（上が前線）</p><div class="riv"><i></i><b>突入口</b><i></i><i></i><b>突入口</b><i></i></div>', k = 0; for (let r = 0; r < 4; r++) { h += '<div class="gr">'; for (let c = 0; c < 6; c++) { if (r === 3 && c === 3) continue; const i = k++, t = done ? S.ty[x.me * P + i] : a[i]; h += cellBtn('s' + i, { t: short[t], c: 'my ' + cls(t), a: N[t] }, x.sel[0] === 's' + i ? ' sel' : '', r === 3 && c === 2); } h += '</div>'; } return h; }
  const lost = (x, p) => { const S = x.S, o = []; for (let i = p * P; i < p * P + P; i++) if (S.at[i] < 0) o.push(S.ty[i]); return o.sort((a, b) => a - b); };
  const kn = (x, i) => { const k = bits(x.S.cand[i]); return k.length > 9 ? 'まだほとんど分かりません' + (k.includes(E.MINE) ? '' : '（動く駒です）') : k.map((t) => N[t]).join('・') + (k.length > 1 ? ' のどれか' : ' です'); };
  const bat = (x) => { const S = x.S, L = S.last; if (!L || L.r === null) return ''; const a = L.p === x.me, i = a ? L.a : L.d, w = L.r === 0 ? '相打ち' : (L.r > 0) === a ? '勝ち' : '負け'; return (a ? 'こちらの' : '相手が') + (a ? N[S.ty[i]] + 'で攻めて、' : 'こちらの' + N[S.ty[i]] + 'に攻めて、') + w; };
  BGCards({
    id: 'gunjin', en: 'Gunjin Shogi', title: '軍人将棋', sub: '相手の駒は見えない。ぶつけて、正体を推理する。<br />勝ち負けはコンピューターが見てくれるので、2人だけで遊べます。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい'], unit: '残った駒',
    options: [{ key: 'hint', name: '推理を手伝う', tag: 'おすすめ', def: true, desc: '相手の駒をタップすると、いままでの動きと勝ち負けから、ありえる種類を出します。1つにしぼれた駒には、名前が出ます。' }],
    board: (x) => (x.S.ph === 'set' && x.phase !== 'over' ? setup(x) : '<p class="cap">相手の失った駒 <b>' + lost(x, x.me ^ 1).length + '</b>枚</p><div class="gb">' + grid(x) + '</div><p class="cap ls">あなたの失った駒 ' + (lost(x, x.me).map((t) => '<span>' + short[t] + '</span>').join('') || 'なし') + '</p>'),
    hand: () => '', acts: (x) => (x.S.ph === 'set' && x.can ? [{ k: 'mix', t: 'おまかせでならべる' }, { k: 'go', t: 'この形で始める', go: true }] : []),
    press(x, k) {
      const S = x.S, me = x.me;
      if (S.ph === 'set') { const a = mine(x); if (k === 'mix') { lay = E.layout(); return { sel: [] }; } if (k === 'go') return { move: a.slice() }; if (k[0] !== 's') return null; const i = +k.slice(1); if (x.sel[0] === undefined) return { sel: [k] }; const j = +x.sel[0].slice(1); if (i === j) return { sel: [] }; const b = a.slice(); [b[i], b[j]] = [b[j], b[i]]; if (!E.good(b)) return { bad: [b[1], b[4]].some((t) => t >= E.MINE) ? '突入口の前に、地雷と軍旗は置けません' : '軍旗は、いちばん奥の列に置けません' }; lay = b; return { sel: [] }; }
      const c = +k, i = S.b[c], own = i >= 0 && Math.floor(i / P) === me, from = x.sel[0] !== undefined && x.sel[0][0] !== 'i' ? +x.sel[0] : -1;
      if (from >= 0 && from !== c && E.ok(S, me, from * 48 + c)) return { move: from * 48 + c }; if (from === c) return { sel: [] };
      if (own) return E.reach(S.b, S.ty[i], c, me).length ? { sel: [k] } : { bad: S.ty[i] >= E.MINE ? N[S.ty[i]] + 'は動けません' : 'その駒は、いま動ける所がありません' }; if (i >= 0 && x.opt.hint) return { sel: x.sel[0] === 'i' + i ? [] : ['i' + i] }; return { bad: from >= 0 ? 'そこへは動けません' : '自分の駒をタップしてください' };
    },
    say(x) {
      const S = x.S; if (S.ph === 'set') return x.can ? (x.sel.length ? '入れかえる相手の駒をタップ' : '駒をならべてください') : '相手がならべています…'; if (x.sel[0] && x.sel[0][0] === 'i') return 'その駒は、' + kn(x, +x.sel[0].slice(1)); const b = bat(x); if (x.holding || S.end) return b || '…';
      return x.can ? (x.sel.length ? '行き先をタップしてください' : (b ? b + '。' : '') + 'あなたの番です') : (b ? b + '。' : '') + x.names[S.turn] + 'の番です';
    },
    hold: (S, was) => (S.end ? 1500 : S.last && S.last.r !== null && S.n !== was.n ? 1100 : 0), sound: (a, S, p, m, me) => { const L = S.last; return S.ph === 'set' ? 'pick' : a.ph === 'set' ? 'deal' : !L || L.r === null ? 'place' : (L.r > 0) === (L.p === me) && L.r ? 'collect' : 'bad'; }, wait: () => 550,
    finalHtml: (r, x, table) => '<p>' + ({ hq: r.rank[x.me] === 0 ? '相手の総司令部を取りました。' : '総司令部を取られました。', dead: r.rank[x.me] === 0 && x.S.end.w >= 0 ? '相手の動ける駒が無くなりました。' : x.S.end.w < 0 ? 'おたがいに、動ける駒が無くなりました。' : '動ける駒が無くなりました。', stuck: '動かせる駒が無くなりました。', long: '長いあいだ、たたかいがありませんでした。' }[x.S.end.why]) + x.S.n + '手でした。</p>' + table(r),
    note: (x) => (x.S.ph === 'set' ? '2つの駒をタップすると、場所が入れかわります。' : x.opt.hint ? '相手の駒をタップすると、分かっていることが出ます。・は、動いたことのある駒です。' : '自分の駒をタップしてから、行き先をタップします。'),
  });
})();
''', '''.gr { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3px; margin-bottom: 3px; } .gc { height: 44px; padding: 0; border: 1.5px solid rgba(74, 53, 36, .55); border-radius: 6px; background: #f4ecd4; font-family: inherit; color: #4a3524; position: relative; cursor: pointer; min-width: 0; } .gc.hq { grid-column: span 2; background: #f0d58c; } .gc small { font-size: 11px; font-weight: 700; opacity: .75; }
.gp { position: absolute; inset: 2px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 900; border-radius: 5px; border: 1.5px solid #4a3524; background: #fffaf0; white-space: nowrap; } .gp.g1 { background: #ffd9a8; } .gp.g2 { background: #ffeebc; } .gp.g4 { background: #d6e8f5; } .gp.g5 { background: #e4dcef; } .gp.en { background: #7a4038; color: #fff; } .gp.en.kn { background: #96584c; font-size: 12px; } .gp.en.open { background: #7a4038; }
.gc.sel { box-shadow: 0 0 0 3px #f0b429; } .gc.lt { background: #ffe27a; } .gc.to::after { content: ''; position: absolute; left: 50%; top: 50%; width: 13px; height: 13px; margin: -6.5px; border-radius: 50%; background: #1f6b4f; } .gc.hit { box-shadow: 0 0 0 3px #b3261e; } .riv { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3px; margin: 1px 0 4px; } .riv i { background: #6a7f95; border-radius: 4px; height: 18px; } .riv b { font-size: 11px; text-align: center; line-height: 18px; background: #f4ecd4; border-radius: 4px; color: #4a3524; white-space: nowrap; overflow: hidden; }
.cap { margin: 2px 2px 7px; font-size: 12px; font-weight: 700; } .cap.ls { margin: 6px 2px 0; line-height: 1.9; min-height: 22px; } .cap.ls span { display: inline-block; background: #fffaf0; border: 1px solid #4a3524; border-radius: 4px; padding: 0 4px; margin-right: 3px; font-size: 11px; line-height: 17px; } @media (max-width: 359px) { .gp { font-size: 11px; letter-spacing: -.4px; } .riv b { font-size: 10px; } }''', base='cardtable')

import re
D = os.path.dirname(os.path.abspath(__file__)); C5 = open(D + '/cards5.py').read(); H5 = re.search(r"HEAD = r'''(.*?)'''", C5, re.S).group(1); CROSS = re.search(r"CROSS = r'''(.*?)'''", open(D + '/cards3.py').read(), re.S).group(1)
def head(n): return "(() => {\n  'use strict';\n  const E = window.%s;" % n + H5
LV3 = "levels: ['よわい', 'ふつう', 'つよい']"
XS = ' @media (max-width: 359px) { .cross .seat { min-width: 0; padding: 3px 4px; font-size: 11px; } }'

write('ohhell', 'オー・ヘル', '#8a3b2e', '#f4d9cf', '''
  <p class="goal">何回取れるかを先に言って、<b>ぴったり当てる</b>トランプです。取りすぎても、足りなくても0点です。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人で遊びます。1回目は7枚ずつ、2回目は6枚…と、配る枚数が1枚ずつへります。全部で7回です。</li>
    <li>配ったあと、山のいちばん上をめくります。そのマークが<b>切り札</b>です。</li>
    <li>親の左どなりから順に、「何回取るか」を宣言します。</li>
    <li>1枚ずつ出します。最初の札と<b>同じマーク</b>があれば、必ず出します。無ければ何でも出せます。</li>
    <li>切り札が出ていれば、いちばん強い切り札。出ていなければ、最初のマークでいちばん強い札の人が取り、次に出します。</li>
  </ol>
  <h3>点</h3>
  <ul>
    <li>宣言ぴったりなら、<b>10点＋取った回数</b>。外れたら0点です。0回と言って1回も取らなければ、10点です。</li>
    <li>強さは A・K・Q・J・10…2 の順です。</li>
  </ul>
  <h3>親の決まり</h3>
  <ul>
    <li>最後に言う親は、4人の合計が<b>配った枚数と同じになる数</b>を言えません。だから、必ずだれかが外れます。</li>
  </ul>
  <h3>設定</h3>
  <ul>
    <li><b>13回勝負</b>：7枚から1枚までへらしたあと、7枚までふやします。</li>
    <li><b>親もどの数でも言える</b>：上の「親の決まり」を使いません。</li>
  </ul>
''', head('OhHell') + CROSS + '''
  const bd = (S, p) => (S.bid[p] === null ? 'まだ' : S.ph === 'bid' ? S.bid[p] + '回と宣言' : S.won[p] + '／' + S.bid[p] + '回'), tab = (x) => { const S = x.S; return '<table class="sumtable"><tr><th></th><th>宣言</th><th>取った</th><th>点</th><th>合計</th></tr>' + [0, 1, 2, 3].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + S.bid[p] + '</td><td>' + S.won[p] + '</td><td>' + (S.sum.add[p] ? '+' + S.sum.add[p] : '0') + '</td><td>' + S.sc[p] + '</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'ohhell', en: 'Oh Hell', title: 'オー・ヘル', sub: '何回取れるか、ぴったり当てる。取りすぎても0点。<br />人の宣言をくずす楽しさもある、4人のトランプです。',
    engine: E, ''' + LV3 + ''',
    options: [{ key: 'long', name: '13回勝負', tag: '長めの勝負', def: false, desc: '7枚→1枚→7枚と、13回遊びます。切ると、7枚→1枚の7回です。' }, { key: 'free', name: '親もどの数でも言える', tag: '昔の決まり', def: false, desc: '最後に宣言する人も、好きな数を言えます。全員が当たることもあります。' }],
    board: (x) => { const S = x.S, sum = S.bid.reduce((a, b) => a + (b || 0), 0); return cross(x, (p) => (S.d === p ? '親・' : '') + bd(S, p) + '<br />' + S.sc[p] + '点') + '<div class="inf"><span>切り札 ' + ico(x, S.tr) + '<b>' + SN[S.tr] + '</b></span><span>宣言の合計 <b>' + sum + '</b>／' + S.k + '</span><span><b>' + (S.deal + 1) + '</b>／' + E.sizes(x.opt).length + '回目</span></div>'; },
    hand(x) { const S = x.S, h = S.h[x.me], L = S.ph === 'play' && x.can ? E.plays(h, S.t) : null; return h.map((c) => x.card(c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : '') + (E.su(c) === S.tr ? ' tp' : '') })).join(''); },
    acts: (x) => { if (!(x.can && x.S.ph === 'bid')) return []; const B = E.bids(x.S); return Array.from({ length: x.S.k + 1 }, (_, b) => ({ k: 'b' + b, t: b + '回', off: !B.includes(b) })); },
    press: (x, k) => { const m = k[0] === 'b' ? +k.slice(1) : +k; if (x.S.ph === 'bid' && k[0] !== 'b') return { bad: '先に、何回取るかを下のボタンでえらんでください' }; return E.ok(x.S, x.me, m) ? { move: m } : { bad: '最初の札と同じマークを出してください' }; },
    say(x) { const S = x.S; if (S.last) return who(x, S.last.w) + 'が取りました'; if (S.ph === 'bid') return x.can ? '何回取れそうですか？' : x.names[S.turn] + 'が宣言を考えています'; const n = S.bid[x.me] - S.won[x.me]; return x.can ? (n > 0 ? 'あと' + n + '回取ります' : n === 0 ? 'もう取らないようにします' : '取りすぎました。人のじゃまをしましょう') : x.names[S.turn] + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 1700 : S.last ? 1100 : 0), sound: (a, S, p) => (p < 0 ? 'deal' : a.ph === 'bid' ? 'pick' : S.last ? 'collect' : 'place'), wait: (l, S) => (S.ph === 'bid' ? 750 : 620),
    summary: (x) => (x.S.ph === 'end' ? { title: x.S.sum.add[x.me] ? 'ぴったり！ +' + x.S.sum.add[x.me] + '点' : '外れました…0点', html: tab(x) } : null), finalHtml: (r, x, table) => tab(x) + table(r),
    note: (x) => (x.S.ph === 'bid' && x.S.bid.filter((b) => b !== null).length === 3 && !x.opt.free && x.can ? 'あなたは親なので、合計が' + x.S.k + 'になる数は言えません。' : 'ぴったりなら10点＋取った回数。下が太い札は、切り札です。'),
  });
})();
''', SU + '.trick { height: 136px; } .trick .p1, .trick .p3 { top: 37px; } .inf { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; font-size: 13px; font-weight: 700; margin-top: 8px; } .inf b { font-size: 15px; } .ct.tp { border-bottom: 6px solid #8a3b2e; } #acts .ctl-btn { flex: 1 0 21%; }' + XS, ('trick.js',), 'cardtable')

write('durak', 'ドゥラーク', '#234e70', '#d2e2ee', '''
  <p class="goal">ロシアでいちばん遊ばれているトランプです。<b>最後まで札を持っていた1人</b>が負け。負けた人が「ドゥラーク（おばかさん）」です。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>36枚（6〜A）を使い、4人に6枚ずつ配ります。山のいちばん下の1枚を表にし、そのマークを<b>切り札</b>にします。</li>
    <li>いちばん小さい切り札を持つ人が、左どなりの人を<b>攻めます</b>。札を1枚出します。</li>
    <li>守る人は、<b>同じマークの強い札</b>か、<b>切り札</b>を重ねて受けます。</li>
    <li>受けきると、攻める側は<b>場に出ている数と同じ数</b>の札を投げ足せます。攻めた人だけでなく、ほかの人も足せます。</li>
    <li>だれも足さなくなれば、守りの成功です。場の札は捨てられ、守った人が次に攻めます。</li>
    <li>受けられないときは、場の札を<b>全部引き取ります</b>。その人は攻められず、次の人の番になります。</li>
  </ol>
  <h3>こまかい決まり</h3>
  <ul>
    <li>1回の攻めは6枚まで。守る人の手札の枚数をこえて攻めることもできません。</li>
    <li>1回終わるごとに、攻めた人から順に、手札が6枚になるまで山から引きます。守った人は最後です。</li>
    <li>山が無くなったあと、手札を使いきった人から上がりです。</li>
    <li>山が無くなったあと、だれも守りきれずに引き取りが12回続いたら、そこで終わり。札のいちばん多い人の負けです。</li>
    <li>強さは A・K・Q・J・10・9・8・7・6 の順です。</li>
  </ul>
  <h3>コツ</h3>
  <ul>
    <li>はじめのうちは弱い札から攻め、切り札は最後の勝負まで取っておきます。</li>
    <li>高い切り札を使うくらいなら、<b>わざと引き取る</b>のも手です。</li>
  </ul>
  <h3>点（3回勝負のとき）</h3>
  <ul>
    <li>上がった順に3点・2点・1点・0点です。</li>
  </ul>
''', head('Durak') + '''
  const place = ['1番に上がり', '2番に上がり', '3番に上がり'], fool = (x) => { const f = x.S.sum.fool; return (x.S.sum.stall ? '引き取りが12回続いたので、札の多い人の負けです。' : '') + (f < 0 ? '同時に無くなったので、負けはいません。' : f === x.me ? 'あなたがドゥラークです。' : esc(x.names[f]) + 'がドゥラークです。'); };
  const seat = (x, p) => { const S = x.S, n = S.h[p].length, o = S.out[p] >= 0, r = !o ? '' : place[S.out.filter((v) => v >= 0 && v < S.out[p]).length]; return '<div class="seat' + on(x, p) + (p === S.d && S.ph !== 'end' ? ' df' : '') + '">' + esc(x.names[p]) + '<small>' + (o ? r : (p === S.d ? '守り' : p === S.a ? '攻め' : '') + ' ' + n + '枚') + (E.rounds(x.opt) > 1 ? '・' + S.sc[p] + '点' : '') + '</small>' + (o ? '' : '<div class="bk">' + Array.from({ length: Math.min(n, 9) }, () => '<i></i>').join('') + '</div>') + '</div>'; };
  const tbl = (x) => { const S = x.S, T = S.last ? S.last.tb : S.tb; return '<div class="tb">' + T.map(([a, d]) => '<div class="pr">' + x.card(a) + (d >= 0 ? x.card(d, { cls: 'dd' }) : '') + '</div>').join('') + (T.length ? '' : '<p class="tip">場に札はありません</p>') + '</div>'; };
  const res = (x) => { const S = x.S; return '<p>' + fool(x) + '</p><table class="sumtable"><tr><th></th><th>この回</th>' + (E.rounds(x.opt) > 1 ? '<th>点</th><th>合計</th>' : '') + '</tr>' + [0, 1, 2, 3].sort((a, b) => S.sum.r[a] - S.sum.r[b]).map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + (S.sum.fool === p ? 'ドゥラーク' : place[S.sum.r[p]] || '上がり') + '</td>' + (E.rounds(x.opt) > 1 ? '<td>' + S.sum.add[p] + '</td><td>' + S.sc[p] + '</td>' : '') + '</tr>').join('') + '</table>'; };
  BGCards({
    id: 'durak', en: 'Durak', title: 'ドゥラーク', sub: '勝つのは3人、負けるのは1人。攻めて、受けて、押しつける。<br />ロシアの家庭の定番トランプです。',
    engine: E, ''' + LV3 + ''',
    options: [{ key: 'three', name: '3回勝負', tag: '長めの勝負', def: false, desc: '3回遊んで、上がった順の点（3・2・1・0点）の合計で競います。' }],
    board: (x) => { const S = x.S; return '<div class="fr">' + others(x).map((p) => seat(x, p)).join('') + '</div><div class="mid"><div class="dk"><span class="sp">' + (S.pile.length ? x.card(S.up) + (S.pile.length > 1 ? '<b>' + S.pile.length + '枚</b>' : '<b>最後</b>') : '<span class="none">山なし</span>') + '</span><small>切り札 ' + ico(x, S.tr) + '</small></div>' + tbl(x) + '</div>' + seat(x, x.me); },
    hand(x) { const S = x.S, L = x.can ? E.legal(S, x.me) : null; return S.h[x.me].map((c) => x.card(c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : '') + (E.su(c) === S.tr ? ' tp' : '') })).join(''); },
    acts: (x) => (!x.can || x.S.ph === 'atk' ? [] : x.S.ph === 'def' ? [{ k: 'g', t: '引き取る（' + x.S.tb.flat().filter((c) => c >= 0).length + '枚）' }] : [{ k: 'p', t: 'もう出さない', go: true }]),
    press: (x, k) => { const m = k === 'g' || k === 'p' ? k : +k; return E.ok(x.S, x.me, m) ? { move: m } : { bad: x.S.ph === 'def' ? '同じマークの強い札か、切り札で受けてください' : '場に出ている数と同じ数だけ、足せます' }; },
    say(x) {
      const S = x.S, d = who(x, S.d); if (S.last) return who(x, S.last.d) + (S.last.took ? 'が' + S.last.n + '枚引き取りました' : 'が守りきりました'); if (S.ph === 'end') return '勝負がつきました';
      if (!x.can) return x.names[S.turn] + (S.ph === 'def' ? 'が受けています' : S.ph === 'atk' ? 'が' + d + 'を攻めます' : 'が投げ足しを考えています'); return S.ph === 'atk' ? d + 'を攻めてください' : S.ph === 'def' ? '受けるか、引き取るか' : S.ph === 'more' ? d + 'は引き取ります。まだ足せます' : '投げ足しますか？';
    },
    hold: (S) => (S.ph === 'end' ? 1800 : S.last ? 1300 : 0), sound: (a, S, p, m) => (m === 'next' ? 'deal' : m === 'p' ? 'pick' : S.last ? 'collect' : 'place'), wait: () => 700,
    title2: (r, me) => (r.rank[me] === 0 ? 'あなたの勝ち！' : r.rank[me] === 3 ? 'あなたがドゥラーク…' : r.rank[me] + 1 + '位でした'),
    summary: (x) => (x.S.ph === 'end' ? { title: x.S.deal + 1 + '回目の結果', html: res(x) } : null), finalHtml: (r, x) => res(x),
    note: (x) => '最後まで札を持っていた人が負けです。下が太い札は、切り札です。',
  });
})();
''', SU + '.fr { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; } .seat { min-width: 0; padding: 4px 2px; } .seat.df { border-color: #c1352f; border-width: 3px; } .bk { display: flex; justify-content: center; margin-top: 3px; height: 13px; } .bk i { width: 9px; height: 12px; border-radius: 2px; border: 1px solid #4a3524; background: #234e70; margin-left: -3px; } .mid { display: flex; gap: 8px; margin: 8px 0; padding: 8px; border-radius: 12px; background: rgba(35, 78, 112, .12); min-height: 172px; } .dk { width: 54px; flex: none; text-align: center; } .dk .ct { width: 46px; } .dk small { display: block; font-size: 11px; font-weight: 700; margin-top: 4px; } .dk .sp b { display: block; font-size: 12px; } .dk .none { font-size: 11px; display: block; padding: 18px 0; } .tb { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px 4px; align-content: start; justify-items: center; } .tb .tip { grid-column: 1 / -1; font-size: 12px; margin-top: 40px; } .pr { position: relative; width: 58px; height: 76px; } .pr .ct { width: 42px; position: absolute; left: 0; top: 0; } .pr .ct.dd { left: 15px; top: 14px; } .ct.tp { border-bottom: 6px solid #234e70; } @media (max-width: 359px) { .pr { width: 50px; } .pr .ct { width: 37px; font-size: 15px; } .dk { width: 46px; } .dk .ct { width: 40px; } }', ('trick.js',), 'cardtable')

write('sixtysix', 'シックスティシックス', '#6a2f6b', '#ecd6ec', '''
  <p class="goal">札の点を集めて、先に<b>66点</b>に届いたほうの勝ち。ドイツの2人用トランプです。その点で<b>7点</b>を先に取れば、対局の勝ちです。</p>
  <h3>札の点と強さ</h3>
  <ul>
    <li>9〜Aの24枚を使います。強い順に、<b>A 11点・10 10点・K 4点・Q 3点・J 2点・9 0点</b>。10がKより強いところに注意してください。</li>
  </ul>
  <h3>すすめかた</h3>
  <ol>
    <li>6枚ずつ配り、次の1枚を表にします。そのマークが<b>切り札</b>です。</li>
    <li>1人が1枚出し、もう1人が1枚出します。同じマークなら強いほう、切り札ならマークがちがっても勝ちです。</li>
    <li>山があるうちは、<b>何を出してもかまいません</b>。取った人から順に、山から1枚ずつ引きます。</li>
    <li>山が無くなったら、同じマークを出し、<b>勝てるなら勝つ</b>札を出します。同じマークが無ければ切り札を出します。</li>
    <li>66点に届いたら、そこで勝ちです。最後まで打ったときは、最後に取った人に10点が足されます。</li>
  </ol>
  <h3>できること</h3>
  <ul>
    <li><b>20と40</b>：自分から出すときに、同じマークのKとQを持っていて、その1枚を出すと20点（切り札なら40点）もらえます。1回も取っていないうちは、点になりません。山が無くなるか、閉じたあとはできません。</li>
    <li><b>9の取りかえ</b>：1回でも取ったあと、自分から出す番なら、切り札の9を表の切り札と取りかえられます。</li>
    <li><b>山を閉じる</b>：自分から出す番に、山をもう使わないことにできます。すぐに「山が無くなったあと」の決まりになります。66点に届かなければ、相手に2点（閉じたとき相手が1回も取っていなければ3点）が入ります。</li>
  </ul>
  <h3>勝ちの点</h3>
  <ul>
    <li>相手が33点以上なら1点、33点に届いていなければ2点、1回も取っていなければ3点です。</li>
    <li>65点ずつで終わったときは、どちらにも点は入りません。</li>
  </ul>
''', head('SixtySix') + '''
  const pts = (x, p) => { const S = x.S; return S.won[p] ? E.eff(S, p) : S.mar[p]; }, wy = (x) => { const s = x.S.sum, w = s.w === x.me ? 'あなた' : '相手', l = s.w === x.me ? '相手' : 'あなた'; return s.why === 'even' ? '65点ずつで、引き分けです。' : s.why === 'fail' ? l + 'が山を閉じましたが、66点に届きませんでした。' : w + 'が66点に届きました。'; };
  const res = (x) => { const S = x.S, s = S.sum, o = x.me ^ 1; return '<p>' + wy(x) + '</p><table class="sumtable"><tr><th></th><th>札の点</th><th>この回</th><th>合計</th></tr>' + [x.me, o].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + s.pt[p] + '</td><td>' + (s.w === p ? '+' + s.v : '0') + '</td><td>' + S.sc[p] + '</td></tr>').join('') + '</table>'; };
  const bar = (x, p) => { const v = pts(x, p); return '<div class="br" aria-label="' + v + '点"><i style="width:' + Math.min(100, v / 66 * 100) + '%"></i><b>' + v + '</b></div>'; };
  const seat = (x, p) => { const S = x.S; return '<div class="se' + on(x, p) + '"><b>' + esc(x.names[p]) + '</b><small>' + S.sc[p] + '／' + E.goal(x.opt) + '点・取った ' + S.won[p] + '回</small>' + bar(x, p) + (S.mar[p] && !S.won[p] ? '<small>1回取るまでは0点</small>' : '') + '</div>'; };
  BGCards({
    id: 'sixtysix', en: 'Sixty-Six', title: 'シックスティシックス', sub: '66点を先に集める、2人だけのかけひき。<br />「山を閉じる」決断が、このゲームの見せ場です。',
    engine: E, ''' + LV3 + ''', unit: '点',
    options: [{ key: 'short', name: '3点先取', tag: '短めの勝負', def: false, desc: '7点ではなく、3点を先に取ったほうの勝ちにします。' }],
    board: (x) => { const S = x.S, o = x.me ^ 1, t = S.last ? S.last.t : S.t, w = S.last ? S.last.w : -1, at = (p) => { const z = t.find((y) => y[0] === p); return z ? x.card(z[1], { cls: p === w ? 'hot' : '' }) : x.card(null); }; return seat(x, o) + '<div class="oh">' + S.h[o].map(() => x.card(-1, { cls: 'sm' })).join('') + '</div><div class="mid"><div class="dk">' + (S.pile.length ? x.card(S.up, { cls: S.cl >= 0 ? 'shut' : '' }) + '<small>' + (S.cl >= 0 ? '山は閉じました' : '山 ' + S.pile.length + '枚') + '</small>' : '<small class="em">山なし</small>') + '<small>切り札 ' + ico(x, S.tr) + '</small></div><div class="tk"><div><small>' + esc(x.names[o]) + '</small>' + at(o) + '</div><div><small>あなた</small>' + at(x.me) + '</div></div></div>' + seat(x, x.me); },
    hand(x) { const S = x.S, L = x.can ? E.legal(S, x.me) : null; return S.h[x.me].map((c) => x.card(c, { key: c, cls: (L ? (L.includes(c) ? 'ok' : 'dim') : '') + (E.su(c) === S.tr ? ' tp' : '') + (L && E.pair(S, x.me, c) ? ' mr' : '') })).join(''); },
    acts: (x) => { const S = x.S; if (!x.can || S.t.length) return []; const o = []; if (E.canX(S, x.me)) o.push({ k: 'x', t: '9を取りかえる', go: true }); if (E.canC(S)) o.push({ k: 'c', t: x.sel[0] === 'c' ? 'もう一度押すと閉じます' : '山を閉じる' }); return o; },
    press: (x, k) => { if (k === 'c' && x.sel[0] !== 'c') return { sel: ['c'] }; const m = k === 'c' || k === 'x' ? k : +k; return E.ok(x.S, x.me, m) ? { move: m } : { bad: '同じマークで勝てる札を出します。無ければ同じマーク、それも無ければ切り札です' }; },
    say(x) {
      const S = x.S, a = S.act, A = a ? who(x, a.p) + (a.b ? 'が' + a.b + 'を言いました！' : a.x !== undefined ? 'が切り札の9を取りかえました' : 'が山を閉じました！') : ''; if (S.last) return who(x, S.last.w) + 'が取りました'; if (S.ph === 'end') return wy(x); if (x.sel[0] === 'c') return '閉じると、もう山から引けません';
      return (A ? A + ' ' : '') + (x.can ? (S.t.length ? 'あなたの番です' : 'あなたから出します') : x.names[S.turn] + 'の番です');
    },
    hold: (S) => (S.ph === 'end' ? 1800 : S.last ? 1100 : S.act && S.act.c ? 1000 : 0), sound: (a, S, p, m) => (m === 'next' ? 'deal' : m === 'c' || m === 'x' ? 'pick' : S.last ? 'collect' : 'place'), wait: () => 750,
    summary: (x) => (x.S.ph === 'end' ? { title: x.S.sum.w < 0 ? '引き分け' : x.S.sum.w === x.me ? 'あなたに' + x.S.sum.v + '点！' : '相手に' + x.S.sum.v + '点', html: res(x) } : null), finalHtml: (r, x) => res(x),
    note: (x) => (E.strict(x.S) ? 'いまは、同じマークで勝てる札があれば、必ず出します。' : '山があるうちは、何を出してもかまいません。★の札を出すと20か40がつきます。'),
  });
})();
''', SU + '.se { background: #fffaf0; border: 2px solid #4a3524; border-radius: 10px; padding: 5px 10px; font-size: 13px; } .se.on { background: #ffd273; } .se small { font-size: 11px; font-weight: 700; margin-left: 8px; } .br { position: relative; height: 18px; margin-top: 4px; border: 1.5px solid #4a3524; border-radius: 9px; background: #fff; overflow: hidden; } .br i { position: absolute; left: 0; top: 0; bottom: 0; background: #c99bca; } .br b { position: absolute; left: 0; right: 0; text-align: center; font-size: 12px; line-height: 15px; } .oh { display: flex; gap: 4px; justify-content: center; margin: 7px 0; min-height: 31px; } .mid { display: flex; gap: 10px; margin: 0 0 8px; padding: 8px; border-radius: 12px; background: rgba(106, 47, 107, .12); min-height: 118px; } .dk { width: 82px; text-align: center; } .dk small { display: block; font-size: 11px; font-weight: 700; margin-top: 3px; } .dk .em { padding: 26px 0 8px; } .ct.shut { opacity: .45; } .tk { flex: 1; display: flex; justify-content: space-evenly; } .tk > div { text-align: center; } .tk small { display: block; font-size: 11px; font-weight: 700; margin-bottom: 4px; } .tk .ct { width: 54px; } .ct.tp { border-bottom: 6px solid #6a2f6b; } .ct.mr::after { content: "★"; position: absolute; right: 2px; top: 1px; font-size: 11px; color: #b57a00; } #hand { grid-template-columns: repeat(6, 1fr); }', ('trick.js',), 'cardtable')

HI = open(D + '/../../../public/play/hanaawase/index.html').read(); HK = re.search(r"(  const PL = \['松'.*?</' \+ t \+ '>'; \};)", HI, re.S).group(1); HC = re.search(r"(\.hk \{.*?)\n</style>", HI, re.S).group(1).replace('163, 36, 59', '44, 84, 120').replace('repeat(7, 1fr)', 'repeat(8, 1fr)')
write('roppyakken', '六百間', '#2c5478', '#d5e3ee', '''
  <p class="goal">花札の2人遊びです。同じ月を合わせて取り、札の点と役の点を足して、先に<b>600点</b>に届いたほうの勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>8枚ずつ配り、場に8枚をならべます。</li>
    <li>手札を1枚出します。場に同じ月があれば、いっしょに取ります。無ければ場に置きます。</li>
    <li>つづけて山から1枚めくり、同じように合わせます。</li>
    <li>場に同じ月が2枚あるときは、どちらを取るか選びます。3枚あるときは、全部取れます。</li>
    <li>手札が無くなったら1回が終わり。点を足して、600点に届くまで続けます。</li>
  </ol>
  <h3>札の点</h3>
  <ul>
    <li><b>50点</b>：光札5枚と、<b>梅のうぐいす</b>。</li>
    <li><b>10点</b>：動物などの札、短冊、<b>桐の色ちがいのカス</b>。</li>
    <li>そのほかのカスは0点です。</li>
  </ul>
  <h3>鬼札</h3>
  <ul>
    <li><b>柳に小野道風</b>（傘の人）は鬼札です。点のある場札なら、<b>どの月でも1枚</b>取れます。</li>
    <li>場に柳があるときは、柳としか合いません。</li>
  </ul>
  <h3>役</h3>
  <ul>
    <li><b>四光</b>（松・桜・月・桐の光）と<b>七短</b>（短冊7枚）：できたら、その場で勝ち。</li>
    <li><b>猪鹿蝶300</b>（萩のいのしし・紅葉のしか・牡丹のちょう）、<b>鉄砲300</b>（桜の幕・月・さかずき）。</li>
    <li><b>花見で一杯100</b>（幕・さかずき）、<b>月見で一杯100</b>（月・さかずき）。鉄砲とは重なりません。</li>
    <li><b>大三150</b>（松の鶴・梅のうぐいす・桜の幕）、<b>松桐坊主150</b>（松の鶴・月・桐の鳳凰）。</li>
    <li><b>小三100</b>（松・梅・桜の短冊）、<b>青短100</b>（牡丹・菊・紅葉）、<b>草短100</b>（藤・菖蒲・萩）。</li>
    <li><b>雨シマ200</b>（柳の4枚）、<b>シマ50</b>（松・梅・桜・藤・芒・紅葉・桐の4枚）。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>配られた手札だけの役（手役）は使いません。はじめの場に同じ月が4枚あるときは、配り直します。</li>
    <li>役の点や決まりは、地方でいろいろです。設定で「雨流れ」と「差だけを足す」を選べます。</li>
    <li>12回やっても600点に届かないときは、点の多いほうの勝ちです。</li>
  </ul>
''', head('Roppyakken') + '\n' + HK + '''
  const open = (S) => S.ph === 'end', yk = (x, g) => E.yaku(g, x.opt), can = (S, c) => E.same(S, c);
  const got = (S, p) => { const g = S.g[p], a = [g.filter((c) => E.pt(c) === 50), g.filter((c) => E.pt(c) === 10 && E.KIND[c] !== 'S'), g.filter((c) => E.KIND[c] === 'S'), g.filter((c) => !E.pt(c))]; return a.map((l, i) => (l.length ? '<span class="gp">' + (i === 3 ? '<b>カス' + l.length + '</b>' : l.sort((x, y) => x - y).map((c) => hk(c, { cls: 'mi' })).join('')) + '</span>' : '')).join(''); };
  const seat = (x, p) => { const S = x.S, y = yk(x, S.g[p]); return '<div class="ha' + (p === x.me ? ' mine' : '') + '"><div class="seat' + on(x, p) + '">' + esc(x.names[p]) + '<small>合計 <b>' + S.sc[p] + '</b>点・この回 ' + (E.pts(S.g[p]) + E.ysum(S.g[p], x.opt)) + '点</small></div><div class="gt">' + got(S, p) + '</div>' + (y.length ? '<p class="yk">' + y.map((z) => z[0]).join('・') + '</p>' : '') + '</div>'; };
  const res = (x) => { const S = x.S, m = S.sum; return (S.win >= 0 ? '<p><b>' + (yk(x, S.g[S.win])[0] || [''])[0] + '</b>ができたので、その場で勝負がつきました。</p>' : '') + '<table class="sumtable"><tr><th></th><th>札</th><th>役</th><th>この回</th><th>合計</th></tr>' + [x.me, x.me ^ 1].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + m.v[p] + '</td><td>' + (m.y[p].map((z) => z[0] + ' ' + z[1]).join('<br />') || '−') + '</td><td>+' + m.add[p] + '</td><td>' + S.sc[p] + '</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'roppyakken', en: 'Roppyakken', title: '六百間', sub: '西日本でおなじみの、花札2人遊び。<br />何でも取れる「鬼札」と、できたら即勝ちの大役が決め手です。',
    engine: E, ''' + LV3 + ''',
    options: [{ key: 'diff', name: '差だけを足す', tag: '長めの勝負', def: false, desc: '1回ごとに、多かったほうにだけ、差の点を足します。600点までが長くなります。' }, { key: 'rain', name: '雨流れ', tag: '地方の決まり', def: false, desc: '柳（雨）の札を1枚でも取っていると、鉄砲・花見で一杯・月見で一杯が役になりません。' }],
    board(x) {
      const S = x.S, me = x.me, L = x.can && S.ph !== 'play' ? can(S, S.card) : [], sel = x.sel[0] !== undefined ? can(S, +x.sel[0]) : [], a = S.act;
      return seat(x, me ^ 1) + '<div class="ff"><div class="pi">' + hk(-1) + '<small>山 ' + S.pile.length + '</small></div><div class="fi">' + S.f.slice().sort((p, q) => p - q).map((c) => hk(c, L.includes(c) ? { key: c, cls: 'can' } : { cls: sel.includes(c) ? 'can' : a && !a.t.length && a.c === c ? 'new' : '' })).join('') + (S.card >= 0 ? hk(S.card, { cls: 'up' }) : '') + '</div></div>' + seat(x, me);
    },
    hand: (x) => x.S.h[x.me].map((c) => hk(c, { key: c, cls: (x.sel.includes(String(c)) ? 'sel ' : '') + (x.can && x.S.ph === 'play' && can(x.S, c).length ? 'ok' : '') })).join(''),
    acts: (x) => (x.can && x.S.ph === 'play' && x.sel.length ? [{ k: 'go', t: can(x.S, +x.sel[0]).length ? 'この札で取る' : 'この札を場に置く', go: true }] : []),
    press(x, k) { const S = x.S; if (k === 'go') return { move: +x.sel[0] }; if (S.ph !== 'play') return E.ok(S, x.me, +k) ? { move: +k } : { bad: '光っている場札から、取る札を選んでください' }; if (x.sel[0] === k) return { move: +k }; return S.h[x.me].includes(+k) ? { sel: [k] } : { bad: '手札を選んでください' }; },
    say(x) {
      const S = x.S, a = S.act, n = x.names[S.turn]; if (open(S)) return S.win >= 0 ? who(x, S.win) + 'に大役ができました！' : '札が無くなりました'; const w = a ? who(x, a.p) + 'は' + (a.t.length ? (a.c === E.ONI && E.mon(a.t[0]) !== 10 ? '鬼札で' : '') + nm(a.t[0]) + 'を取りました。' : nm(a.c) + 'を場に置きました。') : '';
      if (S.ph === 'flip') return w; if (S.ph !== 'play') return x.can ? (S.ph === 'pick2' ? '山から' + (S.card === E.ONI ? '鬼札' : nm(S.card)) + 'が出ました。' : '') + 'どれを取りますか？' : n + 'が選んでいます'; return x.can ? (x.sel.length ? 'もう一度タップすると出します' : w + 'あなたの番です') : w + n + 'の番です';
    },
    hold: (S) => (S.ph === 'end' ? 1600 : 0), sound: (a, S, p, m) => (m === 'next' ? 'deal' : S.act && S.act !== a.act && S.act.t.length ? 'collect' : 'place'), wait: () => 850,
    summary: (x) => (open(x.S) ? { title: (x.S.deal + 1) + '回目の結果', html: res(x) } : null), finalHtml: (r, x) => res(x),
    note: (x) => x.S.deal + 1 + '回目。600点に届けば勝ち。緑のふちは、いま取れる札です。',
  });
})();
''', HC + ' .ha { margin: 4px 0; } .ha .seat { width: 100%; } .ha .seat small { display: inline; margin-left: 8px; font-size: 12px; } .hk.mi, .ha.mine .hk.mi { width: 22px; }', ('hana.js',), 'cardtable')
