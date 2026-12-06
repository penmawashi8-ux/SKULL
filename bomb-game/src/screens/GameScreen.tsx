import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useGameStore } from '../store/gameStore'
import { GameBoard } from '../components/GameBoard'

// 既定値は公開ドメイン。以前は bodoge-hub.vercel.app を指しており、
// 環境変数が無いビルドでは「ボドゲ広場に戻る」が別のURLへ飛んでいた。
const BOARD_GAME_HUB_URL = import.meta.env.VITE_BOARD_GAME_HUB_URL || 'https://boardgamecat.com'

export function GameScreen() {
  const { roomCode } = useParams<{ roomCode: string }>()
  const navigate = useNavigate()
  const { room, gameState, isCpuGame, subscribeToRoom, unsubscribeFromRoom, isLoading } = useGameStore()

  useEffect(() => {
    // Online game: re-subscribe (or start subscription if coming from refresh)
    if (!isCpuGame && room) {
      subscribeToRoom(roomCode ?? '')
    }
    return () => {
      if (!isCpuGame) unsubscribeFromRoom()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCpuGame, room?.id])

  // Redirect home if no game data (e.g. page refresh mid-game)
  useEffect(() => {
    if (!isLoading && !room && !gameState) {
      navigate('/', { replace: true })
    }
  }, [room, gameState, isLoading, navigate])

  if (!room || !gameState) {
    return (
      <div
        className="flex-1 flex items-center justify-center"
        style={{ background: '#0e1023' }}
      >
        <p className="text-[#5c4733]" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
          読み込み中...
        </p>
      </div>
    )
  }

  return (
    <GameBoard
      onGameEnd={() => navigate('/', { replace: true })}
      onReturnToHub={() => { window.location.href = BOARD_GAME_HUB_URL }}
    />
  )
}
