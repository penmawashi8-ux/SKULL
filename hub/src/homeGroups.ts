// トップページの並べ方。全部を一目で見渡せるよう、種類ごとに分けて置く。
// 新しいゲームを足したら、必ずどこか1つの棚に id を書くこと
// （書き忘れは scripts/check-home.mjs がビルドで止める）。
import type { Game } from './games'
import { maxPlayers } from './gameLists'

export const GROUPS: { label: string; ids: string[] }[] = [
  { label: 'ボードゲーム', ids: ['shogi', 'chess', 'go9', 'tenohira', 'hasami', 'xiangqi', 'janggi', 'makruk', 'chaturanga', 'jungle', 'renju', 'konane', 'checkers', 'brazilian', 'tablut', 'baghchal', 'musashi', 'asalto', 'foxhounds', 'surakarta', 'fanorona', 'chinesecheckers', 'backgammon', 'pachisi', 'ludo', 'ur', 'dominoes', 'kabe', 'gunjin', 'kaisen', 'shimabiraki', 'machinami', 'reversi', 'gomoku', 'connect4', 'marubatsu', 'hex', 'blokus', 'dots', 'nim', 'mancala', 'owari', 'threemorris', 'morris', 'minishogi', 'obake', 'sugoroku'] },
  { label: 'トランプ・花札', ids: ['daifugo', 'speed', 'babanuki', 'sevens', 'hearts', 'spades', 'napoleon', 'goninkan', 'twotenjack', 'minibridge', 'whist', 'ohhell', 'durak', 'poker', 'casino', 'dobon', 'crazyeights', 'fiftyone', 'pinochle', 'gofish', 'euchre', 'cribbage', 'ginrummy', 'sixtysix', 'sevenbridge', 'shinkei', 'page-one', 'pig-tail', 'koikoi', 'hanaawase', 'roppyakken', 'oichokabu'] },
  { label: 'だまし合い・予想', ids: ['bomb', 'coup', 'daut', 'liarsdice', 'chinchiro'] },
  { label: 'パズル', ids: ['sudoku', 'mine', '2048', 'picross', '15puzzle', 'neko', 'poko-light', 'hitblow'] },
  { label: 'ひとりでトランプ・サイコロ', ids: ['solitaire', 'spider', 'freecell', 'pyramid', 'tripeaks', 'blackjack', 'yacht'] },
  { label: 'その他', ids: ['keiba'] },
]

// いちばん上に出す「人気ゲーム」。下の種類の棚にも、同じものが入っている。
// 前の4本は、検索から実際に来た人が多い順（2026年12月の1週間）。残りは、名前を知っている人が多い定番。
// 競馬は「その他」の棚のままで、「つぎに遊ぶなら」には出さないが、来る人が多いのでここには入れる
export const POPULAR = ['daifugo', 'sugoroku', 'keiba', 'babanuki', 'shogi', 'reversi', 'gomoku', 'solitaire']

/** お正月の棚を出すあいだ（12月30日〜1月15日）。すごろくの show.js の inNewYear と同じにする */
export const isNewYear = (d: Date) => (d.getMonth() === 11 && d.getDate() >= 30) || (d.getMonth() === 0 && d.getDate() <= 15)

export type FilterId = 'all' | 'solo' | 'two' | 'many' | 'five' | 'online'

export const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'すべて' },
  { id: 'solo', label: '1人用' },
  { id: 'two', label: '2人で' },
  { id: 'many', label: '3人以上' },
  { id: 'five', label: '5人以上' },
  { id: 'online', label: 'オンライン' },
]

export function matchFilter(game: Game, filter: FilterId): boolean {
  if (filter === 'all') return true
  // 「1人用」は1人専用だけ。CPU対戦もできるものは /list/hitori にまとめてある
  if (filter === 'solo') return game.tags.includes('1人用')
  if (filter === 'two') return maxPlayers(game) >= 2
  if (filter === 'many') return maxPlayers(game) >= 3
  if (filter === 'five') return maxPlayers(game) >= 5
  return game.tags.includes('オンライン対戦')
}

// 長い名前を、言葉の途中で折らないための切れ目
export const NAME_BREAKS: Record<string, string[]> = {
  tenohira: ['てのひら', '将棋'],
  xiangqi: ['中国', '象棋'],
  chaturanga: ['チャト', 'ランガ'],
  brazilian: ['ブラジル式', 'チェッカー'],
  tablut: ['タブルート'],
  chinesecheckers: ['チャイニーズ', 'チェッカー'],
  minibridge: ['ミニ', 'ブリッジ'],
  twotenjack: ['ツーテン', 'ジャック'],
  goninkan: ['ゴニンカン'],
  crazyeights: ['クレイジー', 'エイト'],
  makruk: ['マーク', 'ルック'],
  baghchal: ['バグ', 'チャル'],
  musashi: ['十六', 'むさし'],
  ur: ['ウルの', 'ゲーム'],
  liarsdice: ['ライアーズ', 'ダイス'],
  surakarta: ['スラ', 'カルタ'],
  fanorona: ['ファノ', 'ロナ'],
  threemorris: ['スリーメンズ', 'モリス'],
  sevenbridge: ['セブン', 'ブリッジ'],
  poker: ['ドロー', 'ポーカー'],
  oichokabu: ['おいちょ', 'かぶ'],
  chinchiro: ['チンチロ', 'リン'],
  nim: ['石取り', 'ゲーム'],
  foxhounds: ['キツネと', '猟犬'],
  gunjin: ['軍人', '将棋'],
  ohhell: ['オー・', 'ヘル'],
  durak: ['ドゥ', 'ラーク'],
  sixtysix: ['シックスティ', 'シックス'],
  gofish: ['ゴー', 'フィッシュ'],
  cribbage: ['クリ', 'ベッジ'],
  napoleon: ['ナポ', 'レオン'],
  hasami: ['はさみ', '将棋'],
  checkers: ['チェッカー'],
  ginrummy: ['ジン', 'ラミー'],
  morris: ['ナインメンズ', 'モリス'],
  keiba: ['バーチャル', '競馬'],
  'pig-tail': ['ぶたの', 'しっぽ'],
  minishogi: ['ミニ将棋'],
  machinami: ['まちなみ', 'タイル'],
  shimabiraki: ['しまびらき'],
  kaisen: ['海戦', 'ゲーム'],
  kabe: ['かべで', '通せんぼ'],
  backgammon: ['バック', 'ギャモン'],
  koikoi: ['花札', 'こいこい'],
  obake: ['おばけ', '合戦'],
  mine: ['マイン', 'スイーパ'],
  picross: ['お絵かき', 'ロジック'],
  'poko-light': ['ポコっと', 'ライト'],
  hitblow: ['ヒットアンド', 'ブロー'],
  spider: ['スパイダー', 'ソリティア'],
  tripeaks: ['トライ', 'ピークス'],
  blackjack: ['ブラック', 'ジャック'],
}
