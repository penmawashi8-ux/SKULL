// ページの中で同じことを言い直していないかを、ビルドのたびに確かめる。
//
// AdSenseの不合格理由が2回続けて「有用性の低いコンテンツ」だったとき、
// 本文を調べたらゲームページ14枚中13枚で同じ事実を言い回しだけ変えて
// 繰り返していた（36組）。文字数は稼げても、上から読むと同じ話が
// 3〜4回出てくるので水増しに見える。
//
// 直したあと同じことが起きないように、ここで止める。
// 原因はたいてい「コツ」と「つまずくポイント」に同じネタを書くこと。
// 引っかかったら、片方を別の話に差し替えること（消すだけでも可）。
//
// 記事（public/blog）は止めない。手順書のように構造が似ているのが
// 正しい文章があり、機械的に判定できないため、数を出すだけにする。

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// 2-gramの一致率がこれ以上なら「言い直し」とみなす。
// 言い回しを変えていても拾えるが、別のゲームの似た説明までは拾わない値。
const THRESHOLD = 0.45
const MIN_LENGTH = 20

function toText(html) {
  return html
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, '')          // Reactの区切りで語が割れないよう先に消す
    .replace(/<[^>]+>/g, '\n')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/[ \t ]+/g, ' ')
}

function sentences(text) {
  const out = []
  for (const line of text.split('\n')) {
    for (const part of line.split(/(?<=[。！？])/)) {
      const t = part.trim()
      if (t.length >= MIN_LENGTH) out.push(t)
    }
  }
  return out
}

function bigrams(s) {
  const t = s.replace(/[、。！？「」（）\s]/g, '')
  const set = new Set()
  for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2))
  return set
}

function similarity(a, b) {
  const x = bigrams(a), y = bigrams(b)
  if (!x.size || !y.size) return 0
  let shared = 0
  for (const g of x) if (y.has(g)) shared++
  return shared / (x.size + y.size - shared)
}

function findRepeats(html) {
  const ss = sentences(toText(html))
  const pairs = []
  for (let i = 0; i < ss.length; i++) {
    for (let j = i + 1; j < ss.length; j++) {
      const v = similarity(ss[i], ss[j])
      if (v >= THRESHOLD) pairs.push({ v, a: ss[i], b: ss[j] })
    }
  }
  return pairs
}

const gamesDir = resolve(root, 'dist/games')
if (!existsSync(gamesDir)) {
  console.log('check-content: dist/games が無いので省略')
  process.exit(0)
}

// 転送用のスタブ（static-redirects.mjs が置くもの）は本文を持たないので数えない
const isRedirectStub = html => /http-equiv="refresh"/.test(html)

const gameFiles = readdirSync(gamesDir)
  .filter(f => f.endsWith('.html'))
  .filter(f => !isRedirectStub(readFileSync(resolve(gamesDir, f), 'utf8')))

const problems = []
for (const file of gameFiles) {
  const pairs = findRepeats(readFileSync(resolve(gamesDir, file), 'utf8'))
  if (pairs.length) problems.push({ file, pairs })
}

if (problems.length) {
  console.error('\ncheck-content: ゲームページで同じことを言い直しています。\n')
  for (const { file, pairs } of problems) {
    console.error(`  ${file}（${pairs.length}組）`)
    for (const { v, a, b } of pairs.sort((x, y) => y.v - x.v).slice(0, 3)) {
      console.error(`    [${v.toFixed(2)}] ${a.slice(0, 64)}`)
      console.error(`           ${b.slice(0, 64)}`)
    }
  }
  console.error('\n  src/gameContent.ts で、どちらかを別の話に差し替えてください。')
  console.error('  「コツ」と「つまずくポイント」が同じネタになっていないか確認を。\n')
  process.exit(1)
}

console.log(`check-content: ゲームページ${gameFiles.length}枚に言い直しなし`)

// 行き先の無いリンクと、一覧の組分けの書きまちがいを止める
{
  const { GAME_CONTENT, GAME_LISTS, groupsInList, gamesInList, games, GAME_EXAMPLES } = await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href)
  const live = new Set(games.map(g => g.id)), ng = []
  for (const [id, g] of Object.entries(GAME_CONTENT)) for (const x of g.similar) if (!live.has(x.id)) ng.push(`${id} のおすすめ「${x.name}」の id「${x.id}」が無い`)
  for (const id of Object.keys(GAME_EXAMPLES)) if (!live.has(id)) ng.push(`gameExamples.ts の「${id}」というゲームが無い`)
  for (const l of GAME_LISTS) if (groupsInList(l).reduce((a, x) => a + x.games.length, 0) !== gamesInList(l).length) ng.push(`一覧 ${l.slug} で、どの組にも入らないゲームがある`)
  const src = readFileSync(resolve(root, 'src/gameLists.ts'), 'utf8')
  for (const m of src.matchAll(/oneOf\(('[^)]*)\)/g)) for (const [, id] of m[1].matchAll(/'([^']+)'/g)) if (!live.has(id)) ng.push(`gameLists.ts の「${id}」というゲームが無い`)
  // どのゲームのページにも同じ文が出ていないか（決まった見出しや短い言葉は除く）
  const seen = new Map()
  for (const f of gameFiles) {
    const main = readFileSync(resolve(gamesDir, f), 'utf8').match(/<p\b[^>]*>([\s\S]*?)<\/p>/g) || []
    for (const t of new Set(main.map(x => toText(x).trim()).filter(x => x.length >= 25))) seen.set(t, (seen.get(t) || 0) + 1)
  }
  for (const [t, n] of seen) if (n > gameFiles.length / 2) ng.push(`${n}枚のゲームページに同じ文がある：${t.slice(0, 50)}`)
  if (ng.length) { console.error('check-content: ' + ng.length + '件\n  ' + ng.join('\n  ')); process.exit(1) }
  console.log('check-content: おすすめの行き先・一覧の組・共通の文に問題なし')
}

// 記事は参考値として出すだけ（止めない）
const blogDir = resolve(root, 'public/blog')
if (existsSync(blogDir)) {
  let files = 0, pairs = 0
  for (const f of readdirSync(blogDir).filter(f => f.endsWith('.html'))) {
    // 本文（<p>）だけを見る。見出しと目次が同じ文字列になるのは構造上そうなるだけ
    const src = readFileSync(resolve(blogDir, f), 'utf8')
    const paras = [...src.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m => toText(m[1]))
    const n = findRepeats(paras.join('\n')).length
    if (n) { files++; pairs += n }
  }
  console.log(`check-content: 記事 ${files}本に ${pairs}組（手順書など構造が似て当然のものを含む。参考値）`)
}
