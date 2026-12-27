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
const whole = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
// いちばん上の「人気ゲーム」は、種類の棚と重なってよい。別に数える
const pop = whole.match(/<section id="popular"[\s\S]*?<\/section>/)?.[0] ?? ''
const main = whole.replace(pop, '')

const ng = []
if (ids.length < 30) ng.push(`games.ts から読めた本数が少なすぎる（${ids.length}本）`)
for (const id of ids) {
  const n = main.split(`href="/games/${id}"`).length - 1
  if (n !== 1) ng.push(`${id} がトップの棚に ${n} 回（1回のはず）`)
}
const total = (main.match(/href="\/games\//g) ?? []).length
if (total !== ids.length) ng.push(`トップの棚は ${total}本、公開中は ${ids.length}本`)
const popular = [...pop.matchAll(/href="\/games\/([^"]+)"/g)].map(m => m[1])
if (popular.length !== 8 || new Set(popular).size !== 8 || popular.some(id => !ids.includes(id))) ng.push(`「人気ゲーム」が8本そろっていない（${popular.join('・')}）`)
if (whole.indexOf('id="popular"') > whole.indexOf('id="kind-1"')) ng.push('「人気ゲーム」が種類の棚より下にある')
const words = readFileSync(resolve(root, 'src/searchWords.ts'), 'utf8')
for (const id of ids) if (!new RegExp(`[\\s{,]'?${id}'?: '`).test(words)) ng.push(`${id} の読みがなが src/searchWords.ts に無い`)
// 結果の画面の「つぎに遊ぶなら」が、どのゲームにも入っているか
for (const id of ids) {
  let html
  try { html = readFileSync(resolve(root, `public/play/${id}/index.html`), 'utf8') } catch { continue } // 別に作っているゲーム
  if (!html.includes('/play/lib/next.js')) ng.push(`${id} に /play/lib/next.js が無い`)
}
// ゲームのページは、遊び方を先に、攻略（計算の結果・コツ）を後に
const page = readFileSync(resolve(root, 'src/pages/GameEmbed.tsx'), 'utf8')
const order = ['── How to play', '── 計算で分かったこと', '── Tips'].map(x => page.indexOf(x))
if (order.some((v, i) => v < 0 || (i && v < order[i - 1]))) ng.push('ゲームのページで、遊び方が攻略より後になっている')
const ease = readFileSync(resolve(root, 'src/ruleEase.ts'), 'utf8')
for (const id of ids) if (!new RegExp(`^  '?${id}'?: \\[`, 'm').test(ease)) ng.push(`${id} のルールのかんたんさが src/ruleEase.ts に無い`)
const solo = (src.match(/^ {4}tags: \[.*'1人用'/gm) ?? []).length
if (!html.includes(`1人専用のゲームは${solo}本`)) ng.push(`FAQ の1人専用の本数が実際（${solo}本）と違う`)

if (ng.length) { console.error('トップページの点検 NG\n' + ng.join('\n')); process.exit(1) }
console.log(`トップページの点検 OK（${ids.length}本）`)
