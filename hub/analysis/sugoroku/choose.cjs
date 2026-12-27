// 「2個からえらぶ」で、選び方がどれだけ勝ちに効くかを数える。公開しているページのプログラムをそのまま動かす。
// 片方は画面のCPUと同じ選び方（着くマスが先のほう）、もう片方はでたらめ・大きい目。先に振る番は半分ずつ。画面の部品は空の入れ物に置きかえ、待ち時間は飛ばす。
// node choose.cjs 回数 はじめの種
const fs = require('fs'), path = require('path'), vm = require('vm');
let html = fs.readFileSync(process.env.PAGE || path.join(__dirname, '../../public/play/sugoroku/index.html'), 'utf8');
let src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('function resolveSquare'));
const hook = "globalThis.__g = { settings, startGame, onRollTap, get over() { return gameOver; }, get cur() { return current; }, get pos() { return positions; }, get wait() { return awaitingRoll; }, doRoll, free, boards, choose, cpu: cpuChoice, mk: () => boardEvents, rules: () => rules, get pick() { return awaitingPick; } };\n})();";
const k = src.lastIndexOf('})();'); src = src.slice(0, k) + hook + src.slice(k + 5);
const anyThing = () => new Proxy(function () {}, { get: (t, p) => p === Symbol.toPrimitive ? () => '' : p === 'forEach' ? () => {} : p === 'length' ? 0 : p === 'then' ? undefined : p === Symbol.iterator ? function* () {} : anyThing(), apply: () => anyThing(), set: () => true, construct: () => anyThing() });
let q = [];
const ctx = { document: anyThing(), window: anyThing(), bgSfx: { play() {}, muted: () => true }, bgSetIcon() {}, location: { search: '?seed=1', href: 'http://x/' }, URLSearchParams, URL, Math, console, localStorage: anyThing(), navigator: anyThing(), BodogeResume: anyThing(), BodogeP2P: anyThing(), bgP2P: anyThing(), history: anyThing(), addEventListener() {}, setInterval() {}, clearInterval() {}, clearTimeout() {}, setTimeout: f => { q.push(f); return q.length; } };
ctx.BodogeTimers = () => ({ set: ctx.setTimeout, clear() {}, stop() { q = []; } });
ctx.globalThis = ctx; vm.createContext(ctx);
let seed = 0; const get = URLSearchParams.prototype.get; URLSearchParams.prototype.get = function (n) { return n === 'seed' ? String(seed) : get.call(this, n); };
let rolls = 0; src = src.replace('function doRoll() {', 'function doRoll() { __roll();'); ctx.__roll = () => rolls++;
vm.runInContext(src, ctx); const g = ctx.__g; g.settings.mode = 'pvp';


const M = +process.argv[2] || 3000, S0 = +process.argv[3] || 1;
let z = 12345; const coin = () => (z = (Math.imul(z, 1103515245) + 12345) >>> 0) >>> 16 & 1;
const other = { 'でたらめ': coin, '大きい目': () => g.pick[1] > g.pick[0] ? 1 : 0 };
g.free.dice = 'pick'; g.settings.pvpPlayers = 2;
for (const name in other) for (const d of [false, true]) {
  let win = 0; g.settings.dossun = d;
  for (let i = 0; i < M; i++) {
    seed = S0 + (i >> 1) * 7919; const me = i & 1; q = []; g.startGame(); let c = 0;
    while (!g.over) { if (q.length) q.shift()(); else if (g.pick) g.choose(g.cur === me ? g.cpu() : other[name]()); else g.onRollTap(); if (++c > 3e6) throw new Error('終わらない'); }
    if (g.cur === me) win++;
  }
  console.log(`${d ? 'ドッスンあり' : 'ドッスンなし'} 着くマスで選ぶ 対 ${name}: ${(100 * win / M).toFixed(1)}%（${M}回、±${(196 * Math.sqrt(.25 / M)).toFixed(1)}）`);
}
