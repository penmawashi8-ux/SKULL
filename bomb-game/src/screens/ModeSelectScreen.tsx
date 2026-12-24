import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { playButtonPress } from '../lib/sounds'
import { RulesSheet } from '../components/RulesSheet'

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
    sub: '友達と・だれかと',
    path: null,
    fill: 'bg-[#d53439]',
    on: 'text-[#fffaf0]',
  },
  {
    label: 'あそびかた',
    sub: 'BOMBのあそびかた',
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
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => { playButtonPress(); navigate('/online/create') }}
              className="flex-1 py-3 rounded-xl bg-[rgba(213,52,57,0.60)] border border-[rgba(213,52,57,0.30)] text-[#4a3524] text-sm font-semibold active:scale-[0.97] transition-transform"
              style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
            >
              ルームを作る
            </button>
            <button
              onClick={() => { playButtonPress(); navigate('/online/join') }}
              className="flex-1 py-3 rounded-xl bg-[rgba(213,52,57,0.60)] border border-[rgba(213,52,57,0.30)] text-[#4a3524] text-sm font-semibold active:scale-[0.97] transition-transform"
              style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
            >
              コードで入る
            </button>
            <button
              onClick={() => { playButtonPress(); navigate('/online/quick') }}
              className="flex-1 py-3 rounded-xl bg-[rgba(213,52,57,0.60)] border border-[rgba(213,52,57,0.30)] text-[#4a3524] text-sm font-semibold active:scale-[0.97] transition-transform"
              style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
            >
              だれかと遊ぶ
            </button>
          </div>
        )}
      </div>

      <RulesSheet open={showRules} onClose={() => setShowRules(false)} />
    </div>
  )
}
