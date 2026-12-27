// 結果の画面に出す「つぎに遊ぶなら」（public/play/lib/next.js）の中身を作る。
// 似ているゲーム（gameContent の similar）を土台に、ルールのかんたんさが
// 同じか1段だけむずかしいものを前に出す。1本につき4つ用意し、
// 画面側で、最近遊んだものを外して2つ見せる。
import { writeFileSync } from 'node:fs'

const { games, GAME_CONTENT, GROUPS, RULES, easeOf, maxPlayers } =
  await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href)
// 「その他」の棚（競馬）は、おすすめを出さず、おすすめにも出さない
const other = new Set(GROUPS.find(x => x.label === 'その他').ids)
const open = games.filter(g => g.status === 'available' && !other.has(g.id))
const skip = new Set(['CPU対戦', 'オンライン対戦', '戦略', 'ボードゲーム', 'トランプ'])
const group = id => GROUPS.findIndex(x => x.ids.includes(id))
const out = {}
const ng = []
for (const g of open) {
  const near = new Map(GAME_CONTENT[g.id].similar.map((s, i) => [s.id, { rank: i, reason: s.reason }]))
  const list = open.filter(x => x.id !== g.id).map(x => {
    let v = near.has(x.id) ? 10 - near.get(x.id).rank : 0
    if (GAME_CONTENT[x.id].similar.some(s => s.id === g.id)) v += 5
    if (group(x.id) === group(g.id)) v += 2
    v += x.tags.filter(t => !skip.has(t) && g.tags.includes(t)).length
    const up = easeOf(g.id) - easeOf(x.id)          // 正なら、相手のほうがむずかしい
    v += up === 0 || up === 1 ? 4 : up === -1 ? 2 : up < 0 ? 0 : -4
    if ((maxPlayers(g) > 2) !== (maxPlayers(x) > 2)) v -= 2
    if (g.tags.includes('1人用') !== x.tags.includes('1人用')) v -= 3
    return [v, x]
  }).sort((a, b) => b[0] - a[0]).slice(0, 4)
  out[g.id] = list.map(([, x]) => [x.id, x.name, near.get(x.id)?.reason ?? RULES[x.id][4], easeOf(x.id)])
  if (out[g.id].length !== 4 || out[g.id].some(r => r.some(v => v === undefined || v === ''))) ng.push(g.id)
}
if (ng.length) { console.error('build-next: 足りないゲーム ' + ng.join(', ')); process.exit(1) }
const file = new URL('../public/play/lib/next.json', import.meta.url), body = JSON.stringify(out)
writeFileSync(file, body)
writeFileSync(new URL('../dist/play/lib/next.json', import.meta.url), body)
console.log(`build-next: ${open.length}本ぶんの「つぎに遊ぶなら」`)
