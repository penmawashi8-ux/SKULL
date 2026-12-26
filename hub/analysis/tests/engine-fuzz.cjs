// 新しいゲームのルール部分を、設定の組み合わせ全部で大量に回す試験。node engine-fuzz.cjs <ゲーム> [秒]
// 見るもの: 例外・行き止まり・終わらない・元の局面を書きかえる・保存して戻すと変わる・同じ手順で同じ局面・CPUの手が全部合法・札の枚数・点のつり合い
const L = require('../lib/engine.cjs'), G = { surakarta: ['Surakarta', []], fanorona: ['Fanorona', []], asalto: ['Asalto', ['side']], threemorris: ['ThreeMorris', ['mid', 'free']], ludo: ['Ludo', ['four']], sevenbridge: ['SevenBridge', ['long']], poker: ['Poker', ['long']], whist: ['Whist', ['long']], oichokabu: ['OichoKabu', ['long']], chinchiro: ['Chinchiro', ['pure', 'long']] };
const id = process.argv[2], [name, keys] = G[id], E = L(id, name), T = Date.now(), SEC = (+process.argv[3] || 40) * 1000, J = JSON.stringify, die = (m, x) => { console.log('×', id, m, J(x).slice(0, 700)); process.exit(1); };
const pick = (a) => a[Math.floor(Math.random() * a.length)], combos = []; for (let b = 0; b < 1 << keys.length; b++) combos.push(Object.fromEntries(keys.map((k, i) => [k, !!(b >> i & 1)])));
let games = 0, moves = 0, longest = 0, thinks = 0; const rank1 = [0, 0, 0, 0], why = {};
const board = !!E.legal; const conserve = { sevenbridge: (S) => [S.h, S.pile, S.disc, S.tab.map((t) => t.c)].flat(2), whist: (S) => (S.t.length === 4 || S.last ? null : S.h.flat()), poker: (S) => S.h.flat(), oichokabu: (S) => S.h.flat() };
while (Date.now() - T < SEC) {
  const opt = { ...pick(combos), seed: Math.floor(Math.random() * 2 ** 31) }, style = pick([0, 0, 1, 2]);       // 0 でたらめ / 1 CPU / 2 混ぜる
  if (board) {
    const H = [E.start(opt)], M = []; let z; while (!(z = E.result(H, opt))) { const S = H[H.length - 1], was = J(S), A = E.legal(S, H, opt); if (!A.length) die('手が無いのに終わらない', [opt, S]); let m = pick(A); if (style === 1 || (style === 2 && Math.random() < .1)) { m = E.think(H, opt, pick([1, 2]), { ms: 5 }); thinks++; if (!A.includes(m)) die('CPUが打てない手', [opt, S, m]); } const N = E.apply(S, m); if (J(S) !== was) die('元の局面を書きかえた', [opt, was, m]); if (J(E.apply(JSON.parse(was), m)) !== J(N)) die('保存して戻すと変わる', [S, m]); H.push(N); M.push(m); if (M.length > 6000) die('終わらない', [opt, S]); }
    let S = E.start(opt); for (const m of M) S = E.apply(S, m); if (J(S) !== J(H[H.length - 1])) die('やり直すと別の局面', opt); why[z.why] = (why[z.why] || 0) + 1; rank1[z.w < 0 ? 2 : z.w]++; moves += M.length; longest = Math.max(longest, M.length);
  } else {
    let S = E.start(opt), n = 0, z, log = []; while (!(z = E.over(S))) {
      const was = J(S), x = E.actors(S), a = E.auto(S); if (!x.length && !a) die('だれも動けない', [opt, S]); let p = -1, m;
      if (!x.length || (a && !a.key && false)) m = a.m; else { p = pick(x); const lv = style === 1 ? pick([2, 3]) : style === 2 ? pick([1, 2]) : 1; m = E.think(S, p, lv, opt, id === 'whist' ? { w: 2 } : undefined); thinks++; if (J(S) !== was) die('考えただけで局面が変わる', [opt, m]); if (!E.ok(S, p, m)) die('CPUが打てない手', [opt, S, p, m]); for (const bad of [null, undefined, '', 'zz', -1, 999, {}, [], 'm', 'a0>99', 'd99', 'C1', 'x-1', 'd0,0', 'm0,0,0', NaN, 1.5]) { let r; try { r = E.ok(S, p, bad); } catch (e) { die('変な手で落ちる ' + e.message, [bad]); } if (r) { try { E.apply(JSON.parse(was), p, bad); } catch (e) { die('通した変な手で落ちる ' + e.message, [bad, S]); } } } const q = (p + 1) % 4; if (!x.includes(q) && E.ok(S, q, m)) die('番でない人が打てる', [S, q, m]); }
      const N = E.apply(S, p, m); if (J(S) !== was) S = JSON.parse(was); if (J(E.apply(JSON.parse(was), p, m)) !== J(N)) die('同じ手で別の局面', [S, m]); S = N; const c = conserve[id] && conserve[id](S); if (c && new Set(c).size !== c.length) die('同じ札が2枚', S); if (c && id === 'sevenbridge' && c.length !== 52) die('札の数が合わない', [c.length, S]); if (S.sc && /poker|oicho|chin/.test(id) && S.sc.reduce((u, v) => u + v, 0)) die('点の合計が0でない', S.sc); if (++n > 20000) die('終わらない', S); }
    moves += n; longest = Math.max(longest, n); if (style === 1) z.rank.forEach((r, p) => { if (!r) rank1[p]++; });
  } games++;
}
console.log('○', id, '局', games, '手', moves, '最長', longest, 'CPUの手', thinks, '1位の席', rank1.join('/'), J(why));
