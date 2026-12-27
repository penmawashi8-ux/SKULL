// 15本の台本と、画面での動き。
// 場面 = { say: 読み上げ, cap: [見出しの行]（[ ] の中は色を変える）, set: 映らないところでの準備, run: 映っている間の動き }
const pvp = async (X, extra) => { await X.p.locator('[data-mode=pvp]').first().click(); if (extra) await extra(); await X.p.locator('#start-btn').click(); await X.sleep(700); };
const snap = (X) => X.ev((n) => JSON.parse(localStorage.getItem('bodoge_' + n + '_v1')).data, X.name);
const waitSnap = async (X) => { await X.until((n) => localStorage.getItem('bodoge_' + n + '_v1'), X.name, 20000); return snap(X); };

/* ── かべで通せんぼ ── */
const kabeMove = async (X, m, gap = 260) => {
  if (m < 100) await X.tap(`[data-c="${m}"]`);
  else { await X.tap(`[data-s="${(m - 100) >> 1}"]`); await X.sleep(gap); if ((await X.ev(() => __kabe.state().ghost.v)) !== (m & 1) + 1) { await X.tap('#turn-btn'); await X.sleep(gap); } await X.tap('#put-btn'); X.se('impact'); }
};
const kabe = {
  title: 'かべで通せんぼ', w: 470,
  prep: async (X) => {
    await pvp(X); const base = Object.assign(await waitSnap(X), { mySide: 0 });
    // 相手があと2歩、かべ1枚で8歩になる形を、対局を何度も回してさがす
    const hit = await X.ev(() => { const K = Kabe; for (let t = 0; t < 3000; t++) { let g = K.make(7, 6); const log = []; for (let i = 0; i < 40; i++) { if (K.goal(g, 0) || K.goal(g, 1)) break;
      if (g.turn === 0) { const d = K.dist(g, 1)[g.pos[1]], me = K.dist(g, 0)[g.pos[0]]; if (d === 2 && me >= 3 && me <= 5) for (const m of K.moves(g)) if (m >= 100) { const h = K.play(K.copy(g), m); if (K.dist(h, 1)[h.pos[1]] === 8 && K.dist(h, 0)[h.pos[0]] <= me + 1) return { log, m }; } }
      const L = K.moves(g), S = L.filter((m) => m < 100), p = g.turn, D = K.dist(g, p); let m; if (Math.random() < .55) m = S.sort((a, b) => D[a] - D[b])[0]; else { const W = L.filter((m) => m >= 100); m = W.length ? W[Math.floor(Math.random() * W.length)] : S[0]; } log.push(m); g = K.play(K.copy(g), m); } } return null; });
    if (!hit) throw new Error('形が見つからない'); return { base, hit };
  },
  segs: [
    { say: '相手は、あと2歩でゴール。そこに、かべをドン！', cap: ['あと2歩を、', '[かべ1枚]で止める'], set: (X, s) => X.load({ ...s.base, log: s.hit.log }), run: async (X, s) => { await X.sleep(700); await kabeMove(X, s.hit.m, 420); } },
    { say: 'たった1枚で、あと8歩の大まわりなのだ！', cap: ['あと2歩が', '[あと8歩]に！'], run: async (X) => { X.se('jajan'); await X.sleep(700); for (let i = 0; i < 3; i++) { const m = await X.ev(() => { const g = __kabe.g(), D = Kabe.dist(g, g.turn); return Kabe.steps(g).sort((a, b) => D[a] - D[b])[0]; }); await kabeMove(X, m); await X.sleep(560); } } },
    { say: '番が来たら、できることは2つだけ。1歩進むか、かべを置くか。先に反対がわへ着いたら勝ち。', cap: ['[1歩進む]か', '[かべを置く]か'], set: (X, s) => X.load({ ...s.base, log: [] }), run: async (X) => { for (const m of [38, 10, 100 + 2 * 14, 17, 31]) { if (await X.ev((m) => Kabe.legal(__kabe.g(), m), m)) await kabeMove(X, m, 200); await X.sleep(420); } } },
    { say: 'でも、かべを先に使い切ると、ほとんど勝てないのだ。', cap: ['かべの使い切りは', '[ほぼ負け]'], set: (X, s) => X.load({ ...s.base, log: s.hit.log.concat(s.hit.m) }), run: async (X) => { for (let i = 0; i < 4; i++) { const m = await X.ev(() => Kabe.think(__kabe.g(), 1, []).m); await kabeMove(X, m, 150); await X.sleep(350); } } }],
};

/* ── 海戦ゲーム ── */
const seaState = (b, view) => { const o = JSON.parse(JSON.stringify(b)); o.phase = 'play'; o.turn = 0; o.S.turn = 0; o.again = true; o.S.sides[1].ships = [{ s: 26, v: 0 }, { s: 4, v: 0 }, { s: 41, v: 1 }, { s: 46, v: 0 }].map((x) => x); for (const [c, v] of view || []) o.S.sides[1].view[c] = v; return o; };
const kaisen = {
  title: '海戦ゲーム', w: 460,
  prep: async (X) => { await X.p.locator('#start-btn').click(); await X.sleep(900); const base = await waitSnap(X); const h = await X.ev(() => { const a = Kaisen.cells(8, 4, 26, 0); return a[1] - a[0] === 1 ? 0 : 1; }); base.h = h; return { base }; },
  segs: [
    { say: '見えない船は、どこにいる？ 最初に撃つなら、どこなのだ？', cap: ['見えない船。', '[最初にどこを撃つ？]'], set: async (X, s) => { const o = seaState(s.base); if (s.base.h) o.S.sides[1].ships.forEach((x) => { x.v ^= 1; }); s.o = o; await X.load(o); }, run: async (X) => { await X.sleep(2600); await X.tap('[data-c="0"]'); X.se('taiko', .1); } },
    { say: '角は、もったいない。船がいるのは、10回に1回なのだ。', cap: ['角は [10回に1回]', 'しか当たらない'], run: async () => {} },
    { say: 'まん中あたりなら、4回に1回！', cap: ['まん中なら', '[4回に1回！]'], set: async (X, s) => X.load(s.o), run: async (X) => { await X.sleep(700); await X.tap('[data-c="27"]'); X.se('bomb'); } },
    { say: '当たったら、となりを撃つ。船を全部しずめたら、勝ちなのだ！', cap: ['当たったら', '[となりを撃て！]'], run: async (X) => { for (const c of [28, 26, 29]) { await X.sleep(620); await X.until(() => !__kaisen.state().busy); await X.tap(`[data-c="${c}"]`); X.se('bomb'); } } },
    { say: '1回だけ使えるソナーは、9マスの中に、船が何マスあるか分かるのだ。', cap: ['1回だけの切り札', '[ソナー]'], set: async (X, s) => X.load(s.o), run: async (X) => { await X.sleep(500); await X.ev(() => document.getElementById('sonar-btn').click()); X.se('tap'); await X.sleep(700); await X.tap('[data-c="50"]'); X.se('title'); } }],
};

/* ── まちなみタイル ── */
const machiPut = async (X, m, gap = 250, ready) => { if (!ready) { await X.tap(`[data-m="${m.m}"]`); await X.sleep(gap); await X.tap(`[data-c="${m.s}"]`); await X.sleep(gap); }
  for (let i = 0; i < 4 && (await X.ev(() => __machinami.state().ghost)).t !== m.t; i++) { await X.tap('#rot-btn'); await X.sleep(gap); } await X.tap('#put-btn'); };
const machinami = {
  title: 'まちなみタイル', w: 540,
  prep: async (X) => {
    await pvp(X); const base = await waitSnap(X); let best = null;
    // 大きな町が1枚で閉じる場面を、山札を何度も切り直してさがす
    const r = await X.ev((b) => { let best = null; for (let t = 0; t < 400; t++) { const d = Machi.shuffledDeck(), S = Machi.create(6, 2, d, 0), log = []; for (let i = 0; i < 26; i++) { const q = Machi.ready(S); if (!q.ok) break; const L = Machi.moves(S).map((m) => [Machi.gain(S, m.s, m.t), m]).sort((a, b) => b[0] - a[0]); const v = L[0][0]; if (S.turn === 0 && v >= 16 && i > 9 && (!best || v > best.v)) best = { v, d: JSON.parse(JSON.stringify(d)), log: log.slice(), m: L[0][1] }; const z = L.filter((x) => x[0] === 0), m = (z.length ? z[Math.floor(Math.random() * z.length)] : L[L.length - 1])[1]; log.push(m); Machi.put(S, m); } } return best; }, base).catch((e) => ({ e: e.message }));
    return { base, r, args: await X.ev(() => Machi.create.toString().slice(0, 200)) };
  },
  segs: [
    { say: 'みんなで育てた、大きな町。点をもらえるのは、だれなのだ？', cap: ['みんなで育てた町。', '[点はだれのもの？]'], set: async (X, s) => { if (!s.r || s.r.e) throw new Error('町が見つからない'); await X.load({ ...s.base, deck0: s.r.d, log: s.r.log, first: 0 }); }, run: async (X, s) => { await X.sleep(1000); await X.tap(`[data-m="${s.r.m.m}"]`); await X.sleep(700); await X.tap(`[data-c="${s.r.m.s}"]`); } },
    { say: '最後の1枚で閉じた人が、ぜーんぶ、ひとりじめなのだ！', cap: ['最後の1枚を置いた', '人が [ひとりじめ！]'], run: async (X, s) => { await machiPut(X, s.r.m, 120, 1); X.se('fanfare', .1); } },
    { say: 'ルールは、となりと絵がつながるように置くだけ。家と、森と、道で、地図ができていくのだ。', cap: ['絵がつながるように', '[置くだけ]'], set: (X, s) => X.load({ ...s.base, deck0: s.r.d, log: [], first: 0 }), run: async (X, s) => { for (const m of s.r.log.slice(0, 4)) { await machiPut(X, m, 170); await X.sleep(330); } } },
    { say: '「あと1枚」の形で番をわたすと、横取りされるのだ！', cap: ['「あと1枚」は', '[横取りされる！]'], set: (X, s) => X.load({ ...s.base, deck0: s.r.d, log: s.r.log, first: 0 }), run: async (X, s) => { await X.sleep(900); await X.tap(`[data-m="${s.r.m.m}"]`); await X.sleep(500); await X.tap(`[data-c="${s.r.m.s}"]`); } }],
};

/* ── しまびらき ── */
const shimaDo = async (X, m, gap = 300) => { if (m.h !== undefined) { await X.tap(`[data-h="${m.h}"]`); await X.sleep(gap); await X.tap('[data-do=build]'); X.se('levelup'); } else if (m.a === 'swap') { await X.tap(`.res[data-r="${m.from}"]`); await X.sleep(gap); await X.tap(`[data-do=swap][data-r="${m.to}"]`); } else await X.tap(`[data-do=${m.a}]` + (m.a === 'die' ? `[data-i="${m.i}"]` : m.a === 'gift' ? `[data-r="${m.r}"]` : '')); if (m.a === 'roll') await X.until(() => !__shimabiraki.state().rolling && __shimabiraki.state().S.phase === 'die'); };
const shimabiraki = {
  title: 'しまびらき', w: 560, top: 105,
  prep: async (X) => {
    await pvp(X); const base = await waitSnap(X);
    const r = await X.ev((b) => { for (let t = 0; t < 400; t++) { const S = Shima.create(2, b.set0, 0, 20), log = []; const rnd = () => 1 + Math.floor(Math.random() * 6); let roll = -1; for (let i = 0; i < 160 && S.phase !== 'over'; i++) { const m = Shima.pick(S, 2), d = m.a === 'roll' ? [rnd(), rnd()] : null; const cop = JSON.parse(JSON.stringify(S)); if (m.a === 'roll' && S.turn === 0 && S.round >= 5) { const T = JSON.parse(JSON.stringify(S)); Shima.apply(T, m, d); const y = (p, x) => Shima.yields(T, p, x).reduce((a, c) => a + c, 0); if (d[0] !== d[1] && (y(0, d[0]) >= 1 && y(0, d[1]) >= 1)) roll = log.length; } if (roll >= 0 && log.length > roll && S.turn === 0 && (m.a === 'hut' || m.a === 'vil')) return { log, roll, build: log.length }; if (S.turn !== 0) roll = -1; log.push(d ? { a: 'roll', d } : m); Shima.apply(S, m, d); } } return null; }, base);
    return { base, r };
  },
  segs: [
    { say: 'サイコロ2つ。1つは自分だけに2倍。もう1つは、みんなにプレゼントなのだ！', cap: ['1つは [自分に2倍]', '1つは [みんなへ]'], set: async (X, s) => { if (!s.r) throw new Error('場面なし'); s.at = (k) => X.load({ ...s.base, first: 0, mySide: 0, log: s.r.log.slice(0, k).map((x) => (x.a === 'roll' ? [{ a: 'roll' }, x.d] : [x])) }); await s.at(s.r.roll + 1); }, run: async (X) => { await X.sleep(2600); } },
    { say: 'どっちを配る？ 相手が喜ばないほうを選ぶのが、コツなのだ。', cap: ['[どっちを配る？]', '毎回なやむ！'], run: async (X) => { await X.sleep(1500); const m = await X.ev(() => Shima.pick(__shimabiraki.state().S, 2)); await shimaDo(X, m); X.se('pop'); } },
    { say: '集めた木と、石と、麦で、小屋を建てて、島に広がっていくのだ。', cap: ['資源を集めて', '[小屋を建てる]'], set: (X, s) => s.at(s.r.build), run: async (X) => { await X.sleep(700); await shimaDo(X, await X.ev(() => Shima.pick(__shimabiraki.state().S, 2)), 700); } },
    { say: '配りかたを考えるだけで、適当に選ぶ人に、7割勝てたのだ！', cap: ['配りかただけで', '[勝率 約7割]'], set: (X, s) => s.at(s.r.log.length), run: async (X) => { for (let i = 0; i < 3; i++) { await X.sleep(350); const m = await X.ev(() => Shima.pick(__shimabiraki.state().S, 2)); await shimaDo(X, m, 250); } } }],
};

/* ── おばけ合戦 ── */
const obState = (b, mine, foe) => { const o = JSON.parse(JSON.stringify(b)); const G = o.S.g; const put = (side, L) => { let k = 0; const ix = G.map((g, i) => i).filter((i) => G[i].o === side); ix.forEach((i) => { const q = L[k++]; if (q) { G[i].c = q[0]; G[i].good = q[1]; G[i].seen = side ? [false, true] : [true, false]; } else { G[i].c = -1; } }); }; put(0, mine); put(1, foe); o.S.cur = 0; o.S.capd = [[], []]; o.last = []; o.note = ''; o.memo = {}; return o; };
const M8 = (a) => [[31, true], [32, false], [33, false], [34, true], [25, false], [26, false], [28, true], a];
const obake = {
  title: 'おばけ合戦', w: 560, top: 62,
  prep: async (X) => { await X.p.locator('#start-btn').click(); await X.sleep(500); await X.p.locator('#ready-btn').click(); await X.until(() => __obake.state().phase === 'play'); await X.sleep(1300); const base = await waitSnap(X); base.phase = 'play'; return { base }; },
  segs: [
    { say: '目の前に、相手のおばけ。取る？ それとも、見のがす？', cap: ['目の前のおばけ。', '[取る？ 取らない？]'], set: (X, s) => X.load(obState(s.base, M8([20, true]), [[14, false], [3, false], [0, true], [1, true], [10, false], [5, true], [6, true], [4, false]])), run: async (X) => { await X.sleep(1500); await X.tap('[data-c="20"]'); await X.sleep(1300); await X.tap('[data-c="14"]'); X.se('curse', .1); } },
    { say: '赤だったら、ざんねん！ 赤を4個取ったら、負けなのだ。', cap: ['[赤だった！]', '4個取ると負け'], run: async () => {} },
    { say: '青を4個取れば勝ち。でも、相手の色は、取るまで分からないのだ。', cap: ['青を4個取れば勝ち。', '色は [取るまで秘密]'], set: (X, s) => X.load(obState(s.base, M8([20, true]), [[14, true], [3, false], [0, true], [1, false], [10, false], [5, true], [6, true], [4, false]])), run: async (X) => { await X.sleep(600); await X.tap('[data-c="20"]'); await X.sleep(700); await X.tap('[data-c="14"]'); X.se('levelup', .1); } },
    { say: '青いおばけを、すみから逃がしても勝ち！ 赤をおとりに使う、だましあいなのだ。', cap: ['青が [すみから脱出]', 'しても勝ち！'], set: (X, s) => X.load(obState(s.base, [[0, true], [32, false], [15, false], [34, true], [25, false]], [[13, false], [3, false], [16, true], [10, false], [9, true]])), run: async (X) => { await X.sleep(500); await X.tap('[data-c="0"]'); await X.sleep(500); await X.tap('#exit-btn'); X.se('fanfare'); } }],
};

/* ── 花札こいこい ── */
const koikoi = {
  title: '花札 こいこい', w: 500, top: 172,
  prep: async (X) => {
    await X.p.locator('#start-btn').click(); await X.until(() => __koikoi.state().phase === 'play', null, 30000); await X.sleep(1300); const base = await waitSnap(X); const S = base.S, A = [S.hand[0], S.hand[1], S.field, S.cap[0], S.cap[1], S.deck];
    // 札を入れ替えて、赤短があと1枚でそろう形にする。同じ札が2枚にならないよう、必ず入れ替えで動かす
    const live = [S.hand[0], S.hand[1], S.field, S.cap[0], S.cap[1]], pile = 24 + S.sp; const find = (c) => { for (const a of live) { const i = a.indexOf(c); if (i >= 0) return [a, i]; } return [S.deck, S.deck.indexOf(c, pile)]; };
    const put = (a, i, c) => { const [b, j] = find(c); if (a === b && i === j) return; const o = a[i]; a[i] = c; b[j] = o; };
    put(S.hand[0], 0, 9); S.hand[0].slice(1); const f = S.field.findIndex((c) => c >= 0); put(S.field, f, 10);
    [8, 11].forEach((c, k) => { const [a] = find(c); if (a !== S.hand[0] && a !== S.hand[1]) return; });
    for (const c of [8, 11]) { const [a] = find(c); if (a === S.field || a === S.hand[0]) put(S.deck, 44 + (c === 8 ? 0 : 1), c); }
    const cap = [1, 2, 5, 6]; cap.forEach((c) => { const [a, i] = find(c); if (a !== S.deck) { let j = 46; while (live.some((q) => q.includes(S.deck[j])) || cap.includes(S.deck[j]) || [8, 9, 10, 11].includes(S.deck[j])) j--; const o = a[i]; a[i] = S.deck[j]; S.deck[j] = o; } }); S.cap[0] = cap.slice(); { const rest = S.deck.slice(pile), have = new Set(rest); S.deck = [...Array(48).keys()].filter((c) => !have.has(c)).concat(rest); }
    return { base };
  },
  segs: [
    { say: '花札は、数字を合わせるだけ。絵を覚えなくても、遊べるのだ！', cap: ['花札は [数字を]', '[合わせるだけ]'], set: async (X, s) => { await X.load(s.base); if ((await X.ev(() => __koikoi.state().phase)) !== 'play') throw new Error('盤が戻らない'); }, run: async (X) => { await X.sleep(1500); await X.tap(`.hc >> nth=${await X.ev(() => { const h = __koikoi.state().S.hand[0]; return h.indexOf(9); })}`); await X.sleep(900); await X.tap('.fc.can'); X.se('kotsu', .05); } },
    { say: '同じ月の札を集めて、役を作る。赤い短冊3枚で、赤短！', cap: ['赤い短冊が3枚で', '[赤短！]'], run: async (X) => { await X.until(() => ['koi', 'pick', 'round'].includes(__koikoi.state().phase), null, 12000); if (await X.ev(() => __koikoi.state().phase === 'pick')) { await X.tap('.fc.can'); } await X.until(() => __koikoi.state().phase === 'koi', null, 12000); X.se('hyoshigi'); } },
    { say: 'ここで上がる？ それとも、こいこい？', cap: ['上がる？', 'それとも [こいこい？]'], run: async (X) => { await X.sleep(1700); } },
    { say: '続ければ、もっと高い点。でも、先に相手が上がったら、0点なのだ！', cap: ['続けて [大量点]か、', '取られて [0点]か'], run: async (X) => { await X.sleep(500); await X.tap('#koi-go'); X.se('taiko'); } }],
};

/* ── ミニ将棋 ── */
const shogiMove = async (X, m, gap = 260) => { const f = m & 31, t = m >> 5 & 31, pr = m >> 10; if (f < 25) await X.tap(`#board [data-c="${f}"]`); else await X.tap(`[data-p="${await X.ev(() => __minishogi.state().S[39])}"][data-k="${f - 25}"]`); await X.sleep(gap); await X.tap(`#board [data-c="${t}"]`); await X.sleep(60); const o = X.p.locator('#promo-ov:not(.hidden)'); if (await o.count()) { await X.sleep(gap); await X.tap(pr ? '#promo-yes' : '#promo-no'); } X.se('koma'); await X.until(() => !__minishogi.state().busy); };
const minishogi = {
  title: 'ミニ将棋', w: 540,
  prep: async (X) => {
    await pvp(X); const base = await waitSnap(X); const seq = await X.ev((o) => { const M = MiniShogi; for (let t = 0; t < 60; t++) { let H = [M.start(o)], mv = []; for (let i = 0; i < 40; i++) { const p = H[H.length - 1], L = M.legal(p); if (!L.length) { if (mv.length > 12 && mv.slice(4).some((m) => (m & 31) >= 25)) return mv; break; } let r = null; for (const m of L) if (!M.legal(M.apply(p, m)).length) r = m; if (r === null) { const caps = L.filter((m) => p[m >> 5 & 31]), dr = L.filter((m) => (m & 31) >= 25), q = Math.random(); const pool = q < .45 && caps.length ? caps : q < .65 && dr.length ? dr : L; r = pool[Math.floor(Math.random() * pool.length)]; } mv.push(r); H.push(M.apply(p, r)); } } return null; }, base.order);
    if (!seq) throw new Error('対局が作れない'); const d = seq.findIndex((m, i) => i > 3 && (m & 31) >= 25); return { base, seq, d };
  },
  segs: [
    { say: '将棋が、5かける5マスに、ぎゅっと小さくなったのだ！', cap: ['将棋が [5×5マス]に', 'ぎゅっと！'], set: (X, s) => X.load({ ...s.base, moves: [] }), run: async (X, s) => { for (let i = 0; i < 5 && i < s.d; i++) { await shogiMove(X, s.seq[i], 90); await X.sleep(230); } } },
    { say: '駒についた点が、動ける向き。動きを知らなくても、すぐ始められるのだ。', cap: ['[点＝動ける向き]', '覚えなくてOK'], set: (X, s) => X.load({ ...s.base, moves: [] }), run: async (X) => { for (const c of [21, 22, 23]) { await X.sleep(650); await X.tap(`#board [data-c="${c}"]`); } } },
    { say: '取った駒は、自分の駒として、好きな場所に打てるのだ！', cap: ['取った駒は', '[自分のもの！]'], set: (X, s) => X.load({ ...s.base, moves: s.seq.slice(0, s.d) }), run: async (X, s) => { await X.sleep(700); await shogiMove(X, s.seq[s.d], 900); X.se('impact'); } },
    { say: 'でも最初に、この歩を突くのは悪い手。CPUどうしで試したら、勝ったのは3パーセントだけなのだ。', cap: ['最初に歩を突くと', '[勝率3%]'], set: (X, s) => X.load({ ...s.base, moves: [] }), run: async (X) => { await X.sleep(900); await X.tap('#board [data-c="15"]'); await X.sleep(700); await X.tap('#board [data-c="10"]'); X.se('koma'); X.se('curse', 1); } }],
};

/* ── かどつなぎ ── */
const blokus = {
  title: 'かどつなぎ', w: 450, top: 0,
  prep: async (X) => { await pvp(X, async () => { await X.p.locator('[data-size=m]').click(); }); return { base: await waitSnap(X) }; },
  segs: [
    { say: '置いていいのは、自分のピースの「かど」だけなのだ！', cap: ['置けるのは', '自分の [かどだけ]'], set: (X, s) => X.load(s.base), run: async (X) => { for (let i = 0; i < 6; i++) { await X.ev(() => { const m = __blokus.cpu(2); if (m) __blokus.play(m); }); X.se('tap'); await X.sleep(470); } } },
    { say: 'となりにくっつけたら反則。ななめ、ななめに、つないでいく。', cap: ['くっつけたら反則。', '[ななめにつなぐ]'], run: async (X) => { for (let i = 0; i < 6; i++) { await X.ev(() => { const m = __blokus.cpu(2); if (m) __blokus.play(m); }); X.se('tap'); await X.sleep(620); } } },
    { say: '相手のすき間をぬけて、陣地を広げるのだ。', cap: ['相手のすき間を', '[すりぬけろ！]'], run: async (X) => { for (let i = 0; i < 6; i++) { await X.ev(() => { const m = __blokus.cpu(2); if (m) __blokus.play(m); }); X.se('tap'); await X.sleep(480); } } },
    { say: 'もう置けない！となったら終わり。置いたマスが多いほうの勝ちなのだ。', cap: ['多く置いたほうが', '[勝ち！]'], run: async (X) => { for (let i = 0; i < 12; i++) { const k = await X.ev(() => { const s = __blokus.state(); if (s.over) return 0; const m = __blokus.cpu(2); if (m) __blokus.play(m); else __blokus.pass(); return m ? 1 : 2; }); if (!k) break; if (k === 1) X.se('tap'); await X.sleep(330); } } }],
};

/* ── ヘックス ── */
const hexTap = async (X, i) => { await X.tap(`[data-i="${i}"]`); };
const hex = {
  title: 'ヘックス', w: 450, css: 'body{padding-top:60px!important}',
  prep: async (X) => { await pvp(X); const base = { ...(await waitSnap(X)), swapRule: false }; await X.load(base); const seq = []; for (let i = 0; i < 49; i++) { const s = await X.ev(() => { const s = __hex.state(); return s.over ? null : __hex.pick(2); }); if (s === null || s === undefined || s < 0) break; seq.push(s); await X.p.locator(`[data-i="${s}"]`).first().click(); await X.until((n) => __hex.state().over || (!__hex.state().busy && __hex.state().moves >= n), i + 1).catch(() => {}); } return { base, seq, st: (k) => { const B = Array(49).fill(0); seq.slice(0, k).forEach((c, i) => { B[c] = i % 2 + 1; }); return { ...base, B, cur: k % 2 }; } }; },
  segs: [
    { say: 'このゲーム、引き分けが、ぜったいに起きないのだ！', cap: ['引き分けが', '[絶対に起きない]'], set: (X, s) => X.load(s.st(0)), run: async (X, s) => { for (let i = 0; i < Math.min(9, s.seq.length - 3); i++) { await hexTap(X, s.seq[i]); await X.sleep(240); } } },
    { say: '赤は、上と下。青は、左と右。先に自分の色で、はしからはしまで、つないだら勝ち。', cap: ['はしから はしまで', '[先につなげ！]'], set: (X, s) => X.load(s.st(Math.max(0, s.seq.length - 5))), run: async (X, s) => { await X.sleep(900); for (const c of s.seq.slice(-5)) { await hexTap(X, c); await X.sleep(620); } X.se('fanfare'); } },
    { say: '理くつでは、先に打つほうが必ず勝てる。だから後手は…', cap: ['理論上は', '[先手が必ず勝つ]'], set: (X, s) => X.load({ ...s.st(0), swapRule: true }), run: async (X) => { await X.sleep(1500); await hexTap(X, 24); } },
    { say: '最初の1手を、横取りしていいのだ！', cap: ['だから後手は', '[1手目を横取り！]'], run: async (X) => { await X.sleep(700); await X.tap('#swap-yes'); X.se('jajan'); } }],
};

/* ── ナインメンズモリス ── */
const mor = (b, one, two, cur = 0) => { const B = Array(24).fill(0); one.forEach((i) => { B[i] = 1; }); two.forEach((i) => { B[i] = 2; }); return { ...b, B, hand: [0, 0], cur, starRule: false, star: -1, quiet: 0 }; };
const mt = (X, i) => X.tap(`circle[data-i="${i}"]`);
const morris = {
  title: 'ナインメンズモリス', w: 500,
  prep: async (X) => { await pvp(X); return { base: await waitSnap(X) }; },
  segs: [
    { say: '3つ並べるたびに、相手の駒を1つ、うばえるのだ！', cap: ['3つ並べるたび', '[1つうばう！]'], set: (X, s) => X.load(mor(s.base, [0, 1, 2, 8, 10, 14], [4, 5, 12, 19, 21, 23, 7])), run: async (X) => { await X.sleep(500); await mt(X, 1); await X.sleep(420); await mt(X, 9); X.se('levelup'); await X.sleep(700); await mt(X, 12); X.se('impact'); } },
    { say: 'しかも、行ったり来たりするだけで、毎回3つ並ぶ、ずるい形があるのだ。', cap: ['[行ったり来たり]で', '毎回そろう！'], run: async (X) => { await X.sleep(700); await mt(X, 5); await X.sleep(400); await mt(X, 6); await X.sleep(700); await mt(X, 9); await X.sleep(400); await mt(X, 1); X.se('levelup'); await X.sleep(600); await mt(X, 23); X.se('impact'); } },
    { say: '順番に駒を置いて、置き終わったら、線にそって動かすだけ。', cap: ['置いて、動かして', '[3つ並べる]'], set: (X, s) => X.load({ ...s.base, starRule: false, star: -1 }), run: async (X) => { for (const c of [9, 11, 1, 17, 3, 19, 0, 2]) { await mt(X, c); await X.sleep(420); } } },
    { say: '相手の駒を、残り2個にしたら、勝ちなのだ！', cap: ['相手を [残り2個]に', 'したら勝ち'], set: (X, s) => X.load(mor(s.base, [0, 1, 2, 8, 10], [4, 14, 19])), run: async (X) => { await X.sleep(500); await mt(X, 1); await X.sleep(400); await mt(X, 9); await X.sleep(600); await mt(X, 14); X.se('fanfare'); } }],
};

/* ── マンカラ ── */
const sow = (c, i) => { c = c.slice(); let n = c[i], p = i; c[i] = 0; while (n--) { p = (p + 1) % 14; if (p === 13) p = 0; c[p]++; } let cap = 0; if (p < 6 && c[p] === 1 && c[12 - p]) { cap = c[12 - p] + 1; c[6] += cap; c[p] = c[12 - p] = 0; } return { c, again: p === 6, cap }; };
const pit = (X, i) => X.tap('.pit.bottom', i); const idle = (X) => X.sleep(350);
const mancala = {
  title: 'マンカラ', w: 400, css: 'body{padding-top:95px!important}',
  prep: async (X) => { await pvp(X); const base = { ...(await waitSnap(X)), starRule: false, star: -1 };
    let best = null; const flip = (c) => c.slice(7).concat(c.slice(0, 7)); for (let t = 0; t < 4000 && !best; t++) { let c = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]; for (let k = 0; k < 10; k++) { const L = [0, 1, 2, 3, 4, 5].filter((i) => c[i]); if (!L.length) break; const chain = (q, d) => { let b = []; if (d > 5) return b; for (let i = 5; i >= 0; i--) if (q[i]) { const r = sow(q, i); if (r.again) { const z = [i, ...chain(r.c, d + 1)]; if (z.length > b.length) b = z; } } return b; }; const h = chain(c, 0); if (h.length >= 4 && h.slice(0, 4).reduce((a, i, k2) => { a.n += a.c[i]; a.c = sow(a.c, i).c; return a; }, { c, n: 0 }).n <= 8) { best = { c, h: h.slice(0, 4) }; break; } const r = sow(c, L[Math.floor(Math.random() * L.length)]); c = r.again ? r.c : flip(r.c); } }
    if (!best) throw new Error('連続の形がない'); return { base, best }; },
  segs: [
    { say: '石をまくだけなのに、ずっと自分の番！？', cap: ['石をまくだけで', '[ずっと自分の番！？]'], set: (X, s) => X.load({ ...s.base, cells: s.best.c }), run: async (X, s) => { const go = async (i) => { const a = await X.ev(() => document.querySelector('.store.mine').innerText); for (let k = 0; k < 8; k++) { await pit(X, i); if (await X.until((a) => document.querySelector('.store.mine').innerText !== a, a, 2200).then(() => 1, () => 0)) break; } X.se('pop'); await X.sleep(560); }; s.go = go; await X.sleep(250); for (const i of s.best.h.slice(0, 2)) await go(i); } },
    { say: '最後の1個が、ちょうどゴールに入ると、もう1回できるのだ！', cap: ['ゴールで止まれば', '[もう1回！]'], run: async (X, s) => { for (const i of s.best.h.slice(2)) await s.go(i); } },
    { say: 'えらんだ穴の石を、となりへ1つずつまいていく。ゴールにたくさん集めたら勝ち。', cap: ['1つずつまいて', '[ゴールに集める]'], set: (X, s) => X.load({ ...s.base }), run: async (X, s) => { await X.sleep(500); await s.go(2); } },
    { say: '自分のからっぽの穴で止まったら、向かいの石も、まるごといただきなのだ！', cap: ['からっぽで止まれば', '[向かいも総取り！]'], set: (X, s) => X.load({ ...s.base, cells: [3, 2, 1, 0, 4, 0, 9, 2, 1, 7, 3, 2, 1, 6] }), run: async (X) => { await X.sleep(900); await pit(X, 0); X.se('jajan', 1.3); } }],
};

/* ── 四目並べ ── */
const c4 = (b, cols) => { const B = Array(42).fill(0); Object.entries(cols).forEach(([c, a]) => a.forEach((v, r) => { B[c * 6 + r] = v; })); return { ...b, B, cur: 0, rockRule: false, rock: -1 }; };
const ct = (X, c) => X.tap(`[data-c="${c}"]`);
const connect4 = {
  title: '四目並べ', w: 450,
  prep: async (X) => { await pvp(X); return { base: await waitSnap(X) }; },
  segs: [
    { say: '四目並べで、最初に、はしへ入れた人。もう負けてるのだ！', cap: ['1手目が [はし]なら', 'もう負け！？'], set: (X, s) => X.load(c4(s.base, {})), run: async (X) => { await X.sleep(1300); await ct(X, 0); X.se('curse', .5); } },
    { say: '相手が完ぺきに打つなら、勝てるのは、まん中だけ。7つのうち4つは、入れたしゅんかんに、負けが決まるのだ。', cap: ['勝てる1手目は', '[まん中だけ]'], set: (X, s) => X.load(c4(s.base, {})), run: async (X) => { await X.sleep(1500); await ct(X, 3); X.se('levelup', .3); } },
    { say: 'ルールはかんたん。縦、横、ななめ、先に4つ並べたら勝ち。', cap: ['縦・横・ななめに', '[4つ並べる]'], set: (X, s) => X.load(c4(s.base, { 0: [1], 1: [2, 1], 2: [2, 2, 1], 3: [2, 1, 2] })), run: async (X) => { await X.sleep(1500); await ct(X, 3); X.se('fanfare', .4); } },
    { say: 'コツは、勝てる場所を2つ同時に作ること。これで相手は、止められないのだ！', cap: ['勝てる場所を', '[2つ同時に作る]'], set: (X, s) => X.load(c4(s.base, { 2: [1, 2], 3: [1, 2] })), run: async (X) => { await X.sleep(600); await ct(X, 4); await X.sleep(1000); await ct(X, 1); await X.sleep(1000); await ct(X, 5); X.se('impact', .3); } }],
};

/* ── ヒットアンドブロー ── */
const hk = async (X, s) => { for (const c of s) { await X.tap(X.p.locator('.key', { hasText: new RegExp('^' + c + '$') })); await X.sleep(170); } };
const hitblow = {
  title: 'ヒットアンドブロー', w: 400, css: 'body{padding-top:20px!important}#new-btn{visibility:hidden!important}',
  prep: async (X) => { await X.p.locator('#start-btn').click(); return { base: Object.assign(await waitSnap(X), { answer: [5, 1, 8, 2] }) }; },
  segs: [
    { say: 'かくれた4けたの数字。7回以内で、必ず当てる方法があるのだ！', cap: ['かくれた4けた。', '[7回で必ず当たる]'], set: (X, s) => X.load(s.base), run: async (X) => { await X.sleep(700); await hk(X, '0123'); await X.sleep(500); await X.tap('#ok-btn'); } },
    { say: 'ヒットは、場所も数字も正解。ブローは、数字だけ正解なのだ。', cap: ['[ヒット]＝場所も数字も', '[ブロー]＝数字だけ'], run: async () => {} },
    { say: 'ヒントをもとに、ありえない数字を、どんどん消していく。', cap: ['ヒントから', '[しぼりこむ]'], run: async (X) => { await X.sleep(300); await hk(X, '4185'); await X.sleep(300); await X.tap('#ok-btn'); } },
    { say: '読みがはまって、4つともヒット！ この気持ちよさが、クセになるのだ！', cap: ['読みが当たると', '[気持ちいい！]'], run: async (X) => { await X.sleep(500); await hk(X, '5182'); await X.sleep(350); await X.tap('#ok-btn'); X.se('fanfare', .1); } }],
};

/* ── バックギャモン ── */
const bgA = (o) => { const a = Array(26).fill(0); Object.entries(o).forEach(([i, n]) => { a[i] = n; }); return a; };
const bg = (b, p, q, dice) => ({ ...b, a: [bgA(p), bgA(q)], turn: 0, step: 'move', dice, n: 4, lastTo: [] });
const bt = (X, w) => X.tap(`[data-w="${w}"]`);
const backgammon = {
  title: 'バックギャモン', w: 450,
  prep: async (X) => { await pvp(X); await X.sleep(1500); return { base: await waitSnap(X) }; },
  segs: [
    { say: '駒が1つだけのところ。そこを、ねらいうちなのだ！', cap: ['1つだけの駒を', '[ねらいうち！]'], set: (X, s) => X.load(bg(s.base, { 24: 2, 13: 4, 8: 4, 6: 5 }, { 24: 1, 16: 1, 13: 4, 8: 3, 6: 6 }, [4, 1])), run: async (X) => { await X.sleep(1100); if ((await X.ev(() => __backgammon.state().sel)) !== 13) await bt(X, 13); await X.sleep(700); await bt(X, 9); X.se('bomb'); } },
    { say: '当てられた駒は、ふりだしに逆もどり。', cap: ['当てられたら', '[ふりだしへ！]'], run: async (X) => { await X.sleep(900); await bt(X, 9); await X.sleep(450); await bt(X, 8); } },
    { say: 'でも、2つ重ねておけば安全。最初の出目は、3と1がいちばんうれしいのだ。', cap: ['[2つ重ねれば]', '当てられない'], set: (X, s) => X.load(bg(s.base, { 24: 2, 13: 5, 8: 3, 6: 5 }, { 24: 2, 13: 5, 8: 3, 6: 5 }, [3, 1])), run: async (X) => { await X.sleep(800); await bt(X, 8); await X.sleep(450); await bt(X, 5); await X.sleep(600); await bt(X, 6); await X.sleep(450); await bt(X, 5); X.se('levelup'); } },
    { say: 'サイコロで進んで、15個ぜんぶ、先に外へ出したら勝ち！', cap: ['先に [ぜんぶ外へ]', '出したら勝ち'], set: (X, s) => X.load(bg(s.base, { 0: 13, 2: 1, 1: 1 }, { 0: 11, 3: 2, 1: 2 }, [2, 1])), run: async (X) => { await X.sleep(700); await bt(X, 2); await X.sleep(400); await bt(X, 'off'); await X.sleep(500); if (await X.ev(() => __backgammon.legal().length)) { await bt(X, 1); await X.sleep(300); await bt(X, 'off'); } await X.sleep(300); await X.tap('#ok-btn'); X.se('fanfare'); } }],
};

/* ── BOMB（別に組み立てた画面を 8824 で配っておく。README を参照） ── */
const BU = 'http://127.0.0.1:8824/';
// me・c1・c2 = 伏せた札（f りんご / b 爆弾、下から順）。open = 自分の山で、もうめくった枚数
const bombSt = (b, { me, c1, c2, phase = 'place', bid = 0, open = 0, wins = 0 }) => { const o = JSON.parse(JSON.stringify(b)), P = o.players, now = new Date().toISOString(); let k = 0; const mk = (p, L, up) => [...L].map((t, i) => ({ id: 'd' + ++k, room_id: o.room.id, player_id: p.id, round_number: 1, disc_type: t === 'b' ? 'bomb' : 'flower', position: i + 1, is_flipped: i >= L.length - up, flipped_by: i >= L.length - up ? P[0].id : null, created_at: now }));
  const D = [mk(P[0], me, open), mk(P[1], c1, 0), mk(P[2], c2, 0)]; P.forEach((p, i) => { const L = [me, c1, c2][i]; p.flower_count = 3 - [...L].filter((x) => x === 'f').length; p.bomb_count = 1 - [...L].filter((x) => x === 'b').length; p.win_count = i ? 0 : wins; });
  P[0].player_name = 'あなた'; o.myDiscs = D[0]; o.cpuDiscs = D[1].concat(D[2]); o.publicDiscs = D.flat(); o.foldedPlayerIds = phase === 'flip' ? [P[1].id, P[2].id] : []; Object.assign(o.gameState, { phase, current_player_id: P[0].id, highest_bid: bid, highest_bidder_id: bid ? P[0].id : null, pass_count: phase === 'flip' ? 2 : 0, flip_count: open, turn_started_at: now, last_emote: null }); return o; };
const bflip = async (X, i) => { const l = X.p.locator('.cursor-pointer').nth(i); await X.tap(l); };
const bomb = {
  title: 'BOMB', w: 450, url: BU, css: '.opacity-50,.opacity-40,.opacity-60{opacity:1!important}[aria-label="ゲームをやめる"],[aria-label="あそびかた"]{visibility:hidden}',
  load: async (X, d) => { await X.p.goto(BU + 'favicon.svg'); await X.ev((d) => { localStorage.setItem('bomb_cpu_save_v1', JSON.stringify({ savedAt: Date.now(), snapshot: d })); }, d); await X.p.goto(BU); await X.sleep(1300); },
  prep: async (X) => { await X.p.goto(BU + '#/cpu'); await X.sleep(700); await X.p.locator('button', { hasText: 'ゲーム開始' }).click(); await X.until(() => localStorage.getItem('bomb_cpu_save_v1')); await X.sleep(600); return { base: await X.ev(() => JSON.parse(localStorage.getItem('bomb_cpu_save_v1')).snapshot) }; },
  segs: [
    { say: 'どっちかに、爆弾がかくれてる。さあ、どっちをめくる？', cap: ['爆弾は [どっち？]', 'めくるのは1枚'], set: (X, s) => X.load(bombSt(s.base, { me: 'ff', c1: 'f', c2: 'b', phase: 'flip', bid: 3, open: 2 })), run: async (X) => { await X.sleep(3300); await bflip(X, 1); X.se('bomb', .35); } },
    { say: 'ドカーン！ 爆弾をふんだら、カードを1枚失うのだ。', cap: ['[ドカーン！]', 'カードを1枚失う'], run: async () => {} },
    { say: '伏せるのは、りんごか、爆弾。中身は自分しか知らないのだ。', cap: ['伏せるのは', '[りんご？ 爆弾？]'], set: (X, s) => X.load(bombSt(s.base, { me: 'f', c1: 'f', c2: 'f' })), run: async (X) => { await X.sleep(1500); await X.tap(X.p.locator('button', { hasText: /^爆弾$/ })); } },
    { say: '「3枚めくれる」と、大きく出て、相手をあせらせる。', cap: ['[何枚めくれるか]', '宣言する'], set: (X, s) => X.load(bombSt(s.base, { me: 'ff', c1: 'ff', c2: 'fb' })), run: async (X) => { await X.sleep(500); for (let i = 0; i < 2; i++) { await X.tap(X.p.locator('button', { hasText: /^[＋+]$/ })); await X.sleep(330); } await X.sleep(300); await X.tap(X.p.locator('button', { hasText: /枚宣言$/ })); X.se('taiko'); } },
    { say: 'めくりきれたら、1勝。2勝で勝ち。うそと、かけひきのゲームなのだ！', cap: ['めくりきって', '[2勝したら勝ち！]'], set: (X, s) => X.load(bombSt(s.base, { me: 'ff', c1: 'f', c2: 'b', phase: 'flip', bid: 3, open: 0, wins: 1 })), run: async (X) => { for (let i = 0; i < 2; i++) { await X.sleep(600); await bflip(X, 0); } await X.sleep(700); await bflip(X, 0); X.se('fanfare', .3); } }],
};
module.exports = { ...require('./plays-board.cjs'), ...require('./plays-cards.cjs'), ...require('./plays-solo.cjs'), ...require('./plays-ext.cjs'), bomb, kabe, kaisen, machinami, shimabiraki, obake, koikoi, minishogi, blokus, hex, morris, mancala, connect4, hitblow, backgammon };
