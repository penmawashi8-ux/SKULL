// 1つずつ作りがちがうゲームの台本。数字は、サイトの解析記事にあるもの
const { snap } = require('./autoplay.cjs');
const S = {}, G = (id, title, w, post, o, ...segs) => { S[id] = { title, w, post, ...o, prep: o.prep || (async (X) => { if (o.pvp) await X.p.locator('[data-mode=pvp]').first().click(); await X.p.locator('#start-btn').click(); if (o.first) await o.first(X); return { base: await snap(X) }; }), segs: segs.map(([say, a, b, set, run]) => ({ say, cap: [a, b], set: set && (async (X, s) => X.load(set(JSON.parse(JSON.stringify(s.base)), s))), run })) }; };
const nth = (X, sel, i) => X.tap(X.p.locator(sel).nth(i));
/** 残り時間いっぱい、f をくり返す（false が返ったら止める） */
const loop = async (X, gap, f, w = 300) => { await X.sleep(w); while (X.left() > .5) { if ((await f()) === false) break; await X.sleep(gap); } };
const over = (X) => X.ev(() => !document.getElementById('overlay').classList.contains('hidden'));
const rand = (X, v) => X.ev((v) => { Math.random = () => v; }, v);
const rk = (c) => c % 13, su = (c) => Math.floor(c / 13), red = (c) => su(c) === 1 || su(c) === 2;

/* ── 盤 ── */
const cells = (list, gap, w, se) => async (X) => { await X.sleep(w || 700); for (const i of list) { if (await over(X)) return; await nth(X, '#board .cell', i); if (se) X.se(se); await X.sleep(gap); } if (await over(X)) X.se('fanfare'); };
const grid = (n, s) => { const a = Array(n * n).fill(0); s.split('/').forEach((r, y) => [...r].forEach((c, x) => { a[y * n + x] = c === 'x' ? 1 : c === 'o' ? 2 : 0; })); return a; };
G('reversi', 'リバーシ', 450, ['たくさん取ると負ける!? リバーシの落とし穴', '「少なく取る」だけを守る人は、ほぼいちばん多く取るCPUに31.6%しか勝てません。角と動ける場所の両方が大事です。'], { pvp: true, top: 70 },
  ['1手で、ぜんぶ、ひっくり返るのだ！', '1手で [ぜんぶ]', 'ひっくり返る！', (b) => ({ ...b, bonusRule: false, bonus: [], current: 1, board: grid(8, '.oooooox/oo...ox./o.o.ox../o..o.x../o.o.o.../oo...o../o.....o./x......x') }), cells([0], 900, 1100, 'jajan')],
  ['はさめば、自分の色。ルールは、これだけ。', 'はさんだら', '[自分の色！]', (b) => ({ ...b, bonusRule: false, bonus: [] }), async (X) => loop(X, 420, async () => { const n = await X.ev(() => [...document.querySelectorAll('#board .cell')].findIndex((c) => c.querySelector('.hint'))); if (n < 0) return false; await nth(X, '#board .cell', n); })],
  ['いちばん強いのは、角。取ったら、二度と返されない！', '[角]を取れば', '二度と返されない', (b) => ({ ...b, bonusRule: false, bonus: [], current: 1, board: grid(8, '......../.o..oo../..xxxo../..xxxo../..xoxx../..ooox../......../........') }), cells([0], 900, 900, 'levelup')],
  ['でも、少なく取るだけでも、勝率は32パーセント。奥が深いのだ！', '少なく取るだけでは', '勝率 [32%]', undefined, async (X) => loop(X, 420, async () => { const n = await X.ev(() => [...document.querySelectorAll('#board .cell')].findIndex((c) => c.querySelector('.hint'))); if (n < 0) return false; await nth(X, '#board .cell', n); })]);
G('gomoku', '五目並べ', 480, ['先手必勝なのに、なぜ勝てない？', '先手必勝が証明されているのは15×15の盤。11×11では、白の2手目20通りのうち5通りで黒の必勝を確かめました。'], { pvp: true, top: 60 },
  ['ここに置いたら、もう、止められないのだ！', 'ここに置いたら', '[止められない！]', (b) => ({ ...b, crushRule: false, crush: [], current: 1, board: grid(11, '.../.../..o/.../.......o/...xx/...o.x/...o.x') }), cells([60, 57, 49, 38, 93], 300, 800)],
  ['先に、5つ並べたら勝ち。ルールは、これだけ！', '先に [5つ]', '並べたら勝ち', (b) => ({ ...b, crushRule: false, crush: [] }), cells([60, 49, 48, 62, 72, 36, 70], 480, 300)],
  ['じつは、大きな盤では、先に打つ人が必ず勝てると、証明されているのだ。', '大きな盤では', '[先手必勝！]', undefined, cells([50, 71, 59, 47], 520, 300)],
  ['コツは、三と四を、同時に作ること！', 'コツは [三と四]を', '同時に作る', (b) => ({ ...b, crushRule: false, crush: [], current: 1, board: grid(11, '.../.../.../.....x/..oxxx/.....x.o/....oo') }), cells([4 * 11 + 6, 4 * 11 + 7, 2 * 11 + 5, 7 * 11 + 5, 11 + 5], 480, 700)]);
G('marubatsu', 'まるばつ', 400, ['引き分けがなくなる、まるばつ', '起こりうる対局は255,168通りで、その51.41%が先手の勝ち。ただし、おたがいに間違えなければ引き分けです。'], { pvp: true },
  ['まるばつは、間違えなければ、かならず引き分け。つまらないのだ？', 'まるばつは', '必ず [引き分け？]', (b) => ({ ...b, vanish: false }), cells([4, 0, 8, 2, 1, 7, 5, 3, 6], 330, 300)],
  ['そこで、このサイトでは、4つ目を置くと、1つ目が消える！', '4つ目を置くと', '[1つ目が消える！]', (b) => ({ ...b, vanish: true }), cells([4, 0, 8, 2, 1, 7, 6], 480, 300)],
  ['だから、引き分けにならない。ずっと、勝負がつづくのだ！', 'だから', '[引き分けなし！]', undefined, cells([3, 5, 2, 0], 520, 300)],
  ['ちなみに、ふつうのまるばつは、25万5168通り、ぜんぶ調べたのだ。', 'ふつうの対局は', '[25万5168通り]', (b) => ({ ...b, vanish: false }), cells([0, 4, 8, 2, 6, 7, 3], 520, 300)]);

/* ── トランプ1人遊び ── */
const klon = (b, o) => Object.assign(b, { draw: 1, shuffleRule: false, stock: [], waste: [], founds: [[], [], [], []] }, o);
const kfin = (r) => [0, 1, 2, 3].map((s) => Array.from({ length: r }, (_, i) => s * 13 + i));
const up = (a) => a.map((c) => ({ c, up: true }));
const kmoves = (list, gap) => async (X) => { await X.sleep(700); for (const [f, t] of list) { if (X.left() < .3) return; if (f === 's') { await X.tap('#stock .card, #stock .slot'); await X.sleep(gap); continue; } await X.tap(typeof f === 'string' ? f : X.p.locator('#tableau .col').nth(f[0]).locator('.card').nth(f[1])); await X.sleep(180); await X.tap(typeof t === 'string' ? t : X.p.locator('#tableau .col').nth(t).locator('.card, .slot').last()); await X.sleep(gap); } if (await over(X)) X.se('fanfare'); };
const C = (s, r) => s * 13 + r - 1;   // s: 0♠ 1♥ 2♦ 3♣
G('solitaire', 'ソリティア', 420, ['最初からAが1枚も見えない確率は？', '55.01%の配りは、Aが1枚も表に出ていません。1枚めくりでは、山札を混ぜ直しても崩せる配りは増えません。'], {},
  ['さいごに、ぜんぶ片づく、この瞬間が、気持ちいいのだ！', 'ぜんぶ片づく', '[この瞬間！]', (b) => klon(b, { founds: kfin(11), cols: [up([C(0, 13), C(1, 12)]), up([C(1, 13), C(0, 12)]), up([C(3, 13), C(2, 12)]), up([C(2, 13), C(3, 12)]), [], [], []] }), kmoves([[[0, 1], '#f1'], [[1, 1], '#f0'], [[2, 1], '#f2'], [[3, 1], '#f3'], [[0, 0], '#f0'], [[1, 0], '#f1']], 60)],
  ['赤と黒を、たがいちがいに、大きい順に重ねていく。', '[赤と黒]を交互に', '大きい順に重ねる', (b) => klon(b, { stock: [3, 17, 44, 22, 9, 31, 40, 28], cols: [up([C(3, 9)]), [{ c: C(0, 4), up: false }, ...up([C(1, 8)])], [{ c: C(1, 1), up: false }, { c: C(2, 11), up: false }, ...up([C(0, 7)])], [{ c: C(1, 5), up: false }, { c: C(0, 1), up: false }, ...up([C(2, 6)])], [{ c: C(3, 2), up: false }, { c: C(0, 13), up: false }, ...up([C(3, 12)])], [{ c: C(2, 3), up: false }, { c: C(3, 6), up: false }, ...up([C(2, 13)])], [{ c: C(2, 9), up: false }, { c: C(3, 4), up: false }, ...up([C(0, 10)])]] }), kmoves([[[1, 1], 0], [[2, 2], 0], [[3, 2], 0], [[4, 2], 5], [[2, 1], 5]], 330)],
  ['じつは、配られたとき、半分以上は、エースが、1枚も見えない！', '半分以上は', '[Aが1枚も見えない]', undefined, kmoves([['s'], ['s'], ['s']], 700)],
  ['エースが出たら、すぐ上へ。4つのマークを、ぜんぶそろえたら、クリア！', '[A]からKまで', 'そろえたらクリア！', (b) => klon(b, { founds: [[0], [], [26], []], stock: [20, 45, 33], cols: [up([C(0, 9), C(1, 1)]), up([C(1, 6), C(0, 2)]), up([C(3, 11), C(2, 2)]), up([C(2, 12), C(3, 1)]), up([C(0, 13), C(1, 2)]), up([C(3, 8), C(0, 3)]), up([C(1, 10), C(2, 3)])] }), kmoves([[[0, 1], '#f1'], [[1, 1], '#f0'], [[2, 1], '#f2'], [[3, 1], '#f3'], [[4, 1], '#f1'], [[5, 1], '#f0'], [[6, 1], '#f2']], 90)]);
const fc = (b, o) => Object.assign(b, { cellCount: 4, extraRule: false, extra: null, cells: [null, null, null, null], founds: [[], [], [], []] }, o);
const ffin = (n) => kfin(n), slot = (i) => `#top-row > * >> nth=${i}`;
G('freecell', 'フリーセル', 430, ['空きを1つ作るなら、上？それとも列？', '空きセルを1つ空けると動かせる枚数は1枚増えるだけ。列を1つ空けると倍になります。'], {},
  ['ぜんぶのカードが、最初から見えている。運じゃなくて、頭脳戦！', 'カードは最初から', '[ぜんぶ見える]', (b) => fc(b, {}), async (X) => { await X.sleep(3000); }],
  ['左上の、4つの空きに、カードを、よけておけるのだ。', '4つの空きに', '[よけておく]', undefined, async (X) => { for (const [c, t] of [[0, 0], [2, 1], [5, 2]]) { await X.sleep(420); await X.tap(X.p.locator('#tableau .col').nth(c).locator('.card').last()); await X.sleep(250); await X.tap(slot(t)); } }],
  ['ここで大事なのが、列。1列まるごと空けると、動かせる枚数が、倍！', '[列]を空けると', '動かせる枚数が [倍！]', (b) => fc(b, { cols: [[C(0, 5)], [C(1, 13), C(0, 12), C(1, 11), C(0, 10)], [C(2, 6)], [C(3, 13), C(2, 12)], [C(0, 13), C(1, 12), C(3, 11), C(2, 10)], [C(3, 10), C(1, 9), C(3, 8)], [C(2, 13), C(3, 12), C(2, 11)], [C(0, 9), C(1, 8)]], founds: [[0, 1, 2, 3], [13, 14, 15, 16, 17, 18, 19].slice(0, 7), [26, 27, 28, 29, 30], [39, 40, 41, 42, 43, 44, 45].slice(0, 7)] }), async (X) => { await X.sleep(500); await X.tap(X.p.locator('#tableau .col').nth(0).locator('.card').last()); await X.sleep(300); await X.tap(X.p.locator('#tableau .col').nth(2).locator('.card').last()); await X.sleep(800); const i = await X.ev(() => { const s = [...document.querySelectorAll('#tableau .col')][7].querySelectorAll('.card'); return s.length - 2; }); await X.tap(X.p.locator('#tableau .col').nth(7).locator('.card').nth(Math.max(0, i))); await X.sleep(350); await X.tap(X.p.locator('#tableau .col').nth(4).locator('.card').last()); }],
  ['エースからキングまで、4つのマークをそろえたら、クリアなのだ！', 'ぜんぶそろえて', '[クリア！]', (b) => fc(b, { founds: ffin(12), cols: [[C(0, 13)], [C(1, 13)], [C(2, 13)], [C(3, 13)], [], [], [], []] }), async (X) => { for (let i = 0; i < 4; i++) { await X.sleep(330); await X.tap(X.p.locator('#tableau .col').nth(i).locator('.card').last()); await X.sleep(200); const n = await X.p.locator('#top-row > *').count(); await X.tap(slot(n - 4 + i)); } X.se('fanfare', .1); }]);
const sc = (a) => Array.from({ length: 10 }, (_, i) => (a[i] || []).map((x) => (typeof x === 'number' ? { c: x - 1, up: true } : { c: +x - 1, up: false })));
const sp = (b, cols, o) => Object.assign(b, { suits: 1, peekRule: true, cols: sc(cols), stock: Array.from({ length: 50 }, (_, i) => (i * 5) % 13), done: 0 }, o);
const smove = (list, gap) => async (X) => { await X.sleep(600); for (const [f, i, t] of list) { await X.tap(X.p.locator('#tableau .col').nth(f).locator('.card').nth(i)); await X.sleep(200); await X.tap(X.p.locator('#tableau .col').nth(t).locator('.card, .slot').last()); await X.sleep(gap); } };
G('spider', 'スパイダー', 430, ['KからAまでそろうと、ごっそり消える！', 'オリジナルルール「のぞき見」で、伏せた札を先に見ることもできます。1種類・2種類・4種類から、むずかしさを選べます。'], {},
  ['キングから、エースまで、つながったら、ごっそり消えるのだ！', 'K から A まで', '[ごっそり消える！]', (b) => sp(b, [['4', 13, 12, 11, 10, 9, 8, 7], ['9', '2', 6, 5, 4], ['11', 3, 2, 1], ['5', 9], ['6', '1', 12], ['3', 10], ['8', 2], ['12', '7', 5], ['2', 11], ['10', 8]]), async (X) => { await smove([[1, 2, 0], [2, 1, 0]], 350)(X); X.se('fanfare'); }],
  ['1つ小さい数を、どんどん重ねていくだけ。', '[1つ小さい数]を', '重ねるだけ', (b) => sp(b, [['4', '3', 9], ['9', '2', 8], ['11', '6', 7], ['5', '9', 6], ['6', '1', 5], ['3', '8', 4], ['8', '10', 12], ['12', '7', 11], ['2', '4', 10], ['10', '1', 3]]), smove([[1, 2, 0], [2, 2, 0], [3, 2, 0], [4, 2, 0]], 260)],
  ['伏せたカードを、のぞき見できる、このサイトだけのルールも！', '伏せた札を', '[のぞき見！]', undefined, async (X) => { await X.sleep(500); await X.tap('#peek-btn'); await X.sleep(700); await X.tap(X.p.locator('#tableau .col').nth(6).locator('.card').first()); X.se('title'); }],
  ['最初は、1種類のマークだけで、ゆっくり遊べるのだ。', 'はじめは', '[1種類]でやさしい', undefined, async (X) => { await X.sleep(500); await smove([[7, 2, 6], [8, 2, 7]], 300)(X).catch(() => {}); }]);
/* トライピークス・ピラミッドは、開いている札を読んで、出せるものを順に押す */
const val = (X, sel) => X.ev((sel) => [...document.querySelectorAll(sel)].map((e) => ({ k: e.dataset.k, v: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf((e.querySelector('.r') || {}).textContent) + 1 })), sel);
const tri = (gap) => async (X) => loop(X, gap, async () => { const w = (await val(X, '#waste-pile .card'))[0], L = (await val(X, '#board .card[data-k]:not(.locked)')).filter((c) => { const d = Math.abs(c.v - w.v); return d === 1 || d === 12; }); if (L.length) await X.tap(`#board .card[data-k="${L[0].k}"]`); else await X.tap('#stock-pile .card'); });
const tpeak = (b, open, w) => { /* 開いている下の段を、ひと続きに出せる並びへ入れかえる */ const all = [...b.board, ...b.stock, ...b.waste], n = b.board.length; const take = (r) => { const i = all.findIndex((c) => rk(c) === r); return all.splice(i, 1)[0]; }; const L = open.map(take), W = take(w); const rest = all; b.board = rest.splice(0, n - open.length).concat(L); b.waste = [W]; b.stock = rest; b.solvable = false; b.wrap = true; return b; };
G('tripeaks', 'トライピークス', 440, ['1つちがいで10枚連続！止まらない', 'AとKをつなげる設定なら、96.8%の配りは最後まで崩せます。つなげないと73.4%です。'], {},
  ['1つちがいの数を、つぎつぎに、消していくのだ！', '[1つちがい]を', 'つぎつぎ消す！', (b) => tpeak(b, [4, 5, 6, 7, 8, 9, 10, 11, 12, 0], 3), tri(130)],
  ['いまの数が7なら、6か8。つながるほど、点が高い！', '7なら [6か8]。', 'つながるほど高得点', (b) => tpeak(b, [7, 5, 6, 8, 9, 2, 3, 10, 0, 12], 6), tri(330)],
  ['エースとキングも、つながるのだ。', '[AとK]も', 'つながる', (b) => tpeak(b, [12, 0, 1, 0, 2, 7, 5, 9, 4, 11], 11), tri(300)],
  ['じつは、97パーセントの配りは、最後まで、ぜんぶ消せる！', '配りの [97%]は', '全部消せる！', undefined, tri(260)]);
const pyr = (gap) => async (X) => loop(X, gap, async () => { const L = await val(X, '#pyramid .card[data-k]:not(.locked)'), w = (await val(X, '#waste-pile .card'))[0]; const k = L.find((c) => c.v === 13); if (k) return X.tap(`#pyramid [data-k="${k.k}"]`); for (const a of L) for (const c of L) if (a.k !== c.k && a.v + c.v === 13) { await X.tap(`#pyramid [data-k="${a.k}"]`); await X.sleep(170); return X.tap(`#pyramid [data-k="${c.k}"]`); } if (w && w.v) { if (w.v === 13) return X.tap(X.p.locator('#waste-pile .card').last()); const a = L.find((c) => c.v + w.v === 13); if (a) { await X.tap(`#pyramid [data-k="${a.k}"]`); await X.sleep(170); return X.tap(X.p.locator('#waste-pile .card').last()); } } return X.tap('#stock-pile .card'); });
const plow = (b, want) => { const all = [...b.pyr, ...b.stock]; const L = want.map((r) => { const i = all.findIndex((c) => rk(c) === r - 1); return all.splice(i, 1)[0]; }); b.pyr = all.splice(0, 21).concat(L); b.stock = all; b.waste = []; b.solvable = false; return b; };
G('pyramid', 'ピラミッド', 440, ['足して13！崩せるのは3.9%だけ!?', 'めくり直し1回だと、崩せる配りは3.9%だけ。3回にすると67.8%まで上がります。'], {},
  ['足して、13になる2枚を、消していくのだ！', '足して [13]になる', '2枚を消す！', (b) => plow(b, [5, 8, 11, 2, 6, 7, 13]), pyr(220)],
  ['クイーンは12、だから、エースと。キングは、1枚で消える！', '[Q]は12だからAと。', '[K]は1枚で', (b) => plow(b, [12, 1, 10, 3, 13, 9, 4]), pyr(280)],
  ['山を1回しか使えないと、ぜんぶ崩せるのは、たったの4パーセント！', '山を1回だけだと', '崩せるのは [4%！]', undefined, pyr(300)],
  ['3回使えるなら、68パーセント。やさしくも、むずかしくもできるのだ。', '3回使えれば', '[68%]崩せる', undefined, pyr(300)]);

/* ── 数字と絵のパズル ── */
const slide = (n, k) => { const b = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n)); let z = n * n - 1, last = -1; const seq = []; let s = 7; const r = () => (s = (s * 48271) % 2147483647); for (let i = 0; i < k; i++) { const o = [z - n, z + n, z % n ? z - 1 : -1, z % n < n - 1 ? z + 1 : -1].filter((x) => x >= 0 && x < n * n && x !== last); const t = o[r() % o.length]; b[z] = b[t]; b[t] = 0; last = z; seq.unshift(z); z = t; } return { b, blank: z, seq }; };
const s15 = (n, k) => (b, st) => { const q = slide(n, k); st.seq = q.seq; return { ...b, size: n, b: q.b, blank: q.blank, moves: 0 }; };
const sl = (gap) => async (X, st) => loop(X, gap, async () => { if (!st.seq.length) return false; await nth(X, '#board .t', st.seq.shift()); if (!st.seq.length) X.se('fanfare', .2); });
G('15puzzle', '15パズル', 440, ['どんなにバラバラでも、31手でそろう', '3×3は181,440局面を全部調べて、どんな並びでも31手あればそろうと分かりました。'], { top: 40 },
  ['ばらばらの数字が、ぴたっと、そろう瞬間！', 'ばらばらの数字が', '[ぴたっとそろう！]', s15(4, 8), sl(200)],
  ['空いているマスへ、すべらせるだけ。ルールは、10秒！', '空きマスへ', '[すべらせるだけ]', s15(4, 60), sl(230)],
  ['3かける3の盤を、18万通り、ぜんぶ調べたら。', '18万通りを', '[ぜんぶ調べたら]', s15(3, 31), sl(150)],
  ['どんなにばらばらでも、31手あれば、必ずそろうのだ！', 'どんな並びでも', '[31手]でそろう！', undefined, sl(110)]);
const g48 = (n, s) => { const a = s.split(' ').map(Number); while (a.length < n * n) a.push(0); return a; };
const dir = (list, gap) => async (X) => { await X.sleep(600); for (const d of list) { if (X.left() < .25 || await over(X)) break; await X.tap('#dir-' + d); await X.sleep(gap); } };
const push = (gap) => async (X) => { let i = 0; await loop(X, gap, async () => { await X.tap('#dir-' + ['left', 'down', 'left', 'down', 'left', 'down', 'right', 'down'][i++ % 8]); }); };
G('2048', '2048', 440, ['3×3だと、2048は絶対に作れない', '3×3で作れるいちばん大きい札は1024。この広さでは、2048は絶対に作れません。'], { top: 55 },
  ['同じ数が、くっついて、倍、倍、倍！', '同じ数が [くっついて]', '倍！倍！倍！', (b) => ({ ...b, undo: false, g: g48(4, '512 256 128 64 0 0 0 64 0 0 2 0 0 0 0 4') }), dir(['up', 'left', 'left', 'left', 'left'], 330)],
  ['上下左右に、動かすだけ。めざすのは、2048！', '動かすだけで', '[2048]をめざす', (b) => b, push(190)],
  ['ところが、3かける3の盤だと、2048は、絶対に作れないのだ！', '3×3の盤だと', '[絶対に作れない]', (b) => ({ ...b, size: 3, g: g48(3, '512 256 128 0 0 64 0 2 64') }), dir(['up', 'up', 'left', 'left', 'left'], 500)],
  ['コツは、大きい数を、かどに置いて、動かさないこと！', '大きい数は', '[かどに置く]', (b) => ({ ...b, g: g48(4, '4 0 0 2 16 8 0 0 64 32 0 2 512 256 128 128') }), dir(['left', 'left', 'left', 'down', 'left'], 480)]);
G('mine', 'マインスイーパ', 440, ['運じゃない！90.5%は考えれば解ける', '運に頼らず最後まで解ける盤は、9×9で90.5%、14×18で28.2%でした。'], { first: async (X) => { await nth(X, '#board .c', 40); }, top: 45 },
  ['1つ開けたら、ドバッと広がるのだ！', '1つ開けたら', '[ドバッと広がる！]', (b) => { b.open = b.open.map(() => (typeof b.open[0] === 'number' ? 0 : false)); return b; }, async (X) => { await X.sleep(700); await nth(X, '#board .c', 40); X.se('levelup'); }],
  ['数字は、まわりの8マスに、爆弾が何個あるか。', '数字は [まわり]に', 'ある爆弾の数', undefined, async (X, s) => { const b = await X.ev(() => null); const safe = s.base.mine.map((m, i) => (!m && !s.base.open[i] && s.base.num[i] ? i : -1)).filter((i) => i >= 0); s.safe = safe; await loop(X, 520, async () => { if (!s.safe.length) return false; await nth(X, '#board .c', s.safe.shift()); }); }],
  ['じつは、90パーセントの盤は、運にたよらず、考えるだけで解ける！', '[90%]の盤は', '考えれば解ける', undefined, async (X, s) => loop(X, 330, async () => { if (!s.safe.length) return false; await nth(X, '#board .c', s.safe.shift()); })],
  ['でも、1つまちがえたら、ドカン！', 'でも [1つ]まちがえると', '…', undefined, async (X, s) => { await X.sleep(900); await nth(X, '#board .c', s.base.mine.findIndex((m) => m)); X.se('bomb'); }]);
G('sudoku', 'ナンプレ', 480, ['「鬼」の4割は、ふつうの解き方では解けない', '作った「鬼」1,000問のうち38.8%は、基本の手筋4種だけでは解けませんでした。'], { top: 40 },
  ['あと少しで、完成！ この、うまっていく感じが、最高なのだ。', 'うまっていくのが', '[気持ちいい！]', (b, s) => { b.grid = b.sol.slice(); s.hole = [30, 41, 50, 39]; s.hole.forEach((i) => { b.grid[i] = 0; b.puz[i] = 0; }); return b; }, async (X, s) => { for (const i of s.hole) { await X.sleep(260); await nth(X, '#board .cell', i); await X.sleep(200); await X.tap('#num-' + s.base.sol[i]); } X.se('fanfare', .1); }],
  ['たて、よこ、四角の中に、1から9を、1回ずつ。', 'たて・よこ・四角に', '[1〜9を1回ずつ]', (b) => b, async (X, s) => { s.L = s.base.grid.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0 && i < 63); await loop(X, 330, async () => { const i = s.L.shift(); await nth(X, '#board .cell', i); await X.sleep(220); await X.tap('#num-' + s.base.sol[i]); }); }],
  ['いちばんむずかしい「鬼」は、4割が、基本の解き方では、とけない！', '「鬼」の [約4割]は', '基本だけでは解けない', undefined, async (X, s) => loop(X, 330, async () => { const i = s.L.shift(); await nth(X, '#board .cell', i); await X.sleep(220); await X.tap('#num-' + s.base.sol[i]); })],
  ['やさしい問題から、いくらでも遊べるのだ。', 'やさしい問題から', '[いくらでも]', undefined, async (X, s) => loop(X, 260, async () => { const i = s.L.shift(); await nth(X, '#board .cell', i); await X.sleep(180); await X.tap('#num-' + s.base.sol[i]); })]);
const paint = (X, i) => X.tap(`#wrap .cell[data-i="${i}"]`);
G('picross', 'お絵かきロジック', 400, ['数字をぬるだけで、絵が出てくる！', '入っている24問は、どれも答えが1つだけ。23問は、行と列を1本ずつ見るだけで解けます。'], { first: async (X) => { X.sol = null; } },
  ['数字のとおりに、ぬるだけで、絵が出てくるのだ！', '数字のとおりに', '[ぬるだけ！]', (b) => b, async (X, s) => { s.sol = await X.ev(() => { const top = [...document.querySelectorAll('#wrap .ctop')], left = [...document.querySelectorAll('#wrap .cleft')], num = (e) => +(e.textContent.trim() || 0), n = Math.sqrt(document.querySelectorAll('#wrap .cell[data-i]').length), CH = top.length / n, CW = left.length / n; const T = Array.from({ length: n }, (_, c) => Array.from({ length: CH }, (_, y) => num(top[y * n + c])).filter(Boolean)), L = Array.from({ length: n }, (_, r) => Array.from({ length: CW }, (_, x) => num(left[r * CW + x])).filter(Boolean)), cl = (a) => { const o = []; let k = 0; for (const v of a) { if (v) k++; else if (k) { o.push(k); k = 0; } } if (k) o.push(k); return o.join(); }; const rows = L.map((l) => { const o = []; for (let m = 0; m < 1 << n; m++) { const a = Array.from({ length: n }, (_, i) => (m >> i) & 1); if (cl(a) === l.filter(Boolean).join()) o.push(a); } return o; }); let res = null; const go = (r, a) => { if (res) return; if (r === n) { if (T.every((t, c) => cl(a.map((x) => x[c])) === t.filter(Boolean).join())) res = a.flat(); return; } for (const x of rows[r]) go(r + 1, a.concat([x])); }; go(0, []); return res || { T, L }; }); if (!Array.isArray(s.sol)) throw new Error('解けない ' + JSON.stringify(s.sol)); s.q = s.sol.map((v, i) => (v ? i : -1)).filter((i) => i >= 0); await loop(X, 230, async () => { if (s.q.length < 6) return false; await paint(X, s.q.shift()); }); }],
  ['5なら、5マス続けて、ぬる。1と2なら、間を空けて、1つと2つ。', '数字は [つづけて]', 'ぬるマスの数', undefined, async (X, s) => { await X.sleep(500); if (s.q.length > 4) await paint(X, s.q.shift()); }],
  ['ぜんぶ、答えは1つだけ。24問、確かめたのだ。', '答えは必ず', '[1つだけ]', undefined, async (X, s) => { await X.sleep(500); if (s.q.length > 3) await paint(X, s.q.shift()); }],
  ['さあ、なんの絵が、出てくるのだ？', 'さあ、', '[なんの絵？]', undefined, async (X, s) => { while (s.q.length) { await X.sleep(180); await paint(X, s.q.shift()); } X.se('fanfare', .1); }]);
G('neko', 'ねこさがし', 440, ['ねこは1列に1ぴき。となり合わない！', 'ねこの並べ方は、5×5で14通り、7×7で646通り。問題900問は、どれも答えが1つだけでした。'], {},
  ['ねこは、色のエリアに、1ぴきずつ、かくれているのだ！', '色のエリアに', '[1ぴきずつ]', (b) => ({ ...b, st: b.st.map(() => 0) }), async (X, s) => { for (let r = 0; r < 3; r++) { await X.sleep(420); const l = X.p.locator('#board .cell').nth(r * s.base.size + s.base.sol[r]); await X.tap(l); await X.sleep(110); await X.tap(l); } }],
  ['たてにも、横にも、1ぴきだけ。', 'たてにも横にも', '[1ぴきだけ]', undefined, async (X, s) => { await X.sleep(450); const l = X.p.locator('#board .cell').nth(3 * s.base.size + s.base.sol[3]); await X.tap(l); await X.sleep(110); await X.tap(l); }],
  ['しかも、となり合うのは、いやがる。ななめも、だめ！', 'となり合うのは', '[ななめもダメ！]', undefined, async (X, s) => { await X.sleep(700); const l = X.p.locator('#board .cell').nth(4 * s.base.size + s.base.sol[4]); await X.tap(l); await X.sleep(110); await X.tap(l); }],
  ['ぜんぶ見つけたら、クリア！ かわいいけど、頭を使うのだ。', 'ぜんぶ見つけて', '[クリア！]', undefined, async (X, s) => { for (let r = 5; r < s.base.size; r++) { await X.sleep(400); const l = X.p.locator('#board .cell').nth(r * s.base.size + s.base.sol[r]); await X.tap(l); await X.sleep(110); await X.tap(l); } X.se('fanfare', .1); }]);

/* ── みんなで遊ぶ ── */
const baba = (b, o) => Object.assign(b, { fake: false, realJoker: 52, playerCount: 4, cpus: 3, names: ['あなた', 'CPU1', 'CPU2', 'CPU3'], finishedOrder: [], current: 0 }, o);
G('babanuki', 'ババ抜き', 400, ['ババ抜きは、座る場所で決まってる!?', '6人で20万局まわすと、負ける確率はいちばん不利な席で24.04%、いちばん有利な席で7.66%でした。'], {},
  ['どっちがババ!? さいごの2択が、いちばんこわいのだ！', 'どっちが', '[ババ！？]', (b) => baba(b, { hands: [[5], [52, 18], [], []], finishedOrder: [2, 3] }), async (X) => { await X.sleep(1900); await nth(X, '#victim-hand .pcard', 1); X.se('jajan', .2); }],
  ['となりの人から、1枚引いて、同じ数がそろったら、捨てる。', 'となりから1枚。', '[そろったら捨てる]', (b) => baba(b, { hands: [[5, 9, 11, 1], [18, 22, 52, 12], [24, 37, 25], [14, 38, 51]] }), async (X) => { await X.sleep(700); await nth(X, '#victim-hand .pcard', 0); await X.sleep(1500); }],
  ['じつは、6人だと、座る場所で、負けやすさが、3倍ちがう！', '6人だと席だけで', '[3倍]ちがう！', (b) => baba(b, { hands: [[5, 9, 11, 1, 20, 32], [18, 22, 52, 12, 33], [24, 37, 25, 7], [14, 38, 51, 46]] }), async (X) => { await loop(X, 500, async () => { const n = await X.p.locator('#victim-hand .pcard').count(); if (n) await nth(X, '#victim-hand .pcard', 0).catch(() => {}); }); }],
  ['いちばん負ける席は、24パーセント。いい席は、8パーセントなのだ！', '不利な席 [24%]', '有利な席 [8%]', (b) => baba(b, { hands: [[5, 9], [52, 18, 22], [30, 4], [43, 17]] }), async (X) => { await X.sleep(900); await nth(X, '#victim-hand .pcard', 1); }]);
const mem = async (X, s, r) => { const L = s.base.deck.map((c, i) => (c.rank === r ? i : -1)).filter((i) => i >= 0); await nth(X, '#grid .card', L[0]); await X.sleep(330); await nth(X, '#grid .card', L[1]); };
G('shinkei', '神経衰弱', 480, ['7を取ると、相手のカードを横取り！', '10組・2人で、おたがい全部覚えている場合を計算しました。泥棒セブンの7は、見えたらすぐ取るのが最善です。'], { pvp: true, top: 50 },
  ['同じ数を、2枚めくれば、もらえるのだ！', '同じ数を', '[2枚めくる！]', (b) => b, async (X, s) => { await X.sleep(300); await mem(X, s, 3); await X.sleep(950); }],
  ['このサイトの特別ルール。7を取ると、相手のカードを、横取り！', '[7]を取ると', '相手から横取り！', (b) => { const gone = [1, 2, 4]; b.states = b.states.map((v, i) => (gone.includes(b.deck[i].rank) ? 'taken' : v)); b.pairs = [[], gone.slice()]; return b; }, async (X, s) => { await X.sleep(700); await mem(X, s, 7); X.se('jajan', .6); }],
  ['おたがい、ぜんぶ覚えているなら、7は、見えたらすぐ取るのが正解！', '7が見えたら', '[すぐ取る！]', undefined, async (X, s) => { await X.sleep(1300); await mem(X, s, 9); }],
  ['忘れっぽい人どうしなら、2枚目も、新しいカードをめくるのがコツなのだ。', '忘れる人どうしは', '[新しい札]をめくる', undefined, async (X, s) => { await X.sleep(900); await mem(X, s, 10); await X.sleep(1300); await mem(X, s, 5); }]);
const sevensRun = (gap) => async (X) => loop(X, gap, async () => { const l = X.p.locator('#hand .pcard.playable'); const n = await l.count(); if (n && await X.ev(() => /あなた/.test(document.getElementById('banner').textContent) || document.querySelector('#chip-0.active'))) await X.tap(l.nth(n - 1)).catch(() => {}); });
G('sevens', '7並べ', 440, ['止める人が勝つ！7並べのいじわる戦法', '止めは3回とも使ってよいと分かりました。「ふつう」3人が相手だと、止めない人の1位は22.5%、3回止める人は51.7%です。'], {},
  ['7から順番に、つなげていくだけ、なのだけど。', '[7]から順番に', 'つなげるだけ', (b) => b, sevensRun(500)],
  ['じつは、カードを出さずに、止める人が、強い！', 'じつは [止める人]が', '強い！', undefined, async (X) => { await X.sleep(900); const l = X.p.locator('#pass-btn:not([disabled])'); if (await l.count()) await X.tap(l); }],
  ['ぜんぜん止めない人の1位は、22パーセント。', '止めない人の1位', '[22%]', undefined, sevensRun(500)],
  ['3回止める人は、52パーセント！ いじわるが、正解なのだ。', '3回止める人の1位', '[52%！]', undefined, sevensRun(500)]);
const rolls = (v) => async (X) => { await X.sleep(500); await loop(X, 500, async () => { const l = X.p.locator('#roll-btn:not([disabled])'); if (await l.count()) { await rand(X, v()); await X.tap(l); X.se('roll'); } }, 0); };
G('sugoroku', 'すごろく', 520, ['ゴール直前でふり出しへ!? 大逆転すごろく', '2人なら、先に振る人が53.4%勝ちます。「ドッスン」を入れても、遅れている人が勝つ割合は31.1%から32.8%になるだけでした。'], { top: 30 },
  ['さいころをふって、先に、ゴールした人の勝ち！', 'さいころをふって', '[先にゴール！]', (b) => b, rolls(() => .6)],
  ['相手と同じマスに止まったら、ドッスン！ 相手を、もどしちゃう。', '同じマスに止まると', '[ドッスン！]', (b) => { b.dossun = true; b.positions = [8, 12]; b.boardEvents = b.boardEvents.map((e, i) => (i === 12 ? null : e)); return b; }, async (X) => { await X.sleep(700); await X.tap('#roll-btn'); X.se('roll'); X.se('impact', 1.6); }],
  ['2人なら、先にふる人が、53パーセント勝つのだ。', '先にふる人が', '[53%勝つ]', undefined, rolls(() => .3)],
  ['ぴったり運だめし。家族でも、オンラインでも、遊べるのだ！', '家族でも', '[オンラインでも！]', (b) => { b.positions = [b.boardEvents.length - 5, b.boardEvents.length - 9]; b.boardEvents = b.boardEvents.map(() => null); return b; }, rolls(() => .6)]);
const yz = (b, o) => Object.assign(b, { rolled: true, dice: [1, 1, 1, 1, 1], hold: [false, false, false, false, false], rollsLeft: 2, filled: {}, turn: 0, extra: 0, yzDone: false }, o);
const cat = (X, name) => X.tap(X.p.locator('#sheet .cat', { hasText: name }).first());
G('yacht', 'ヤッツィー', 440, ['あと1個で5つぞろい！ふる？', 'いちばんうまく打ったときの期待点は254.14点。上段ボーナスは68%の確率で取れます。'], { top: 40 },
  ['6が4つ！ あと1個で、50点なのだ！', '6が4つ！', '[あと1個で50点]', (b) => yz(b, { dice: [6, 6, 6, 6, 2], hold: [true, true, true, true, false], rollsLeft: 1 }), async (X) => { await X.sleep(1000); await rand(X, .9); await X.tap('#roll-btn'); X.se('roll'); X.se('fanfare', .8); }],
  ['さいころは、3回まで、ふり直せる。残したいのは、タップ。', '[3回まで]', 'ふり直せる', (b) => yz(b, { dice: [3, 5, 3, 1, 3] }), async (X) => { for (const i of [0, 2, 4]) { await X.sleep(260); await nth(X, '#dice .die', i); } await X.sleep(350); await X.tap('#roll-btn'); X.se('roll'); }],
  ['役は、13こ。どこに書くかが、頭の使いどころ！', '役は [13こ]。', 'どこに書く？', undefined, async (X) => { await X.sleep(900); await cat(X, '3の目'); }],
  ['いちばん上手に遊ぶと、平均254点。あなたは、何点なのだ？', '最高の打ち方で', '平均 [254点]', (b) => yz(b, { dice: [2, 3, 4, 5, 6], filled: { c1: 3, c3: 9, c6: 24, k3: 22, fh: 25 }, turn: 5 }), async (X) => { await X.sleep(1000); await cat(X, '大きい並び'); X.se('levelup'); await X.sleep(400); }]);
G('blackjack', 'ブラックジャック', 440, ['16のとき、もう1枚引く？', '基本戦略で4,000万回まわすと、親の取り分は0.377%。親のまねをすると5.64%まで増えます。'], { css: '.hud,#bet-row{visibility:hidden}' },
  ['いま16点。もう1枚、引くのだ？ 止めるのだ？', 'いま [16点]。', '引く？ 止める？', (b) => { b.shoe = b.shoe.concat([C(0, 9), C(2, 8), C(1, 5), C(3, 8), C(0, 10), C(1, 6), C(2, 10)]); return b; }, async (X) => { await X.sleep(150); await X.tap('#deal-btn'); }],
  ['21に近いほうが勝ち。でも、こえたら負け！', '[21]に近いほうが勝ち。', 'こえたら負け！', undefined, async (X) => { await X.sleep(1100); const l = X.p.locator('#hit-btn:not([disabled])'); if (await l.count()) await X.tap(l); }],
  ['親と同じ打ち方をすると、15倍も、損をする！', '親のまねは', '損が [15倍！]', (b) => { b.shoe = b.shoe.concat([C(0, 9), C(2, 8), C(1, 10), C(3, 10), C(0, 6), C(1, 3), C(2, 10)]); return b; }, async (X) => { await X.sleep(500); await X.tap('#deal-btn'); await X.sleep(1300); await X.tap('#stand-btn'); X.se('levelup', 1); }],
  ['いちばんいい打ち方の、早見表も、サイトにあるのだ。点数だけで遊べる！', 'いい打ち方の', '[早見表も公開中]', undefined, async (X) => { await X.sleep(800); const l = X.p.locator('#deal-btn:not([disabled])'); if (await l.count()) await X.tap(l).catch(() => {}); }]);
// ドッスンの場面だけ、サイコロの種を決めておく（1回目が4になる）
S.sugoroku.segs[1].set = ((f) => async (X, s) => { await X.p.addInitScript(() => { Math.random = () => 0.54; }); await f(X, s); })(S.sugoroku.segs[1].set);
module.exports = S;

