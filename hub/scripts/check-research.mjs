// 研究室（src/research.ts）が実態と合っているかを確かめる。
//  - 公開中の全ゲームが載っているか、余計なIDが無いか
//  - 記事があるか。todo なのに記事がある・その逆が無いか
//  - 「分かったこと」の数字が、その記事の本文に出てくるか
import { readFileSync } from 'node:fs'

const { RESEARCH, games } = await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href)
const ids = games.filter(g => g.status === 'available').map(g => g.id)
const ng = []
for (const id of ids) if (!RESEARCH[id]) ng.push(`${id}: 研究室に載っていない`)
let nums = 0
for (const [id, r] of Object.entries(RESEARCH)) {
  if (!ids.includes(id)) ng.push(`${id}: 公開していないゲームが載っている`)
  if ((r.level === 'todo') !== !r.href) ng.push(`${id}: 段階と記事の有無が合わない`)
  if (!r.href) continue
  let text
  try {
    text = readFileSync(new URL(`../public${r.href}`, import.meta.url), 'utf8')
  } catch { ng.push(`${id}: 記事が無い ${r.href}`); continue }
  text = text.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<\/(?:td|th|li|p|h\d)>/g, ' ').replace(/<[^>]+>/g, '')
  for (const n of r.finding.match(/\d[\d,.]*(?:[×/]\d+)?(?:万|%)?/g) ?? []) {
    nums++
    const re = new RegExp(`(?<![\\d.,])${n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?![\\d]|[.,]\\d)`)
    if (!re.test(text)) ng.push(`${id}: 「${n}」が記事に見当たらない`)
  }
}
if (ng.length) {
  console.error('check-research: 研究室の内容が合っていない')
  for (const m of ng) console.error('  - ' + m)
  process.exit(1)
}
console.log(`check-research: 研究室 ${Object.keys(RESEARCH).length}本、記事と一致（数字 ${nums}個）`)
