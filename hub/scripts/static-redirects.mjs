// vercel.json の redirects を、静的ホストでも効く形で出力する。
//
// GitHub Pages には .htaccess も設定ファイルも無く、サーバー側の
// リダイレクトを書けない。そのまま移すと、旧URLが404になる。
//   /blog/poko-light-plus-{5x6,3x3,4x4,5x5,6x6}.html
//        → /blog/poko-light-plus-guide.html（サイズ別4本を1本に統合した）
//   /blog/pageone-online-free.html → /blog/pageone-rules.html（同じ内容の記事が2本あった）
//   内容が重なる記事5本を、残す側の記事へ統合した（2026.12.24）
//   /games/g-board-app            → /
//   /games/racing-board           → /
//
// 代わりに、その場所に転送用のHTMLを置く。
// 301 ではないが、訪問者はそのまま移動でき、canonical を行き先に
// 向けてあるので検索側も行き先に寄せてくれる。
// Vercel 側で配信する場合は vercel.json の redirects が先に効くため、
// このファイルは読まれない。どちらで配信しても旧URLが死なない。

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const ORIGIN = 'https://boardgamecat.com'

// vercel.json の redirects と同じ内容を保つこと
const REDIRECTS = [
  ['blog/poko-light-strategy.html', '/blog/poko-light-series-intro.html'],
  ['blog/pigtail-online-free.html', '/blog/pigtail-strategy.html'],
  ['blog/bouryaku-strategy.html', '/blog/bouryaku-online-free.html'],
  ['blog/skull-like-game-online.html', '/blog/bomb-online-free.html'],
  ['blog/free-online-boardgames.html', '/blog/friends-online-boardgame.html'],
  ['blog/pageone-online-free.html', '/blog/pageone-rules.html'],
  ['blog/poko-light-plus-5x6.html', '/blog/poko-light-plus-guide.html'],
  ['blog/poko-light-plus-3x3.html', '/blog/poko-light-plus-guide.html'],
  ['blog/poko-light-plus-4x4.html', '/blog/poko-light-plus-guide.html'],
  ['blog/poko-light-plus-5x5.html', '/blog/poko-light-plus-guide.html'],
  ['blog/poko-light-plus-6x6.html', '/blog/poko-light-plus-guide.html'],
  ['games/g-board-app', '/'],
  ['games/racing-board', '/'],
]

function page(to) {
  return `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>移動しました - ボドゲ広場</title>
    <link rel="canonical" href="${ORIGIN}${to}" />
    <meta name="robots" content="noindex, follow" />
    <meta http-equiv="refresh" content="0; url=${to}" />
  </head>
  <body style="background:#161824;color:#fff;font-family:system-ui,sans-serif;padding:40px 16px;text-align:center">
    <p>このページは移動しました。</p>
    <p><a href="${to}" style="color:#ffd43b">自動で移動しない場合はこちら</a></p>
  </body>
</html>
`
}

let n = 0
for (const [from, to] of REDIRECTS) {
  const html = page(to)
  const target = resolve(dist, from.endsWith('.html') ? from : `${from}.html`)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, html)
  n++
  // 拡張子なしで参照するものは <path>/index.html にも置く（mirror-dirs と同じ理由）
  if (!from.endsWith('.html')) {
    const dir = resolve(dist, from)
    mkdirSync(dir, { recursive: true })
    writeFileSync(resolve(dir, 'index.html'), html)
  }
}

console.log(`static-redirects: ${n}件の転送ページを出力`)
