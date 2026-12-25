// 実験を、手の空いているCPUに分けて回す道具。
//   jobs(__filename, 仕事の一覧, (仕事, 番号) => { 数えた名前: 回数 }, 並列数)
// 1つの仕事は「名前と回数」。くり返しを小分けにして別プロセスで動かし、同じ名前どうしを足して out.json に書く。
// 乱数の種は仕事の番号から決まるので、何度動かしても同じ数になる。
const { fork } = require('child_process'), fs = require('fs'), path = require('path');
module.exports = (file, list, run, par = 4, dest = path.join(path.dirname(file), 'out.json')) => {
  if (process.send) { process.on('message', ([k, i]) => { let a = (k * 1000003 + i * 7919 + 12345) | 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; process.send([k, run(list[k], i), i]); }); return; }
  const out = {}, q = []; list.forEach((j, k) => { for (let i = 0; i < j.n; i++) q.push([k, i]); }); q.sort((a, b) => a[1] / list[a[0]].n - b[1] / list[b[0]].n); let at = 0, live = 0; const t0 = Date.now(), dir = path.dirname(file); let tot = q.length;
  const part = dest.replace('.json', '.part.json'), done = new Set();   // 途中で止まっても、part から続きを始められる
  if (fs.existsSync(part)) { const p = JSON.parse(fs.readFileSync(part, 'utf8')); if (p.done) { Object.assign(out, p.out); p.done.forEach((x) => done.add(x)); } }
  for (let i = q.length - 1; i >= 0; i--) if (done.has(q[i].join())) q.splice(i, 1); tot = q.length;
  const save = (end) => fs.writeFileSync(end ? dest : part, end ? JSON.stringify(out, null, 1) : JSON.stringify({ out, done: [...done] }));
  for (let c = 0; c < par; c++) { const p = fork(file); live++; const next = () => { if (at < tot) p.send(q[at++]); else { p.kill(); if (!--live) { save(true); fs.rmSync(dest.replace('.json', '.part.json'), { force: true }); console.log(path.basename(dir), 'おわり', tot, Math.round((Date.now() - t0) / 1000) + '秒'); } } }; p.on('message', ([k, r, i]) => { done.add(k + ',' + i); const o = (out[list[k].name] = out[list[k].name] || {}); for (const x in r) o[x] = (o[x] || 0) + r[x]; if (at % 20 === 0) save(); next(); }); p.on('error', (e) => { console.log(e); process.exit(1); }); next(); }
};
