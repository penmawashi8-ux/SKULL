import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Player, PlacedDisc } from '../types/game'
import { Icon } from './Icon'
import { asset } from '../lib/asset'
import NextGames from './NextGames'

interface Props {
  show: boolean
  type: 'success' | 'bomb' | 'win' | 'lose' | null
  /** 表示するたびに変わる番号。GameBoard 側が開くたびに増やす。 */
  nonce?: number
  challenger?: Player
  bombOwner?: Player
  lostDisc?: PlacedDisc
  onClose: () => void
  onReturnToHub?: () => void
}

function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 24 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-sm"
          style={{
            left: `${Math.random() * 100}%`,
            top: '-8px',
            backgroundColor: ['#e8a81f', '#d53439', '#d1689a', '#2e9e62', '#3069ac'][i % 5],
          }}
          animate={{
            y: ['0vh', '110vh'],
            rotate: [0, 360 * (Math.random() > 0.5 ? 1 : -1)],
            x: [0, (Math.random() - 0.5) * 80],
          }}
          transition={{
            duration: 1.8 + Math.random() * 1.2,
            delay: Math.random() * 0.6,
            ease: 'easeIn',
          }}
        />
      ))}
    </div>
  )
}

export function ResultModal({ show, type, nonce = 0, challenger, bombOwner, lostDisc, onClose, onReturnToHub }: Props) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 二重発火よけ。タイマーとタップが競っても onClose は1回だけ呼ぶ。
  //
  // 以前は真偽値で持ち、「閉じたとき」にしか false に戻していなかった。
  // それだと、同じ種類のモーダルが閉じる描画を挟まずに続けて開いた場合
  // （React が close と open をまとめて1回の更新にした場合）、
  // show も type も変わらないためリセットする効果が動かない。
  // フラグが立ったままになり、タップは握りつぶされ、
  // 自動クローズも仕掛け直されないので二度と閉じなくなる。
  // 表示ごとに変わる nonce に対して覚えておけば、この状態にはならない。
  const firedForRef = useRef<number | null>(null)

  const fireOnce = useRef(() => {})
  fireOnce.current = () => {
    if (firedForRef.current === nonce) return
    firedForRef.current = nonce
    onClose()
  }

  useEffect(() => {
    if (!show) return
    if (type === 'success' || type === 'bomb') {
      timerRef.current = setTimeout(() => fireOnce.current(), 3200)
    }
    return () => {
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
    }
  }, [show, type, nonce])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 flex overflow-y-auto bg-[rgba(74,53,36,0.35)] backdrop-blur-sm px-6 py-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          // 閉じるのは速く。押してから消えるまでが長いと「効いていない」と感じる。
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          onClick={type !== 'win' && type !== 'lose' ? () => fireOnce.current() : undefined}
        >
          {(type === 'success' || type === 'win') && <Confetti />}

          {/* Bomb hit – screen shake */}
          {type === 'bomb' && (
            <motion.div
              className="absolute inset-0 bg-[rgba(213,52,57,0.20)]"
              animate={{ x: [0, -8, 8, -8, 8, 0] }}
              transition={{ duration: 0.4 }}
            />
          )}

          <motion.div
            className="relative bg-[#fff3d6] border border-[rgba(74,53,36,0.16)] rounded-2xl p-6 sm:p-8 m-auto max-w-sm w-full text-center shadow-2xl"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', stiffness: 280, damping: 20 }}
            onClick={e => e.stopPropagation()}
          >
            {/* SUCCESS */}
            {type === 'success' && (
              <>
                <img src={asset('apple.svg')} alt="" className="w-16 h-16 mx-auto mb-3" />
                <h2 className="text-2xl font-bold text-[#1f6e44] mb-2" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  チャレンジ成功！
                </h2>
                <p className="text-[#4a3524]" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  {challenger?.player_name} が勝利点を獲得
                </p>
              </>
            )}

            {/* BOMB HIT */}
            {type === 'bomb' && (
              <>
                <img src={asset('bomb.svg')} alt="" className="w-16 h-16 mx-auto mb-3 animate-bounce" />
                <h2 className="text-2xl font-bold text-[#d53439] mb-2" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  爆弾を踏んだ！
                </h2>
                <p className="text-[#4a3524] mb-3" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  {bombOwner?.player_name} の爆弾に触れてしまった
                </p>
                {lostDisc && (
                  <p className="text-xs text-[rgba(213,52,57,0.70)] mb-4" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                    {challenger?.player_name} はランダムにカードを1枚失う
                  </p>
                )}
                <button
                  onClick={() => fireOnce.current()}
                  className="w-full py-3 border border-[rgba(213,52,57,0.40)] rounded-xl text-[#d53439] text-sm mt-2
                    transition-colors active:bg-[rgba(213,52,57,0.25)] active:text-[#d53439]"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif", touchAction: 'manipulation' }}
                >
                  続ける
                </button>
              </>
            )}

            {/* GAME WIN */}
            {type === 'win' && (
              <>
                <div className="mb-3 flex justify-center" style={{ color: '#e8a81f' }}><Icon name="crown" size={56} /></div>
                <h2 className="text-2xl font-bold text-[#8a6410] mb-2" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  ゲーム勝利！
                </h2>
                <p className="text-[#4a3524] mb-4" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  {challenger?.player_name} が2回のチャレンジに成功した！
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={onClose}
                    className="py-3 bg-[#e8a81f] rounded-xl text-[#4a3524] font-bold"
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                  >
                    BOMBへ戻る
                  </button>
                  <button
                    onClick={onReturnToHub}
                    className="py-3 border border-[rgba(74,53,36,0.32)] rounded-xl text-[#4a3524]"
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                  >
                    ボドゲ広場へ
                  </button>
                </div>
                <NextGames />
              </>
            )}

            {/* GAME LOSE */}
            {type === 'lose' && (
              <>
                {(challenger?.win_count ?? 0) >= 2 ? (
                  <>
                    <div className="mb-3 flex justify-center" style={{ color: '#5c4733' }}><Icon name="down" size={56} /></div>
                    <h2 className="text-2xl font-bold text-[#5c4733] mb-2" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                      敗北
                    </h2>
                    <p className="text-[#4a3524] mb-4" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                      {challenger?.player_name} が2回のチャレンジに成功した
                    </p>
                  </>
                ) : (
                  <>
                    <div className="mb-3 flex justify-center" style={{ color: '#5c4733' }}><Icon name="down" size={56} /></div>
                    <h2 className="text-2xl font-bold text-[#5c4733] mb-2" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                      ゲームオーバー
                    </h2>
                    <p className="text-[#4a3524] mb-4" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                      全てのカードを失ってしまった
                    </p>
                  </>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={onClose}
                    className="py-3 border border-[rgba(74,53,36,0.32)] rounded-xl text-[#4a3524]"
                  >
                    BOMBへ戻る
                  </button>
                  <button
                    onClick={onReturnToHub}
                    className="py-3 border border-[rgba(74,53,36,0.32)] rounded-xl text-[#4a3524]"
                  >
                    ボドゲ広場へ
                  </button>
                </div>
                <NextGames />
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
