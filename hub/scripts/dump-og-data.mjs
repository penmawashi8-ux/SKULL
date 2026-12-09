// OG画像（scripts/make-og.py）に渡すデータを書き出す。
// ゲームの名前・英字・ひとこと・色は games.ts と gameContent.ts に分かれているので、
// ビルド済みの entry-server から読んで1つのJSONにまとめる。
import { writeFileSync } from 'node:fs'
const { games, GAME_CONTENT, GAME_LISTS } = await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href)

const out = []
for (const g of games) {
  if (g.status !== 'available') continue
  const c = GAME_CONTENT[g.id] || {}
  out.push({
    id: g.id,
    name: g.name,
    nameEn: c.nameEn || g.nameEn || '',
    tagline: c.tagline || g.description || '',
    accent: g.accentColor,
    players: g.players,
    duration: g.duration,
  })
}
const lists = GAME_LISTS.map(l => ({ slug: l.slug, label: l.label, lead: l.lead || '' }))
writeFileSync(new URL('../.og-data.json', import.meta.url), JSON.stringify({ games: out, lists }, null, 2))
console.log(`og-data: ゲーム ${out.length} 件 / 一覧 ${lists.length} 件`)
