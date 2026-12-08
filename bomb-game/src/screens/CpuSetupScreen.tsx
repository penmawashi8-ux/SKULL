import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '../store/gameStore'
import { nameError } from '../lib/ngName'

const RANDOM_NAMES = ['騎士', '魔法使い', '盗賊', '詩人', '商人', '旅人', '冒険者', '忍者', '吟遊詩人', '錬金術師']

const DIFFICULTIES = [
  { value: 'easy',   label: 'かんたん', sub: '初心者向け',   color: 'border-[#2e9e62] text-[#1f6e44]' },
  { value: 'normal', label: 'ふつう',   sub: 'バランス良い', color: 'border-[#3069ac] text-[#2a5c96]'    },
  { value: 'hard',   label: 'むずかしい', sub: '上級者向け', color: 'border-[#d53439] text-[#d53439]'      },
]

export function CpuSetupScreen() {
  const navigate = useNavigate()
  const { startCpuGame, isLoading, error } = useGameStore()

  const [defaultName]              = useState(() => RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)])
  const [name, setName]           = useState('')
  const [cpuCount, setCpuCount]   = useState(2)
  const [difficulty, setDifficulty] = useState('normal')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 下ネタの名前は、ほかの人の画面にそのまま出てしまうので入力の時点で止める
  const nameNg = nameError(name)

  async function handleStart() {
    if (nameNg) return
    if (isSubmitting || isLoading) return
    setIsSubmitting(true)
    try {
      await startCpuGame(name.trim() || defaultName, cpuCount, difficulty)
      const room = useGameStore.getState().room
      if (room) navigate(`/game/${room.room_code}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="flex-1 min-h-0 flex flex-col"
      style={{ backgroundColor: '#fff3d6',
            backgroundImage: 'radial-gradient(#f1ddae 2.5px, transparent 2.6px)',
            backgroundSize: '18px 18px' }}
    >
      {/* Header */}
      <div className="flex-shrink-0 flex items-center gap-3 px-4 pt-6 pb-4">
        <button
          onClick={() => navigate('/menu')}
          className="text-[#5c4733] hover:text-[#4a3524] transition-colors text-sm"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
        >
          ← 戻る
        </button>
        <h1 className="text-xl font-bold text-[#4a3524]" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
          CPU対戦設定
        </h1>
      </div>

      {/* Scrollable settings */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 pt-2 pb-4 flex flex-col gap-6">
        {/* Player name */}
        <div>
          <label
            className="block text-[#5c4733] text-sm mb-2"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            あなたの名前
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={12}
            placeholder={defaultName}
            className="w-full px-4 py-3 rounded-xl bg-[rgba(74,53,36,0.03)] border border-[rgba(74,53,36,0.16)] text-[#4a3524] placeholder-white/20 focus:outline-none focus:border-[rgba(213,52,57,0.60)] text-lg"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          />
        </div>

        {/* CPU count */}
        <div>
          <label
            className="block text-[#5c4733] text-sm mb-3"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            CPU人数　<span className="text-[#4a3524] font-bold text-base">{cpuCount} 人</span>
          </label>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setCpuCount(v => Math.max(1, v - 1))}
              disabled={cpuCount <= 1}
              className="w-10 h-10 rounded-full border border-[rgba(74,53,36,0.32)] text-[#4a3524] text-xl disabled:opacity-30 flex items-center justify-center active:scale-90 transition-transform"
            >
              −
            </button>
            <div className="flex-1 flex justify-center gap-2">
              {Array.from({ length: 5 }, (_, i) => i + 1).map(n => (
                <button
                  key={n}
                  onClick={() => setCpuCount(n)}
                  className={`w-9 h-9 rounded-lg text-sm font-bold border transition-all active:scale-90 ${
                    cpuCount === n
                      ? 'bg-[#d53439] border-[#4a3524] text-[#fffaf0]'
                      : 'bg-[#fffaf0] border-[rgba(74,53,36,0.35)] text-[#4a3524]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCpuCount(v => Math.min(5, v + 1))}
              disabled={cpuCount >= 5}
              className="w-10 h-10 rounded-full border border-[rgba(74,53,36,0.32)] text-[#4a3524] text-xl disabled:opacity-30 flex items-center justify-center active:scale-90 transition-transform"
            >
              ＋
            </button>
          </div>
          <p className="text-[#5c4733] text-xs text-center mt-2" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            合計 {cpuCount + 1} 人でプレイ
          </p>
        </div>

        {/* Difficulty */}
        <div>
          <label
            className="block text-[#5c4733] text-sm mb-3"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            難易度
          </label>
          <div className="flex flex-col gap-2">
            {DIFFICULTIES.map(d => (
              <button
                key={d.value}
                onClick={() => setDifficulty(d.value)}
                className={`w-full p-4 rounded-xl border-2 text-left transition-all active:scale-[0.98] ${
                  difficulty === d.value
                    ? `${d.color} bg-[rgba(74,53,36,0.03)]`
                    : 'border-[rgba(74,53,36,0.16)] text-[#5c4733] bg-transparent'
                }`}
              >
                <span
                  className="font-bold text-base block"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                >
                  {d.label}
                </span>
                <span
                  className="text-xs opacity-70"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                >
                  {d.sub}
                </span>
              </button>
            ))}
          </div>
        </div>

        {nameNg && (
          <p className="text-[#d53439] text-sm text-center" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            {nameNg}
          </p>
        )}

        {error && (
          <p className="text-[#d53439] text-sm text-center" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            {error}
          </p>
        )}
      </div>

      {/* Start button — always visible at bottom */}
      <div
        className="flex-shrink-0 px-6 pt-3 pb-6"
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        <button
          onClick={handleStart}
          disabled={isLoading || isSubmitting || !!nameNg}
          className="w-full py-4 rounded-2xl text-[#fffaf0] text-xl font-bold disabled:opacity-40 active:scale-[0.97] transition-transform"
          style={{
            background: '#d53439',
            boxShadow: '3px 3px 0 #4a3524',
          }}
        >
          {isLoading || isSubmitting ? '起動中...' : 'ゲーム開始'}
        </button>
      </div>
    </div>
  )
}
