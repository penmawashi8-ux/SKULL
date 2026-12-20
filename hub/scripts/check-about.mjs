// 企業情報ページ（/about）の「提供ゲーム一覧」が、実際の収録ゲームと
// そろっているかを確かめる。
//
// 以前、この一覧が14本のまま止まっていて、実際は28本あるのに
// 「14タイトルを公開しています」と書いたままになっていた。
// 自分で書いた数字が実態とずれるのは、読む人を誤解させる。
// ゲームを足したときに気づけるよう、ビルドのたびに照合する。

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')

const games = readFileSync(join(root, 'src/games.ts'), 'utf8')
const about = readFileSync(join(root, 'src/pages/About.tsx'), 'utf8')

// games.ts から「公開中」のIDを拾う。1エントリは id が先、status が後。
const available = []
for (const block of games.split(/\n {2}\{\n/).slice(1)) {
  const id = block.match(/id: '([^']+)'/)
  const status = block.match(/status: '([^']+)'/)
  if (id && status && status[1] === 'available') available.push(id[1])
}

// About.tsx の GAME_GROUPS から ['id', '説明'] の id を拾う。
const groups = about.match(/const GAME_GROUPS[\s\S]*?\n\]\n/)
if (!groups) {
  console.error('check-about: About.tsx に GAME_GROUPS が見つからない')
  process.exit(1)
}
const listed = [...groups[0].matchAll(/\[\s*'([^']+)'\s*,/g)].map(m => m[1])

const missing = available.filter(id => !listed.includes(id))
const extra = listed.filter(id => !available.includes(id))
const dupes = listed.filter((id, i) => listed.indexOf(id) !== i)

const problems = []
if (missing.length) problems.push(`一覧に無い公開ゲーム: ${missing.join(', ')}`)
if (extra.length) problems.push(`公開していないのに載っている: ${extra.join(', ')}`)
if (dupes.length) problems.push(`重複: ${dupes.join(', ')}`)

if (problems.length) {
  console.error('check-about: /about の提供ゲーム一覧が実態と合っていない')
  for (const p of problems) console.error('  - ' + p)
  console.error('  src/pages/About.tsx の GAME_GROUPS を直してください。')
  process.exit(1)
}

console.log(`check-about: /about の提供ゲーム一覧 ${listed.length}本、収録ゲームと一致`)
