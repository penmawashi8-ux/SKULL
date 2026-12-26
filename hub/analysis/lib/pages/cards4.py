import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from page import write
LV = "levels: ['よわい', 'ふつう', 'つよい']"
HEAD = r'''
  const esc = (t) => String(t).replace(/[&<>"]/g, ''), RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SN = ['スペード', 'ハート', 'ダイヤ', 'クラブ'], ico = (x, s) => '<i class="su s' + s + '">' + x.suitSvg(s) + '</i>';
  const on = (x, p) => (x.phase === 'play' && !x.holding && E.actors(x.S).includes(p) ? ' on' : ''), others = (x) => Array.from({ length: E.n - 1 }, (_, i) => (x.me + i + 1) % E.n);
'''
SU = '.su { display: inline-block; width: 14px; height: 14px; vertical-align: -2px; margin: 0 1px; } .su svg { width: 100%; height: 100%; fill: currentColor; } .s1, .s2 { color: #c1352f; } '
FR = '.fr { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; } .fr .seat { min-width: 0; padding: 4px 2px; } .mid { display: flex; justify-content: center; align-items: center; gap: 16px; margin: 10px 0; text-align: center; } .mid small { display: block; font-size: 11px; margin-top: 4px; } '

write('daut', 'ダウト', '#8c2f4a', '#f6d3dc', '''
  <p class="goal">手札をいちばん先に出し切った人の勝ちです。<b>うそ</b>をついて、ちがう札を出してもかまいません。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に13枚ずつ配ります。</li>
    <li>順番に「A」「2」「3」…と数を進めながら、1枚ずつ<b>伏せて</b>出します。Kの次はAにもどります。</li>
    <li>自分の番の数を持っていなくても、必ず1枚出します。つまり、うそをつくことになります。持っていても、わざとちがう札を出せます。</li>
    <li>うそだと思ったら「<b>ダウト！</b>」。いちばん先に言った人が有効です。</li>
  </ol>
  <h3>ダウトのあと</h3>
  <ul>
    <li>出した札を表にします。<b>うそだったら</b>出した人が、<b>本当だったら</b>ダウトと言った人が、たまった札を全部引き取ります。</li>
    <li>次の人が、次の数から続けます。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>ダウトと言えるのは、札が出てから7秒間です。だれも言わなければ、次の人の番になります。設定で20秒にできます。</li>
    <li>30周しても決まらないときは、手札の少ない順に順位が付きます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Daut;''' + HEAD + r'''  let key = -1, t0 = 0;
  const lim = (S) => (S.opt0.slow ? 20 : 7), said = (S) => RK[S.num], fresh = (x) => x.S.sum && x.holding;
  const seat = (x, p) => { const S = x.S, m = S.sum, f = fresh(x); return '<div class="seat' + on(x, p) + (S.ph === 'call' && S.by === p ? ' by' : '') + (f && m.w === p ? ' lost' : '') + '">' + esc(x.names[p]) + '<small>残り ' + S.h[p].length + '枚</small>' + (f && m.who === p ? '<em>ダウト！</em>' : '') + '</div>'; };
  BGCards({
    id: 'daut', en: 'Doubt', title: 'ダウト', sub: '伏せて出した札は、本当にその数？<br />4人で遊びます。足りない席にはCPUが入ります。',
    engine: E, ''' + LV + r''', unit: '残った札',
    options: [{ key: 'slow', name: 'ゆっくり考える', tag: '20秒', def: false, desc: 'ダウトと言える時間を、7秒から20秒にのばします。' }],
    board(x) {
      const S = x.S, m = S.sum, f = fresh(x), n = f ? m.n : S.pile.length, call = S.ph === 'call' && !f; if (S.ph === 'call' && key !== S.tn) { key = S.tn; t0 = Date.now(); }
      const st = Array.from({ length: Math.min(n, 9) }, (_, i) => '<span class="ct back" style="transform:translate(' + ((i * 37) % 23 - 11) + 'px,' + ((i * 53) % 13 - 6) + 'px) rotate(' + ((i * 71) % 50 - 25) + 'deg)"></span>').join('');
      return '<div class="fr">' + others(x).map((p) => seat(x, p)).join('') + '</div><div class="mid"><div class="pl">' + (f ? x.card(m.c, { cls: 'big ' + (m.lie ? 'hot' : 'ok') }) : st || '<span class="ct none"></span>') + '</div><div class="nm"><small>' + (f ? '言った数' : call ? esc(x.names[S.by]) + 'の札は' : '次に出す数') + '</small><b>' + (f ? RK[m.num] : said(S)) + '</b><small>山 ' + n + '枚</small></div></div><div class="tb">' + (call ? '<i style="animation-duration:' + lim(S) + 's;animation-delay:-' + (Date.now() - t0) + 'ms"></i>' : '') + '</div>' + seat(x, x.me);
    },
    hand(x) { const S = x.S, go = x.can && S.ph === 'play'; return S.h[x.me].map((c) => x.card(c, { key: c, cls: go ? (E.rk(c) === S.num ? 'ok' : '') : 'dim' })).join(''); },
    acts: (x) => (x.can && x.S.ph === 'call' ? [{ k: 'D', t: 'ダウト！', go: true }, { k: 'no', t: '信じる' }] : []),
    press(x, k) { if (/^\d+$/.test(k)) return x.S.ph === 'play' ? { move: 'p' + k } : { bad: 'ダウトと言うか、信じるかを選んでください' }; return { move: k }; },
    say(x) {
      const S = x.S, m = S.sum, n = x.names[S.turn]; if (fresh(x)) return (m.who === x.me ? 'あなたの' : x.names[m.who] + 'の') + 'ダウト！ ' + (m.lie ? 'うそでした。' : '本当でした。') + (m.w === x.me ? 'あなた' : x.names[m.w]) + 'が' + m.n + '枚引き取ります';
      if (S.ph === 'call') return S.by === x.me ? '「' + said(S) + '」と言って出しました' : x.can ? x.names[S.by] + 'が「' + said(S) + '」。信じますか？' : x.names[S.by] + 'が「' + said(S) + '」と言って出しました';
      return x.can ? '「' + said(S) + '」の番です。' + (S.h[x.me].some((c) => E.rk(c) === S.num) ? '1枚出してください' : '持っていないので、うそをつきましょう') : n + 'の番です';
    },
    hold: (S, was) => (S.sum && (!was || !was.sum || was.sum.tn !== S.sum.tn) ? 2300 : 0), sound: (a, S, p, m, me) => (m === 'D' ? 'collect' : m[0] === 'p' ? 'place' : p === me ? 'pick' : ''), wait: (l, S) => (S.ph === 'call' ? 600 + Math.random() * 900 : 900),
    finalHtml: (r, x, table) => (x.S.tn >= E.MAX ? '<p>30周したので、残った札の少ない順です。</p>' : '') + table(r),
    note: (x) => (x.S.tn >= 80 ? 'あと' + Math.ceil((E.MAX - x.S.tn) / 4) + '周で終わりです。' : '') + '緑のふちは、いま出すと本当になる札です。だれが何を引き取ったかを、よく見ておきましょう。',
  });
})();
''', FR + '''.pl { position: relative; width: 104px; height: 88px; display: flex; align-items: center; justify-content: center; } .pl .ct.back { position: absolute; } .nm b { display: block; font-size: 46px; line-height: 1; font-weight: 900; } .nm small { font-size: 12px; font-weight: 700; }
.tb { height: 7px; border-radius: 4px; background: rgba(74, 53, 36, .15); margin: 0 0 8px; overflow: hidden; } .tb i { display: block; height: 100%; background: #c43d5b; transform-origin: left; animation: tb linear forwards; } @keyframes tb { from { transform: scaleX(1); } to { transform: scaleX(0); } }
.seat.by { background: #ffe2a6; } .seat.lost { background: #e3d3bf; } .seat em { display: block; font-style: normal; font-weight: 900; font-size: 12px; color: #b3261e; }
''', (), 'cardtable')

write('fiftyone', '51', '#2c6a86', '#cfe6ef', '''
  <p class="goal">同じマークの札を<b>5枚</b>そろえて、合計を大きくします。いちばん高いのは A・K・Q・J・10 の<b>51点</b>です。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人に5枚ずつ配り、場に5枚を表で並べます。</li>
    <li>自分の番に、手札1枚と場札1枚を<b>取りかえます</b>。</li>
    <li>2周目からは、次のことも選べます。<b>5枚とも取りかえる</b>。場札を<b>流して</b>、新しい5枚に替える。何もせず<b>パス</b>する。</li>
    <li>5枚とも同じマークになったら、自分の番に<b>ストップ</b>と言えます。ほかの3人が1回ずつ動いてから、全員の手札を見せます。</li>
  </ol>
  <h3>点の数え方</h3>
  <ul>
    <li>A は11点、K・Q・J は10点、ほかは数字どおりです。5枚が同じマークでなければ、0点です。</li>
    <li>5回の合計で競います。</li>
    <li>ストップと言った人は、<b>だれかに並ばれるか、上回られると0点</b>になります。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>流すのも1回の番に数えます。流したすぐあとの人は、続けて流せません。</li>
    <li>ジョーカーは使いません。10周しても、だれもストップしなければ、そこで全員の手札を見せます。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.FiftyOne;''' + HEAD + r'''
  const open = (S) => S.ph === 'end', seat = (x, p) => { const S = x.S; return '<div class="seat' + on(x, p) + (S.stop === p ? ' don' : '') + '">' + esc(x.names[p]) + '<small>' + S.sc[p] + '点' + (S.stop === p ? '・ストップ' : '') + '</small></div>'; };
  const best = (h) => { let b = [0, 0, 0]; for (let s = 0; s < 4; s++) { const a = h.filter((c) => E.su(c) === s), v = a.reduce((x, c) => x + E.pt(c), 0); if (a.length > b[1] || (a.length === b[1] && v > b[0])) b = [v, a.length, s]; } return b; };
  const res = (x) => { const m = x.S.sum; return '<table class="sumtable"><tr><th></th><th>手札</th><th>この回</th><th>合計</th></tr>' + [0, 1, 2, 3].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + (m.stop === p ? '<br /><small>ストップ</small>' : '') + '</td><td class="mg">' + x.S.h[p].map((c) => x.card(c, { cls: 'tiny' })).join('') + '</td><td>' + (m.stop === p && m.bad ? '<s>' + m.v[p] + '</s> 0' : m.add[p]) + '</td><td>' + x.S.sc[p] + '</td></tr>').join('') + '</table>'; };
  const kind = (x) => { const m = x.S.sum; return m.stop < 0 ? '10周したので、ここまで' : x.names[m.stop] + 'のストップ' + (m.bad ? 'は失敗…' : 'が成功！'); };
  BGCards({
    id: 'fiftyone', en: 'Fifty-One', title: '51', sub: '同じマークを5枚集めて、51点をめざす。ストップのタイミングが勝負です。<br />4人で遊びます。足りない席にはCPUが入ります。',
    engine: E, ''' + LV + r''',
    options: [{ key: 'long', name: '10回勝負', tag: '長めの勝負', def: false, desc: '5回ではなく、10回の合計で競います。' }],
    board(x) {
      const S = x.S, sh = x.sel[0], b = best(S.h[x.me]), v = E.val(S.h[x.me]);
      return '<div class="fr">' + others(x).map((p) => '<div>' + seat(x, p) + '<div class="backs">' + S.h[p].map((c) => (open(S) ? x.card(c, { cls: 'tiny' }) : x.card(-1, { cls: 'sm' }))).join('') + '</div></div>').join('') + '</div><p class="cap">場札（山の残り ' + S.pile.length + '枚）</p><div class="fd">' + S.f.map((c) => x.card(c, { key: 'f' + c, cls: (x.sel.includes('f' + c) ? 'sel' : '') + (sh !== undefined && x.can ? ' ok' : '') })).join('') + '</div><div class="mebar">' + seat(x, x.me) + '<div class="wt">' + (v ? '<b>' + v + '点</b>そろっています' : ico(x, b[2]) + SN[b[2]] + 'が' + b[1] + '枚・' + b[0] + '点ぶん') + '</div></div>';
    },
    hand: (x) => x.S.h[x.me].map((c) => x.card(c, { key: c, cls: (x.sel.includes(String(c)) ? 'sel' : '') + (x.can ? '' : ' dim') })).join(''),
    acts(x) { const S = x.S; if (!x.can) return []; const f = E.first(S), v = E.val(S.h[x.me]); return [{ k: 'S', t: 'ストップ' + (v ? '（' + v + '点）' : ''), go: v > 0, off: f || !v || S.stop >= 0 }, { k: 'all', t: '5枚とも交換', off: f }, { k: 'nx', t: '流す', off: f || S.fl }, { k: 'no', t: 'パス', off: f }]; },
    press(x, k) {
      if (!/^f?\d+$/.test(k)) { return E.ok(x.S, x.me, k) ? { move: k } : { bad: E.first(x.S) ? '1周目は、1枚の交換だけです' : 'いまは選べません' }; }
      const f = k[0] === 'f', o = x.sel.find((z) => (z[0] === 'f') !== f); if (x.sel.includes(k)) return { sel: x.sel.filter((z) => z !== k) }; if (o === undefined) return { sel: [k] }; return { move: 'x' + (f ? o : k) + '-' + (f ? k : o).slice(1) };
    },
    say(x) { const S = x.S, a = S.act, n = x.names[S.turn]; if (open(S)) return kind(x); const w = a && a[0] !== x.me ? x.names[a[0]] + (a[1] === 'S' ? 'がストップ！ ' : a[1] === 'all' ? 'は5枚とも交換。' : a[1] === 'nx' ? 'が場札を流しました。' : a[1] === 'no' ? 'はパス。' : 'は1枚交換。') : ''; return x.can ? (S.stop >= 0 ? w + '最後の1回です' : w + (x.sel.length ? (x.sel[0][0] === 'f' ? '出す手札を選んでください' : 'ほしい場札を選んでください') : '取りかえる札を選んでください')) : w + n + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 2200 : S.act && S.act[1] === 'S' ? 1300 : 0), sound: (a, S, p, m) => (p < 0 || m === 'nx' ? 'deal' : m === 'S' || S.ph === 'end' ? 'collect' : m === 'no' ? 'pick' : 'place'), wait: () => 850,
    summary: (x) => (open(x.S) ? { title: kind(x), html: res(x) } : null), finalHtml: (r, x, table) => res(x) + table(r),
    note: (x) => x.S.deal + 1 + '/' + E.rounds(x.opt) + '回目・' + (Math.min(E.LAPS, Math.floor(x.S.tn / 4) + 1)) + '周目。手札と場札を1枚ずつタップすると、取りかえます。',
  });
})();
''', FR + SU + '''.backs { display: flex; justify-content: center; margin-top: 5px; min-height: 32px; padding-left: 8px; } .backs .ct { margin-left: -8px; } .ct.tiny { width: 24px; font-size: 11px; border-width: 1.5px; border-radius: 3px; } .ct.tiny svg { margin-top: 0; } .mg { white-space: nowrap; } .mg .ct.tiny { width: 21px; margin: 0; font-size: 10px; } .seat.don { background: #ffb39b; border-color: #b5472a; }
.cap { font-size: 12px; font-weight: 700; text-align: center; margin: 10px 0 4px; } .fd { display: flex; justify-content: center; gap: 6px; padding: 8px; border-radius: 12px; background: rgba(44, 106, 134, .16); margin-bottom: 10px; } .fd .ct { width: 54px; font-size: 21px; } .ct.sel { transform: translateY(-6px); outline: 3px solid #f0b429; } .mebar { display: flex; align-items: center; gap: 8px; } .wt { flex: 1; font-size: 13px; font-weight: 700; } .wt b { font-size: 20px; margin-right: 4px; } .sumtable s { color: #b3261e; } #acts { flex-wrap: wrap; } #acts .ctl-btn { flex: 1 1 40%; }
''', (), 'cardtable')

write('liarsdice', 'ライアーズダイス', '#6a4b2a', '#f0dfc4', '''
  <p class="goal">さいころをかくして、<b>全員のさいころの中にいくつあるか</b>を言い合います。最後までさいころが残った人の勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>4人が5個ずつ、さいころをふります。見えるのは自分のぶんだけです。</li>
    <li>順番に「<b>4の目が、全部で5個以上ある</b>」のように宣言します。</li>
    <li>次の人は、<b>個数をふやす</b>か、同じ個数で<b>目を大きくする</b>か、「<b>うそだ！</b>」と言うかを選びます。</li>
    <li>「うそだ！」で、全員のさいころを開きます。宣言した数だけ<b>無ければ宣言した人</b>が、<b>あれば疑った人</b>が、さいころを1個失います。</li>
    <li>失った人から、次の回を始めます。さいころが無くなった人は、ぬけます。</li>
  </ol>
  <h3>1の目</h3>
  <ul>
    <li><b>1は、なんの目にでもなります。</b>「4が5個」なら、4と1を合わせて数えます。「1が3個」と宣言したときは、1だけを数えます。</li>
  </ul>
  <h3>めやす</h3>
  <ul>
    <li>1をふくめると、どの目も平均して<b>全体の3分の1</b>あります。20個なら、7個くらいです。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.LiarsDice;''' + HEAD + r'''  let q = 1, f = 2, k0 = '';
  const DOT = { 1: [[10, 10]], 2: [[5.500, 5.500], [14.500, 14.500]], 3: [[5.500, 5.500], [10, 10], [14.500, 14.500]], 4: [[5.500, 5.500], [14.500, 5.500], [5.500, 14.500], [14.500, 14.500]], 5: [[5.500, 5.500], [14.500, 5.500], [10, 10], [5.500, 14.500], [14.500, 14.500]], 6: [[5.500, 5], [14.500, 5], [5.500, 10], [14.500, 10], [5.500, 15], [14.500, 15]] };
  const die = (v, c) => '<svg class="die ' + (c || '') + '" viewBox="0 0 20 20" aria-label="' + (v || 'かくれたさいころ') + '"><rect x="1" y="1" width="18" height="18" rx="4"/>' + (v ? DOT[v].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="' + (v === 1 ? 3 : 1.900) + '"' + (v === 1 ? ' fill="#c1352f"' : '') + '/>').join('') : '<text x="10" y="14.500" text-anchor="middle">?</text>') + '</svg>';
  const open = (S) => S.ph === 'end', hit = (S, v) => S.bid && (v === S.bid[1] || (E.wild(S, S.bid[1]) && v === 1)), bid = (b) => '<span class="bid">' + die(b[1]) + '<b>' + b[0] + '</b>個以上</span>';
  const seat = (x, p) => { const S = x.S, m = S.sum, l = S.log.filter((z) => z[0] === p).pop(); return '<div class="ls' + (S.n[p] || (m && m.w === p) ? '' : ' gone') + '"><div class="seat' + on(x, p) + (S.who === p ? ' by' : '') + (open(S) && m.w === p ? ' lost' : '') + '">' + esc(x.names[p]) + '<small>' + (l ? DIEN[l[2]] + 'が' + l[1] + '個' : S.n[p] ? 'さいころ' + S.n[p] + '個' : 'ぬけました') + '</small></div><div class="dl">' + S.d[p].map((v) => (p === x.me || open(S) ? die(v, open(S) && hit(S, v) ? 'hot' : '') : die(0, 'hid'))).join('') + '</div></div>'; }, DIEN = ['', '1', '2', '3', '4', '5', '6'];
  const kind = (x) => { const m = x.S.sum; return DIEN[m.bid[1]] + 'は' + m.c + '個。' + (m.lie ? x.names[m.who] + 'のうそでした' : '宣言は本当でした'); };
  const fix = (S) => { const k = S.deal + ':' + S.log.length; if (k === k0) return; k0 = k; if (!S.bid) { q = Math.max(1, Math.ceil(E.total(S) / 4)); f = 2; } else if (S.bid[1] < 6) { q = S.bid[0]; f = S.bid[1] + 1; } else { q = Math.min(E.total(S), S.bid[0] + 1); f = 2; } };
  BGCards({
    id: 'liarsdice', en: "Liar's Dice", title: 'ライアーズダイス', sub: '「4の目が、全部で7個ある」。それは本当？ さいころの心理戦です。<br />4人で遊びます。足りない席にはCPUが入ります。',
    engine: E, ''' + LV + r''', unit: '残ったさいころ',
    options: [{ key: 'few', name: '1人3個ずつ', tag: '短い勝負', def: false, desc: 'さいころを5個ではなく3個ずつで始めます。' }, { key: 'plain', name: '1を特別にしない', tag: 'シンプル', def: false, desc: '1の目を、なんの目にでもなる目として数えません。' }],
    board(x) {
      const S = x.S; if (x.can) fix(S); const pick = x.can && S.ph === 'play';
      return '<div class="fr">' + others(x).map((p) => seat(x, p)).join('') + '</div><div class="now">' + (S.bid ? '<small>' + esc(x.names[S.who]) + 'の宣言</small>' + bid(S.bid) : '<span>最初の宣言を待っています</span>') + (open(S) ? '<p>' + kind(x) + '</p>' : '<small>さいころは全部で ' + E.total(S) + '個</small>') + '</div>' + seat(x, x.me) + (pick ? '<div class="pk"><div class="fs">' + [1, 2, 3, 4, 5, 6].map((v) => '<button data-k="f' + v + '" class="' + (v === f ? 'sel' : '') + '" aria-label="' + v + 'の目">' + die(v) + '</button>').join('') + '</div><div class="qs"><button class="ctl-btn" data-k="q-" aria-label="個数を減らす">−</button><b>' + q + '個以上</b><button class="ctl-btn" data-k="q+" aria-label="個数をふやす">＋</button></div></div>' : '');
    },
    hand: () => '',
    acts: (x) => (!x.can ? [] : [{ k: 'go', t: DIEN[f] + 'が' + q + '個以上ある', go: true, off: !E.ok(x.S, x.me, 'b' + q + '-' + f) }].concat(x.S.bid ? [{ k: 'L', t: 'うそだ！' }] : [])),
    press(x, k) { const S = x.S; if (k === 'L') return { move: 'L' }; if (k === 'go') return E.ok(S, x.me, 'b' + q + '-' + f) ? { move: 'b' + q + '-' + f } : { bad: '前の宣言より、個数か目を大きくしてください' }; if (k[0] === 'f') f = +k[1]; else q = Math.max(1, Math.min(E.total(S), q + (k === 'q+' ? 1 : -1))); return { sel: [k + q + f] }; },
    say(x) { const S = x.S, n = x.names[S.turn]; if (open(S)) return (S.sum.by === x.me ? 'あなた' : x.names[S.sum.by]) + 'が「うそだ！」'; return x.can ? (S.bid ? '上げるか、「うそだ！」と言うか選んでください' : 'あなたから宣言してください') : S.n[x.me] ? n + 'が考えています' : 'あなたはぬけました。' + n + 'の番です'; },
    hold: (S) => (S.ph === 'end' ? 3200 : 0), sound: (a, S, p, m) => (p < 0 ? 'deal' : m === 'L' ? 'collect' : 'place'), wait: (l, S) => (S.bid ? 1300 : 900),
    note: (x) => (x.opt.plain ? '' : '赤い1の目は、なんの目にでもなります。') + '宣言は、自分のさいころもふくめて全員の合計です。',
  });
})();
''', FR + '''.die { width: 22px; height: 22px; } .die rect { fill: #fffdf6; stroke: #4a3524; stroke-width: 1.3; } .die circle { fill: #33261b; } .die.hid rect { fill: #b98d5c; } .die text { font-size: 12px; font-weight: 900; fill: #fff6e2; } .die.hot rect { fill: #ffe27a; stroke: #b3261e; stroke-width: 1.8; } .dl { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px; margin-top: 5px; min-height: 22px; } .fr .die { width: 18px; height: 18px; } .fr + .now + .ls .die { width: 38px; height: 38px; } .ls.gone { opacity: .45; } .seat.by { background: #ffe2a6; } .seat.lost { background: #ffb39b; }
.now { text-align: center; margin: 12px 0; padding: 8px; border-radius: 12px; background: rgba(106, 75, 42, .13); font-size: 13px; font-weight: 700; min-height: 84px; } .now small { display: block; font-size: 11px; } .now p { margin: 2px 0 0; color: #b3261e; } .bid { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; } .bid .die { width: 34px; height: 34px; } .bid b { font-size: 32px; line-height: 1.1; }
.pk { margin-top: 10px; } .fs { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; } .fs button { padding: 5px 0; border: 2px solid transparent; border-radius: 9px; background: rgba(255, 255, 255, .5); cursor: pointer; } .fs button.sel { border-color: #4a3524; background: #ffd273; } .fs .die { width: 30px; height: 30px; display: block; margin: auto; } .qs { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 8px; } .qs b { font-size: 20px; min-width: 92px; text-align: center; } .qs .ctl-btn { flex: 0 0 54px; font-size: 20px; }
''', (), 'cardtable')

write('hanaawase', '花合わせ', '#a3243b', '#f3d9dc', '''
  <p class="goal">花札で遊ぶ3人の勝負です。同じ月の札を合わせて取り、<b>札の点</b>と<b>役</b>で競います。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>3人に7枚ずつ配り、場に6枚を表で並べます。</li>
    <li>手札から1枚出します。場に同じ月の札があれば、2枚とも取ります。無ければ、出した札は場に残ります。</li>
    <li>続けて山から1枚めくり、同じように合わせます。</li>
    <li>場に同じ月が2枚あるときは、どちらかを選びます。3枚あるときは、全部取れます。</li>
    <li>手札が無くなったら1回が終わり。3回の合計で競います。</li>
  </ol>
  <h3>点の数え方</h3>
  <ul>
    <li>光20点、タネ10点、短冊5点、カス1点です。全部で264点なので、1人あたり<b>88点</b>が基準です。88点をこえたぶんがプラス、足りないぶんがマイナスになります。</li>
    <li>役ができると、ほかの2人から、その点をもらいます。</li>
  </ul>
  <h3>おもな役</h3>
  <ul>
    <li><b>五光200</b>（光5枚）、<b>四光60</b>（雨のほかの光4枚）、<b>松桐坊主20</b>（松・月・桐の光）。</li>
    <li><b>赤短40</b>（松・梅・桜の短冊）、<b>青短40</b>（牡丹・菊・紅葉の短冊）、<b>草短20</b>（藤・菖蒲・萩の短冊）、<b>七短40・六短30</b>（雨のほかの短冊を7枚・6枚）。</li>
    <li><b>表菅原30</b>（松の鶴・梅のうぐいす・桜の幕）、<b>猪鹿蝶20</b>。</li>
    <li><b>のみ30</b>（桜の幕・月・さかずき）、<b>花見で一杯20</b>（幕・さかずき）、<b>月見で一杯20</b>（月・さかずき）。</li>
    <li><b>藤島・雨島・桐島 各20</b>（その月の4枚）。</li>
  </ul>
  <h3>このサイトの決まり</h3>
  <ul>
    <li>役は相手のぶんも打ち消しません。役ができても、手札が無くなるまで続けます。</li>
    <li>はじめの場に同じ月が4枚あるときは、配り直します。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.HanaAwase;''' + HEAD + r'''
  const PL = ['松', '梅', '桜', '藤', '菖蒲', '牡丹', '萩', '芒', '菊', '紅葉', '柳（雨）', '桐'], TN = { H: '光', T: 'タネ', S: '短冊', K: 'カス' }, nm = (c) => (E.mon(c) + 1) + '月の' + PL[E.mon(c)], GR = ['H', 'T', 'S', 'K'];
  const hk = (c, o) => { o = o || {}; const t = o.key !== undefined ? 'button' : 'span'; return '<' + t + (o.key !== undefined ? ' data-k="' + o.key + '"' : '') + ' class="hk ' + (o.cls || '') + '" aria-label="' + (c < 0 ? '裏の札' : nm(c) + 'の' + TN[E.KIND[c]]) + '"><svg><use href="#k' + (c < 0 ? 'back' : c) + '"/></svg></' + t + '>'; };
  const open = (S) => S.ph === 'end', pl = (v) => (v > 0 ? '+' + v : String(v));
  const got = (S, p, me) => GR.map((k) => { const l = S.g[p].filter((c) => E.KIND[c] === k).sort((a, b) => a - b); return l.length ? '<span class="gp">' + (k === 'K' && !me ? '<b>カス' + l.length + '</b>' : l.map((c) => hk(c, { cls: 'mi' })).join('')) + '</span>' : ''; }).join('');
  const seat = (x, p) => { const S = x.S, y = E.yaku(S.g[p]); return '<div class="ha' + (p === x.me ? ' mine' : '') + '"><div class="seat' + on(x, p) + '">' + esc(x.names[p]) + '<small>札 ' + E.pts(S.g[p]) + '点・合計 ' + pl(S.sc[p]) + '</small></div><div class="gt">' + got(S, p, p === x.me) + '</div>' + (y.length ? '<p class="yk">' + y.map((z) => z[0]).join('・') + '</p>' : '') + '</div>'; };
  const res = (x) => { const m = x.S.sum; return '<table class="sumtable"><tr><th></th><th>札−88</th><th>役</th><th>この回</th><th>合計</th></tr>' + [0, 1, 2].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + pl(m.v[p] - 88) + '</td><td>' + (m.y[p].map((z) => z[0] + z[1]).join('<br />') || '−') + '</td><td>' + pl(m.add[p]) + '</td><td>' + pl(x.S.sc[p]) + '</td></tr>').join('') + '</table><p class="tip">役の点は、ほかの2人からもらいます。</p>'; };
  BGCards({
    id: 'hanaawase', en: 'Hana-awase', title: '花合わせ', sub: '花札のいちばん古い遊び方。同じ月を合わせて、役を作ります。<br />3人で遊びます。足りない席にはCPUが入ります。',
    engine: E, ''' + LV + r''',
    options: [{ key: 'long', name: '6回勝負', tag: '長めの勝負', def: false, desc: '3回ではなく、6回の合計で競います。' }],
    board(x) {
      const S = x.S, me = x.me, L = x.can && S.ph !== 'play' ? E.same(S, S.card) : [], sel = x.sel[0] !== undefined ? E.same(S, +x.sel[0]) : [], a = S.act;
      return '<div class="hf">' + others(x).map((p) => seat(x, p)).join('') + '</div><div class="ff"><div class="pi">' + hk(-1) + '<small>山 ' + S.pile.length + '</small></div><div class="fi">' + S.f.slice().sort((p, q) => p - q).map((c) => hk(c, L.includes(c) ? { key: c, cls: 'can' } : { cls: sel.includes(c) ? 'can' : a && !a.t.length && a.c === c ? 'new' : '' })).join('') + (S.card >= 0 ? hk(S.card, { cls: 'up' }) : '') + '</div></div>' + seat(x, me);
    },
    hand: (x) => x.S.h[x.me].map((c) => hk(c, { key: c, cls: (x.sel.includes(String(c)) ? 'sel ' : '') + (x.can && x.S.ph === 'play' && E.same(x.S, c).length ? 'ok' : '') })).join(''),
    acts: (x) => (x.can && x.S.ph === 'play' && x.sel.length ? [{ k: 'go', t: E.same(x.S, +x.sel[0]).length ? 'この札で取る' : 'この札を場に置く', go: true }] : []),
    press(x, k) { const S = x.S; if (k === 'go') return { move: +x.sel[0] }; if (S.ph !== 'play') return E.ok(S, x.me, +k) ? { move: +k } : { bad: '光っている場札から、取る札を選んでください' }; if (x.sel[0] === k) return { move: +k }; return S.h[x.me].includes(+k) ? { sel: [k] } : { bad: '手札を選んでください' }; },
    say(x) {
      const S = x.S, a = S.act, n = x.names[S.turn]; if (open(S)) return '札が無くなりました'; const w = a ? (a.p === x.me ? 'あなたは' : x.names[a.p] + 'は') + (a.t.length ? nm(a.c) + 'を取りました。' : nm(a.c) + 'を場に置きました。') : '';
      if (S.ph === 'flip') return w; if (S.ph === 'pick1' || S.ph === 'pick2') return x.can ? (S.ph === 'pick2' ? '山から' + nm(S.card) + 'が出ました。' : '') + 'どちらを取りますか？' : n + 'が選んでいます'; return x.can ? (x.sel.length ? 'もう一度タップすると出します' : w + 'あなたの番です') : w + n + 'の番です';
    },
    hold: (S) => (S.ph === 'end' ? 1500 : 0), sound: (a, S, p, m) => (m === 'next' ? 'deal' : S.act && S.act !== a.act && S.act.t.length ? 'collect' : 'place'), wait: () => 850,
    summary: (x) => (open(x.S) ? { title: (x.S.deal + 1) + '回目の結果', html: res(x) } : null), finalHtml: (r, x, table) => res(x) + table(r),
    note: (x) => x.S.deal + 1 + '/' + E.rounds(x.opt) + '回目。緑のふちは、いま取れる札です。',
  });
})();
''', '''.hk { display: inline-block; padding: 0; border: 0; background: none; border-radius: 6px; line-height: 0; } .hk svg { width: 100%; aspect-ratio: 60 / 96; display: block; } button.hk { cursor: pointer; }
.hf { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; } .hf .seat { min-width: 0; padding: 4px 2px; } .gt { display: flex; flex-wrap: wrap; gap: 3px 5px; min-height: 30px; margin-top: 4px; align-content: flex-start; } .gp { display: inline-flex; align-items: center; } .gp b { font-size: 10px; background: rgba(163, 36, 59, .14); padding: 2px 5px; border-radius: 8px; } .hk.mi { width: 18px; } .hk.mi + .hk.mi { margin-left: -4px; } .yk { margin: 3px 0 0; font-size: 11px; font-weight: 900; color: #a3243b; } .ha.mine .gt { min-height: 34px; } .ha.mine .hk.mi { width: 21px; }
.ff { display: flex; gap: 8px; align-items: flex-start; margin: 8px 0; padding: 8px; border-radius: 12px; background: rgba(163, 36, 59, .12); min-height: 158px; } .pi { width: 42px; text-align: center; } .pi .hk { width: 40px; } .pi small { font-size: 11px; font-weight: 700; } .fi { flex: 1; display: flex; flex-wrap: wrap; gap: 5px; align-content: flex-start; } .fi .hk { width: 42px; } .fi .hk.can { outline: 3px solid #f0b429; outline-offset: 1px; } .fi .hk.new { box-shadow: 0 0 0 2px #4a3524; } .fi .hk.up { transform: translateY(-4px) rotate(4deg); box-shadow: 0 0 0 3px #2f7d4f; }
#hand { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; } #hand .hk { width: 100%; max-width: 54px; } #hand .hk.ok { box-shadow: 0 0 0 3px #2f7d4f; } #hand .hk.sel { transform: translateY(-7px); outline: 3px solid #f0b429; outline-offset: 1px; } #hand.hidden { display: none; } .tip { font-size: 12px; margin-top: 6px; }
''', ('hana.js',), 'cardtable')

write('pinochle', 'ピノクル', '#4a5a1f', '#e3e8c4', '''
  <p class="goal">2人で遊ぶ、48枚のトランプです。<b>役（メルド）</b>を見せた点と、取った札の点を合わせて、先に<b>500点</b>をこえた人の勝ちです。</p>
  <h3>札と強さ</h3>
  <ul>
    <li>9・J・Q・K・10・A を2組ずつ使います。強さは <b>A・10・K・Q・J・9</b> の順で、10がKより強いことに注意してください。</li>
  </ul>
  <h3>すすめかた</h3>
  <ol>
    <li>12枚ずつ配り、1枚を表にします。そのマークが切り札です。</li>
    <li>1枚ずつ出して、強いほうが2枚とも取ります。山があるうちは、<b>どの札を出してもかまいません</b>。</li>
    <li>取った人は、手札の<b>役を1つ</b>見せて点にできます。見せた札は、そのあとも出せます。</li>
    <li>取った人から順に、山から1枚ずつ引きます。</li>
    <li>山が無くなったら、役は見せられません。残り12枚は、<b>同じマークがあれば必ず出し</b>、無ければ切り札を出します。切り札には、勝てる切り札があれば出します。</li>
  </ol>
  <h3>役の点</h3>
  <ul>
    <li><b>ラン150</b>（切り札のA・10・K・Q・J）、<b>切り札のマリッジ40</b>（KとQ）、<b>マリッジ20</b>（ほかのマークのKとQ）。</li>
    <li><b>ピノクル40</b>（スペードのQとダイヤのJ）、<b>ダブルピノクル300</b>（それを2組）。</li>
    <li>4つのマークをそろえて、<b>A 100・K 80・Q 60・J 40</b>。</li>
    <li>切り札の<b>9</b>は10点。表になっている札と取りかえられます。</li>
    <li>同じ仲間の役に、同じ札は使い回せません。マリッジを見せてから、A・10・Jを足してランにするのは、かまいません。</li>
  </ul>
  <h3>取った札の点</h3>
  <ul>
    <li>A 11、10は10、K 4、Q 3、J 2、9は0。最後の1組を取ると、おまけに10点。1回の合計は250点です。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Pinochle;''' + HEAD + r'''
  const cd = (x, c, o) => x.card(c < 0 ? c : E.face(c), o), cn = (x, c) => x.cname(E.face(c)), open = (S) => S.ph === 'end';
  const seat = (x, p) => { const S = x.S; return '<div class="seat' + on(x, p) + '">' + esc(x.names[p]) + '<small>' + S.sc[p] + '点・この回 役' + S.ml[p] + '＋札' + S.got[p] + '</small></div>'; };
  const res = (x) => { const m = x.S.sum; return '<table class="sumtable"><tr><th></th><th>役</th><th>札</th><th>この回</th><th>合計</th></tr>' + [x.me, x.me ^ 1].map((p) => '<tr' + (p === x.me ? ' class="me"' : '') + '><td>' + esc(x.names[p]) + '</td><td>' + m.ml[p] + '</td><td>' + m.got[p] + '</td><td>' + m.add[p] + '</td><td>' + x.S.sc[p] + '</td></tr>').join('') + '</table>'; };
  BGCards({
    id: 'pinochle', en: 'Pinochle', title: 'ピノクル', sub: '役を見せて点をかせぐ、2人用のトランプ。<br />スペードのQとダイヤのJが、特別な組です。',
    engine: E, ''' + LV + r''',
    options: [{ key: 'long', name: '1000点勝負', tag: '本式', def: false, desc: '500点ではなく、1000点を先にこえた人の勝ちにします。' }],
    board(x) {
      const S = x.S, me = x.me, o = me ^ 1, t = S.last ? S.last.t : S.t, w = S.last ? S.last.w : -1, dn = S.down[o], left = S.pile.length + (S.up >= 0 ? 1 : 0);
      return seat(x, o) + '<div class="op">' + dn.slice().sort((a, b) => a % 24 - b % 24).map((c) => cd(x, c, { cls: 'tiny' })).join('') + '<span class="bk">' + (dn.length ? 'ほか ' : '手札 ') + (S.h[o].length - dn.length) + '枚</span></div><div class="tb"><div class="tr">' + t.map(([p, c]) => '<span class="' + (p === me ? 'dn' : 'up') + '">' + cd(x, c, { cls: 'big' + (p === w ? ' hot' : '') }) + '</span>').join('') + '</div><div class="st"><small>切り札 ' + ico(x, S.tr) + '</small>' + (S.up >= 0 ? '<span class="sk">' + cd(x, S.up, {}) + (S.pile.length ? cd(x, -1, {}) : '') + '</span><small>山 ' + left + '枚</small>' : '<small class="fin">山なし<br />マークを<br />合わせる</small>') + '</div></div>' + seat(x, me);
    },
    hand(x) { const S = x.S, go = x.can && S.ph === 'play', L = go ? E.plays(S.h[x.me], S.t.length ? S.t[0][1] : undefined, S.tr, E.strict(S)) : null; return S.h[x.me].map((c) => cd(x, c, { key: c, cls: (go ? (!L.includes(c) ? 'dim' : L.length < S.h[x.me].length ? 'ok' : '') : '') + (S.down[x.me].includes(c) ? ' shown' : '') })).join(''); },
    acts(x) { const S = x.S; if (!x.can || S.ph !== 'meld') return []; return (E.dixes(S, x.me).length ? [{ k: 'x', t: '切り札の9 +10' + (E.st(S.up) ? '（' + RK[E.face(S.up) % 13] + 'と交換）' : ''), go: true }] : []).concat(E.melds(S, x.me).map((m) => ({ k: 'm' + m.i, t: (m.s !== undefined ? SN[m.s] + 'の' : '') + m.n + ' +' + m.v, go: true })), [{ k: 'no', t: '見せない' }]); },
    press(x, k) { const S = x.S; if (/^\d+$/.test(k)) { if (S.ph !== 'play') return { bad: '見せる役を選んでください' }; return E.ok(S, x.me, 'p' + k) ? { move: 'p' + k } : { bad: E.su(+k) !== E.su(S.t[0][1]) && S.h[x.me].some((c) => E.su(c) === E.su(S.t[0][1])) ? SN[E.su(S.t[0][1])] + 'を出してください' : '出せるのは、明るい札だけです' }; } return { move: k }; },
    say(x) {
      const S = x.S, a = S.act, n = x.names[S.turn], who = (p) => (p === x.me ? 'あなた' : x.names[p]); if (open(S)) return 'この回は終わりです'; const w = a && a[1][0] === 'm' ? who(a[0]) + 'が' + a[2] + 'を見せて +' + a[3] + '。' : a && a[1] === 'x' ? who(a[0]) + 'が切り札の9で +10。' : ''; if (S.ph === 'draw') return w || who(S.turn) + 'が取りました';
      if (S.ph === 'meld') return x.can ? w + '取りました！ 役を1つ見せられます' : n + 'が役を選んでいます'; return x.can ? w + (S.t.length ? x.names[S.t[0][0]] + 'は' + cn(x, S.t[0][1]) + '。あなたの番です' : 'あなたから出してください') : w + n + 'の番です';
    },
    hold: (S, was) => (S.ph === 'end' ? 1500 : S.act && S.act[1][0] === 'm' && was && was.ph === 'meld' ? 1300 : S.last && was && !was.last && S.up < 0 ? 900 : 0), sound: (a, S, p, m) => (p < 0 ? (m === 'draw' ? 'pick' : 'deal') : m[0] === 'p' ? (S.last ? 'collect' : 'place') : m === 'no' ? 'pick' : 'collect'), wait: (l, S) => (S.ph === 'meld' ? 700 : S.last ? 1100 : 800),
    summary: (x) => (open(x.S) ? { title: 'この回の点', html: res(x) } : null), finalHtml: (r, x, table) => res(x) + table(r),
    note: (x) => E.goal(x.opt) + '点を先にこえた人の勝ちです。強さは A・10・K・Q・J・9 の順。' + (E.strict(x.S) ? '' : '下線の付いた札は、もう見せた札です。'),
  });
})();
''', SU + '''.op { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px; min-height: 36px; margin: 5px 0; } .ct.tiny { width: 25px; font-size: 12px; border-width: 1.5px; border-radius: 3px; } .ct.tiny svg { margin-top: 0; } .bk { font-size: 12px; font-weight: 700; margin-left: 6px; }
.tb { display: grid; grid-template-columns: 1fr 104px; gap: 8px; margin: 6px 0; padding: 8px; border-radius: 12px; background: rgba(74, 90, 31, .16); min-height: 116px; } .tr { display: flex; align-items: center; justify-content: center; gap: 10px; } .tr .up { transform: translateY(-8px); } .tr .dn { transform: translateY(8px); } .tr .ct { width: 58px; font-size: 23px; } .st { text-align: center; } .st small { display: block; font-size: 11px; font-weight: 700; } .sk { display: inline-flex; margin: 4px 0; } .sk .ct + .ct { margin-left: -14px; } .fin { margin-top: 22px; line-height: 1.5; } .ct.shown { border-bottom-width: 6px; border-bottom-color: #7c9a2e; } #acts { flex-wrap: wrap; } #acts .ctl-btn { flex: 1 1 42%; }
''', (), 'cardtable')

write('ur', 'ウルのゲーム', '#7a4a1c', '#f3dcb4', '''
  <p class="goal">4500年ほど前のメソポタミアで遊ばれた、2人用のすごろくです。自分の駒<b>7つ</b>を、先に全部上がらせたら勝ちです。</p>
  <h3>すすめかた</h3>
  <ol>
    <li>三角のさいころを4つふります。<b>印の付いた角</b>が上を向いた数（0〜4）だけ進めます。</li>
    <li>駒を1つ選んで動かします。新しい駒を盤に出してもかまいません。自分の駒がいるマスには止まれません。</li>
    <li>動かせる駒があるときは、必ず動かします。0が出たときや、動かせないときは、相手の番になります。</li>
    <li>道は14マスです。はじめの4マスと終わりの2マスは<b>自分だけ</b>の道、まん中の8マスは<b>2人とも</b>通ります。</li>
  </ol>
  <h3>取ると花のマス</h3>
  <ul>
    <li>まん中の道で、相手の駒がいるマスに止まると、その駒を<b>ふり出しにもどせます</b>。</li>
    <li><b>花のマス</b>に止まると、もう1回ふれます。</li>
    <li>まん中の道にある花のマスは<b>安全地帯</b>です。ここにいる駒は取られません。相手がいるときは、止まれません。</li>
    <li>上がるには、<b>ちょうどの目</b>がいります。</li>
  </ul>
  <h3>このルールについて</h3>
  <ul>
    <li>ウルの王墓で見つかった盤を、紀元前177年ごろの粘土板の記録をもとに、大英博物館のアーヴィング・フィンケルさんがよみがえらせた遊び方です。道すじなどには、ほかの説もあります。</li>
  </ul>
''', r'''
(() => {
  'use strict';
  const E = window.Ur;''' + HEAD + r'''
  const COL = ['#fff6e2', '#2e4a63'], RIM = ['#7a4a1c', '#0f1d2b'], cell = (p, i) => (i < 5 ? [4 - i, p ? 0 : 2] : i < 13 ? [i - 5, 1] : [20 - i, p ? 0 : 2]);           // 手前が p=0
  const rose = (x, y) => Array.from({ length: 8 }, (_, k) => '<ellipse cx="' + (x + 10) + '" cy="' + (y + 5) + '" rx="1.900" ry="4.200" transform="rotate(' + k * 45 + ' ' + (x + 10) + ' ' + (y + 10) + ')" fill="' + (k % 2 ? '#c7372f' : '#f6e7c8') + '" stroke="#4a3524" stroke-width=".4"/>').join('') + '<circle cx="' + (x + 10) + '" cy="' + (y + 10) + '" r="1.900" fill="#33261b"/>';
  const dots = (x, y) => [[5.500, 5.500], [14.500, 5.500], [10, 10], [5.500, 14.500], [14.500, 14.500]].map(([a, b]) => '<circle cx="' + (x + a) + '" cy="' + (y + b) + '" r="1.300" fill="#a86a2e" opacity=".5"/>').join('');
  const pc = (x, y, c, k, r) => '<g' + (k !== undefined ? ' data-k="' + k + '" class="can" role="button" aria-label="駒を動かす"' : '') + ' transform="translate(' + x + ' ' + y + ')">' + (k !== undefined ? '<rect width="20" height="20" fill="#fff" opacity=".01"/><circle class="halo" cx="10" cy="10" r="9"/>' : '') + '<circle cx="10" cy="11" r="' + (r || 7.200) + '" fill="#33261b" opacity=".5"/><circle cx="10" cy="10" r="' + (r || 7.200) + '" fill="' + COL[c] + '" stroke="' + RIM[c] + '" stroke-width="1.100"/>' + [[0, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]].map(([a, b]) => '<circle cx="' + (10 + a) + '" cy="' + (10 + b) + '" r="1.100" fill="' + (c ? '#fff6e2' : '#2e4a63') + '"/>').join('') + '</g>';
  const dice = (S) => (S.sh ? '<span class="dz">' + S.sh.map((u) => '<svg viewBox="0 0 20 18"><path d="M10 1.500 18.500 16.500H1.500Z" fill="#f6e7c8" stroke="#4a3524" stroke-width="1.300" stroke-linejoin="round"/>' + (u ? '<circle cx="10" cy="6" r="2.300" fill="#c7372f"/>' : '<path d="M10 9v5M7 14.300h6" stroke="#a86a2e" stroke-width="1"/>') + '</svg>').join('') + '</span>' : '');
  BGCards({
    id: 'ur', en: 'Royal Game of Ur', title: 'ウルのゲーム', sub: '4500年前の王の墓から見つかった、世界でいちばん古い盤ゲームのひとつ。<br />取って、取られて、花のマスをうばい合います。',
    engine: E, levels: ['よわい', 'ふつう', 'つよい'], unit: '上がった駒',
    options: [{ key: 'few', name: '駒を4つずつ', tag: '短い勝負', def: false, desc: '7つではなく、4つを先に上がらせたら勝ちにします。' }],
    board(x) {
      const S = x.S, me = x.me, L = x.can && S.ph === 'move' ? E.moves(S) : [], a = S.act; let h = '<path d="M0 0H80V20H120V0H160V60H120V40H80V60H0Z" fill="none" stroke="#4a3524" stroke-width="4" stroke-linejoin="round"/>';
      const sq = (p, i) => { const [c, r] = cell(p, i), X = c * 20, Y = r * 20; h += '<rect x="' + X + '" y="' + Y + '" width="20" height="20" fill="' + (E.flower(i) ? '#f3c98a' : i > 4 && i < 13 ? '#e8b974' : p ? '#cfd9e0' : '#fbeac8') + '" stroke="#4a3524" stroke-width=".9"/>' + (E.flower(i) ? rose(X, Y) : dots(X, Y)); };
      for (let i = 1; i < 15; i++) { sq(0, i); if (i < 5 || i > 12) sq(1, i); }
      if (a && a[1] === 'm' && a[3] < E.HOME) { const [c, r] = cell(a[0] ^ me, a[3]); h += '<rect x="' + (c * 20 + 1) + '" y="' + (r * 20 + 1) + '" width="18" height="18" fill="none" stroke="#f0b429" stroke-width="2.200"/>'; }
      for (const v of L) { const t = E.to(S, me, v, S.v); if (t < E.HOME) { const [c, r] = cell(0, t); h += '<circle cx="' + (c * 20 + 10) + '" cy="' + (r * 20 + 10) + '" r="' + (S.pos[me ^ 1].includes(t) && E.both(t) ? 9 : 3) + '" fill="' + (S.pos[me ^ 1].includes(t) && E.both(t) ? 'none' : '#1f6b4f') + '" stroke="' + (S.pos[me ^ 1].includes(t) && E.both(t) ? '#c7372f' : '#fff') + '" stroke-width="1.600"/>'; } }
      for (const p of [me ^ 1, me]) S.pos[p].forEach((z, i) => { if (z < 1 || z >= E.HOME) return; const [c, r] = cell(p ^ me, z); h += pc(c * 20, r * 20, p ^ me, L.includes(i) ? i : undefined); });
      const row = (p) => { const w = S.pos[p].filter((z) => !z).length, i = L.find((v) => !S.pos[me][v]); return '<div class="ur"><div class="seat' + on(x, p) + '">' + esc(x.names[p]) + '<small>上がり ' + E.home(S, p) + '/' + S.pos[p].length + '</small></div>' + '<div class="wt">' + (p === me && i !== undefined ? '<button class="nw" data-k="' + i + '">新しい駒を出す</button>' : '<small>まだ ' + w + '個</small>') + '<svg viewBox="0 0 ' + Math.max(1, S.pos[p].length) * 14 + ' 16">' + Array.from({ length: w }, (_, k) => pc(k * 14 - 3, -2, p ^ me, undefined, 5.600)).join('') + '</svg></div></div>'; };
      return row(me ^ 1) + '<svg class="ub" viewBox="-3 -3 166 66" aria-label="盤">' + h + '</svg><div class="th">' + (S.v >= 0 ? dice(S) + '<b>' + S.v + '</b>' + (S.ph === 'roll' && a && a[1] === 'm' && E.flower(a[3]) ? '<span>花のマス！</span>' : '') : '<span>さいころをふって始めます</span>') + '</div>' + row(me);
    },
    hand: () => '',
    acts: (x) => (x.can && x.S.ph === 'roll' ? [{ k: 'r', t: 'さいころをふる', go: true }] : []),
    press(x, k) { const m = k === 'r' ? 'r' : +k; if (E.ok(x.S, x.me, m)) return { move: m }; return { bad: x.S.ph === 'roll' ? '先に、さいころをふってください' : 'その駒は、いま動かせません' }; },
    say(x) {
      const S = x.S, a = S.act, n = x.names[S.turn]; if (S.ph === 'move') { if (!E.moves(S).length) return (S.turn === x.me ? '' : n + 'は') + S.v + (S.v ? '。動かせる駒がありません' : '。お休みです'); return x.can ? S.v + 'が出ました。動かす駒を選んでください' : n + 'は' + S.v; }
      const w = a && a[1] === 'm' ? (a[4] ? (a[0] === x.me ? '相手の駒を、ふり出しにもどしました！' : 'あなたの駒が、ふり出しにもどされました！') : a[3] === E.HOME ? (a[0] === x.me ? '1つ上がりました！' : n + 'の駒が上がりました。') : '') : ''; return x.can ? w + (a && a[0] === x.me && a[1] === 'm' ? '花のマス！ もう1回ふれます' : 'あなたの番です') : w || n + 'の番です';
    },
    hold: (S) => (S.act && S.act[1] === 'm' && S.act[4] ? 900 : 0), sound: (a, S, p, m) => (m === 'r' ? 'deal' : S.act[4] || S.act[3] === E.HOME ? 'collect' : S.act[1] === 'm' ? 'place' : 'pick'), wait: (l, S) => (S.ph === 'roll' ? 520 : 760),
    note: () => '手前の道が、あなたの道です。左へ進んでから、まん中の道を右へ進み、手前にもどって上がります。',
  });
})();
''', '''.ur { display: flex; align-items: center; gap: 8px; } .ur .seat { flex: 0 0 108px; } .ur .wt { flex: 1; min-width: 0; font-size: 12px; font-weight: 700; } .ur .wt svg { display: block; width: 100%; max-width: 190px; height: auto; margin-top: 2px; } .ub { width: 100%; height: auto; display: block; margin: 8px 0; } .nw { border: 2px solid #4a3524; border-radius: 9px; background: #ffd273; font: inherit; font-weight: 900; padding: 5px 10px; cursor: pointer; color: #33261b; }
.can { cursor: pointer; } .halo { fill: none; stroke: #f0b429; stroke-width: 2; animation: hl 1s infinite alternate; } @keyframes hl { to { stroke: #c7372f; } } .th { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 36px; margin: 6px 0; font-size: 13px; font-weight: 700; } .th b { font-size: 26px; } .dz { display: inline-flex; gap: 4px; } .dz svg { width: 28px; }
''', (), 'cardtable')
