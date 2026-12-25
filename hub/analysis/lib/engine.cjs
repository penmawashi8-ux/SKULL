// 公開しているゲームのルールとCPU（public/play/<id>/engine.js）を、そのまま Node で使う。
// 記事の数字は、遊べるものと同じプログラムから出す。
const vm = require('vm'), fs = require('fs'), path = require('path'), P = path.join(__dirname, '../../public/play');
const run = (f) => vm.runInThisContext(fs.readFileSync(path.join(P, f), 'utf8'), { filename: f });
module.exports = (id, name) => { if (!globalThis.BGSearch) { run('lib/search.js'); run('lib/shogi-core.js'); run('lib/trick.js'); const c = fs.readFileSync(path.join(P, 'lib/cardtable.js'), 'utf8'); vm.runInThisContext(c.slice(c.indexOf('  /** いつも同じ並び')).replace(/global\./g, 'globalThis.').replace(/\}\)\(typeof[^]*$/, '')); } run(id + '/engine.js'); return globalThis[name]; };
