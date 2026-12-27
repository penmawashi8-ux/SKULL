// トップページの棚（src/homeGroups.ts）に、公開中のゲームが
// 1本残らず、1回ずつ載っているかを確かめる。棚は手で並べているので、
// ゲームを足したときに書き忘れるとトップから行けなくなる。
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'src/games.ts'), 'utf8')
const ids = [...src.matchAll(/^ {4}id: '([^']+)',[\s\S]*?^ {4}status: '([^']+)'/gm)]
  .filter(m => m[2] === 'available').map(m => m[1])
const html = readFileSync(resolve(root, 'dist/index.html'), 'utf8')
const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'))

const ng = []
if (ids.length < 30) ng.push(`games.ts から読めた本数が少なすぎる（${ids.length}本）`)
for (const id of ids) {
  const n = main.split(`href="/games/${id}"`).length - 1
  if (n !== 1) ng.push(`${id} がトップの棚に ${n} 回（1回のはず）`)
}
const total = (main.match(/href="\/games\//g) ?? []).length
if (total !== ids.length) ng.push(`トップの棚は ${total}本、公開中は ${ids.length}本`)
const words = readFileSync(resolve(root, 'src/searchWords.ts'), 'utf8')
for (const id of ids) if (!new RegExp(`[\\s{,]'?${id}'?: '`).test(words)) ng.push(`${id} の読みがなが src/searchWords.ts に無い`)
const ease = readFileSync(resolve(root, 'src/ruleEase.ts'), 'utf8')
for (const id of ids) if (!new RegExp(`^  '?${id}'?: \\[`, 'm').test(ease)) ng.push(`${id} のルールのかんたんさが src/ruleEase.ts に無い`)
const solo = (src.match(/^ {4}tags: \[.*'1人用'/gm) ?? []).length
if (!html.includes(`1人専用のゲームは${solo}本`)) ng.push(`FAQ の1人専用の本数が実際（${solo}本）と違う`)

if (ng.length) { console.error('トップページの点検 NG\n' + ng.join('\n')); process.exit(1) }
console.log(`トップページの点検 OK（${ids.length}本）`)
