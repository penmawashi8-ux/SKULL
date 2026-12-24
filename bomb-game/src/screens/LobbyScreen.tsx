import { copyText } from '../lib/copyText'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate, useParams } from 'react-router-dom'
import { useGameStore } from '../store/gameStore'
import { playButtonPress } from '../lib/sounds'

const COLOR_DOT: Record<string, string> = {
  red:    'bg-[#d53439]',
  blue:   'bg-[#3069ac]',
  green:  'bg-[#2e9e62]',
  yellow: 'bg-[#e8c020]',
  purple: 'bg-[#d53439]',
  pink:   'bg-[#d1689a]',
}

export function LobbyScreen() {
  const { roomCode } = useParams<{ roomCode: string }>()
  const navigate = useNavigate()
  const {
    room, players, sessionId, isLoading, error,
    subscribeToRoom, unsubscribeFromRoom, startGame, addCpuPlayer,
  } = useGameStore()

  const [copied, setCopied] = useState(false)
  const [isStarting, setIsStarting] = useState(false)
  const startingRef = useRef(false)

  const isHost = room?.host_id === sessionId
  const emptySlots = room ? Math.max(0, room.max_players - players.length) : 0

  // Subscribe for realtime updates
  useEffect(() => {
    if (!room) {
      navigate('/')
      return
    }
    subscribeToRoom(roomCode ?? '')
    return () => { /* keep subscription alive when navigating to game */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.id])

  // Auto-navigate when host starts the game (works for both host and guest)
  useEffect(() => {
    if (room?.status === 'playing' && roomCode) {
      navigate(`/game/${roomCode}`)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.status])

  async function handleStart() {
    if (startingRef.current) return
    startingRef.current = true
    flushSync(() => setIsStarting(true))
    playButtonPress()
    try {
      // Fill empty slots with CPUs before starting
      const currentRoom = useGameStore.getState().room
      const currentPlayers = useGameStore.getState().players
      const slots = currentRoom ? Math.max(0, currentRoom.max_players - currentPlayers.length) : 0
      for (let i = 0; i < slots; i++) {
        await addCpuPlayer()
      }
      await startGame()
      if (!useGameStore.getState().error) {
        navigate(`/game/${roomCode}`)
      }
    } finally {
      startingRef.current = false
      setIsStarting(false)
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

  if (!room) return null

  return (
    <div
      className="flex-1 min-h-0 flex flex-col"
      style={{ backgroundColor: '#fff3d6',
            backgroundImage: 'radial-gradient(#f1ddae 2.5px, transparent 2.6px)',
            backgroundSize: '18px 18px' }}
    >
      {/* Header */}
      <div className="px-4 pt-6 pb-3">
        <button
          onClick={() => { unsubscribeFromRoom(); navigate('/menu') }}
          className="text-[#5c4733] hover:text-[#4a3524] transition-colors text-sm mb-3"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
        >
          ← 退出
        </button>
        <h1 className="text-xl font-bold text-[#4a3524]" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
          待機ロビー
        </h1>
      </div>

      {/* Room code card */}
      <div className="px-6 mb-3">
        <div
          className="rounded-2xl px-6 py-3 text-center"
          style={{
            background: '#f3d8d9',
            border: '2.5px solid #4a3524',
          }}
        >
          <p className="text-[#5c4733] text-xs tracking-widest mb-0.5" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            ROOM CODE
          </p>
          <p
            className="text-4xl font-bold text-[#4a3524] tracking-[0.25em] mb-2"
            style={{
            }}
          >
            {roomCode}
          </p>
          <button
            onClick={handleCopy}
            className="text-[rgba(213,52,57,0.70)] text-sm flex items-center gap-1.5 mx-auto active:scale-95 transition-transform"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            {copied ? 'コピーしました' : 'コードをコピー'}
          </button>
        </div>
      </div>

      {/* Players list */}
      <div className="flex-1 overflow-y-auto px-6 min-h-0">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[#5c4733] text-sm" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            参加者
          </p>
          <p className="text-[#5c4733] text-xs" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            {players.length} / {room.max_players}
          </p>
        </div>

        <div className="space-y-2">
          {players.map((player) => (
            <div
              key={player.id}
              className="flex items-center gap-3 bg-[rgba(74,53,36,0.03)] border border-[rgba(74,53,36,0.16)] rounded-xl px-4 py-3"
            >
              <span
                className={`w-3 h-3 rounded-full flex-shrink-0 ${COLOR_DOT[player.player_color] ?? 'bg-[#fffaf0]'}`}
              />
              <span
                className="text-[#4a3524] font-medium flex-1"
                style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
              >
                {player.player_name}
              </span>
              {player.session_id === sessionId && (
                <span className="text-[rgba(213,52,57,0.60)] text-xs" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  あなた
                </span>
              )}
              {room.host_id === sessionId && player.session_id === sessionId && (
                <span className="text-[rgba(232,168,31,0.70)] text-xs ml-1" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  HOST
                </span>
              )}
            </div>
          ))}

          {/* Empty slots — CPU will be auto-added on start */}
          {Array.from({ length: emptySlots }, (_, i) => (
            <div
              key={`empty-${i}`}
              className="flex items-center gap-3 border border-dashed border-[rgba(74,53,36,0.16)] rounded-xl px-4 py-3"
            >
              <span className="w-3 h-3 rounded-full border border-[rgba(74,53,36,0.32)]" />
              <span className="text-[#5c4733] text-sm flex-1" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                {isStarting ? `CPU ${players.length + i + 1} を追加中...` : '参加待ち / CPU'}
              </span>
            </div>
          ))}
        </div>

        {/* Status text */}
        <p
          className="text-center text-[#5c4733] text-sm mt-6"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
        >
          {isHost
            ? emptySlots > 0
              ? `空き${emptySlots}枠はCPUで埋めてスタート`
              : '「ゲーム開始」ボタンを押してください'
            : 'ホストがゲームを開始するまでお待ちください'}
        </p>
      </div>

      {/* Footer: start button (host only) */}
      <div
        className="flex-shrink-0 px-6 pt-3 pb-6"
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        {error && (
          <p className="text-[#d53439] text-sm text-center mb-3" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            {error}
          </p>
        )}

        {isHost ? (
          <button
            onClick={handleStart}
            disabled={isStarting || isLoading}
            className="w-full py-4 rounded-2xl text-[#4a3524] text-xl font-bold disabled:opacity-60 active:scale-[0.97] transition-transform"
            style={{
              background: '#d53439',
              boxShadow: '3px 3px 0 #4a3524',
            }}
          >
            {isStarting ? '準備中...' : 'ゲーム開始'}
          </button>
        ) : (
          <div
            className="w-full py-4 rounded-2xl text-center text-[#5c4733] text-sm border border-[rgba(74,53,36,0.14)]"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            ホストによる開始を待機中...
          </div>
        )}
      </div>
    </div>
  )
}
