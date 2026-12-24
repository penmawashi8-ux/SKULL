import { copyText } from '../lib/copyText'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '../store/gameStore'
import { nameError } from '../lib/ngName'
import { Icon } from '../components/Icon'

const RANDOM_NAMES = ['騎士', '魔法使い', '盗賊', '詩人', '商人', '旅人', '冒険者', '忍者', '吟遊詩人', '錬金術師']

export function CreateRoomScreen() {
  const navigate = useNavigate()
  const { createRoom, isLoading, error } = useGameStore()

  const [defaultName]              = useState(() => RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)])
  const [name, setName]           = useState('')
  const [maxPlayers, setMaxPlayers] = useState(4)
  const [usePassword, setUsePassword] = useState(false)
  const [password, setPassword]   = useState('')
  const [roomCode, setRoomCode]   = useState<string | null>(null)
  const [copied, setCopied]       = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 下ネタの名前は、ほかの人の画面にそのまま出てしまうので入力の時点で止める
  const nameNg = nameError(name)

  async function handleCreate() {
    if (nameNg) return
    if (isSubmitting || isLoading) return
    setIsSubmitting(true)
    try {
      const pw = usePassword && password.trim() ? password.trim() : undefined
      const code = await createRoom(name.trim() || defaultName, maxPlayers, pw)
      setRoomCode(code)
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleCopy() {
    if (!roomCode) return
    void copyText(roomCode).then(ok => {
      if (!ok) return
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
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
          ルームを作成
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col px-6 pt-4 pb-8 gap-6">
        {!roomCode ? (
          /* Form */
          <div className="flex flex-col gap-6">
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

            {/* Max players */}
            <div>
              <label
                className="block text-[#5c4733] text-sm mb-3"
                style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
              >
                最大人数　<span className="text-[#4a3524] font-bold text-base">{maxPlayers} 人</span>
              </label>
              <div className="flex gap-2">
                {[3, 4, 5, 6].map(n => (
                  <button
                    key={n}
                    onClick={() => setMaxPlayers(n)}
                    className={`flex-1 py-3 rounded-xl border-2 font-bold transition-all active:scale-95 ${
                      maxPlayers === n
                        ? 'border-[#d53439] text-[#d53439] bg-[rgba(213,52,57,0.40)]'
                        : 'border-[rgba(74,53,36,0.16)] text-[#5c4733] bg-transparent'
                    }`}
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Password */}
            <div>
              <button
                onClick={() => { setUsePassword(v => !v); setPassword('') }}
                className="flex items-center gap-2 text-[#5c4733] text-sm"
                style={{ fontFamily: "'Zen Maru Gothic', sans-serif", touchAction: 'manipulation' }}
              >
                <span
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                    usePassword ? 'border-[#d53439] bg-[rgba(213,52,57,0.60)]' : 'border-[rgba(74,53,36,0.32)] bg-transparent'
                  }`}
                >
                  {usePassword && <span className="text-[#d53439]"><Icon name="check" size={13} /></span>}
                </span>
                パスワードを設定する
              </button>
              {usePassword && (
                <input
                  type="text"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  maxLength={20}
                  placeholder="パスワードを入力"
                  autoComplete="off"
                  className="mt-3 w-full px-4 py-3 rounded-xl bg-[rgba(74,53,36,0.03)] border border-[rgba(74,53,36,0.16)] text-[#4a3524] placeholder-white/20 focus:outline-none focus:border-[rgba(213,52,57,0.60)] text-lg"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                />
              )}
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

            <button
              onClick={handleCreate}
              disabled={isLoading || isSubmitting || !!nameNg}
              className="w-full py-4 rounded-2xl text-[#4a3524] text-xl font-bold disabled:opacity-40 mt-4 active:scale-[0.97] transition-transform"
              style={{
                background: '#d53439',
                boxShadow: '3px 3px 0 #4a3524',
              }}
            >
              {isLoading || isSubmitting ? '作成中...' : 'ルームを作成'}
            </button>
          </div>
        ) : (
          /* Room created */
          <div className="flex flex-col items-center gap-6 pt-8">
            <p className="text-[#5c4733] text-sm" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
              ルームが作成されました
            </p>

            <div
              className="relative w-full py-8 rounded-2xl flex flex-col items-center gap-2"
              style={{
                background: '#f3d8d9',
                border: '2.5px solid #4a3524',
              }}
            >
              <p className="text-[#5c4733] text-xs tracking-widest" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                ROOM CODE
              </p>
              <p
                className="text-5xl font-bold text-[#4a3524] tracking-[0.2em]"
                style={{
                }}
              >
                {roomCode}
              </p>
              <p className="text-[#5c4733] text-xs" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                友達にこのコードを教えてください
              </p>
            </div>

            <button
              onClick={handleCopy}
              className="w-full py-3 rounded-xl border border-[rgba(74,53,36,0.32)] text-[#4a3524] text-sm flex items-center justify-center gap-2 active:scale-[0.97] transition-transform"
              style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
            >
              {copied ? 'コピーしました' : 'コードをコピー'}
            </button>

            <button
              onClick={() => navigate(`/room/${roomCode}`)}
              className="w-full py-4 rounded-2xl text-[#4a3524] text-xl font-bold active:scale-[0.97] transition-transform"
              style={{
                background: '#d53439',
                boxShadow: '3px 3px 0 #4a3524',
              }}
            >
              ロビーへ進む →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
