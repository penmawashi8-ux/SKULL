// 大富豪の記事に載せているローカルルールの表が、ゲーム本体と食い違って
// いないかを確かめる。
//
// 表には「既定で入っているかどうか」まで書いてある。ゲーム側で既定を変えた
// のに記事を直し忘れると、読んだ人が嘘を覚えることになるので、ビルドのたびに
// 突き合わせる。名前は表のほうを短くしている（「11バック（Jバック）」→
// 「11バック」）ので、頭から一致していれば同じものとみなす。

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// ── ゲーム本体の一覧 ──
const game = readFileSync(resolve(root, 'public/play/daifugo/index.html'), 'utf8')
const start = game.indexOf("{ key: 'rev', name:")
const end = game.indexOf("{ key: 'cut', label:")
const rules = []
const re = /\{ key: '([^']+)', name: '([^']+)', desc: '[^']+', def: (true|false)/g
let m
while ((m = re.exec(game.slice(start, end))) !== null) {
  rules.push({ key: m[1], name: m[2], on: m[3] === 'true' })
}

// ── 記事の表 ──
const content = readFileSync(resolve(root, 'src/gameContent.ts'), 'utf8')
const dai = content.slice(content.indexOf('  daifugo: {'))
const tbl = dai.slice(dai.indexOf("title: 'ローカルルール"), dai.indexOf('    similar: ['))
const rows = [...tbl.matchAll(/\n *\['([^']+)', '[^']*', '([入切])'\],/g)]
  .map(r => ({ name: r[1], on: r[2] === '入' }))

const ng = []
if (rules.length !== rows.length) {
  ng.push(`ゲームのルールは ${rules.length} 種、表は ${rows.length} 行。数が合いません`)
}
// 「革命」と「革命中の3上がり禁止」のように頭が同じ名前があるので、
// 頭から一致するもののうち、いちばん長い名前を選ぶ
const match = name => rows
  .filter(x => name === x.name || name.startsWith(x.name))
  .sort((a, b) => b.name.length - a.name.length)[0]

for (const r of rules) {
  const hit = match(r.name)
  if (!hit) { ng.push(`表に無いルール: ${r.name}`); continue }
  if (hit.on !== r.on) {
    ng.push(`既定が食い違う: ${r.name} … ゲームは${r.on ? '入' : '切'}、表は${hit.on ? '入' : '切'}`)
  }
}
for (const x of rows) {
  if (!rules.some(r => match(r.name) === x)) {
    ng.push(`ゲームに無いルールが表にある: ${x.name}`)
  }
}

if (ng.length) {
  console.error('\ncheck-rules: 大富豪の表がゲーム本体と食い違っています。\n')
  for (const line of ng) console.error('  ' + line)
  console.error('\n  src/gameContent.ts の daifugo.table を直してください。\n')
  process.exit(1)
}
console.log(`check-rules: 大富豪のローカルルール ${rules.length} 種、表と一致`)
