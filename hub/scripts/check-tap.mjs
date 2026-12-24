// 押すボタンに、「指に反応しない」指定（pointer-events: none）が、名前の重なりでかかっていないかを確かめる。
//
// 経緯: おばけ合戦と四目並べで、盤のコマ用の .ghost と、結果画面のボタンの
// class="r-btn ghost" が重なり、「盤を見る」「メニューにもどる」が押せなくなっていた。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const play = join(dirname(fileURLToPath(import.meta.url)), '../public/play')
const dead = css => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => /pointer-events:\s*none/.test(m[2])).flatMap(m => m[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',').map(s => s.trim())).filter(s => /^(\.[\w-]+)+$/.test(s)).map(s => s.slice(1).split('.'))
const lib = dead(readdirSync(join(play, 'lib')).filter(f => f.endsWith('.css')).map(f => readFileSync(join(play, 'lib', f), 'utf8')).join('\n'))
const ng = []; let n = 0, g = 0
for (const id of readdirSync(play)) {
  const f = join(play, id, 'index.html'); if (!existsSync(f)) continue
  const s = readFileSync(f, 'utf8'), rules = [...lib, ...dead([...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n'))]; g++
  for (const m of s.matchAll(/<(button|a|input|select)\b[^>]*?class="([^"]*)"[^>]*>/g)) { n++; const c = m[2].split(/\s+/); for (const r of rules) if (r.every(x => c.includes(x))) ng.push(`${id}: <${m[1]} class="${m[2]}"> に .${r.join('.')} の指定がかかる`) }
}
if (ng.length) { console.error('\ncheck-tap: 押せないボタンがあります。\n\n  ' + [...new Set(ng)].join('\n  ') + '\n\n  盤のコマの指定は「svg .名前」のように、盤の中だけに効かせてください。\n'); process.exit(1) }
console.log(`check-tap: ${g}本のボタン ${n}個、どれも指に反応する`)
