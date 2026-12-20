// ビルド後に全ルートを静的HTMLへプリレンダリングするスクリプト。
// AdSense等のクローラーがJSを実行しなくても本文が見えるようにするのが目的。
//
// 実行順: vite build（クライアント）→ vite build --ssr（dist-ssr）→ 本スクリプト
// 出力:
//   dist/index.html                … トップページ（本文注入済みで上書き）
//   dist/games/<id>.html           … 各ゲームページ
//   dist/about.html ほか静的ページ  … vercel.json の rewrites で拡張子なしURLに対応
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const { render, GAME_CONTENT, COMMON_FAQ, GAME_LISTS, gamesInList, games } = await import(
  new URL('../dist-ssr/entry-server.js', import.meta.url).href
)

// ベータ版で内容が薄いページは検索エンジンにインデックスさせない。
// GameEmbed.tsx の NOINDEX_GAMES と同期させること。
const NOINDEX_GAMES = new Set()

const ORIGIN = 'https://boardgamecat.com'
const template = readFileSync(resolve(dist, 'index.html'), 'utf8')

function escapeAttr(s) {
  return s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
}

function replaceOrThrow(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`prerender: ${label} が index.html に見つかりません`)
  return html.replace(pattern, replacement)
}

// AdSenseは「コンテンツがほとんど無いページに広告を出す」ことを認めていない。
// 本文が極端に短いページ（404・お問い合わせ）では広告スクリプトを読み込まない。
function stripAdsense(html) {
  return html.replace(
    /\s*<!-- Google AdSense -->\s*<script async src="https:\/\/pagead2\.googlesyndication\.com[^"]*"[\s\S]*?<\/script>/,
    '',
  )
}

function buildPage({ path, title, description, jsonLd, noindex = false, ads = true, image }) {
  const body = render(path)
  const url = `${ORIGIN}${path}`
  let out = template
  if (!ads) out = stripAdsense(out)

  out = replaceOrThrow(out, /<title>[\s\S]*?<\/title>/, `<title>${title}</title>`, '<title>')
  out = replaceOrThrow(
    out,
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeAttr(description)}" />` +
      (noindex ? '\n    <meta name="robots" content="noindex, follow" />' : ''),
    'meta description',
  )
  out = replaceOrThrow(
    out,
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${url}" />`,
    'canonical',
  )
  out = replaceOrThrow(
    out,
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${url}" />`,
    'og:url',
  )
  out = replaceOrThrow(
    out,
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
    'og:title',
  )
  out = replaceOrThrow(
    out,
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    'og:description',
  )
  out = replaceOrThrow(
    out,
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
    'twitter:title',
  )
  out = replaceOrThrow(
    out,
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
    'twitter:description',
  )
  // 共有カードの絵。ゲームと一覧はそのページ用のものがある（public/og/）。
  // 無ければサイト共通の og-image.png のまま。
  if (image && existsSync(resolve(dist, image.replace(/^\//, '')))) {
    const abs = `${ORIGIN}${image}`
    out = replaceOrThrow(
      out,
      /<meta property="og:image" content="[^"]*"\s*\/?>/,
      `<meta property="og:image" content="${abs}" />`,
      'og:image',
    )
    out = replaceOrThrow(
      out,
      /<meta name="twitter:image" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:image" content="${abs}" />`,
      'twitter:image',
    )
  }
  // トップページ用のJSON-LDをルート固有のものに差し替え
  out = replaceOrThrow(
    out,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
    'JSON-LD',
  )
  // 本文が静的HTMLとして入るためnoscriptフォールバックは不要
  out = out.replace(/\s*<noscript>[\s\S]*?<\/noscript>/, '')
  out = replaceOrThrow(
    out,
    /<div id="root"><\/div>/,
    `<div id="root" data-prerendered="${escapeAttr(path)}">${body}</div>`,
    '<div id="root">',
  )
  return out
}

// ── トップページ: head はテンプレートのまま、本文だけ注入 ──
// data-prerendered は main.tsx が「このHTMLは今のURL用か」を判定するのに使う。
// Service Worker の navigateFallback で別URLにこのHTMLが出る場合があり、
// そのときは hydrate せずクライアント描画に切り替える。
{
  const body = render('/')
  let out = template.replace(/\s*<noscript>[\s\S]*?<\/noscript>/, '')
  out = replaceOrThrow(out, /<div id="root"><\/div>/, `<div id="root" data-prerendered="/">${body}</div>`, '<div id="root">')
  writeFileSync(resolve(dist, 'index.html'), out)
  console.log('prerender: / -> dist/index.html')
}

// ── ゲームIDが vercel.json の rewrite に載っているか検証 ──
// キャッチオール rewrite を外したため、載っていないゲームページは 404 になる。
// 追加漏れをデプロイ前にビルドで落とす。
{
  const vercel = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8'))
  const rule = vercel.rewrites.find(r => r.source.startsWith('/games/'))
  const listed = rule ? rule.source.match(/\(([^)]*)\)/)[1].split('|') : []
  const missing = Object.keys(GAME_CONTENT).filter(id => !listed.includes(id))
  if (missing.length) {
    throw new Error(`prerender: vercel.json の /games/ rewrite に未登録のID: ${missing.join(', ')}`)
  }

  const listRule = vercel.rewrites.find(r => r.source.startsWith('/list/'))
  const listedSlugs = listRule ? listRule.source.match(/\(([^)]*)\)/)[1].split('|') : []
  const missingSlugs = GAME_LISTS.map(l => l.slug).filter(s => !listedSlugs.includes(s))
  if (missingSlugs.length) {
    throw new Error(`prerender: vercel.json の /list/ rewrite に未登録のslug: ${missingSlugs.join(', ')}`)
  }
}

// ── 各ゲームページ ──
mkdirSync(resolve(dist, 'games'), { recursive: true })
for (const [id, game] of Object.entries(GAME_CONTENT)) {
  const path = `/games/${id}`
  const players = game.info.find(i => i.label === 'プレイ人数')?.value ?? ''
  const genre = game.info.find(i => i.label === 'ジャンル')?.value ?? ''
  // 共通テンプレートは全ゲームで同じ文型になるため、検索需要が大きく他サイトと
  // 競合するゲームだけ gameContent 側で seoTitle / seoDescription を指定して上書きする。
  const title = game.seoTitle ?? `${game.name}を無料でオンラインプレイ｜遊び方・ルール解説 - ボドゲ広場`
  const description = game.seoDescription ?? `${game.name}（${game.nameEn}）はブラウザで無料で遊べるオンラインゲーム（${genre}）。${game.tagline}。プレイ人数${players}。登録不要・インストール不要でスマホからもすぐ遊べます。遊び方・ルールも解説。`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Game',
        name: game.name,
        alternateName: game.nameEn,
        description: `${game.tagline}。ブラウザで無料で遊べるオンラインゲーム。`,
        url: `${ORIGIN}${path}`,
        gamePlatform: 'Webブラウザ',
        inLanguage: 'ja',
        isAccessibleForFree: true,
        genre: genre.split('・'),
      },
      {
        '@type': 'FAQPage',
        mainEntity: [...game.faq, ...COMMON_FAQ].map(item => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'ボドゲ広場', item: `${ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: game.name, item: `${ORIGIN}${path}` },
        ],
      },
    ],
  }
  writeFileSync(
    resolve(dist, `games/${id}.html`),
    buildPage({ path, title, description, jsonLd, noindex: NOINDEX_GAMES.has(id), image: `/og/${id}.png` }),
  )
  console.log(`prerender: ${path} -> dist/games/${id}.html`)
}

// ── 記事の共通ブロックが入っているかの検査 ──
// 記事は素のHTMLで、共通ナビとパンくずは scripts/blog-nav.mjs と
// scripts/blog-breadcrumb.mjs が public/blog/ へ差し込んでいる。
// 新しい記事を足したあと実行し忘れると黙って漏れるので、ここで落とす。
// 直し方: npm run blog:sync
{
  const blogSrc = resolve(root, 'public/blog')
  const missing = []
  for (const name of readdirSync(blogSrc).sort()) {
    if (!name.endsWith('.html')) continue
    const html = readFileSync(resolve(blogSrc, name), 'utf8')
    const lacks = []
    if (!html.includes('<!-- site-nav -->')) lacks.push('共通ナビ')
    // ブログ一覧(index.html)は記事ではないのでパンくずは入れていない
    if (name !== 'index.html' && !html.includes('<!-- breadcrumb-jsonld -->')) {
      lacks.push('パンくず')
    }
    if (lacks.length) missing.push(`${name}（${lacks.join('・')}）`)
  }
  if (missing.length) {
    throw new Error(
      `prerender: 共通ブロックが入っていない記事があります。` +
        `\`npm run blog:sync\` を実行してください: ${missing.join(', ')}`,
    )
  }
}

// ── ゲーム一覧ページ（人数・ジャンルなどの軸別） ──
// トップのジャンルフィルタはReactのstateでURLが増えず、各ページから
// 辿れる先が少なかった。軸ごとに実URLのページを出して導線にする。
mkdirSync(resolve(dist, 'list'), { recursive: true })
const LIST_PAGES = [
  {
    path: '/list/',
    file: 'list/index.html',
    // 収録数は games.ts から数える（GameList.tsx と同じ理由）
    title: `収録ゲーム一覧｜無料で遊べるボードゲーム全${games.filter(g => g.status === 'available').length}種 - ボドゲ広場`,
    description:
      'ボドゲ広場で遊べる無料オンラインボードゲームの全一覧。大富豪・7並べ・ババ抜きなどのトランプゲームから、ブラフ・パズル・すごろくまで。登録不要・インストール不要でブラウザからすぐ遊べます。',
    items: games.filter(g => g.status === 'available'),
    name: '収録ゲーム一覧',
  },
  ...GAME_LISTS.map(list => ({
    path: `/list/${list.slug}`,
    file: `list/${list.slug}.html`,
    slug: list.slug,
    title: list.title,
    description: list.description,
    items: gamesInList(list),
    name: `${list.heading}一覧`,
  })),
]
for (const page of LIST_PAGES) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: page.name,
        url: `${ORIGIN}${page.path}`,
        description: page.description,
        inLanguage: 'ja',
        isPartOf: { '@type': 'WebSite', name: 'ボドゲ広場', url: ORIGIN },
      },
      {
        '@type': 'ItemList',
        name: page.name,
        numberOfItems: page.items.length,
        itemListElement: page.items.map((game, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: game.name,
          url: `${ORIGIN}/games/${game.id}`,
        })),
      },
    ],
  }
  writeFileSync(
    resolve(dist, page.file),
    buildPage({ path: page.path, title: page.title, description: page.description, jsonLd,
      image: page.slug ? `/og/list-${page.slug}.png` : undefined }),
  )
  console.log(`prerender: ${page.path} -> dist/${page.file} (${page.items.length}種)`)
}

// ── 静的情報ページ ──
const INFO_PAGES = [
  {
    path: '/about',
    title: '企業情報・運営者情報 - ボドゲ広場',
    description:
      'ボドゲ広場の運営者情報。ブラウザで無料で遊べるオンラインボードゲームを提供する個人運営サイトです。サイト概要・運営方針・広告掲載についてご案内します。',
  },
  {
    path: '/updates',
    title: '更新履歴 - ボドゲ広場',
    description:
      'ボドゲ広場の更新履歴。新しいゲームの公開、ルールの追加、遊び心地の改善など、これまでに手を入れた内容を日付つきで新しい順に掲載しています。',
  },
  {
    path: '/privacy-policy',
    title: 'プライバシーポリシー - ボドゲ広場',
    description:
      'ボドゲ広場のプライバシーポリシー。Cookieの利用、Google AdSense・Googleアナリティクスによるデータ取得、個人情報の取り扱いについて説明します。',
  },
  {
    path: '/terms',
    title: '利用規約 - ボドゲ広場',
    description:
      'ボドゲ広場の利用規約。無料オンラインボードゲームをご利用いただく際の禁止事項・免責事項・知的財産権についてご案内します。',
  },
  {
    path: '/contact',
    title: 'お問い合わせ - ボドゲ広場',
    description:
      'ボドゲ広場へのお問い合わせページ。ゲームの不具合報告・ご質問・ご要望・広告掲載のご相談はお問い合わせフォームまたはメールでご連絡ください。',
    ads: false,      // 本文200字程度しかないため広告は出さない
    noindex: true,   // 本文190字・2文しかなく、インデックスに載せると薄いページが1枚増える
  },
]
for (const page of INFO_PAGES) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    url: `${ORIGIN}${page.path}`,
    description: page.description,
    inLanguage: 'ja',
    isPartOf: { '@type': 'WebSite', name: 'ボドゲ広場', url: ORIGIN },
  }
  writeFileSync(resolve(dist, `${page.path.slice(1)}.html`), buildPage({ ...page, jsonLd }))
  console.log(`prerender: ${page.path} -> dist${page.path}.html`)
}

// ── 404ページ ──
// vercel.json のキャッチオール rewrite を外したので、未知のURLは Vercel が
// この 404.html を HTTP 404 で返す（従来はトップの内容を 200 で返していた）。
{
  const path = '/404'
  writeFileSync(
    resolve(dist, '404.html'),
    buildPage({
      path,
      title: 'ページが見つかりません - ボドゲ広場',
      description: 'お探しのページは見つかりませんでした。ボドゲ広場のトップページから無料のオンラインボードゲームをお楽しみください。',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'ページが見つかりません',
        url: `${ORIGIN}${path}`,
        inLanguage: 'ja',
        isPartOf: { '@type': 'WebSite', name: 'ボドゲ広場', url: ORIGIN },
      },
      noindex: true,
      ads: false,
    }),
  )
  console.log('prerender: /404 -> dist/404.html')
}

// ── sitemap.xml ──
// 以前は api/sitemap.ts で動的に生成し vercel.json の rewrite で
// /sitemap.xml に割り当てていたが、本番で 404 になっていた
// （robots.txt が指す先が存在しない状態だった）。
// 静的ファイルとして出せばビルド成果物に入り、rewrite も関数も要らない。
// URL一覧は実際に出力したページから作るので、記事を追加したときの
// 載せ忘れも起きない。
{
  const urls = ['/']

  for (const page of LIST_PAGES) urls.push(page.path)

  for (const id of Object.keys(GAME_CONTENT)) {
    if (!NOINDEX_GAMES.has(id)) urls.push(`/games/${id}`)
  }

  for (const page of INFO_PAGES) {
    if (!page.noindex) urls.push(page.path)
  }

  // ブログは public/blog/ の静的HTMLがそのまま dist にコピーされる。
  // noindex を書いた記事は載せない。
  // 記事の更新日。構造化データに書いてある dateModified（無ければ
  // datePublished）をそのまま使う。どちらも手で書いて管理している日付なので、
  // 「いつ直したか」として正しい。
  const lastmod = new Map()

  const blogDir = resolve(dist, 'blog')
  for (const name of readdirSync(blogDir).sort()) {
    if (!name.endsWith('.html')) continue
    const html = readFileSync(resolve(blogDir, name), 'utf8')
    if (/<meta name="robots"[^>]*noindex/i.test(html)) continue
    const url = name === 'index.html' ? '/blog/' : `/blog/${name}`
    urls.push(url)

    const mod = html.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})"/)
    const pub = html.match(/"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})"/)
    const date = (mod || pub)?.[1]
    if (date) lastmod.set(url, date)
  }

  // priority と changefreq は Google が無視するため出さない。
  //
  // lastmod は、正しい日付を持っているページにだけ付ける。
  // 記事は構造化データの更新日がそのまま使える。
  // トップ・一覧・ゲームページは React から組み立てているので、
  // 「そのURLの中身がいつ変わったか」を正確に出す材料が無い。
  // ビルド日を入れれば全URLが毎回「今日更新」になり、嘘になるうえ、
  // Google は信用できない lastmod を無視する。だから付けない。
  // 一部のURLにだけ lastmod があるのは、仕様どおり問題ない。
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => {
    const d = lastmod.get(u)
    return `  <url><loc>${ORIGIN}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`
  }).join('\n')}
</urlset>
`
  writeFileSync(resolve(dist, 'sitemap.xml'), xml)
  console.log(`prerender: sitemap.xml -> ${urls.length} URL`)
}

console.log('prerender: 完了')
