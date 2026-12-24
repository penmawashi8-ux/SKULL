// 公開しているゲームのコードをそのまま動かし、site.cpp の結果とくらべる。
// node crosscheck.cjs 回数 site実行ファイル [Coupの場所] [cpu-ai.tsの場所] [直す前なら2]
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const M = +process.argv[2], BIN = process.argv[3], SRC = process.argv[4] || path.join(__dirname, '../../../../Coup'), AI = process.argv[5] || SRC + '/lib/cpu-ai.ts', VER = process.argv[6] || '1';
const ts = require(SRC + '/node_modules/typescript'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-'));
for (const [f, o] of [[SRC + '/lib/game-engine.ts', 'game-engine'], [AI, 'cpu-ai']]) fs.writeFileSync(`${T}/${o}.js`, ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: 'CommonJS', target: 'ES2020' } }).outputText.replace(`require("uuid")`, `{ v4: (() => { let n = 0; return () => 'u' + n++; })() }`));
const E = require(T + '/game-engine.js'), A = require(T + '/cpu-ai.js'); fs.rmSync(T, { recursive: true });
const R = Math.random, has = (p, c) => p.hand.some(x => x.character === c), ORD = ['刺客', '将軍', '海賊', '忍者', '女王'];
const best = (a, f) => { const m = Math.max(...a.map(f)), t = a.filter(x => f(x) === m); return t[Math.floor(R() * t.length)]; };
function pHas(s, me, who, c) { const seen = s.players.flatMap(p => p.revealed).concat(me.hand), u = 15 - seen.length, k = 3 - seen.filter(x => x.character === c).length; let q = 1; for (let j = 0; j < who.hand.length; j++) q *= (u - k - j) / (u - j); return k <= 0 ? 0 : 1 - q; }
// cp.hpp の「正直 theta0.1」に、将軍のうそ tax を足した人
const mine = tax => ({
  act(s) { const m = E.getCurrentPlayer(s), o = E.getAlivePlayers(s).filter(p => p !== m), t = best(o, p => p.coins + 5 * p.hand.length), r = best(o, p => p.coins); if (m.coins >= 7) return ['coup', t.id]; if (m.coins >= 3 && has(m, '刺客')) return ['assassinate', t.id]; if (has(m, '将軍') || R() < tax) return ['tax']; if (r.coins >= 2 && has(m, '海賊')) return ['steal', r.id]; return [has(m, '忍者') ? 'exchange' : 'foreign_aid']; },
  react(s, id) { const m = E.getPlayer(s, id), a = s.pendingAction, w = E.getPlayer(s, a.actorId), tg = a.targetId === id; if (a.type === 'foreign_aid') return has(m, '将軍') ? ['block', '将軍'] : ['allow']; const p = pHas(s, m, w, a.claimedCharacter); if (tg && a.type === 'assassinate') { if (has(m, '女王')) return ['block', '女王']; if (p <= .1) return ['challenge']; if (m.hand.length === 1) return R() < .5 ? ['block', '女王'] : ['challenge']; } if (tg && a.type === 'steal') { if (has(m, '忍者')) return ['block', '忍者']; if (has(m, '海賊')) return ['block', '海賊']; } return [p <= .1 ? 'challenge' : 'allow']; },
  blk(s, id) { const a = s.pendingAction; return id === a.actorId && pHas(s, E.getPlayer(s, id), E.getPlayer(s, a.blockerId), a.blockerClaimedCharacter) <= .1 ? 'challenge' : 'allow'; },
  lose(s, id) { return [...E.getPlayer(s, id).hand].sort((x, y) => ORD.indexOf(y.character) - ORD.indexOf(x.character))[0].id; },
  exch(s, id, all) { const n = E.getPlayer(s, id).hand.length, a = [...all].sort((x, y) => ORD.indexOf(x.character) - ORD.indexOf(y.character)); if (n === 2 && a[0].character === a[1].character) { const d = a.findIndex(x => x.character !== a[0].character); if (d > 0) [a[1], a[d]] = [a[d], a[1]]; } return a.slice(0, n).map(x => x.id); } });
const cpu = { act: s => { const r = A.cpuChooseAction(s); return [r.action, r.targetId]; }, react: (s, id) => { const r = A.cpuChooseReaction(s, id); return [r.reaction, r.blockCharacter]; }, blk: A.cpuChooseBlockReaction, lose: A.cpuChooseLoseInfluence, exch: A.cpuChooseExchangeCards };
function play(n, me) {
  let s = E.createGame(Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, isCPU: i > 0 })), 'p0'), k = 0; const B = id => id === 'p0' ? me : cpu;
  while (s.phase !== 'game_over') { if (++k > 20000) return false; // 同じ手のくり返しで終わらない勝負（ごくまれ）は負けに数える
    s.log = []; const a = s.pendingAction;
    if (s.phase === 'action_select') { const p = E.getCurrentPlayer(s).id, [x, t] = B(p).act(s); s = E.declareAction(s, p, x, t); }
    else if (s.phase === 'waiting_reactions') { const id = Object.keys(a.reactions).sort().find(i => a.reactions[i] === null), [r, c] = B(id).react(s, id); s = E.submitReaction(s, id, r, c); }
    else if (s.phase === 'waiting_block_reactions') { const id = Object.keys(a.blockReactions).sort().find(i => a.blockReactions[i] === null); s = E.submitBlockReaction(s, id, B(id).blk(s, id)); }
    else if (s.phase.startsWith('resolving')) { const b = a.challengeTargetIsBlock, p = E.getPlayer(s, b ? a.blockerId : a.actorId), c = b ? a.blockerClaimedCharacter : a.claimedCharacter; s = E.resolveChallenge(s, (p.hand.find(x => x.character === c) || p.hand[0]).id); }
    else if (s.phase === 'lose_influence') { const id = a.currentLoseInfluenceEntry.playerId; s = E.chooseLoseInfluence(s, id, B(id).lose(s, id)); }
    else { const id = a.actorId; s = E.completeExchange(s, id, B(id).exch(s, id, [...E.getPlayer(s, id).hand, ...a.exchangeDrawnCards])); } }
  return s.winner === 'p0'; }
for (const [t, tax] of [['CPUと同じ', -1], ['正直', 0], ['将軍のうそ', 1]]) for (const n of VER === '2' ? [3, 4, 6] : [2, 4, 6]) { if (VER === '2' && tax >= 0) continue; let w = 0; for (let i = 0; i < M; i++) w += play(n, tax < 0 ? cpu : mine(tax)); const p = w / M, q = +execFileSync(BIN, [String(n), String(tax), VER]), se = Math.sqrt(p * (1 - p) / M + q * (1 - q) / 400000); console.log(`${VER === '2' ? '直す前 ' : ''}${n}人 ${t} ゲーム ${(100 * p).toFixed(2)} 計算 ${(100 * q).toFixed(2)} 差 ${((p - q) / se).toFixed(2)}標準誤差`); }
