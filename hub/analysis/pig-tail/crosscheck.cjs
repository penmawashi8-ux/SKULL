// 検算: 公開しているゲームのコード（Card リポジトリの buta）をそのまま動かして数える。
// node crosscheck.cjs 試合数 [Cardの場所]   1試合=3ラウンド。自分の席は順番に変える
const fs = require('fs'), path = require('path'), os = require('os');
const M = +process.argv[2] || 3000, SRC = path.resolve(process.argv[3] || path.join(__dirname, '../../../../Card')) + '/buta';
const ts = require(SRC + '/node_modules/typescript'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'bt-'));
for (const f of ['gameLogic', 'cpuAI']) fs.writeFileSync(`${T}/${f}.js`, ts.transpileModule(fs.readFileSync(`${SRC}/src/lib/${f}.ts`, 'utf8'), { compilerOptions: { module: 'CommonJS', target: 'ES2020' } }).outputText.replace(/"@\/lib\//g, '"./').replace(/'@\/lib\//g, "'./"));
const L = require(T + '/gameLogic.js'), A = require(T + '/cpuAI.js'); fs.rmSync(T, { recursive: true });
const JP = { easy: '弱い', normal: '普通', hard: '強い' };
for (const [me, op, num] of [['normal', 'normal', false], ['easy', 'normal', false], ['hard', 'normal', false], ['hard', 'normal', true], ['hard', 'hard', false]]) for (const n of [3, 4, 6]) {
  let w1 = 0, w3 = 0, cs = 0, turns = 0;
  for (let i = 0; i < M; i++) {
    const seat = i % n; let s = L.initializeGame({ rounds: 3, penaltyOnSameNumber: num }, Array.from({ length: n }, (_, k) => ({ name: 'P' + k, type: 'cpu', cpuDifficulty: k === seat ? me : op })));
    for (;;) {
      if (s.phase === 'playing') { const d = A.getCpuDecision(s); s = L.playCard(s, d.source, d.circleIndex, d.handCardId).newState; turns++; continue; }
      const h = s.players.map(p => p.penaltyCountThisRound), lo = Math.min(...h); if (h[seat] === lo) w1 += 1 / h.filter(x => x === lo).length; cs += h[seat];
      if (s.phase === 'game_end') break; s = L.startNextRound(s);
    }
    const t = s.players.map(p => p.totalPenaltyCount), lo = Math.min(...t); if (t[seat] === lo) w3 += 1 / t.filter(x => x === lo).length;
  }
  const p = w3 / M; console.log(`${num ? '数字も ' : ''}${JP[me]} 対 ${JP[op]} ${n}人 1ラウンド ${(100 * w1 / M / 3).toFixed(2)} 3ラウンド ${(100 * p).toFixed(2)} 誤差 ${(100 * Math.sqrt(p * (1 - p) / M)).toFixed(2)} 枚数 ${(cs / M / 3).toFixed(2)} 手番 ${(turns / M / 3).toFixed(1)}`);
}
