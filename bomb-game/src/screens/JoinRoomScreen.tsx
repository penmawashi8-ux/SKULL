import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '../store/gameStore'
import { nameError } from '../lib/ngName'

const RANDOM_NAMES = ['騎士', '魔法使い', '盗賊', '詩人', '商人', '旅人', '冒険者', '忍者', '吟遊詩人', '錬金術師']

export function JoinRoomScreen() {
  const navigate  = useNavigate()
  const { joinRoom, isLoading, error } = useGameStore()

  const [defaultName]       = useState(() => RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)])
  const [name, setName]     = useState('')
  const [code, setCode]     = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const joiningRef = useRef(false)

  function handleCodeChange(raw: string) {
    const filtered = raw.replace(/[^a-zA-Z0-9]/g, '')
    const base = code.length > 0 ? code : filtered
    if (base.length === 0) { setCode(''); return }
    const isDigits = /^\d/.test(base)
    const cleaned = isDigits
      ? filtered.replace(/[^0-9]/g, '')
      : filtered.replace(/[^a-zA-Z]/g, '')
    setCode(cleaned.slice(0, 6))
  }

  // 下ネタの名前は、ほかの人の画面にそのまま出てしまうので入力の時点で止める
  const nameNg = nameError(name)

  async function handleJoin() {
    if (nameNg) return
    if (code.length !== 6 || joiningRef.current || isSubmitting || isLoading) return
    joiningRef.current = true
    setIsSubmitting(true)
    try {
      await joinRoom(code.toUpperCase(), name.trim() || defaultName)
      if (!useGameStore.getState().error) {
        navigate(`/room/${code.toUpperCase()}`)
      }
    } catch {
      // わけは store の error に入っていて、画面に出る
    } finally {
      joiningRef.current = false
      setIsSubmitting(false)
    }
  }

  const isReady = code.length === 6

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
          ルームに参加
        </h1>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 pt-6 pb-4 flex flex-col gap-6">
        {/* Name */}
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

        {/* Room code */}
        <div>
          <label
            className="block text-[#5c4733] text-sm mb-2"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            ルームコード（英字6文字 または 数字6桁）
          </label>
          <input
            type="text"
            value={code}
            onChange={e => handleCodeChange(e.target.value)}
            placeholder="ABCDEF / 123456"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full px-4 py-4 rounded-xl bg-[rgba(74,53,36,0.03)] border border-[rgba(74,53,36,0.16)] text-[#4a3524] placeholder-white/20 focus:outline-none focus:border-[rgba(213,52,57,0.60)] text-center text-3xl tracking-[0.3em] font-bold"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif", textTransform: 'uppercase' }}
          />
          <div className="flex justify-center gap-2 mt-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full transition-all duration-200 ${
                  i < code.length ? 'bg-[#d53439] scale-125' : 'bg-[rgba(74,53,36,0.07)]'
                }`}
              />
            ))}
          </div>
        </div>

        {nameNg && (
          <p className="text-[#d53439] text-sm text-center" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            {nameNg}
          </p>
        )}

        {error && (
          <p
            className="text-[#d53439] text-sm text-center bg-[rgba(213,52,57,0.30)] border border-[rgba(213,52,57,0.20)] rounded-xl py-3 px-4"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            {error}
          </p>
        )}
      </div>

      {/* Join button */}
      <div
        className="flex-shrink-0 px-6 pt-3 pb-6"
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        <button
          onClick={handleJoin}
          disabled={isLoading || isSubmitting || !isReady || !!nameNg}
          className="w-full py-4 rounded-2xl text-[#4a3524] text-xl font-bold disabled:opacity-40 active:scale-[0.97] transition-transform"
          style={{
            background: '#d53439',
            boxShadow: isReady ? '3px 3px 0 #4a3524' : 'none',
            touchAction: 'manipulation',
            pointerEvents: (isLoading || isSubmitting) ? 'none' : 'auto',
          }}
        >
          {isLoading || isSubmitting ? '参加中...' : '参加する'}
        </button>
      </div>
    </div>
  )
}
