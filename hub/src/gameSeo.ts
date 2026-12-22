// ゲームページの <title> と meta description を作る。
//
// 経緯: ここは長いあいだ2か所に同じ文面が書いてあった。
// ビルド時のプリレンダリング（scripts/prerender.mjs）は
// gameContent.ts の seoTitle / seoDescription を使っていたのに、
// 画面側（GameEmbed.tsx）は共通テンプレートを直書きしていたので、
// React が動いたとたんに全ゲームが同じ文面へ上書きされていた。
// 検索エンジンは JavaScript を動かしてから見にくるので、
// ゲームごとに書き分けた文面が使われないままになっていた。
//
// 同じことが起きないよう、文面はこのファイルだけに置く。
// 両方から呼ぶので、ここは React にもNode（SSRバンドル経由）にも依存しない。
import type { GameContent } from './gameContent'

/**
 * 共通テンプレートは全ゲームで同じ文型になるため、検索需要が大きく
 * 他サイトと競合するゲームは gameContent.ts 側で seoTitle / seoDescription を
 * 指定して上書きする。
 */
export function gameTitle(game: GameContent): string {
  return game.seoTitle ?? `${game.name}を無料でオンラインプレイ｜遊び方・ルール解説 - ボドゲ広場`
}

export function gameDescription(game: GameContent): string {
  if (game.seoDescription) return game.seoDescription
  const players = game.info.find(i => i.label === 'プレイ人数')?.value ?? ''
  const genre = game.info.find(i => i.label === 'ジャンル')?.value ?? ''
  return (
    `${game.name}（${game.nameEn}）はブラウザで無料で遊べるオンラインゲーム（${genre}）。` +
    `${game.tagline}。プレイ人数${players}。` +
    '登録不要・インストール不要でスマホからもすぐ遊べます。遊び方・ルールも解説。'
  )
}
