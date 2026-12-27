// トップの「名前でさがす」で使う、読みがなと別の呼び名。画面には出さない。
// ゲームを足したら1行足すこと（書き忘れは scripts/check-home.mjs がビルドで止める）。
import type { Game } from './games'

export const SEARCH_WORDS: Record<string, string> = {
  bomb: 'ぼむ 爆弾 ばくだん', 'pig-tail': '豚のしっぽ 豚の尻尾 ぶたのしっぽ', keiba: 'けいば 競馬 うま 馬', 'page-one': 'ページワン UNO うの', coup: 'ぼうりゃく くー クー',
  shinkei: 'しんけいすいじゃく', koikoi: 'はなふだ こいこい', reversi: 'オセロ', mancala: 'まんから 種まき', morris: 'ミル ナイン',
  backgammon: 'すごろく さいころ', kabe: '壁 とおせんぼ', kaisen: 'かいせん 船 ふね 潜水艦', shimabiraki: '島開き 開拓 かいたく', machinami: '町並み 街 まち',
  chaturanga: 'インド 将棋 チェス', brazilian: 'ブラジル ドラフツ', tablut: 'ネファタフル バイキング', chinesecheckers: 'ダイヤモンドゲーム', dominoes: 'どみの',
  minibridge: 'コントラクトブリッジ', twotenjack: 'ツーテン', goninkan: '五人関 ごにんかん 青森', casino: 'かじの', crazyeights: '8 えいと',
  ur: '王家 メソポタミア', baghchal: '虎 とら やぎ ネパール', musashi: 'じゅうろくむさし', janggi: '韓国 朝鮮 将棋 しょうぎ', makruk: 'タイ 将棋 しょうぎ',
  daut: 'うそつき ざぶとん', fiftyone: 'ごじゅういち フィフティワン', pinochle: 'ぴのくる', hanaawase: 'はなあわせ はなふだ', liarsdice: 'ブラフ うそつき さいころ',
  surakarta: 'インドネシア', fanorona: 'マダガスカル', asalto: '攻城 とりで', threemorris: '三目並べ さんもく', ludo: 'るどー すごろく さいころ',
  sevenbridge: '7ブリッジ', poker: 'ポーカー', whist: 'ほいすと', oichokabu: '株札 かぶ はなふだ', chinchiro: 'ちんちろ さいころ',
  nim: 'いしとり ニム 必勝', foxhounds: 'きつねとりょうけん 犬 いぬ', owari: 'アワレ 種まき', dots: 'てんとはこ ドット', gunjin: 'ぐんじんしょうぎ 行軍',
  ohhell: 'おーへる 宣言', durak: 'どぅらーく ロシア', sixtysix: '66 ろくじゅうろく', roppyakken: 'ろっぴゃっけん 600 はなふだ', xiangqi: 'ちゅうごくしょうぎ シャンチー 将棋',
  jungle: 'とうじゅうき どうぶつ 動物 象', renju: 'れんじゅ 五目並べ ごもく', konane: 'ハワイ', pachisi: 'インド すごろく', napoleon: 'なぽれおん',
  euchre: 'ゆーかー', cribbage: 'くりべっじ', gofish: '魚 さかな', dobon: 'どぼん', chess: 'ちぇす', shogi: 'しょうぎ 本将棋', checkers: 'ドラフツ',
  go9: 'きゅうろいご いご 碁', hasami: 'はさみしょうぎ', tenohira: 'てのひらしょうぎ 手のひら 3×4', hearts: 'はーつ', spades: 'すぺーど', ginrummy: 'ジン・ラミー',
  speed: 'すぴーど', minishogi: 'みにしょうぎ 五々 55', obake: 'おばけがっせん お化け', blokus: '角つなぎ 陣取り じんとり', hex: 'へっくす 六角', connect4: 'よんもくならべ 4目 重力',
  gomoku: 'ごもくならべ 5目', marubatsu: '○× マルバツ 三目並べ さんもく', daifugo: 'だいふごう 大貧民 だいひんみん', babanuki: 'ばばぬき ジョーカー', sevens: 'しちならべ ななならべ 七並べ',
  sugoroku: '双六 さいころ', 'poko-light': 'ぽこっと', solitaire: 'クロンダイク', hitblow: '数字当て すうじあて', yacht: 'ヨット さいころ', blackjack: '21',
  tripeaks: 'ソリティア', pyramid: 'ソリティア', picross: 'おえかきロジック ノノグラム イラストロジック', '15puzzle': 'じゅうごパズル スライドパズル', '2048': 'にせんよんじゅうはち',
  mine: '地雷 じらい', sudoku: '数独 すうどく ナンバープレース', freecell: 'ふりーせる ソリティア', spider: 'くも', neko: '猫 ねこ',
}

/** 大文字小文字・全角半角・ひらがなカタカナ・のばし棒や点のちがいを無くす */
export function plain(s: string): string {
  return s.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s・ー\-‐―~〜、。!！?？]/g, '')
}

/** さがす。near は名前に無く、説明にだけ出てくるもの */
export function searchGames(list: Game[], query: string): { hit: Game[]; near: Game[] } {
  const words = query.split(/[\s　]+/).map(plain).filter(Boolean)
  if (words.length === 0) return { hit: [], near: [] }
  const has = (texts: string[]) => words.every(w => texts.some(t => plain(t).includes(w)))
  const names = (g: Game) => [g.name, g.nameEn, ...(SEARCH_WORDS[g.id] ?? '').split(' '), ...g.tags]
  const hit = list.filter(g => has(names(g)))
  // 名前がその言葉で始まるものを先に
  const rank = (g: Game) => {
    const t = [plain(g.name), plain((SEARCH_WORDS[g.id] ?? '').split(' ')[0])]     // 名前と、最初に書いた読みがな
    return t.includes(words[0]) ? 0 : t.some(x => x.startsWith(words[0])) ? 1 : t.some(x => x.includes(words[0])) ? 2 : 3
  }
  hit.sort((a, b) => rank(a) - rank(b))
  const near = list.filter(g => !hit.includes(g) && has([...names(g), g.description, g.players, g.duration]))
  return { hit, near }
}
