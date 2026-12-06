import { useState } from 'react'
import { motion } from 'framer-motion'

interface Props {
  currentHighest: number
  totalDiscs: number
  onBid: (amount: number) => void
  onFold: () => void
  canFold: boolean
  isLoading: boolean
}

export function BidController({ currentHighest, totalDiscs, onBid, onFold, canFold, isLoading }: Props) {
  const [amount, setAmount] = useState(currentHighest + 1)

  const minBid = currentHighest + 1
  const maxBid = totalDiscs

  function decrement() { setAmount(v => Math.max(minBid, v - 1)) }
  function increment() { setAmount(v => Math.min(maxBid, v + 1)) }

  return (
    <div className="bg-[#fff3d6] border border-[rgba(213,52,57,0.30)] rounded-xl px-3 py-2">
      <div className="flex items-center gap-2">
        {/* Current highest */}
        <div className="text-xs text-[#5c4733] whitespace-nowrap" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
          最高: <span className="text-[#8a6410] font-bold">{currentHighest === 0 ? '—' : currentHighest}</span>
        </div>

        <div className="flex-1" />

        {/* Amount picker */}
        <motion.button
          onClick={decrement}
          disabled={amount <= minBid}
          className="w-8 h-8 rounded-full border border-[rgba(74,53,36,0.32)] text-[#4a3524] disabled:opacity-30 text-lg font-bold flex items-center justify-center flex-shrink-0"
          whileTap={{ scale: 0.9 }}
        >−</motion.button>

        <div className="text-center min-w-[52px]">
          <span className="text-[#4a3524] text-2xl font-bold" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>{amount}</span>
          <p className="text-[#5c4733] text-xs leading-none">枚</p>
        </div>

        <motion.button
          onClick={increment}
          disabled={amount >= maxBid}
          className="w-8 h-8 rounded-full border border-[rgba(74,53,36,0.32)] text-[#4a3524] disabled:opacity-30 text-lg font-bold flex items-center justify-center flex-shrink-0"
          whileTap={{ scale: 0.9 }}
        >＋</motion.button>

        <div className="flex-1" />

        {/* Action buttons */}
        <div className="flex gap-1.5">
          {canFold && (
            <motion.button
              onClick={onFold}
              disabled={isLoading}
              className="px-3 py-2 rounded-xl border border-[rgba(74,53,36,0.32)] text-[#4a3524] text-sm disabled:opacity-50"
              whileTap={!isLoading ? { scale: 0.97 } : {}}
              style={{ fontFamily: "'Zen Maru Gothic', sans-serif", touchAction: 'manipulation', pointerEvents: isLoading ? 'none' : 'auto' }}
            >
              パス
            </motion.button>
          )}
          <motion.button
            onClick={() => onBid(amount)}
            disabled={isLoading || amount > maxBid}
            className="px-3 py-2 rounded-xl bg-[#d53439] text-[#fffaf0] font-bold text-sm disabled:opacity-50 shadow-lg shadow-purple-500/20 whitespace-nowrap"
            whileTap={!isLoading ? { scale: 0.97 } : {}}
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif", touchAction: 'manipulation', pointerEvents: isLoading ? 'none' : 'auto' }}
          >
            {amount}枚宣言
          </motion.button>
        </div>
      </div>
    </div>
  )
}
