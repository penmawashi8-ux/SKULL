// プリレンダリングした <title> と meta description が、画面側（React）に
// 上書きされていないかを確かめる。
//
// 経緯: ゲームページの文面は長いあいだ2か所に書かれていた。
// prerender.mjs は gameContent.ts の seoTitle / seoDescription を使っていたのに、
// GameEmbed.tsx は共通テンプレートを直書きしていたので、React が動いたとたんに
// 全33ゲームが同じ文面へ上書きされていた。検索エンジンは JavaScript を動かして
// から見にくるため、ゲームごとに書き分けた文面が使われないままになっていた。
//
// 文面は src/gameSeo.ts に1本化した。同じことが起きないよう、
// 画面側に文面が直書きされていないかをビルドのたびに見る。

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')

// gameSeo.ts 以外に書かれていてはいけない文字列。
const TEMPLATES = ['｜遊び方・ルール解説 - ボドゲ広場', '登録不要・インストール不要でスマホからもすぐ遊べます。遊び方・ルールも解説。']

// 見にいくファイル。gameSeo.ts だけが文面を持ってよい。
const FILES = ['src/pages/GameEmbed.tsx', 'scripts/prerender.mjs']

const ng = []
for (const f of FILES) {
  const src = readFileSync(join(root, f), 'utf8')
  for (const t of TEMPLATES) {
    if (src.includes(t)) ng.push(`${f} に文面が直書きされている: ${t}`)
  }
}

// 両方が同じ関数を呼んでいるか。
const embed = readFileSync(join(root, 'src/pages/GameEmbed.tsx'), 'utf8')
const pre = readFileSync(join(root, 'scripts/prerender.mjs'), 'utf8')
if (!/document\.title = gameTitle\(game\)/.test(embed))
  ng.push('GameEmbed.tsx が gameTitle() で <title> を立てていない')
if (!/setMeta\('description', gameDescription\(game\)\)/.test(embed))
  ng.push('GameEmbed.tsx が gameDescription() で description を立てていない')
if (!/const title = gameTitle\(game\)/.test(pre))
  ng.push('prerender.mjs が gameTitle() を使っていない')
if (!/const description = gameDescription\(game\)/.test(pre))
  ng.push('prerender.mjs が gameDescription() を使っていない')

// 出力したHTMLの <title> が、gameSeo.ts の答えと一致しているか。
const { GAME_CONTENT, gameTitle, gameDescription, GAME_LISTS, ALL_LIST_TITLE, ALL_LIST_DESCRIPTION } =
  await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href)

const unescape = s => (s ?? '').replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&amp;', '&')

function titleOf(html) {
  return unescape(html.match(/<title>([^<]*)<\/title>/)?.[1])
}

function descOf(html) {
  return unescape(html.match(/<meta name="description" content="([^"]*)"/)?.[1])
}
let checked = 0
for (const [id, game] of Object.entries(GAME_CONTENT)) {
  let html
  try {
    html = readFileSync(join(root, `dist/games/${id}.html`), 'utf8')
  } catch {
    ng.push(`dist/games/${id}.html が無い`)
    continue
  }
  if (titleOf(html) !== gameTitle(game)) ng.push(`${id}: <title> が gameSeo.ts と合わない`)
  if (descOf(html) !== gameDescription(game)) ng.push(`${id}: description が gameSeo.ts と合わない`)
  checked++
}

// 一覧ページ（/list/）も、画面側とプリレンダリングで同じ文面を使っているか。
// こちらは gameLists.ts に1本化してある。
const LISTS = [
  { file: 'dist/list/index.html', title: ALL_LIST_TITLE, description: ALL_LIST_DESCRIPTION },
  ...GAME_LISTS.map(l => ({ file: `dist/list/${l.slug}.html`, title: l.title, description: l.description })),
]
let listChecked = 0
for (const page of LISTS) {
  let html
  try {
    html = readFileSync(join(root, page.file), 'utf8')
  } catch {
    ng.push(`${page.file} が無い`)
    continue
  }
  if (titleOf(html) !== page.title) ng.push(`${page.file}: <title> が gameLists.ts と合わない`)
  if (descOf(html) !== page.description) ng.push(`${page.file}: description が gameLists.ts と合わない`)
  listChecked++
}

const listSrc = readFileSync(join(root, 'src/pages/GameList.tsx'), 'utf8')
if (!/ALL_TITLE = ALL_LIST_TITLE/.test(listSrc) || !/ALL_DESCRIPTION = ALL_LIST_DESCRIPTION/.test(listSrc))
  ng.push('GameList.tsx が gameLists.ts の文面を使っていない')

if (ng.length) {
  console.error('check-seo: ' + ng.length + '件')
  for (const m of ng) console.error('  ' + m)
  console.error('直し方: ゲームページの文面は src/gameSeo.ts、一覧ページの文面は src/gameLists.ts だけで作ること。')
  process.exit(1)
}
console.log(`check-seo: ゲームページ${checked}枚と一覧${listChecked}枚の見出し・説明文、画面側と一致`)
