// サイト全体で使うゲーム一覧のデータ。
// App.tsx（トップページ）だけでなく、一覧ページ・各ページ共通のフッター
// ナビからも参照するため、独立したモジュールに置いている。

export const BOMB_GAME_URL = 'https://bomb.boardgamecat.com'

export type GameStatus = 'available' | 'coming-soon'
export type Genre = 'all' | 'trump' | 'bluff' | 'solo' | 'other'

export interface Game {
  id: string
  name: string
  nameEn: string
  symbol: string
  description: string
  status: GameStatus
  url?: string
  accentColor: string
  /** accentColor の上に載せる文字の色。明るい色には墨、濃い色には白 */
  accentOn: string
  cardBg: string
  players: string
  duration: string
  tags: string[]
}

export const GENRES: { id: Genre; label: string }[] = [
  { id: 'all',   label: 'すべて' },
  { id: 'bluff', label: 'ブラフ' },
  { id: 'trump', label: 'トランプ' },
  { id: 'solo',  label: '1人用' },
  { id: 'other', label: 'その他' },
]

// ジャンルのピルの色。紙の上に置き、こげ茶の文字を載せるので
// 明るめ（墨との明暗比 4.5 以上）で、かつ紙と見分けがつく濃さにする。
export const GENRE_COLORS: Record<Genre, string> = {
  all:   '#ffcf4d',
  bluff: '#f49ab0',
  trump: '#7ec8e8',
  solo:  '#9fdc9f',
  other: '#bfa8e8',
}

export function matchGenre(game: Game, genre: Genre): boolean {
  if (genre === 'all') return true
  if (genre === 'bluff') return game.tags.includes('ブラフ')
  if (genre === 'trump') return game.tags.includes('トランプ')
  if (genre === 'solo') return game.tags.includes('1人用')
  return !game.tags.includes('ブラフ') && !game.tags.includes('トランプ') && !game.tags.includes('1人用')
}

export const games: Game[] = [
  {
    id: 'bomb',
    name: 'BOMB',
    nameEn: 'BOMB',
    symbol: 'BM',
    description: '爆弾かリンゴか——ブラフと心理戦が熱いパーティゲーム。仲間を騙して爆発を回避せよ！',
    status: 'available',
    url: BOMB_GAME_URL,
    accentColor: '#d53439',
    accentOn: '#ffffff',
    cardBg: '#f3d8d9',
    players: '1〜6人（CPU可）',
    duration: '約20分',
    tags: ['ブラフ', '心理戦', 'パーティ'],
  },
  {
    id: 'pig-tail',
    name: 'ぶたのしっぽ',
    nameEn: "PIG'S TAIL",
    symbol: 'PT',
    description: 'カードをめくって中央に積んでいく。マークが一致したら山を全部もらい、手札を一番少なく抑えた人が勝ち。',
    status: 'available',
    url: 'https://buta.boardgamecat.com',
    accentColor: '#e3889d',
    accentOn: '#4a3524',
    cardBg: '#f2d9df',
    players: '1〜6人',
    duration: '約10〜20分',
    tags: ['トランプ', 'パーティ'],
  },
  {
    id: 'keiba',
    name: 'バーチャル競馬',
    nameEn: 'VIRTUAL KEIBA',
    symbol: 'VK',
    description: '馬を選んで予想して観戦！バーチャル競馬で白熱のゴール勝負を楽しもう。実際の賭けや金銭のやりとりは一切なく、純粋にゲームとして楽しめます。',
    status: 'available',
    url: 'https://gamekeiba.boardgamecat.com',
    accentColor: '#93b12f',
    accentOn: '#4a3524',
    cardBg: '#ecf1da',
    players: '1人〜',
    duration: '約5〜10分',
    tags: ['競馬', '予想', 'バーチャル'],
  },
  {
    id: 'page-one',
    name: 'ページワン',
    nameEn: 'PAGE ONE',
    symbol: 'PO',
    description: '手札のマークが合えばカードを出せる。最後の1枚になったら「ページワン！」と宣言。手札をなくした人が勝ちのトランプゲーム。',
    status: 'available',
    url: 'https://pageone.boardgamecat.com',
    accentColor: '#257eaa',
    accentOn: '#ffffff',
    cardBg: '#d8eaf3',
    players: '1〜4人',
    duration: '約15〜30分',
    tags: ['トランプ', '特殊カード', 'パーティ'],
  },
  {
    id: 'coup',
    name: '謀略',
    nameEn: 'BORYAKU',
    symbol: 'BK',
    description: '嘘をついても、バレなければ勝ち。持っていないキャラクターも堂々と宣言し、ライバルを蹴落とせ！最後に生き残った者が勝者。',
    status: 'available',
    url: 'https://bouryaku.boardgamecat.com',
    accentColor: '#c55220',
    accentOn: '#ffffff',
    cardBg: '#f3e0d8',
    players: '1〜6人（CPU可）',
    duration: '約15〜30分',
    tags: ['ブラフ', '心理戦', '推理'],
  },
  {
    id: 'shinkei',
    name: '神経衰弱',
    nameEn: 'CONCENTRATION',
    symbol: 'SS',
    description: '同じ数字のカードをめくってペアを集める定番の記憶ゲーム。ローカルルール「泥棒セブン」で7のペアを取れば相手のペアを奪える！招待URLでオンライン対戦にも対応。',
    status: 'available',
    url: '/play/shinkei/',
    accentColor: '#54ccd4',
    accentOn: '#4a3524',
    cardBg: '#d9f0f2',
    players: '1〜2人',
    duration: '約5〜10分',
    tags: ['トランプ', '記憶力', '1人用', 'オンライン対戦'],
  },
  {
    id: 'reversi',
    name: 'リバーシ',
    nameEn: 'REVERSI',
    symbol: 'RV',
    description: '相手の石をはさんでひっくり返す定番ボードゲーム。ローカルルール「おかわりマス」で星マスに置けばもう1手打てる！招待URLでオンライン対戦にも対応。',
    status: 'available',
    url: '/play/reversi/',
    accentColor: '#31b96c',
    accentOn: '#4a3524',
    cardBg: '#daf1e4',
    players: '1〜2人',
    duration: '約10〜15分',
    tags: ['ボードゲーム', '戦略', '1人用', 'オンライン対戦'],
  },
  {
    id: 'gomoku',
    name: '五目並べ',
    nameEn: 'GOMOKU',
    symbol: 'GM',
    description: '先に5つ並べたら勝ちの定番ボードゲーム。ローカルルール「クラッシュマス」で相手の石を吹き飛ばせ！野良マッチ・部屋コードでオンライン対戦対応。',
    status: 'available',
    url: '/play/gomoku/',
    accentColor: '#9d6525',
    accentOn: '#ffffff',
    cardBg: '#f2e6d9',
    players: '1〜2人',
    duration: '約5〜15分',
    tags: ['ボードゲーム', '戦略', '1人用', 'オンライン対戦'],
  },
  {
    id: 'marubatsu',
    name: 'まるばつ',
    nameEn: 'TIC-TAC-TOE',
    symbol: 'MB',
    description: '3つ並べたら勝ちの超定番。ローカルルール「消えるまるばつ」なら4個目で最古のマークが消えて、引き分け無しの熱い読み合いに！オンライン対戦対応。',
    status: 'available',
    url: '/play/marubatsu/',
    accentColor: '#91d491',
    accentOn: '#4a3524',
    cardBg: '#ddeedd',
    players: '1〜2人',
    duration: '約1〜5分',
    tags: ['定番', '1人用', 'オンライン対戦'],
  },
  {
    id: 'daifugo',
    name: '大富豪',
    nameEn: 'DAIFUGO',
    symbol: 'DF',
    description: '手札をいちばん早く出し切れ！革命・8切り・11バック・都落ち・連戦モードなど27種のローカルルールを選択制で搭載し、さらに条件つきの自作ルールも作れる定番トランプ。最大4人のオンライン対戦対応。',
    status: 'available',
    url: '/play/daifugo/',
    accentColor: '#a13692',
    accentOn: '#ffffff',
    cardBg: '#f0dbed',
    players: '1〜4人',
    duration: '約10〜20分',
    tags: ['トランプ', '定番', '1人用', 'オンライン対戦'],
  },
  {
    id: 'babanuki',
    name: 'ババ抜き',
    nameEn: 'OLD MAID',
    symbol: 'BN',
    description: 'となりの手札から1枚引いてペアを捨てる超定番。ローカルルール「にせジョーカー」はどちらが本物か最後までわからない！最大4人のオンライン対戦対応。',
    status: 'available',
    url: '/play/babanuki/',
    accentColor: '#8264c9',
    accentOn: '#ffffff',
    cardBg: '#e2dcef',
    players: '1〜4人',
    duration: '約5〜10分',
    tags: ['トランプ', '定番', '1人用', 'オンライン対戦'],
  },
  {
    id: 'sevens',
    name: '7並べ',
    nameEn: 'SEVENS',
    symbol: 'SV',
    description: '7から順にカードをつなげて置いていく定番トランプ。パスは3回まで。A-K連結・ジョーカー・オリジナルの「ブレイクスルー」を選択制で搭載。最大4人のオンライン対戦対応。',
    status: 'available',
    url: '/play/sevens/',
    accentColor: '#3877ca',
    accentOn: '#ffffff',
    cardBg: '#dae4f1',
    players: '1〜4人',
    duration: '約5〜15分',
    tags: ['トランプ', '定番', '1人用', 'オンライン対戦'],
  },
  {
    id: 'sugoroku',
    name: 'すごろく',
    nameEn: 'SUGOROKU',
    symbol: 'SG',
    description: 'サイコロを振ってゴールを目指す定番すごろく。最大4人のオンライン対戦対応！ローカルルール「ドッスン」で相手をふっとばせ。',
    status: 'available',
    url: '/play/sugoroku/',
    accentColor: '#90d058',
    accentOn: '#4a3524',
    cardBg: '#e5f1da',
    players: '1〜4人',
    duration: '約5〜15分',
    tags: ['すごろく', 'パーティ', '1人用', 'オンライン対戦'],
  },
  {
    id: 'poko-light',
    name: 'ポコっとライト',
    nameEn: 'POKO LIGHT',
    symbol: 'PL',
    description: '全部のライトを点けたらクリア！完全1人用パズルゲーム。',
    status: 'available',
    url: 'https://poko.boardgamecat.com',
    accentColor: '#f4d867',
    accentOn: '#4a3524',
    cardBg: '#f3edd8',
    players: '1人',
    duration: '数分〜',
    tags: ['パズル', '1人用'],
  },
  {
    id: 'solitaire',
    name: 'ソリティア',
    nameEn: 'KLONDIKE',
    symbol: 'SL',
    description: '52枚を4つの組札に積み上げる定番。1人でじっくり。',
    status: 'available',
    url: '/play/solitaire/',
    accentColor: '#45c4a7',
    accentOn: '#4a3524',
    cardBg: '#dbf0eb',
    players: '1人',
    duration: '約5〜15分',
    tags: ['トランプ', 'パズル', '1人用'],
  },
  {
    id: 'sudoku',
    name: 'ナンプレ',
    nameEn: 'SUDOKU',
    symbol: '9',
    description: 'タテ・ヨコ・3×3に1〜9を1つずつ。定番の数字パズル。',
    status: 'available',
    url: '/play/sudoku/',
    accentColor: '#2f6aca',
    accentOn: '#ffffff',
    cardBg: '#d5e3f7',
    players: '1人',
    duration: '約5〜30分',
    tags: ['パズル', '1人用', '定番'],
  },
  {
    id: 'freecell',
    name: 'フリーセル',
    nameEn: 'FREECELL',
    symbol: 'FC',
    description: '52枚ぜんぶ表。運ではなく読みで解くカードパズル。',
    status: 'available',
    url: '/play/freecell/',
    accentColor: '#4051bf',
    accentOn: '#ffffff',
    cardBg: '#dbdef0',
    players: '1人',
    duration: '約5〜20分',
    tags: ['トランプ', 'パズル', '1人用'],
  },
  {
    id: 'spider',
    name: 'スパイダーソリティア',
    nameEn: 'SPIDER',
    symbol: 'SP',
    description: 'カード2組104枚。KからAまでを8組そろえよう。',
    status: 'available',
    url: '/play/spider/',
    accentColor: '#943bba',
    accentOn: '#ffffff',
    cardBg: '#eadbf0',
    players: '1人',
    duration: '約10〜30分',
    tags: ['トランプ', 'パズル', '1人用'],
  },
  // 「？？？ 鋭意制作中」のプレースホルダーは中身が無く、
  // 制作中ページとみなされるため掲載しない。公開できる新作が
  // 出来た時点で status: 'coming-soon' の実エントリを追加すること。
]
