// 検算: 公開しているページ（public/play/sugoroku/index.html）のプログラムをそのまま動かして、
// 席ごとの勝つ確率と振った回数を数える。画面の部品は空の入れ物に置きかえ、待ち時間は飛ばす。
// node crosscheck.cjs 回数 はじめの種 人数（2,3,4）。5人からは始める人がくじなので、始めた人を1番と数える
const fs = require('fs'), path = require('path'), vm = require('vm');
let html = fs.readFileSync(process.env.PAGE || path.join(__dirname, '../../public/play/sugoroku/index.html'), 'utf8');
let src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('function resolveSquare'));
const hook = "globalThis.__g = { settings, startGame, set house(v) { house = v; }, set free(v) { free = v; }, get events() { return boardEvents; }, get rules() { return rules; }, get round() { return turnRound; }, get late() { return timeUp; }, get winner() { return __win; }, onRollTap, get over() { return gameOver; }, get cur() { return current; }, get pos() { return positions; }, get wait() { return awaitingRoll; }, doRoll };\n})();";
const k = src.lastIndexOf('})();'); src = src.slice(0, k) + hook + src.slice(k + 5);
const anyThing = () => new Proxy(function () {}, { get: (t, p) => p === Symbol.toPrimitive ? () => '' : p === 'forEach' ? () => {} : p === 'length' ? 0 : p === 'then' ? undefined : p === Symbol.iterator ? function* () {} : anyThing(), apply: () => anyThing(), set: () => true, construct: () => anyThing() });
let q = [];
const ctx = { document: anyThing(), window: anyThing(), bgSfx: { play() {}, muted: () => true }, bgSetIcon() {}, location: { search: '?seed=1', hash: '', href: 'http://x/' }, URLSearchParams, URL, Math, console, localStorage: anyThing(), navigator: anyThing(), BodogeResume: anyThing(), BodogeP2P: anyThing(), bgP2P: anyThing(), history: anyThing(), addEventListener() {}, setInterval() {}, clearInterval() {}, clearTimeout() {}, setTimeout: f => { q.push(f); return q.length; } };
ctx.BodogeTimers = () => ({ set: ctx.setTimeout, clear() {}, stop() { q = []; } });
ctx.globalThis = ctx; vm.createContext(ctx);
let seed = 0; const get = URLSearchParams.prototype.get; URLSearchParams.prototype.get = function (n) { return n === 'seed' ? String(seed) : get.call(this, n); };
let rolls = 0, __w = 0; ctx.__setWin = w => { __w = w; }; src = src.replace('function finishGame(winner) {', 'function finishGame(winner) { __win = winner; __setWin(winner);').replace("'use strict';", "'use strict'; let __win = -1;"); src = src.replace('function doRoll() {', 'function doRoll() { __roll();'); ctx.__roll = () => rolls++;
ctx.SugoShow = Object.assign(Object.create(anyThing()), { STAGES: [{ id: 'field', name: '' }], NAMES: [], ICON: {}, hero: () => '', CROWN: '' }); for (const k of ['build', 'tokens', 'dice', 'cut', 'shake', 'burst', 'confetti', 'podium', 'setPace', 'fxBox', 'road', 'sway', 'dress']) ctx.SugoShow[k] = () => {}; ctx.SugoShow.autoStage = () => 0;
const mem = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../../public/play/sugoroku/house.js'), 'utf8'))(mem); ctx.SugoHouse = mem.SugoHouse;
vm.runInContext(src, ctx); const g = ctx.__g; g.settings.mode = 'pvp';
if (require.main !== module) { module.exports = { g, H: ctx.SugoHouse, drain: () => { if (q.length) q.shift()(); else g.onRollTap(); }, clear: () => { q = []; }, seed: v => { seed = v; } }; return; }
const M = +process.argv[2] || 3000, S0 = +process.argv[3] || 1;
for (const n of (process.argv[4] || '2,3,4').split(',').map(Number)) for (const d of [false, true]) {
  const w = Array(n).fill(0); rolls = 0; g.settings.pvpPlayers = n; g.settings.dossun = d;
  for (let i = 0; i < M; i++) { seed = S0 + i * 7919 + n * 104729; q = []; g.startGame(); const first = g.cur; let c = 0; while (!g.over) { if (q.length) q.shift()(); else g.onRollTap(); if (++c > 3e6) throw new Error('終わらない seed=' + seed); } w[(__w - first + n) % n]++; q = []; }
  console.log(`${d ? 'ドッスンあり' : 'ドッスンなし'} ${n}人 席ごとの1位 ${w.map(x => (100 * x / M).toFixed(2)).join(' ')} 振った回数 ${(rolls / M).toFixed(2)} 回数 ${M}`);
}
