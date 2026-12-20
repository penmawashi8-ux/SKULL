import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { playButtonPress } from '../lib/sounds'
import { asset } from '../lib/asset'
import { loadCpuGame } from '../lib/cpuSave'
import { useGameStore } from '../store/gameStore'

// 環境変数が無いビルドでも、ハブへ戻れるようにしておく
const HUB_URL = import.meta.env.VITE_BOARD_GAME_HUB_URL || 'https://boardgamecat.com'

// Deterministic floating card data (no Math.random in render)
export function HomeScreen() {
  const navigate = useNavigate()
  const restoreCpuGame = useGameStore(st => st.restoreCpuGame)
  const resumeCpuTurns = useGameStore(st => st.resumeCpuTurns)
  // React の開発時は effect が2回走るので、復元を一度きりにする
  const restoredRef = useRef(false)

  // 途中の CPU対戦が保存してあれば、そのまま続きへ。
  // 「別タブで大きく開く」を押すと新しいタブはここ（ハッシュ無し）に来るので、
  // この入口で拾わないと対戦が最初からになる。
  // やめたとき・終わったときは resetGame が保存を消すため、ここには来ない。
  useEffect(() => {
    if (restoredRef.current) return
    const saved = loadCpuGame()
    if (!saved) return
    restoredRef.current = true
    restoreCpuGame(saved)
    navigate(`/game/${saved.room.room_code}`, { replace: true })
    // 別タブで動いていた CPU の手番はこのタブには引き継がれないので、
    // 相手の番で止まったままにならないよう促しておく。
    void resumeCpuTurns()
  }, [navigate, restoreCpuGame, resumeCpuTurns])

  return (
    <div
      className="flex-1 min-h-0 flex flex-col items-center justify-center relative overflow-hidden"
      style={{ backgroundColor: '#fff3d6',
            backgroundImage: 'radial-gradient(#f1ddae 2.5px, transparent 2.6px)',
            backgroundSize: '18px 18px' }}
    >
      {/* 流れる飾りは外した。絵の地が暗い円で、紙の上では灰色の円盤に見える。
          地の模様は水玉が受け持っているので、役目も重なっていた。 */}

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-6 text-center">
        {/* Bomb icon */}
        <motion.div
          className="w-28 h-28"
          animate={{ rotate: [-3, 3, -3] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <img src={asset('bomb.svg')} alt="BOMB" className="w-full h-full" />
        </motion.div>

        {/* Title */}
        <div data-embed-hide>
          <h1
            className="text-7xl font-black tracking-widest text-[#4a3524]"
            style={{
              letterSpacing: '0.2em',
              textShadow: '4px 4px 0 #ffd277',
            }}
          >
            BOMB
          </h1>
          <p
            className="text-[#5c4733] text-lg mt-2"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            ～ 嘘と駆け引きのカードゲーム ～
          </p>
        </div>

        {/* Decorative divider */}
        <div className="flex items-center gap-3 w-48">
          <div className="flex-1 h-px bg-[rgba(74,53,36,0.25)]" />
          <div className="flex-1 h-px bg-[rgba(74,53,36,0.25)]" />
        </div>

        {/* Start button */}
        <motion.button
          onClick={() => { playButtonPress(); navigate('/menu') }}
          className="px-10 py-4 rounded-2xl text-xl font-bold text-[#fffaf0] relative overflow-hidden"
          style={{
            background: '#d53439',
            boxShadow: '4px 4px 0 #4a3524',
            border: '2.5px solid #4a3524',
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
        >
          ゲームを始める
        </motion.button>

        <p
          className="text-[#5c4733] text-sm"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
        >
          3〜6人 • スマートフォン対応
        </p>

        {/* ボドゲ広場へ。記事の中（iframe）で開かれていても親ごと移動させたいので _top */}
        <a
          href={HUB_URL}
          target="_top"
          className="text-[#5c4733] text-xs underline underline-offset-4"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
        >
          ← ボドゲ広場へもどる
        </a>
      </div>
    </div>
  )
}
