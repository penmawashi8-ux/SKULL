// 拡張子なしURL用に、<path>.html と同じ内容を <path>/index.html にも置く。
//
// GitHub Pages で配信するため。Pages が /games/keiba に対して
// games/keiba.html を返してくれるかは、公式文書で裏が取れなかった。
// 返してくれる場合はこの複製は誰にも読まれないただの保険だが、
// 返してくれない場合はサイトマップ61URLのうち22本（ゲームページ14枚を含む）が
// 404 になる。賭ける理由が無いので、どちらでも引ける形にしておく。
//
//   返す場合   /games/keiba → games/keiba.html をそのまま
//   返さない場合 /games/keiba → /games/keiba/ へ301 → games/keiba/index.html
//
// どちらの経路でも中身は同じで、canonical も同じURLを指しているため、
// 別ページとして扱われることはない。
//
// 対象は拡張子なしで参照しているページだけ。記事（/blog/*.html）は
// URLに .html が付いたまま公開しているので複製しない。

import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')

/** <dist>/<rel>.html を <dist>/<rel>/index.html にも置く */
function mirror(rel) {
  const src = resolve(dist, `${rel}.html`)
  if (!existsSync(src)) return false
  const dir = resolve(dist, rel)
  mkdirSync(dir, { recursive: true })
  copyFileSync(src, resolve(dir, 'index.html'))
  return true
}

const targets = []

// ゲームページ
for (const f of readdirSync(resolve(dist, 'games'))) {
  if (f.endsWith('.html')) targets.push(`games/${f.slice(0, -5)}`)
}

// 一覧（/list/ 自体は既に index.html なので対象外）
for (const f of readdirSync(resolve(dist, 'list'))) {
  if (f.endsWith('.html') && f !== 'index.html') targets.push(`list/${f.slice(0, -5)}`)
}

// 固定ページ。名前を書き並べると、ページを足したときに必ず忘れる
// （実際 /updates を追加したときに漏れた）。dist 直下の .html から拾う。
//   index.html … トップそのもの。/ で引けるので複製しない
//   404.html  … GitHub Pages が特別扱いする。複製すると /404/ が増えるだけ
for (const f of readdirSync(dist)) {
  if (!f.endsWith('.html')) continue
  if (f === 'index.html' || f === '404.html') continue
  targets.push(f.slice(0, -5))
}

let n = 0
for (const t of targets) if (mirror(t)) n++

console.log(`mirror-dirs: ${n}件を <path>/index.html にも複製`)
