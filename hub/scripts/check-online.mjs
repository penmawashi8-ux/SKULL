// オンライン対戦の「つなぎ目」の名前が、通信部品（p2p.js）と合っているかを確かめる。
//
// 経緯: ブロックス・デュオが onRoom / onStart という、p2p.js が一度も呼ばない
// 名前で待ち受けていた。呼ばれないだけなのでエラーは出ず、部屋を作っても
// 「部屋を作っています…」のまま止まる状態で公開されていた。
// 音も同じで、存在しない window.BodogeSfx を見にいって無音になっていた。
// 実際につないで遊ぶ確認は analysis/online/online-test.cjs にある。
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const play = join(dirname(fileURLToPath(import.meta.url)), '../public/play')
const libs = readdirSync(join(play, 'lib')).filter(f => f.endsWith('.js') && !f.includes('peerjs'))
const libSrc = libs.map(f => readFileSync(join(play, 'lib', f), 'utf8')).join('\n')
const called = new Set([...readFileSync(join(play, 'lib/p2p.js'), 'utf8').matchAll(/\bh\.(on[A-Z]\w*)/g)].map(m => m[1]))
const globals = new Set([...libSrc.matchAll(/(?:window|global|root)\.((?:bg|BG|Bodoge)\w+)\s*=[^=]/g)].map(m => m[1]))

const ng = []
let n = 0
for (const g of readdirSync(play)) {
  const f = join(play, g, 'index.html')
  if (g === 'lib' || !existsSync(f)) continue
  let src = readFileSync(f, 'utf8')
  // 盤ゲームの土台を使うゲームは、つなぎ目が table.js ・cardtable.js の中にある
  for (const l of ['table.js', 'cardtable.js']) if (src.includes('/play/lib/' + l)) src += '\n' + readFileSync(join(play, 'lib', l), 'utf8')
  for (const m of new Set([...src.matchAll(/\b((?:bg[A-Z]|BG[A-Z0-9]|Bodoge)\w+)\s*[.(]/g)].map(m => m[1])))
    if (!globals.has(m) && !new RegExp(`(?:function|const|let|var)\\s+${m}\\b`).test(src))
      ng.push(`${g}: 共通部品に ${m} は無い`)
  if (!src.includes('BGP2P.')) continue
  n++
  const has = new Set([...src.matchAll(/^\s*(on[A-Z]\w*)\s*(?:\([^)]*\)\s*\{|:|,\s*$)/gm)].map(m => m[1]))
  for (const h of has) if (!called.has(h)) ng.push(`${g}: ${h} は p2p.js から呼ばれない`)
  for (const h of ['onReady', 'onConnect', 'onData', 'onClose'])
    if (!has.has(h)) ng.push(`${g}: ${h} が無い`)
}
if (ng.length) {
  console.error(`check-online: ${ng.length}件`)
  for (const m of ng) console.error('  ' + m)
  process.exit(1)
}
console.log(`check-online: オンライン対応 ${n}本のつなぎ目、p2p.js と一致`)
