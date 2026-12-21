// ゲームが鳴らそうとしている効果音の名前が、public/play/lib/sfx.js に
// 本当にあるかを確かめる。
//
// bgSfx.play() は知らない名前を黙って読み飛ばすので、打ちまちがえても
// エラーにならず「その音だけ鳴らない」状態で気づかずに出てしまう。
// （実際、ナインメンズモリスが mill / capture / draw / slide / lose という
// 存在しない名前を使っていて、ほとんど無音のまま公開されていた。）
import fs from 'node:fs'
import path from 'node:path'

const PLAY = 'public/play'
const LIB = path.join(PLAY, 'lib/sfx.js')

const lib = fs.readFileSync(LIB, 'utf8')
const defs = new Set([...lib.matchAll(/^ {4}([a-z]+): function/gm)].map(m => m[1]))
if (defs.size === 0) {
  console.error('check-sfx: sfx.js から音の一覧が読めない')
  process.exit(1)
}

function walk(dir) {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(p))
    else if (e.name.endsWith('.html')) out.push(p)
  }
  return out
}

const bad = []
let calls = 0
for (const file of walk(PLAY)) {
  const src = fs.readFileSync(file, 'utf8')
  for (const m of src.matchAll(/(?:bgSfx\.play|sfx)\(\s*'([a-zA-Z]+)'/g)) {
    calls++
    if (!defs.has(m[1])) bad.push(`${file}: '${m[1]}'`)
  }
}

if (bad.length) {
  console.error(`check-sfx: sfx.js に無い音を鳴らそうとしている箇所が ${bad.length} 件`)
  for (const b of bad) console.error('  ' + b)
  console.error(`  使える名前: ${[...defs].sort().join(', ')}`)
  process.exit(1)
}
console.log(`check-sfx: 効果音の呼び出し ${calls}箇所、すべて sfx.js にある名前`)
