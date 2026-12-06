import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { playButtonPress } from '../lib/sounds'

const RULES = [
  {
    title: 'ゲームの目的',
    body: '2回のチャレンジ成功で勝利。最後の1人になっても勝利。',
  },
  {
    title: '手札',
    body: '各プレイヤーはりんご3枚・爆弾1枚の計4枚でスタート。',
  },
  {
    title: '配置フェーズ',
    body: '手番順にカードを1枚伏せて場に置く。好きなカードを選べる（相手には見えない）。',
  },
  {
    title: '入札フェーズ',
    body: '「○枚のりんごをめくれる」と宣言してチャレンジ開始。他のプレイヤーはより高く宣言するかパス（フォールド）。',
  },
  {
    title: 'めくりフェーズ',
    body: '最高入札者が自分の山を全部めくった後、他の山を自由な順でめくる。宣言枚数のりんごをめくれたら勝利点！',
  },
  {
    title: '爆弾を踏んだら',
    body: '自分の手札からランダムに1枚を失う。手札が0になると脱落。',
  },
  {
    title: 'タイムリミット',
    body: '各ターン30秒の制限時間あり。時間切れになると自動でランダムな行動が実行される。',
  },
  {
    title: 'エモート',
    body: 'カードを置いた直後に爆弾かりんごのエモートを送れる。相手をブラフで惑わせよう！',
  },
]

const MODES = [
  {
    label: 'CPU対戦',
    sub: '1人でCPUと対戦',
    path: '/cpu',
    fill: 'bg-[#3069ac]',
    on: 'text-[#fffaf0]',
  },
  {
    label: 'オンライン対戦',
    sub: 'ルームコードで友達と',
    path: null,
    fill: 'bg-[#d53439]',
    on: 'text-[#fffaf0]',
  },
  {
    label: 'ルール確認',
    sub: 'BOMBの遊び方',
    path: null,
    fill: 'bg-[#e8a81f]',
    on: 'text-[#4a3524]',
  },
]

export function ModeSelectScreen() {
  const navigate = useNavigate()
  const [showRules, setShowRules] = useState(false)
  const [showOnline, setShowOnline] = useState(false)

  function handleMode(idx: number) {
    playButtonPress()
    if (idx === 0) navigate('/cpu')
    else if (idx === 1) setShowOnline(v => !v)
    else setShowRules(true)
  }

  return (
    <div
      className="flex-1 min-h-0 flex flex-col"
      style={{ backgroundColor: '#fff3d6',
            backgroundImage: 'radial-gradient(#f1ddae 2.5px, transparent 2.6px)',
            backgroundSize: '18px 18px' }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-safe pt-6 pb-4">
        <button
          onClick={() => { playButtonPress(); navigate('/') }}
          className="text-[#5c4733] hover:text-[#4a3524] transition-colors text-sm"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
        >
          ← 戻る
        </button>
        <h1
          className="text-xl font-bold text-[#4a3524]"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
        >
          モード選択
        </h1>
      </div>

      {/* Mode buttons */}
      <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
        {MODES.map((mode, idx) => (
          <button
            key={mode.label}
            onClick={() => handleMode(idx)}
            className={`w-full p-5 rounded-2xl border-[2.5px] border-[#4a3524] ${mode.fill} ${mode.on} text-left relative overflow-hidden active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-transform`}
            style={{ boxShadow: '4px 4px 0 #4a3524' }}
          >
            <div className="flex items-center gap-4">
              <div>
                <p
                  className="text-xl font-bold"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                >
                  {mode.label}
                </p>
                <p
                  className="text-sm"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                >
                  {mode.sub}
                </p>
              </div>
              <span className="ml-auto text-xl">›</span>
            </div>
          </button>
        ))}

        {/* Online submenu */}
        {showOnline && (
          <div className="flex gap-3 pt-1">
            <button
              onClick={() => { playButtonPress(); navigate('/online/create') }}
              className="flex-1 py-3 rounded-xl bg-[rgba(213,52,57,0.60)] border border-[rgba(213,52,57,0.30)] text-[#4a3524] text-sm font-semibold active:scale-[0.97] transition-transform"
              style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
            >
              ＋ ルームを作る
            </button>
            <button
              onClick={() => { playButtonPress(); navigate('/online/rooms') }}
              className="flex-1 py-3 rounded-xl bg-[rgba(213,52,57,0.60)] border border-[rgba(213,52,57,0.30)] text-[#4a3524] text-sm font-semibold active:scale-[0.97] transition-transform"
              style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
            >
              → ルームを探す
            </button>
          </div>
        )}
      </div>

      {/* Rules modal */}
      <AnimatePresence>
        {showRules && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(74,53,36,0.35)] backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowRules(false)}
          >
            <motion.div
              className="w-full max-w-lg bg-[#fff3d6] border-t border-[rgba(74,53,36,0.16)] rounded-t-3xl p-6 pb-10 max-h-[80vh] overflow-y-auto"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-[rgba(74,53,36,0.14)] rounded-full mx-auto mb-6" />
              <h2
                className="text-2xl font-bold text-[#4a3524] mb-6 text-center"
                style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
              >
                ゲームルール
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
                onClick={() => { playButtonPress(); setShowRules(false) }}
                className="mt-6 w-full py-3 rounded-xl border border-[rgba(74,53,36,0.32)] text-[#4a3524] text-sm active:scale-[0.97] transition-transform"
              >
                閉じる
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
