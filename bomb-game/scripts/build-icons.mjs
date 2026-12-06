// ../hub/public/play/lib/icons.js からアイコンの形を取り出して、ハブ（React）用に書き出す。
//
// ゲームのページは素の <script> で icons.js を読む。ハブはモジュールなので
// そのままでは使えない。同じ形を2か所に書くとずれていくので、
// icons.js を元にして生成する。手で src/iconPaths.ts を編集しないこと。
import fs from 'node:fs'

// 元ファイルはボドゲ広場本体側にある。BOMB だけを切り出してビルドする場合は
// 見えないので、そのときは生成済みの src/iconPaths.ts をそのまま使う。
const SRC = '../hub/public/play/lib/icons.js'
if (!fs.existsSync(SRC)) {
  console.log(`icons: ${SRC} が無いので、生成済みの src/iconPaths.ts を使う`)
  process.exit(0)
}
const src = fs.readFileSync(SRC, 'utf8')
const body = src.slice(src.indexOf('const P = {') + 'const P = {'.length)
const end = body.indexOf('\n  }')
const block = body.slice(0, end)

const out = {}
// name: '...' + '...' , の形をまとめて拾う
const re = /^\s*([a-z][a-zA-Z0-9]*):\s*((?:'(?:[^'\\]|\\.)*'\s*\+?\s*)+),?\s*$/gm
let m
while ((m = re.exec(block))) {
  const parts = [...m[2].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(x => x[1])
  out[m[1]] = parts.join('')
}
const names = Object.keys(out)
if (names.length < 20) throw new Error(`アイコンの取り出しに失敗した（${names.length}件）`)

fs.writeFileSync('src/iconPaths.ts',
  '// 自動生成。直接編集しないこと。\n' +
  '// 元は ../hub/public/play/lib/icons.js。作り直す: npm run icons\n' +
  'export const ICON_PATHS = {\n' +
  names.map(n => `  ${n}: ${JSON.stringify(out[n])},`).join('\n') +
  '\n} as const\n\nexport type IconName = keyof typeof ICON_PATHS\n')
console.log(`icons(hub): ${names.length}件を書き出し`)
