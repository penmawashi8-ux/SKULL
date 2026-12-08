import { motion, AnimatePresence } from 'framer-motion'
import { playButtonPress } from '../lib/sounds'

// あそびかた。
//
// これまでモード選択の画面にしか置いていなかったので、
// 対局が始まると「いま何をする番だったか」を確かめる先が無かった。
// 同じ中身を対局画面からも開けるよう、ここに切り出して両方から使う。
//
// 書き方の決めごと: 専門語を先に説明してから使う。
// 「○枚のりんご」のような言い回しは、必ず例をひとつ添える。

export type RuleSection = { title: string; body: string }

export const RULES: RuleSection[] = [
  {
    title: 'ひとことで言うと',
    body: '自分の前に伏せたカードを使い、「このあとりんごを○枚めくれる」と宣言して、'
      + '本当にめくりきれるかを競うゲームです。爆弾を1枚でも開いたら失敗。',
  },
  {
    title: '勝ち',
    body: 'チャレンジに2回成功したら勝ちです。ほかの全員が脱落して最後の1人になっても勝ちになります。',
  },
  {
    title: '持ちカード',
    body: '全員、りんご3枚と爆弾1枚の合計4枚から始めます。中身は自分だけが知っていて、'
      + '伏せて置いたカードが何なのかは相手に見えません。',
  },
  {
    title: '1. カードを置く',
    body: '手番の順に、自分のカードを1枚ずつ伏せて自分の前に重ねていきます。'
      + 'りんごを置いても爆弾を置いてもかまいません。'
      + '誰かが入札（次の段）を始めるまで、何周でも置けます。',
  },
  {
    title: '2. 枚数を宣言する（入札）',
    body: '置くかわりに「りんごを○枚めくれる」と宣言するとチャレンジが始まります。'
      + '次の人からは、それより大きい枚数を宣言するか、降りる（パス）かを選びます。'
      + '自分以外の全員が降りたら、いちばん大きい数を言った人がめくる役になります。',
  },
  {
    title: '3. めくる',
    body: 'めくる役の人は、まず自分の山を上から全部めくります。'
      + 'それでも宣言した枚数に足りなければ、ほかの人の山を好きな順にめくっていきます。'
      + 'りんごを宣言した枚数ぶんめくれたら成功で、勝ち点が1つ入ります。',
  },
  {
    title: '爆弾を開いたら',
    body: 'その時点でチャレンジは失敗です。めくった人は自分の手札から1枚を失います'
      + '（どれが減るかは選べません）。手札が0枚になると脱落します。',
  },
  {
    title: '読み合いのこつ',
    body: '自分の山にりんごしか入っていなければ、その枚数までは確実にめくれます。'
      + 'つまり「自分の山の枚数＋1」あたりまでは、かなり安全に宣言できます。'
      + '逆に、早くから爆弾を置いた人の山は危ないので、宣言が通ったら最後に回します。',
  },
  {
    title: '持ち時間',
    body: '1手ごとに30秒です。時間切れになると、こちらで適当な手を選んで進めます。',
  },
  {
    title: 'エモート',
    body: 'カードを置いた直後だけ、りんごか爆弾のマークを相手に送れます。'
      + '本当のことを伝えても、うそをついてもかまいません。',
  },
]

export function RulesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(74,53,36,0.35)] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-lg bg-[#fff3d6] border-t border-[rgba(74,53,36,0.16)] rounded-t-3xl p-6 pb-10 max-h-[80vh] overflow-y-auto"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="あそびかた"
          >
            <div className="w-10 h-1 bg-[rgba(74,53,36,0.14)] rounded-full mx-auto mb-6" />
            <h2
              className="text-2xl font-bold text-[#4a3524] mb-6 text-center"
              style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
            >
              あそびかた
            </h2>
            <div className="space-y-4">
              {RULES.map(rule => (
                <div key={rule.title} className="bg-[rgba(74,53,36,0.03)] rounded-xl p-4">
                  <p
                    className="text-[#8a6410] font-semibold mb-1"
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif", fontSize: '0.95rem' }}
                  >
                    {rule.title}
                  </p>
                  <p
                    className="text-[#4a3524] text-sm leading-relaxed"
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif", fontSize: '1rem' }}
                  >
                    {rule.body}
                  </p>
                </div>
              ))}
            </div>
            <button
              onClick={() => { playButtonPress(); onClose() }}
              className="mt-6 w-full py-3 rounded-xl border border-[rgba(74,53,36,0.32)] text-[#4a3524] text-sm active:scale-[0.97] transition-transform"
            >
              閉じる
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
