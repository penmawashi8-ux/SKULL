// 「研究室」（/research）の中身。どのゲームを、どこまで計算で調べたか。
//
// トップ・研究室・各ゲームページは全部ここから出す。別に書くと必ず食い違う。
// scripts/check-research.mjs が、全ゲームが載っているか、記事があるか、
// finding に出てくる数字が記事の本文にあるかをビルドのたびに見る。
//
// 段階は正直に付けること。小さい盤だけ解いたものを all にしない。

import { games } from './games'

export type ResearchLevel = 'all' | 'part' | 'measured' | 'todo'

export interface Research {
  level: ResearchLevel
  /** 分かったこと。todo のときは、これから調べること。 */
  finding: string
  /** 調べた記事。todo には無い。 */
  href?: string
}

export const RESEARCH_LEVELS: { level: ResearchLevel; label: string; about: string }[] = [
  {
    level: 'all',
    label: '全部調べた',
    about: '基本の決まりについて、起こりうる局面や答えを1つ残らず計算し終えたゲームです。',
  },
  {
    level: 'part',
    label: '一部を解いた',
    about: '本来の大きさでは計算しきれないため、小さい盤や終盤だけを最後まで解いたゲームです。どこまで解けて、どこからが分かっていないかは記事に書いています。',
  },
  {
    level: 'measured',
    label: '測った',
    about: '運がからむゲームや、組み合わせが多すぎるゲームです。たくさんの対局や問題を計算にかけて、割合や平均を出しました。',
  },
  {
    level: 'todo',
    label: 'これから',
    about: 'まだ計算の記事がないゲームです。何を調べるつもりかを書いておきます。',
  },
]

const a = (name: string) => `/blog/${name}.html`

export const RESEARCH: Record<string, Research> = {
  marubatsu: { level: 'all', finding: '起こりうる対局は255,168通りで、その51.41%が先手の勝ち。ただし、おたがいに間違えなければ引き分けです。「消えるまるばつ」は、辺から始めた先手が13手目までに必ず勝ちます。', href: a('marubatsu-complete-analysis') },
  connect4: { level: 'all', finding: '7列×6段は先手の勝ち。ただし勝てるのは、最初にまん中へ落としたときだけです。', href: a('connect4-complete-analysis') },
  yacht: { level: 'all', finding: 'いちばんうまく打ったときの期待点は254.14点。上段ボーナスは68%の確率で取れます。', href: a('yacht-complete-analysis') },
  hitblow: { level: 'all', finding: '6通りの設定で答えを全部試し、どれも10回以内に当てられました。4桁・重複なしなら最悪でも7回です。', href: a('hitblow-complete-analysis') },
  'poko-light': { level: 'all', finding: '3種類の型と3×3〜6×6の全部の盤面を調べました。4×4のプラス型で解けるのは1/16だけです。', href: a('poko-light-complete-analysis') },
  picross: { level: 'all', finding: '入っている24問は、どれも答えが1つだけ。23問は、行と列を1本ずつ見るだけで解けます。', href: a('picross-complete-analysis') },
  shinkei: { level: 'all', finding: '10組・2人で、おたがい全部覚えている場合を計算しました。泥棒セブンの7は、見えたらすぐ取るのが最善。忘れる人どうしなら、2枚目も新しい札が正解です。', href: a('shinkei-complete-analysis') },

  reversi: { level: 'part', finding: '論文が計算した小さい盤の答えを再現し、攻略の決まりを2万局ずつ試しました。「少なく取る」だけを守る人は、ほぼいちばん多く取るCPUに31.6%しか勝てません。', href: a('reversi-complete-analysis') },
  mancala: { level: 'part', finding: '41通りの盤を読み切りました。石を1個足すだけで、勝つ人が入れ替わる盤があります。', href: a('mancala-complete-analysis') },
  morris: { level: 'part', finding: '9点盤は最初の1個の置き場所で勝負が決まり、16点盤はどこに置いても引き分け。24点盤はまだ解けていません。', href: a('morris-complete-analysis') },
  obake: { level: 'part', finding: '残り4個の終盤353,430局面を解きました。すみへ走らせるのが青だけだと、いちばん損です。', href: a('obake-complete-analysis') },
  blokus: { level: 'part', finding: '7×7までの小さい盤を読み切りました。21個のピースを全部使うと、どれも先手の勝ちです。', href: a('blokus-complete-analysis') },
  hex: { level: 'part', finding: '5×5は先手の勝ち。ただしスワップを使うと、25通りの初手のどれを選んでも後手の勝ちに変わります。', href: a('hex-complete-analysis') },
  '15puzzle': { level: 'part', finding: '3×3は181,440局面を全部調べて、どんな並びでも31手あればそろうと分かりました。', href: a('15puzzle-complete-analysis') },
  '2048': { level: 'part', finding: '3×3で作れるいちばん大きい札は1024。この広さでは、2048は絶対に作れません。', href: a('2048-complete-analysis') },

  blackjack: { level: 'measured', finding: '基本戦略で4,000万回まわすと、親の取り分は0.377%。親のまねをすると5.64%まで増えます。', href: a('blackjack-complete-analysis') },
  mine: { level: 'measured', finding: '運に頼らず最後まで解ける盤は、9×9で90.5%、14×18で28.2%でした。', href: a('minesweeper-complete-analysis') },
  sudoku: { level: 'measured', finding: '作った「鬼」1,000問のうち38.8%は、基本の手筋4種だけでは解けませんでした。', href: a('sudoku-complete-analysis') },
  neko: { level: 'measured', finding: 'ねこの並べ方は、5×5で14通り、7×7で646通り。問題900問は、どれも答えが1つだけでした。', href: a('neko-complete-analysis') },
  tripeaks: { level: 'measured', finding: 'AとKをつなげる設定なら、96.8%の配りは最後まで崩せます。つなげないと73.4%です。', href: a('tripeaks-pyramid-complete-analysis') },
  pyramid: { level: 'measured', finding: 'めくり直し1回だと、崩せる配りは3.9%だけ。3回にすると67.8%まで上がります。', href: a('tripeaks-pyramid-complete-analysis') },
  freecell: { level: 'measured', finding: '空きセルを1つ空けると動かせる枚数は1枚増えるだけ。列を1つ空けると倍になります。', href: a('freecell-complete-analysis') },
  solitaire: { level: 'measured', finding: '55.01%の配りは、Aが1枚も表に出ていません。1枚めくりでは、山札を混ぜ直しても崩せる配りは増えません。', href: a('klondike-spider-complete-analysis') },
  spider: { level: 'measured', finding: 'オリジナルルール「のぞき見」で、出せる手が増える場面がどれだけあるかを数えました。', href: a('klondike-spider-complete-analysis') },
  babanuki: { level: 'measured', finding: '6人で20万局まわすと、負ける確率はいちばん不利な席で24.04%、いちばん有利な席で7.66%でした。', href: a('babanuki-seat-simulation') },

  gomoku: { level: 'part', finding: '先手必勝が証明されているのは15×15の盤。11×11では、白の2手目20通りのうち5通りで黒の必勝を確かめました。残りは分かっていません。', href: a('gomoku-complete-analysis') },
  sevens: { level: 'measured', finding: '止めは3回とも使ってよいと分かりました。「ふつう」3人が相手だと、止めない人の1位は22.5%、3回止める人は51.7%です。', href: a('sevens-complete-analysis') },
  daifugo: { level: 'measured', finding: '強いカードを最後まで残すと、「ふつう」3人が相手のときの1位は40.9%から35.5%に減りました。弱いペアを崩さないことのほうが大事です。', href: a('daifugo-complete-analysis') },
  'page-one': { level: 'measured', finding: '手札に多いマークから出すのが基本です。山札を引いた人のマークもねらうと、CPU「ふつう」2人を相手に勝つ割合が44.3%から47.9%に上がりました。', href: a('pageone-complete-analysis') },
  backgammon: { level: 'part', finding: '上がりの54,264通りを全部計算すると、98.8%の場面で「出せるだけ出す」が正解。1つだけの駒は、6マスはなれた所がいちばんあぶなく、36通りのうち17通りでたたかれます。', href: a('backgammon-complete-analysis') },
  kabe: { level: 'part', finding: '5×5の盤は、かべが1人4枚までなら後手の勝ち、5枚なら先手の勝ち。2,532,560通りのかべの形を全部調べた答えです。', href: a('kabe-complete-analysis') },
  kaisen: { level: 'measured', finding: '8×8の海なら、くじで撃つと平均60.0発。船が置ける場所の数をかぞえて撃つと、29.5発で全部見つかります。船がいる確率は、角が9.8%、まん中が23.6%です。', href: a('kaisen-complete-analysis') },
  shimabiraki: { level: 'measured', finding: 'サイコロの目は、相手の実りが少なくなるほうを配るのが得。くじで選ぶ人に69.5%勝ちました。はじめの小屋は木と麦に1つずつ置くと、勝率57.3%です。', href: a('shimabiraki-complete-analysis') },
  machinami: { level: 'measured', finding: '取れる点を取るだけの人に、「次の人に渡さない」ことまで考える人は61.7%勝ちました。あと1枚で閉じる形を残すと、46%の割合ですぐに点を取られます。', href: a('machinami-complete-analysis') },
  minishogi: { level: 'measured', finding: '先手の勝率は、3手読みどうしで55.4%、7手読みどうしで41.5%。強くなるほど後手が有利になります。1手目に王の前の歩を突くのは、はっきり悪い手でした。', href: a('minishogi-complete-analysis') },
  koikoi: { level: 'measured', finding: 'こいこいをするかは、相手の「あと1枚」の役で決めます。1つも無く、6点までなら続けるほうが得。必ず続けると、上がりは19.9%だけでした。', href: a('koikoi-complete-analysis') },
  coup: { level: 'measured', finding: '残り1枚どうしの一騎打ちでは、宣言の22.4%をうそにするのが答えです。4人で遊ぶときは逆に損で、うそをつくと勝つ割合が45.7%から32.7%に下がりました。', href: a('bouryaku-complete-analysis') },
  bomb: { level: 'part', finding: '2人戦なら、1枚目に爆弾を伏せるのは、先に置く人が21%、後から置く人が62%でちょうどよいと分かりました。3人以上は、まだ解けていません。', href: a('bomb-complete-analysis') },
  'pig-tail': { level: 'measured', finding: '手札がいちばん少ないときは、あえてめくるのが得。出すマークの選びかたと合わせると、3人で遊んだときの1位が33.5%から52.0%に上がりました。', href: a('pigtail-complete-analysis') },
  sugoroku: { level: 'measured', finding: '2人なら、先に振る人が53.4%勝ちます。「ドッスン」を入れても、遅れている人が勝つ割合は31.1%から32.8%になるだけでした。', href: a('sugoroku-complete-analysis') },
  tenohira: { level: 'all', finding: '並べ方36通りを全部解きました。32通りは先手の必勝で、引き分けになるのは4通りだけ。このゲームの始まりの形は、引き分けになる1つです。', href: a('tenohira-complete-analysis') },
  konane: { level: 'part', finding: '9つの大きさの盤を最後まで解きました。たてか横が偶数なら後手の勝ち、5×5と5×7は先手の勝ち。遊べる8×8の答えは、まだ分かっていません。', href: a('konane-complete-analysis') },
  pachisi: { level: 'measured', finding: '敵の3マス先は31.2%で取られ、1マス先と7マス先は絶対に取られません。危なさを考えないで進む組は、28.4%しか勝てませんでした。', href: a('pachisi-complete-analysis') },
  euchre: { level: 'measured', finding: '切り札が3枚あれば決めたほうが得で、73.6%成功します。2枚だけだと42.9%で、平均すると損でした。', href: a('euchre-complete-analysis') },
  cribbage: { level: 'measured', finding: '捨てる2枚は91通り。クリブの平均は、5と5が8.99点でいちばん高く、10とKが3.41点でいちばん低いと分かりました。', href: a('cribbage-complete-analysis') },
  gofish: { level: 'measured', finding: '会話を全部覚えている人は、でたらめに聞く3人に87.9%勝ちます。直前の1人の分だけ覚えても38.5%でした。', href: a('gofish-complete-analysis') },
  dobon: { level: 'measured', finding: '相手の手札が2枚なら、Aは20.4%、Kは8.4%で作られます。いちばん広い待ちは「2と6」で、4つの数を待てます。', href: a('dobon-complete-analysis') },
  xiangqi: { level: 'measured', finding: '砲と馬は、ほぼ同じ強さでした。いちばん大事なのは車で、1つはずすと勝率は4.4%。馬と砲の2つと交換しても、20.0%しか勝てません。', href: a('xiangqi-complete-analysis') },
  jungle: { level: 'part', finding: '1対1になったら、強くて先に巣へ着けるほうが99.7%勝ちます。始まりの形では、なくすといちばん困るのはライオンで、勝率は29.2%に下がります。ぞうに勝てるねずみは、いなくても48.2%でした。', href: a('jungle-complete-analysis') },
  renju: { level: 'measured', finding: '禁じ手を付けると、黒の勝率は73.7%から57.5%に下がりました。打てない所が現れる勝負は69.0%で、ほとんどが三々です。', href: a('renju-complete-analysis') },
  napoleon: { level: 'measured', finding: '副官を呼ぶ札は、マイティが54.4%でいちばん。切り札でないAを呼ぶと、成功は37.8%まで下がりました。', href: a('napoleon-complete-analysis') },
  tablut: { level: 'measured', finding: '誤訳のルールで王さまを4方で囲むと、攻めの勝ちはわずか1.9%。両側からはさむルールなら38.4%です。それでも守りが少し有利でした。', href: a('tablut-complete-analysis') },
  dominoes: { level: 'measured', finding: '始める組は60.1%勝ちます。最初の牌は、同じ数の仲間が多いダブルがいちばん。ダブル以外の重い牌から始めると52.4%に下がりました。', href: a('dominoes-complete-analysis') },
  twotenjack: { level: 'measured', finding: 'スペードのAは、出した人が必ず自分で取る−15点の札。4番目に出すと、場から平均+1.2点を取り返せました。自分から出すと−4.6点です。', href: a('twotenjack-complete-analysis') },
  goninkan: { level: 'measured', finding: '関係が絵札9枚に届くのは53.4%で、ほぼ五分。2回戦の8枚なら66.9%です。2人の切り札が合わせて6枚あれば、70.8%勝てます。', href: a('goninkan-complete-analysis') },
  chinesecheckers: { level: 'measured', finding: '勝つまで平均50手ほど。論文で知られる最短の対局は、2人合わせて30手です。終わりに近づくほど飛べず、1歩だけの手が54.9%になりました。', href: a('chinesecheckers-complete-analysis') },
  minibridge: { level: 'measured', finding: '切り札なしのゲームは、24点で42.5%、25点で61.2%成功。切り札が9枚あれば、25点で83.0%まで上がります。', href: a('minibridge-complete-analysis') },
  casino: { level: 'measured', finding: '積むことを禁じると、勝率は31.1%まで下がりました。積んだ札の86.0%は本人が取れます。場に置くならJ・Q・K、Aと10は損です。', href: a('casino-complete-analysis') },
  brazilian: { level: 'measured', finding: '走る王さま1個は、ふつうの駒2.8〜3.0個分。2個わたして王さまになるのは得です。王さま3個対1個は、長いななめを取られなければ99.2%勝てます。', href: a('brazilian-complete-analysis') },
  crazyeights: { level: 'measured', finding: '8をすぐ使う人の勝率は35.6%、ずっと残す人は53.9%でした。残すと50点の罰は、28,933回で10回しか起きていません。', href: a('crazyeights-complete-analysis') },
  ur: { level: 'all', finding: '137,870,097の局面を全部計算。先にふる人の勝率は51.54%で、公開されている研究の答えとぴったり同じでした。まん中の花にいる駒を動かすのがよい番は、3.1%だけです。', href: a('ur-complete-analysis') },
  baghchal: { level: 'measured', finding: '完ぺきなら引き分けと分かっているゲーム。浅い読みどうしではトラが86.2%勝ちます。ヤギをまん中から置くと97.1%負け、はしから置くと49.6%まで減りました。', href: a('baghchal-complete-analysis') },
  musashi: { level: 'part', finding: '正しく指せば子の必勝。子が10個残れば、親の番でも99.97%の形で必ず勝てます。それでも、親に近づかない子は15.0%しか勝てませんでした。', href: a('musashi-complete-analysis') },
  janggi: { level: 'measured', finding: '後手に1.5点が足される韓国の将棋。先手の勝ちは46.1%で、1.5点を無しにして数え直すと49.6%。点で決まる勝負の15.4%が、この1.5点で変わりました。', href: a('janggi-complete-analysis') },
  makruk: { level: 'part', finding: '王だけの相手を詰ませる終盤を全部調べました。コーン2つなら88.4%の形で詰みますが、決められた手数に間に合うのは24.3%だけです。', href: a('makruk-complete-analysis') },
  daut: { level: 'measured', finding: '「半分より怪しい」で言う人の勝率は0.2%。4人の平均は25%です。残り1枚から出された札は、87.4%がうそでした。', href: a('daut-complete-analysis') },
  fiftyone: { level: 'measured', finding: '止めるのは50点か51点になってから。相手3人が51点までねばるなら、50点で止める人の勝率は13.4%まで下がります。', href: a('fiftyone-complete-analysis') },
  pinochle: { level: 'measured', finding: '1人が見せる役は平均173点、札の点は平均125点。役を気にしない人は、1回に45点ずつ負けました。', href: a('pinochle-complete-analysis') },
  hanaawase: { level: 'measured', finding: '役をねらってもねらわなくても差は見えませんでした。効くのは捨てる札と打つ順番。最後に打つ人は平均+14.2点、最初の人は−12.5点です。', href: a('hanaawase-complete-analysis') },
  threemorris: { level: 'all', finding: '5,390の局面を全部調べました。まん中から始めると先手が9手で必ず勝ち、1手目のまん中を禁止すると引き分けです。', href: a('threemorris-complete-analysis') },
  surakarta: { level: 'measured', finding: 'いちばん強いのは、2本の道が交わる8つの点。取る手の80.1%は、輪を1回まわるだけの手でした。', href: a('surakarta-complete-analysis') },
  fanorona: { level: 'measured', finding: 'いつもいちばん多く取る人の勝率は25.6%。続けて取らない人は、読みの浅い相手にも18.1%でした。', href: a('fanorona-complete-analysis') },
  asalto: { level: 'measured', finding: '兵が前にしか進めないなら兵の勝ちは38.3%。横にも動ける決まりにすると、同じ強さどうしで兵が全部勝ちました。', href: a('asalto-complete-analysis') },
  ludo: { level: 'measured', finding: '4つの作戦を同じ卓で戦わせると、守る人は23.9%、追い返す人は10.7%。全部を見て決める人が51.1%勝ちました。', href: a('ludo-complete-analysis') },
  sevenbridge: { level: 'measured', finding: 'ポンもチーもしない人が上がれる割合は15.0%。7を手に残す人の失点は、1回22.8点とほぼ2倍になりました。', href: a('sevenbridge-complete-analysis') },
  poker: { level: 'measured', finding: 'ペアは3枚かえるのが正解です。役が育つ割合は28.7%で、Aをいっしょに残すと25.9%に下がりました。', href: a('poker-complete-analysis') },
  whist: { level: 'measured', finding: '「3番手は高く」を破ると、取れる数が6.23回に減ります。「2番手は低く」は、破ってもほとんど変わりませんでした。', href: a('whist-complete-analysis') },
  oichokabu: { level: 'measured', finding: '札の出方を全部数えました。4と5は引く、6は止める。ただし「3と3」「8と8」の6だけは引くほうが得です。', href: a('oichokabu-complete-analysis') },
  chinchiro: { level: 'measured', finding: '216通りを全部数えると、親の得は子1人につき0.0107点だけ。ふり直せる決まりでは0.0243点にふえます。', href: a('chinchiro-complete-analysis') },
  nim: { level: 'all', finding: '1・3・5・7は後手の必勝です。出てくる383の形を全部調べ、相手にわたせば勝てる形を18にしぼりました。', href: a('nim-complete-analysis') },
  foxhounds: { level: 'all', finding: '猟犬が44手以内に必ず勝ちます。ただし、50手に1手でたらめに動くだけで、猟犬の勝率は79.6%に下がりました。', href: a('foxhounds-complete-analysis') },
  owari: { level: 'part', finding: '残り8個で取れるときは、いちばん多く取る手が92.6%の場面で最善。対局では、2手深く読むだけで、勝率は82.7%。先手と後手の差は見つかりませんでした。', href: a('owari-complete-analysis') },
  dots: { level: 'part', finding: '最後の2箱をわざとわたせる人は、全部取る人に92.4%勝ちました。3×3までの小さい盤は、最後まで読みきっています。', href: a('dots-complete-analysis') },
  gunjin: { level: 'measured', finding: '総司令部に地雷を置くと勝率58.9%、弱い駒を置くと37.1%でした。', href: a('gunjin-complete-analysis') },
  ohhell: { level: 'measured', finding: '「0回」の宣言は75.5%当たります。1回から3回の宣言は、半分ほどしか当たりませんでした。', href: a('ohhell-complete-analysis') },
  durak: { level: 'measured', finding: '投げ足しをしない人は、4人戦で76.5%も負けました。五分なら4回に1回です。', href: a('durak-complete-analysis') },
  sixtysix: { level: 'measured', finding: '山を閉じた人は88.5%勝ちます。でも、一度も閉じない人の勝率もほぼ五分でした。', href: a('sixtysix-complete-analysis') },
  roppyakken: { level: 'measured', finding: '取った人がいちばん点で上回るのは、桜の幕（平均+122点）。次が芒の月、3番目が鬼札です。', href: a('roppyakken-complete-analysis') },
  liarsdice: { level: 'measured', finding: '人の宣言をまったく信じない人の勝率は2.6%。平均の1.75倍をこえる宣言は、87.8%がうそでした。', href: a('liarsdice-complete-analysis') },
  chaturanga: { level: 'measured', finding: '車を5点とすると、馬は2.8点、大臣は1.0点、象は0.6点。1000年前の名人の点とくらべると、馬はほぼ同じで、大臣と象はずっと弱い駒でした。', href: a('chaturanga-complete-analysis') },
  ginrummy: { level: 'measured', finding: '3周目まではすぐノック、4周目からはジンまで待つのが一番でした。いつでもすぐノックする人は、ジンだけをねらう人に61.7%負けます。', href: a('ginrummy-complete-analysis') },
  speed: { level: 'measured', finding: '1割速い人は60.4%勝ちます。でも、同じ速さなら「次につながる札」を選ぶだけで60.6%。札の選び方は、1割の速さと同じ値打ちでした。', href: a('speed-complete-analysis') },
  hearts: { level: 'measured', finding: 'スペードのQを渡すかどうかは、小さいスペードの枚数で決まります。3枚以下なら渡す、4枚以上なら残しても失点はほとんど同じです。', href: a('hearts-complete-analysis') },
  spades: { level: 'measured', finding: '宣言を1回多くすると44.2%、1回少なくすると39.7%しか勝てません。大きいスペードがあるときのニルは、3.4%しか成功しませんでした。', href: a('spades-complete-analysis') },
  checkers: { level: 'part', finding: '王さま2個で1個を追えば、99.7%の形で必ずつかまえられます。始まりの形からの対局では、引き分けは、1手先を読む2人で36.5%、7手先を読む2人で52.5%。先手と後手の差は見つかりませんでした。', href: a('checkers-complete-analysis') },
  hasami: { level: 'measured', finding: '先手と後手は、ほぼ五分でした。取った手の34.1%は、次の手ですぐ取り返されています。', href: a('hasami-complete-analysis') },
  chess: { level: 'part', finding: '王だけの相手は、クイーン1つなら10手、ルーク1つなら16手以内に必ず詰みます。始まりの形からの対局では、クイーンが無い側は、相手のポーンを8個全部はずしても12.5%しか取れません。先に指す白は52.3%で、ほんの少しだけ有利です。', href: a('chess-complete-analysis') },
  go9: { level: 'part', finding: '3×3の盤は最後まで解き、まん中なら黒の9目勝ち、かどなら白の9目勝ちでした。9路盤は、まだだれにも解けていません。', href: a('go9-complete-analysis') },
  shogi: { level: 'measured', finding: '同じ強さなら、二枚落ちの上手は20%、六枚落ちの上手は15%しか勝てません。ところが、2手深く読む上手は、六枚落ちでも80%勝ちました。', href: a('shogi-complete-analysis') },
  keiba: { level: 'measured', finding: '1番人気が勝つのは33.8%で、人気の順番は正しく当たっていました。見落とされているのは脚質です。「追い込み」は18.5%勝つのに、「差し」は8.3%でした。', href: a('virtual-keiba-complete-analysis') },
}

const playable = games.filter(g => g.status === 'available')

export const RESEARCH_TOTAL = playable.length
export const RESEARCH_DONE = playable.filter(g => RESEARCH[g.id]?.level !== 'todo').length

export const RESEARCH_TITLE = 'ボドゲ研究室｜遊べるゲームを計算で調べた結果の一覧 - ボドゲ広場'
export const RESEARCH_DESCRIPTION =
  `ボドゲ広場で遊べる${RESEARCH_TOTAL}本のうち、計算で調べた${RESEARCH_DONE}本の結果をまとめた一覧です。` +
  '先手と後手はどちらが強いのか、最善の1手はどれか、そもそも解ける配りなのか。まだ調べていないゲームも、そのまま載せています。'

/** 段階ごとのゲーム。並びは games.ts のまま。 */
export function gamesAtLevel(level: ResearchLevel) {
  return playable.filter(g => RESEARCH[g.id]?.level === level)
}
