// BOMB をボドゲ広場本体に /play/bomb/ として取り込む。
//
// 経緯: BOMB は bomb.boardgamecat.com（別の Vercel プロジェクト）で動いていたが、
// Vercel のアカウント停止で止まったままになった。BOMB は Vite 製の静的SPAで、
// 通信相手は Supabase なので、本体と同じ静的ホストに置けば動く。
// /play/ 配下には既に8本のゲームが同じ形で同居している。
//
// ここで作るのは「同梱版」で、本体と同じオリジンに置く前提のビルド。
//   ・base を /play/bomb/ にする
//   ・Service Worker を無効にする（本体のSWと取り合いになるため）
//   ・ルーターはハッシュ方式（静的ホストには SPA フォールバックが無い）
// 詳しくは bomb-game/vite.config.ts と src/App.tsx のコメント。
//
// 重要: ここで失敗しても本体のビルドは止めない。
// 本体を配信できることのほうが優先度が高い。BOMB が落ちれば
// ゲームページの枠が空になるだけで、サイト全体は生きる。

import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const game = resolve(root, '..', 'bomb-game')
const dest = resolve(root, 'dist/play/bomb')

if (!existsSync(game)) {
  console.log('bundle-bomb: bomb-game が無いので省略')
  process.exit(0)
}

function run(cmd, args) {
  execFileSync(cmd, args, { cwd: game, stdio: 'inherit', env: { ...process.env, BOMB_BASE: '/play/bomb/' } })
}

try {
  if (!existsSync(resolve(game, 'node_modules'))) {
    run('npm', ['ci', '--no-audit', '--no-fund'])
  }
  run('npm', ['run', 'build'])

  const built = resolve(game, 'dist')
  if (!existsSync(resolve(built, 'index.html'))) throw new Error('index.html が出ていない')

  rmSync(dest, { recursive: true, force: true })
  cpSync(built, dest, { recursive: true })
  console.log('bundle-bomb: /play/bomb/ に取り込み完了')
} catch (e) {
  console.warn(`bundle-bomb: 取り込みに失敗したので飛ばす（本体の配信は続行）: ${e.message}`)
}
