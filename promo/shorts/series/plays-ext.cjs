// 別に作った4つ（謀略・ページワン・ぶたのしっぽ・ポコっとライト）と、大富豪の台本。
// 4つは公開中のサイトをそのまま開いて録る。数字は、サイトの解析記事にあるもの
const { snap } = require('./autoplay.cjs');
/** 画面の部品に渡されている state を読む（key を持っているもの） */
const st = (X, key) => X.ev((key) => { const e = [...document.querySelectorAll('*')].find((e) => Object.keys(e).some((k) => k.startsWith('__reactFiber$'))); if (!e) return null; let f = e[Object.keys(e).find((k) => k.startsWith('__reactFiber$'))]; while (f.return) f = f.return; const q = [f.stateNode.current]; let r = null; const left = (s) => (s.circleCards || []).filter(Boolean).length, late = (a, b) => left(a) < left(b) || (left(a) === left(b) && a.players.reduce((t, p) => t + p.hand.length, 0) + (a.centralPile || []).length > b.players.reduce((t, p) => t + p.hand.length, 0) + (b.centralPile || []).length); /* 古い控えも残っているので、いちばん進んだものを選ぶ */ while (q.length) { const n = q.pop(); if (!n) continue; for (const m of [n, n.alternate]) { const s = m && m.memoizedProps && (m.memoizedProps.state || m.memoizedProps.initialState); if (s && s[key] && (!r || late(s, r))) r = s; } q.push(n.sibling, n.child); } return r && JSON.parse(JSON.stringify(r)); }, key);
const btn = (X, t) => X.p.locator('button:enabled:visible', { hasText: t }).first();
const has = (X, t) => btn(X, t).count();
const seg = (say, a, b, set, run) => ({ say, cap: [a, b], set, run });
const css = 'header,[aria-label="あそびかた"],[aria-label*="サウンド"]{visibility:hidden}';

/* ── ぶたのしっぽ ── */
const bs = (X) => st(X, 'circleCards');
const bstart = async (X) => { await X.ev(() => localStorage.setItem('buta_game_config', JSON.stringify({ settings: { rounds: 3, penaltyOnSameNumber: false }, players: [{ name: 'あなた', type: 'human', cpuDifficulty: 'normal' }, { name: 'CPU 1', type: 'cpu', cpuDifficulty: 'normal' }, { name: 'CPU 2', type: 'cpu', cpuDifficulty: 'normal' }] }))); await X.p.goto('https://buta.boardgamecat.com/game'); await X.clean(); await X.sleep(900); };
const RB = '[aria-label="円形に並んだ台札"] .cursor-pointer';
const mine = async (X) => { const s = await bs(X); return s && s.currentPlayerIndex === 0 && s.phase === 'playing' && (await X.p.locator(RB).count()) === s.circleCards.filter(Boolean).length ? s : null; };
const ring = async (X, s, want) => { const L = s.circleCards.map((c, i) => [c, i]).filter(([c]) => c), t = s.centralPile[s.centralPile.length - 1]; const q = L.filter(([c]) => !t || (c.suit === t.suit) === want); const [, i] = (q.length ? q : L)[Math.floor(Math.random() * (q.length || L.length))]; const j = L.findIndex((x) => x[1] === i); await X.p.locator(RB).nth(j).evaluate((e) => { const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); e.click(); }); };   // 札が重なっているので、場所ではなく札そのものを押す
const bgo = async (X, ok) => { for (let g = 0; g < 4; g++) { await bstart(X); for (let k = 0; k < 220; k++) { const s = await mine(X); if (!s) { await X.sleep(120); const q = await bs(X); if (q && q.phase !== 'playing') break; continue; } if (ok(s)) return; await ring(X, s, false); await X.sleep(500); } } throw new Error('見せ場まで進まない'); };
const bplay = async (X, s, want) => { await ring(X, s, want); X.se('flip'); };
const bloop = async (X) => { while (X.left() > .7) { const s = await mine(X); if (s) { await bplay(X, s, false); await X.sleep(500); } else await X.sleep(120); } };
const buta = { title: 'ぶたのしっぽ', w: 450, host: 'buta.boardgamecat.com', url: 'https://buta.boardgamecat.com/', css, top: 62, load: async (X) => { await X.p.goto('https://buta.boardgamecat.com/'); },
  post: ['同じマークで、山をぜんぶ引き取り！', '手札がいちばん少ないときは、あえてめくるのが得。出すマークの選びかたと合わせると、3人で遊んだときの1位が33.5%から52.0%に上がりました。'],
  segs: [
    seg('同じマークが出たら、山を、ぜんぶ引き取るのだ！', '同じマークが出たら', '[ぜんぶ引き取り！]', (X) => bgo(X, (s) => s.centralPile.length >= 7), async (X) => { await X.sleep(700); await bplay(X, await bs(X), true); X.se('impact', .7); }),
    seg('ルールは、輪から1枚、めくるだけ。', '輪から1枚', '[めくるだけ！]', (X) => bgo(X, () => true), bloop),
    seg('引き取ったカードは、あとで、手から出して減らせる！', '取ったカードは', '[手から出して減らす]', (X) => bgo(X, (s) => { const t = s.centralPile[s.centralPile.length - 1]; if (!t) return false; return s.players[0].hand.some((c) => c.suit !== t.suit); }), async (X) => { await X.sleep(800); const s = await bs(X), t = s.centralPile[s.centralPile.length - 1], i = s.players[0].hand.findIndex((c) => c.suit !== t.suit); const c = s.players[0].hand[i]; X.vv = [i, c.id]; await handTap(X, i); X.se('flip'); }),
    seg('じつは、コツを知っていると、1位が、34パーセントから、52パーセントに！', 'コツを知れば1位が', '[34% → 52%]', undefined, bloop)] };
const handTap = async (X, i) => { const l = X.p.locator('div.cursor-pointer:visible, button.cursor-pointer:visible').filter({ hasNot: X.p.locator('[aria-label="円形に並んだ台札"]') }); const n = await l.count(); const s = await bs(X), k = s.players[0].hand.length; await X.tap(l.nth(n - k + i)); };
// 同じマークを自分で引いて手札を作るため、3つめだけは1度わざと引き取る
buta.segs[2].set = async (X) => { await bgo(X, (s) => s.centralPile.length >= 3); await ring(X, await bs(X), true); for (let k = 0; k < 120; k++) { await X.sleep(150); const s = await mine(X), t = s && s.centralPile[s.centralPile.length - 1]; if (!s) continue; if (t && s.players[0].hand.some((c) => c.suit !== t.suit)) return; await ring(X, s, !s.players[0].hand.length); } throw new Error('手札がない'); };

/* ── ページワン ── */
const ps = (X) => st(X, 'drawPile');
const pstart = async (X) => { await X.ev(() => localStorage.setItem('pageone_game_config', JSON.stringify({ settings: { rounds: 3, playerCount: 3, autoPageOne: false, banJokerWin: false, cpuLevel: 'normal' }, players: [{ name: 'あなた', type: 'human' }, { name: 'CPU 1', type: 'cpu' }, { name: 'CPU 2', type: 'cpu' }] }))); await X.p.goto('https://pageone.boardgamecat.com/game'); await X.clean(); await X.sleep(900); };
const HAND = '.cursor-pointer[role=button]:visible, [role=button][aria-label*=" of "]:visible, [role=button][aria-label="Joker"]:visible';
const pact = async (X) => { if (await has(X, 'ページワン！')) { await X.tap(btn(X, 'ページワン！')); X.se('levelup'); return true; } if (await X.ev(() => /ラウンド \d+ 終了|ゲーム終了/.test(document.body.innerText))) return false; const l = X.p.locator(HAND), n = await l.count(); if (n) { const m = await l.evaluateAll((q) => { const s = q.map((e) => (e.getAttribute('aria-label') || '').split(' of ')[1] || (e.textContent.match(/[♠♥♦♣]/) || ['?'])[0]); let b = 0; s.forEach((x, i) => { if (s.filter((y) => y === x).length > s.filter((y) => y === s[b]).length) b = i; }); return b; }); await X.tap(l.nth(m)).catch(() => {}); X.se('card'); return true; } for (const k of ['♠', '♥', '♦', '♣']) if (await has(X, k)) { await X.tap(btn(X, k)); return true; } return null; };
const pgo = async (X, ok) => { for (let g = 0; g < 6; g++) { await pstart(X); const t0 = Date.now(); while (Date.now() - t0 < 45000) { if (await ok()) return; const r = await pact(X); if (r === false) break; await X.sleep(150); } } throw new Error('見せ場まで進まない'); };
const ploop = async (X) => { while (X.left() > .7) { const r = await pact(X); await X.sleep(r ? 600 : 120); } };
const page1 = { title: 'ページワン', w: 450, host: 'pageone.boardgamecat.com', url: 'https://pageone.boardgamecat.com/', css: css + 'button[aria-label="メニュー"]{visibility:hidden}', load: async (X) => { await X.p.goto('https://pageone.boardgamecat.com/'); },
  post: ['「ページワン！」を忘れたら5枚！', '手札に多いマークから出すのが基本です。山札を引いた人のマークもねらうと、CPU「ふつう」2人を相手に勝つ割合が44.3%から47.9%に上がりました。'],
  segs: [
    seg('のこり1枚になったら、さけぶのだ。ページワン！', 'のこり1枚で', '[ページワン！]', (X) => pgo(X, () => has(X, 'ページワン！')), async (X) => { await X.sleep(600); await pact(X); await X.sleep(500); await ploop(X); }),
    seg('言い忘れたら、5枚も、引かされる！', '言い忘れたら', '[5枚引く！]', (X) => pgo(X, () => has(X, 'ページワン！')), async (X) => { await X.until(() => !/ページワン！宣言/.test(document.body.innerText), null, 6000); X.se('curse'); }),
    seg('場と、同じマークを出す。なければ、出るまで、引きつづける。', '同じマークがなければ', '[出るまで引く]', (X) => pstart(X), ploop),
    seg('山札を引いた人の、持っていないマークを、ねらうのがコツなのだ！', '引いた人の', '[ないマーク]をねらえ', undefined, ploop)] };

/* ── 謀略 ── */
const cs = (X) => st(X, 'players');
const cstart = async (X, ok) => { for (let g = 0; g < 8; g++) { await X.p.goto('https://bouryaku.boardgamecat.com/'); await X.sleep(700); await btn(X, 'CPU対戦').click(); await X.sleep(500); await X.p.locator('button', { hasText: /^2$/ }).click(); await btn(X, 'ゲーム開始').click(); await X.p.waitForURL(/\/r\//); await X.until(() => /アクション/.test(document.body.innerText)); await X.clean(); await X.sleep(1200); const s = await cs(X), me = s.players.find((p) => !p.isCPU); if (await has(X, '収入') && (!ok || ok(me))) return; } throw new Error('始められない'); };
const say = async (X, t) => { await X.tap(btn(X, t)); };
const cact = async (X, ch) => { for (const t of ch ? [/^チャレンジ/] : []) if (await has(X, t)) { await say(X, t); X.se('jajan'); return 'ch'; } for (const t of ['許可する', 'ブロックを受け入れる']) if (await has(X, t)) { await say(X, t); return 1; } const c = X.p.locator('div.cursor-pointer:visible'); if (await c.count()) { await X.tap(c.first()).catch(() => {}); return 1; } if (await has(X, '収入')) { await say(X, '収入'); await X.sleep(250); if (await has(X, '実行する')) await say(X, '実行する'); return 1; } return 0; };
const cloop = async (X, ch) => { while (X.left() > .7) { const r = await cact(X, ch); await X.sleep(r ? 600 : 150); } };
const see = (t) => async (X) => { const l = btn(X, t); if (await l.count()) await l.evaluate((e) => { const r = e.getBoundingClientRect(); if (r.bottom > innerHeight - 10) scrollBy(0, r.bottom - innerHeight + 24); }); };
const coup = { title: '謀略', w: 560, host: 'bouryaku.boardgamecat.com', url: 'https://bouryaku.boardgamecat.com/', css: '', load: async (X) => { await X.p.goto('https://bouryaku.boardgamecat.com/'); },
  post: ['うそをついても、バレなければ勝ち', '残り1枚どうしの一騎打ちでは、宣言の22.4%をうそにするのが答え。4人で遊ぶときは逆に損で、勝つ割合が45.7%から32.7%に下がりました。'],
  segs: [
    seg('わたしは、将軍なのだ。……うそなのだ！', '「わたしは将軍です」', '…… [うそ！]', (X) => cstart(X, (m) => !m.hand.some((c) => c.character === '将軍')), async (X) => { await X.sleep(900); await say(X, '将軍'); await X.sleep(700); await see('実行する')(X); }),
    seg('持っていないカードの力も、使っていい。バレなければ！', '持っていない力も', '[使っていい！]', undefined, async (X) => { await X.sleep(350); await say(X, '実行する'); X.se('title', .3); }),
    seg('あやしいと思ったら、チャレンジ！ でも、はずれたら、自分がカードを失うのだ。', 'あやしい！と思ったら', '[チャレンジ！]', async (X) => { for (let g = 0; g < 5; g++) { await cstart(X); const t0 = Date.now(); while (Date.now() - t0 < 25000) { if (await has(X, /^チャレンジ/)) { await see(/^チャレンジ/)(X); return; } await cact(X); await X.sleep(250); } } throw new Error('相手が宣言しない'); }, async (X) => { await X.sleep(1100); await cact(X, true); await X.sleep(500); await X.ev(() => scrollTo({ top: 0, behavior: 'smooth' })); /* 台詞に合わせて、はずれた回だけ使う（外れたら録り直す） */ await X.until(() => /チャレンジ(成功|失敗)/.test(document.body.innerText), null, 6000).catch(() => {}); if (!(await X.ev(() => { const t = document.body.innerText; return t.lastIndexOf('チャレンジ失敗') > t.lastIndexOf('チャレンジ成功'); }))) throw new Error('台詞と合わない ' + (await X.ev(() => document.body.innerText.slice(-200)))); }),
    seg('一騎打ちなら、うそは、5回に1回くらいが、ちょうどいいのだ！', '一騎打ちの [うそ]は', '5回に1回がちょうどいい', undefined, (X) => cloop(X))] };

/* ── ポコっとライト ── */
const PL = 'button[aria-label^="ライト"]';
const pst = (X) => X.p.locator(PL).evaluateAll((l) => l.map((e) => +/ON/.test(e.getAttribute('aria-label'))));
const eff = (n) => Array.from({ length: n * n }, (_, i) => Array.from({ length: n * n }, (_, k) => +(Math.abs((i % n) - (k % n)) + Math.abs(Math.floor(i / n) - Math.floor(k / n)) <= 1)));
const solve = (s, n) => { const N = n * n, M = eff(n), A = s.map((v, r) => [...M.map((m) => m[r]), 1 ^ v]); let r = 0; const pv = []; for (let c = 0; c < N && r < N; c++) { const q = A.findIndex((x, i) => i >= r && x[c]); if (q < 0) continue; [A[r], A[q]] = [A[q], A[r]]; for (let i = 0; i < N; i++) if (i !== r && A[i][c]) A[i] = A[i].map((v, k) => v ^ A[r][k]); pv.push(c); r++; } return pv.map((c, i) => (A[i][N] ? c : -1)).filter((c) => c >= 0); };
const pk = (n, keep) => async (X, v) => { for (let g = 0; g < 8; g++) { await X.p.goto('https://poko.boardgamecat.com/'); await X.sleep(700); await btn(X, 'フリー').click(); await X.sleep(400); await btn(X, `${n}×${n}`).click(); await btn(X, 'ゲームスタート').click(); await X.sleep(600); v.q = solve(await pst(X), n); if (v.q.length > (keep || 0)) break; } if (keep) while (v.q.length > keep) { await X.p.locator(PL).nth(v.q.shift()).click(); await X.sleep(60); } await X.clean(); await X.sleep(200); };
const pt = (gap) => async (X, v) => { await X.sleep(600); while (X.left() > .4 && v.q.length) { await X.tap(X.p.locator(PL).nth(v.q.shift())); X.se('place'); if (!v.q.length) X.se('fanfare', .2); await X.sleep(gap); } };
const poko = { title: 'ポコっとライト', w: 450, host: 'poko.boardgamecat.com', url: 'https://poko.boardgamecat.com/', css: '', top: 100, prep: async () => ({}), load: async (X) => { await X.p.goto('https://poko.boardgamecat.com/'); },
  post: ['1つ押すと、5つ変わる！全部光らせて', '3種類の型と3×3〜6×6の全部の盤面を調べました。4×4のプラス型で解けるのは、でたらめに光らせた盤の1/16だけです。'],
  segs: [
    seg('ぜんぶの明かりがついた瞬間、最高なのだ！', 'ぜんぶの明かりが', '[ついた瞬間！]', pk(5, 3), pt(500)),
    seg('1つ押すと、となりの明かりも、いっしょに変わる。', '1つ押すと', '[となりも変わる]', pk(5), pt(600)),
    seg('4かける4の盤を、でたらめに光らせると、解けるのは、16に1つだけ！', 'でたらめな4×4で', '解けるのは [1/16]', pk(4), pt(700)),
    seg('でも安心。出てくる問題は、ぜんぶ、ちゃんと解けるのだ！', '出てくる問題は', '[ぜんぶ解ける！]', undefined, pt(420))] };

/* ── 大富豪（役の盤面は、前に作ったショートのものを使う） ── */
const SC = Object.fromEntries(require('../daifugo/scenes.json').map((s) => [s.key, s]));
const dplay = (key, hold) => async (X) => { const s = SC[key]; await X.sleep(hold); await X.until(() => /あなたの番/.test(document.body.innerText)).catch(() => {}); for (const id of s.play) { const r = id > 51 ? null : ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'][id % 13], m = '♠♥♦♣'[Math.floor(id / 13)]; const i = await X.ev(([r, m]) => [...document.querySelectorAll('#hand .pcard')].findIndex((e) => !e.classList.contains('sel') && (r ? e.querySelector('.r').textContent === r && e.querySelector('.s').textContent === m : /JOKER/i.test(e.textContent))), [r, m]); if (i < 0) throw new Error('札がない'); await X.tap(X.p.locator('#hand .pcard').nth(i)); await X.sleep(170); } await X.sleep(200); await X.tap('#play-btn'); X.se('jajan', .1); };
const dset = (key) => (X) => X.load(SC[key].board);
const daifugo = { title: '大富豪', w: 450, css: '', prep: async () => ({}),
  post: ['ローカルルール44種！いくつ知ってる？', '強いカードを最後まで残すと、「ふつう」3人が相手のときの1位は40.9%から35.5%に減りました。弱いペアを崩さないことのほうが大事です。'],
  segs: [
    seg('革命！ 強さが、ぜんぶ、ひっくり返るのだ！', '同じ数字4枚で', '[革命！]', dset('rev'), dplay('rev', 200)),
    seg('最強のジョーカーを、スペードの3で、返す！', 'ジョーカーを', '[♠3]で返す！', dset('spade3'), dplay('spade3', 900)),
    seg('ローカルルールは、44種類。いくつ、知ってるのだ？', 'ローカルルール', '[44種類！]', dset('stop4'), dplay('stop4', 300)),
    seg('じつは、強いカードを、最後まで残すと、1位が減る！ 早めに使うのだ。', '強いカードを残すと', '[1位が減る！]', dset('joker2'), dplay('joker2', 1500))] };
module.exports = { daifugo, coup, 'page-one': page1, 'pig-tail': buta, 'poko-light': poko };
