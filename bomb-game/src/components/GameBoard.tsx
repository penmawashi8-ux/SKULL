import { useState, useCallback, useRef, useEffect } from 'react'
import { flushSync } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import { PlayerCard } from './PlayerCard'
import { BidController } from './BidController'
import { ActionLog } from './ActionLog'
import { ResultModal } from './ResultModal'
import { canFold, getTotalDiscsInPlay, getWinner } from '../lib/gameEngine'
import { playFlowerFlip, playBombFlip, playCardPlace, playSuccess, playFailure, playBid, playFold } from '../lib/sounds'
import type { LogEntry } from './ActionLog'
import type { Player, PlacedDisc } from '../types/game'
import { tellResult } from '../lib/tellResult'
import { asset } from '../lib/asset'
import { Icon } from './Icon'
import { RulesSheet } from './RulesSheet'

const PHASE_LABEL: Record<string, string> = {
  place: '配置',
  bid:   '入札',
  flip:  'めくり',
}

const TURN_TIME_LIMIT_SEC = 30

interface Props {
  onGameEnd?: () => void
  onReturnToHub?: () => void
}

// ── TurnTimer ────────────────────────────────────────────────────────────────
function TurnTimer({ timeLeft }: { timeLeft: number }) {
  const radius = 18
  const circumference = 2 * Math.PI * radius
  const progress = timeLeft / TURN_TIME_LIMIT_SEC
  const dashOffset = circumference * (1 - progress)
  const isUrgent = timeLeft <= 10

  return (
    <div className={`relative w-12 h-12 flex items-center justify-center ${isUrgent ? 'animate-pulse' : ''}`}>
      <svg className="absolute inset-0 -rotate-90" width="48" height="48" viewBox="0 0 48 48">
        <circle cx="24" cy="24" r={radius} fill="none" stroke="rgba(74,53,36,0.18)" strokeWidth="3" />
        <circle
          cx="24" cy="24" r={radius}
          fill="none"
          stroke={isUrgent ? '#d53439' : '#4a3524'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.3s' }}
        />
      </svg>
      <span
        className={`text-sm font-bold z-10 ${isUrgent ? 'text-[#d53439]' : 'text-[#4a3524]'}`}
        style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
      >
        {timeLeft}
      </span>
    </div>
  )
}

// ── TimeoutToast ─────────────────────────────────────────────────────────────
function TimeoutToast({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed left-1/2 -translate-x-1/2 z-50 bg-[rgba(213,52,57,0.90)] border border-[rgba(213,52,57,0.50)] backdrop-blur-sm px-4 py-2 rounded-xl text-sm text-[#d53439] shadow-xl"
          style={{ top: 'calc(env(safe-area-inset-top) + 56px)', fontFamily: "'Zen Maru Gothic', sans-serif" }}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
        >
          時間切れ。ランダムに行動しました
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function GameBoard({ onGameEnd, onReturnToHub }: Props) {
  const {
    room, players, gameState, myDiscs, publicDiscs,
    sessionId, isLoading, placeDisc, placeBid, fold, flipDisc,
    advanceAfterChallenge, resetGame, resumeCpuTurns, _foldedPlayerIds, _permCards, _cpuLog,
    sendEmote,
  } = useGameStore()

  const actionLockRef = useRef(false)
  const placedRef = useRef(false)
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const autoActedRef = useRef(false)

  const [isActing, setIsActing] = useState(false)
  const [hasPlacedThisTurn, setHasPlacedThisTurn] = useState(false)
  const [log, setLog] = useState<LogEntry[]>([])
  // nonce は「何回目の表示か」。ResultModal の二重発火よけが
  // これを見て判断するので、開くたびに必ず増やすこと。
  const modalNonceRef = useRef(0)
  const [modal, setModal] = useState<{
    show: boolean
    type: 'success' | 'bomb' | 'win' | 'lose' | null
    nonce: number
    challenger?: Player
    bombOwner?: Player
    lostDisc?: PlacedDisc
  }>({ show: false, type: null, nonce: 0 })
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  // あそびかた。対局中でも読めるように、ヘッダーの「？」から開く
  const [showRules, setShowRules] = useState(false)
  const [timeLeft, setTimeLeft] = useState(TURN_TIME_LIMIT_SEC)
  const [showTimeoutToast, setShowTimeoutToast] = useState(false)
  const [emoteCooldown, setEmoteCooldown] = useState(false)
  const emoteCooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [displayedEmote, setDisplayedEmote] = useState<{ playerId: string; type: string; sentAt: string } | null>(null)
  const emoteDisplayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const myPlayer = players.find(p => p.session_id === sessionId)
  const otherPlayers = players
    .filter(p => p.session_id !== sessionId)
    .sort((a, b) => a.seat_order - b.seat_order)
  const isMyTurn = gameState?.current_player_id === myPlayer?.id
  const phase = gameState?.phase ?? 'place'
  const round = gameState?.round_number ?? 1
  const highestBid = gameState?.highest_bid ?? 0
  const challengerId = gameState?.highest_bidder_id ?? null
  const isChallenger = myPlayer?.id === challengerId
  const totalDiscs = getTotalDiscsInPlay(players, publicDiscs, round)
  const allPlaced = players.filter(p => !p.is_eliminated).every(p =>
    publicDiscs.some(d => d.player_id === p.id && d.round_number === round)
  )
  const iHaveFolded = !!myPlayer && _foldedPlayerIds.includes(myPlayer.id)

  function addLog(message: string, type: LogEntry['type']) {
    setLog(prev => [
      { id: crypto.randomUUID(), message, type, timestamp: Date.now() },
      ...prev,
    ].slice(0, 20))
  }

  useEffect(() => {
    setHasPlacedThisTurn(false)
    // 札が残っているのが自分だけだと同じ人の番が続くので、手番の開始時刻も見る
  }, [gameState?.current_player_id, gameState?.round_number, gameState?.phase, gameState?.turn_started_at])

  useEffect(() => {
    if (!_cpuLog) return
    addLog(_cpuLog.message, _cpuLog.type)
    if (_cpuLog.type === 'place') playCardPlace()
    else if (_cpuLog.type === 'bid') playBid()
    else if (_cpuLog.type === 'fold') playFold()
    else if (_cpuLog.type === 'flip') playFlowerFlip()
    else if (_cpuLog.type === 'result') {
      if (_cpuLog.message.includes('爆弾')) playFailure()
      else if (_cpuLog.message.includes('成功')) playSuccess()
    }
  }, [_cpuLog?.id])

  // Re-trigger CPU turns when page comes back from background
  useEffect(() => {
    function handleVisibility() {
      if (!document.hidden) resumeCpuTurns()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [resumeCpuTurns])

  // Release place-action lock once the turn or phase moves away from place
  useEffect(() => {
    if (placedRef.current && (!isMyTurn || phase !== 'place')) {
      placedRef.current = false
      actionLockRef.current = false
      setIsActing(false)
    }
  }, [isMyTurn, phase])

  // Detect win/loss and show modal
  useEffect(() => {
    if (!gameState || modal.show) return
    const winner = getWinner(players)
    if (!winner) return
    if (winner.session_id === sessionId) {
      setModal({ show: true, type: 'win', nonce: ++modalNonceRef.current, challenger: winner })
    } else {
      setModal({ show: true, type: 'lose', nonce: ++modalNonceRef.current, challenger: winner })
    }
  }, [players, modal.show])

  // 「あなたの記録」に数えてもらう。1局に1回だけ
  const toldRef = useRef(false)
  const isCpuGame = useGameStore(s => s.isCpuGame)
  const cpuDifficulty = useGameStore(s => s.cpuDifficulty)
  useEffect(() => {
    if (!modal.show) { if (!getWinner(players)) toldRef.current = false; return }
    if ((modal.type !== 'win' && modal.type !== 'lose') || toldRef.current) return
    toldRef.current = true
    const level = { easy: 1, normal: 1, hard: 2 }[cpuDifficulty]
    // 読み直すと結果の画面も戻ってくるので、最後の手番の時刻で同じ対局かを見分ける
    const key = gameState ? `${gameState.room_id}:${gameState.turn_started_at}` : ''
    tellResult(key, modal.type === 'win' ? 'w' : 'l', isCpuGame ? 'cpu' : 'online', level)
  }, [modal.show, modal.type, players, isCpuGame, cpuDifficulty, gameState])

  // ── Turn timer ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isMyTurn || (phase === 'flip' && !isChallenger) || modal.show) {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
      setTimeLeft(TURN_TIME_LIMIT_SEC)
      autoActedRef.current = false
      return
    }

    autoActedRef.current = false

    const startTime = gameState?.turn_started_at
      ? new Date(gameState.turn_started_at).getTime()
      : Date.now()

    const tick = () => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000)
      const remaining = Math.max(0, TURN_TIME_LIMIT_SEC - elapsed)
      setTimeLeft(remaining)
      if (remaining === 0 && !autoActedRef.current) {
        autoActedRef.current = true
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current)
          timerIntervalRef.current = null
        }
        triggerAutoAction()
      }
    }

    tick()
    timerIntervalRef.current = setInterval(tick, 1000)

    // ページ復帰時にタイマーが止まっていたら再評価
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        // autoActedRef は意図的にリセットしない:
        // バックグラウンド中に自動行動済みの手番で二重実行されるのを防ぐ
        tick()
        if (!timerIntervalRef.current) {
          timerIntervalRef.current = setInterval(tick, 1000)
        }
      }
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState?.current_player_id, gameState?.turn_started_at, isMyTurn, phase, modal.show])

  const handlePlaceFlower = useCallback(async () => {
    if (actionLockRef.current) return
    actionLockRef.current = true
    placedRef.current = true
    try {
      flushSync(() => { setIsActing(true); setHasPlacedThisTurn(true) })
      playCardPlace()
      await placeDisc('flower')
      addLog(`${myPlayer?.player_name} がりんごを置いた`, 'place')
    } finally {
      placedRef.current = false
      actionLockRef.current = false
      setIsActing(false)
    }
  }, [placeDisc, myPlayer])

  const handlePlaceBomb = useCallback(async () => {
    if (actionLockRef.current) return
    actionLockRef.current = true
    placedRef.current = true
    try {
      flushSync(() => { setIsActing(true); setHasPlacedThisTurn(true) })
      playCardPlace()
      await placeDisc('bomb')
      addLog(`${myPlayer?.player_name} がカードを置いた`, 'place')
    } finally {
      placedRef.current = false
      actionLockRef.current = false
      setIsActing(false)
    }
  }, [placeDisc, myPlayer])

  const handleBid = useCallback(async (amount: number) => {
    if (actionLockRef.current) return
    actionLockRef.current = true
    try {
      flushSync(() => { setIsActing(true); setHasPlacedThisTurn(true) })
      playBid()
      await placeBid(amount)
      addLog(`${myPlayer?.player_name} が ${amount} 枚と宣言`, 'bid')
    } finally {
      actionLockRef.current = false
      setIsActing(false)
    }
  }, [placeBid, myPlayer])

  const handleFold = useCallback(async () => {
    if (actionLockRef.current) return
    actionLockRef.current = true
    try {
      flushSync(() => { setIsActing(true); setHasPlacedThisTurn(true) })
      playFold()
      await fold()
      addLog(`${myPlayer?.player_name} がパス`, 'fold')
    } finally {
      actionLockRef.current = false
      setIsActing(false)
    }
  }, [fold, myPlayer])

  // ── Auto-action on timeout ────────────────────────────────────────────────
  const handleFlip = useCallback(async (discId: string) => {
    if (!myPlayer || !gameState) return
    if (actionLockRef.current) return
    actionLockRef.current = true
    setIsActing(true)

    const disc = [...myDiscs, ...publicDiscs].find(d => d.id === discId)
    const owner = players.find(p => disc && p.id === disc.player_id)

    const realType = await flipDisc(discId)
    const freshState = useGameStore.getState()
    const freshFlipCount = freshState.gameState?.flip_count ?? 0
    const freshHighestBid = freshState.gameState?.highest_bid ?? highestBid

    if (realType === 'bomb') {
      playBombFlip()
      playFailure()
      addLog(`爆弾 ${myPlayer.player_name} が ${owner?.player_name} の爆弾を踏んだ！`, 'result')
      const freshDisc = [...freshState.myDiscs, ...freshState.publicDiscs].find(d => d.id === discId)
      await new Promise(r => setTimeout(r, 500))
      setModal({ show: true, type: 'bomb', nonce: ++modalNonceRef.current, challenger: myPlayer, bombOwner: owner, lostDisc: freshDisc })
    } else {
      playFlowerFlip()
      addLog(`りんご ${myPlayer.player_name} がりんごをめくった`, 'flip')
      if (freshFlipCount >= freshHighestBid) {
        addLog(`チャレンジ成功！`, 'result')
        playSuccess()
        await new Promise(r => setTimeout(r, 700))
        const freshPlayer = freshState.players.find(p => p.id === myPlayer.id)
        if (freshPlayer && freshPlayer.win_count + 1 >= 2) {
          setModal({ show: true, type: 'win', nonce: ++modalNonceRef.current, challenger: myPlayer })
          // 勝ちを部屋に書いて、ほかの人の画面にも結果を出す
          if (!freshState.isCpuGame) await advanceAfterChallenge('win')
        } else {
          setModal({ show: true, type: 'success', nonce: ++modalNonceRef.current, challenger: myPlayer })
        }
      } else {
        actionLockRef.current = false
        setIsActing(false)
      }
    }
  }, [myPlayer, gameState, flipDisc, myDiscs, publicDiscs, players, highestBid, advanceAfterChallenge])

  const triggerAutoAction = useCallback(async () => {
    if (!myPlayer || !gameState || actionLockRef.current) return
    setShowTimeoutToast(true)
    setTimeout(() => setShowTimeoutToast(false), 3000)

    if (phase === 'place') {
      const canFlower = myPlayer.flower_count > 0
      const canBomb = myPlayer.bomb_count > 0
      if (!canFlower && !canBomb) return
      if (!canFlower) { await handlePlaceBomb(); return }
      if (!canBomb) { await handlePlaceFlower(); return }
      if (Math.random() < 0.5) await handlePlaceFlower()
      else await handlePlaceBomb()
    } else if (phase === 'bid') {
      const canBidMore = highestBid < totalDiscs
      const canFoldNow = myPlayer && gameState ? canFold(myPlayer, gameState) : false
      if (!canBidMore && !canFoldNow) return
      if (!canBidMore) { await handleFold(); return }
      if (canFoldNow && Math.random() < 0.5) await handleFold()
      else await handleBid(highestBid + 1)
    } else if (phase === 'flip' && isChallenger) {
      const ownUnflipped = myDiscs
        .filter(d => d.round_number === round && !d.is_flipped)
        .sort((a, b) => b.position - a.position)
      if (ownUnflipped.length > 0) { await handleFlip(ownUnflipped[0].id); return }
      const othersUnflipped = publicDiscs
        .filter(d => d.player_id !== myPlayer.id && d.round_number === round && !d.is_flipped)
      if (othersUnflipped.length > 0) {
        const target = othersUnflipped[Math.floor(Math.random() * othersUnflipped.length)]
        await handleFlip(target.id)
      }
    }
  }, [myPlayer, gameState, phase, highestBid, totalDiscs, isChallenger, round, myDiscs, publicDiscs, handlePlaceFlower, handlePlaceBomb, handleBid, handleFold, handleFlip])

  useEffect(() => {
    return () => {
      if (emoteCooldownTimerRef.current) clearTimeout(emoteCooldownTimerRef.current)
      if (emoteDisplayTimerRef.current) clearTimeout(emoteDisplayTimerRef.current)
    }
  }, [])

  const handleSendEmote = useCallback(async (type: 'BOMB' | 'FLOWER') => {
    if (emoteCooldown) return
    setEmoteCooldown(true)
    if (emoteCooldownTimerRef.current) clearTimeout(emoteCooldownTimerRef.current)
    emoteCooldownTimerRef.current = setTimeout(() => setEmoteCooldown(false), 2000)
    await sendEmote(type)
  }, [emoteCooldown, sendEmote])

  const lastEmoteFromState = gameState?.last_emote ?? null
  useEffect(() => {
    if (!lastEmoteFromState) { setDisplayedEmote(null); return }
    setDisplayedEmote(lastEmoteFromState)
    if (emoteDisplayTimerRef.current) clearTimeout(emoteDisplayTimerRef.current)
    emoteDisplayTimerRef.current = setTimeout(() => setDisplayedEmote(null), 3000)
  }, [lastEmoteFromState?.sentAt])

  const myRoundDiscs = publicDiscs.filter(d => d.player_id === myPlayer?.id && d.round_number === round)
  const isMyTurnToFlip = isMyTurn && phase === 'flip' && isChallenger
  const myUnflipped = myRoundDiscs.filter(d => !d.is_flipped)

  function getGuideText() {
    if (!isMyTurn) {
      const current = players.find(p => p.id === gameState?.current_player_id)
      return `${current?.player_name ?? '...'} の手番`
    }
    if (phase === 'place') return 'りんごか爆弾を置いてください'
    if (phase === 'bid') return highestBid === 0 ? '入札を開始' : '入札かパス'
    if (phase === 'flip') return myUnflipped.length > 0 ? '自分のスタックから先にめくる' : 'スタックをめくる'
    return ''
  }

  const canFoldNow = myPlayer && gameState ? canFold(myPlayer, gameState) : false

  if (!gameState || !myPlayer) return null

  return (
    <div
      className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#fff3d6] text-[#4a3524]"
      style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
    >
      <ActionLog entries={log} />
      <TimeoutToast show={showTimeoutToast} />

      {/* ── Header ── */}
      <header className="flex-shrink-0 bg-[#fff3d6] backdrop-blur border-b border-[rgba(74,53,36,0.16)] px-3 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowExitConfirm(true)}
            aria-label="ゲームをやめる"
            className="text-[#5c4733] hover:text-[#4a3524] transition-colors text-xs px-1.5 py-1 rounded"
            style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
          >
            <Icon name="close" size={16} />
          </button>
          <span className="text-[#5c4733] text-xs">R{round}</span>
          <span className="text-[#8a6410] text-sm font-semibold" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            {PHASE_LABEL[phase]}
          </span>
        </div>
        <div className="text-xs text-[#5c4733] tracking-widest" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
          {room?.room_code}
        </div>
        <div className="flex items-center gap-2">
          {highestBid > 0 && (
            <span className="text-[#8a6410] font-bold text-sm" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
              最高 {highestBid}枚
            </span>
          )}
          <button
            onClick={() => setShowRules(true)}
            aria-label="あそびかた"
            title="あそびかた"
            className="text-[#5c4733] hover:text-[#4a3524] transition-colors px-1.5 py-1 rounded"
          >
            <Icon name="help" size={17} />
          </button>
        </div>
      </header>

      <RulesSheet open={showRules} onClose={() => setShowRules(false)} />

      {/* ── Center: guide text + opponents ── */}
      <div className="flex-1 flex flex-col justify-center px-2 gap-3 min-h-0">
        <AnimatePresence mode="wait">
          <motion.p
            key={getGuideText()}
            className="text-[#5c4733] text-center text-sm italic"
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
          >
            {getGuideText()}
          </motion.p>
        </AnimatePresence>

        {/* Opponents */}
        <div className="grid grid-cols-2 gap-1.5">
          {otherPlayers.map(p => (
            <PlayerCard
              key={p.id}
              player={p}
              gameState={gameState}
              discs={publicDiscs.filter(d => d.player_id === p.id && d.round_number === round)}
              isCurrentTurn={gameState.current_player_id === p.id}
              isMyTurnToFlip={isMyTurnToFlip && myUnflipped.length === 0}
              challengerId={challengerId}
              onFlip={handleFlip}
              compact
              hasFolded={_foldedPlayerIds.includes(p.id)}
              permCards={_permCards[p.id]}
              emote={displayedEmote?.playerId === p.id ? { type: displayedEmote.type as import('../types/game').EmoteType, sentAt: displayedEmote.sentAt } : null}
            />
          ))}
        </div>
      </div>

      {/* ── My area ── */}
      <div
        className="flex-shrink-0 bg-[#fff3d6] backdrop-blur border-t border-[rgba(74,53,36,0.16)] px-3 pt-2 space-y-2"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {/* My card + hand */}
        <div className="flex items-center gap-3">
          <PlayerCard
            player={myPlayer}
            gameState={gameState}
            discs={myDiscs.filter(d => d.round_number === round)}
            isCurrentTurn={isMyTurn}
            isMyTurnToFlip={isMyTurnToFlip}
            challengerId={challengerId}
            onFlip={handleFlip}
            emote={displayedEmote?.playerId === myPlayer.id ? { type: displayedEmote.type as import('../types/game').EmoteType, sentAt: displayedEmote.sentAt } : null}
          />
          <div className="flex-1">
            <p className="text-[#5c4733] text-xs mb-1">手札</p>
            <div className="flex gap-1 flex-wrap">
              {Array.from({ length: myPlayer.flower_count }).map((_, i) => (
                <img key={`f-${i}`} src={asset('apple.svg')} alt="りんご" className="w-6 h-6" />
              ))}
              {Array.from({ length: myPlayer.bomb_count }).map((_, i) => (
                <img key={`b-${i}`} src={asset('bomb.svg')} alt="爆弾" className="w-6 h-6" />
              ))}
            </div>
            <p className="text-[#5c4733] text-xs mt-0.5">
              {myPlayer.flower_count + myPlayer.bomb_count}枚残り
            </p>
          </div>
          {isMyTurn && phase !== 'flip' && (
            <TurnTimer timeLeft={timeLeft} />
          )}
        </div>

        {/* Emote buttons */}
        <div className="flex gap-2">
          <motion.button
            onClick={() => handleSendEmote('BOMB')}
            disabled={emoteCooldown}
            className="flex-1 py-1.5 rounded-xl bg-[rgba(213,52,57,0.50)] border border-[rgba(213,52,57,0.30)] flex items-center justify-center gap-1.5 disabled:opacity-40 transition-opacity"
            whileTap={!emoteCooldown ? { scale: 0.95 } : {}}
            style={{ touchAction: 'manipulation' }}
          >
            <img src={asset('bomb.svg')} alt="爆弾" className="w-5 h-5" />
            <span className="text-[#4a3524] text-xs" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>爆弾だ！</span>
          </motion.button>
          <motion.button
            onClick={() => handleSendEmote('FLOWER')}
            disabled={emoteCooldown}
            className="flex-1 py-1.5 rounded-xl bg-[rgba(46,158,98,0.50)] border border-[rgba(46,158,98,0.30)] flex items-center justify-center gap-1.5 disabled:opacity-40 transition-opacity"
            whileTap={!emoteCooldown ? { scale: 0.95 } : {}}
            style={{ touchAction: 'manipulation' }}
          >
            <img src={asset('apple.svg')} alt="りんご" className="w-5 h-5" />
            <span className="text-[#4a3524] text-xs" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>りんごだ！</span>
          </motion.button>
        </div>

        {/* Action buttons */}
        <AnimatePresence mode="wait">
          {isMyTurn && (
            <motion.div
              key={phase}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="space-y-1.5"
            >
              {phase === 'place' && (
                <div className="flex gap-2">
                  <motion.button
                    onClick={handlePlaceFlower}
                    disabled={isLoading || isActing || hasPlacedThisTurn || myPlayer.flower_count === 0}
                    className="flex-1 py-2.5 rounded-xl bg-[#2e9e62] text-[#4a3524] font-bold disabled:opacity-40 text-sm flex items-center justify-center gap-1.5"
                    whileTap={!isActing && !hasPlacedThisTurn ? { scale: 0.96 } : {}}
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif", touchAction: 'manipulation', pointerEvents: (isLoading || isActing || hasPlacedThisTurn) ? 'none' : 'auto' }}
                  >
                    <img src={asset('apple.svg')} alt="" className="w-5 h-5" />を置く
                  </motion.button>
                  <motion.button
                    onClick={handlePlaceBomb}
                    disabled={isLoading || isActing || hasPlacedThisTurn || myPlayer.bomb_count === 0}
                    className="flex-1 py-2.5 rounded-xl bg-[#fffaf0] text-[#4a3524] font-bold disabled:opacity-40 text-sm flex items-center justify-center gap-1.5"
                    whileTap={!isActing && !hasPlacedThisTurn ? { scale: 0.96 } : {}}
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif", touchAction: 'manipulation', pointerEvents: (isLoading || isActing || hasPlacedThisTurn) ? 'none' : 'auto' }}
                  >
                    <img src={asset('bomb.svg')} alt="" className="w-5 h-5" />爆弾
                  </motion.button>
                </div>
              )}

              {(phase === 'bid' || (phase === 'place' && myRoundDiscs.length > 0 && allPlaced))
                && !iHaveFolded && (
                <BidController
                  currentHighest={highestBid}
                  totalDiscs={totalDiscs}
                  onBid={handleBid}
                  onFold={handleFold}
                  canFold={canFoldNow}
                  isLoading={isLoading || isActing || hasPlacedThisTurn}
                />
              )}

              {phase === 'flip' && myUnflipped.length > 0 && (
                <div className="text-center text-[rgba(232,168,31,0.80)] text-xs py-1.5 border border-[rgba(232,168,31,0.20)] rounded-xl bg-[rgba(232,168,31,0.30)]">
                  自分のスタックをタップしてめくる
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Exit confirmation dialog ── */}
      <AnimatePresence>
        {showExitConfirm && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(74,53,36,0.35)] backdrop-blur-sm px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-[#fff3d6] border border-[rgba(74,53,36,0.16)] rounded-2xl p-6 w-full max-w-xs text-center shadow-2xl"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            >
              <div className="mb-3 flex justify-center" style={{ color: '#5c4733' }}><Icon name="back" size={38} /></div>
              <h2 className="text-lg font-bold text-[#4a3524] mb-2" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                ゲームを終了しますか？
              </h2>
              <p className="text-[#5c4733] text-sm mb-5" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                進行中のゲームが終了します
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowExitConfirm(false)}
                  className="flex-1 py-3 rounded-xl border border-[rgba(74,53,36,0.32)] text-[#4a3524] text-sm"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                >
                  キャンセル
                </button>
                <button
                  onClick={() => { resetGame(); onGameEnd?.() }}
                  className="flex-1 py-3 rounded-xl bg-[rgba(213,52,57,0.60)] border border-[rgba(213,52,57,0.40)] text-[#d53439] text-sm font-bold"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                >
                  終了する
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ResultModal
        show={modal.show}
        type={modal.type}
        nonce={modal.nonce}
        challenger={modal.challenger}
        bombOwner={modal.bombOwner}
        lostDisc={modal.lostDisc}
        onReturnToHub={() => {
          resetGame()
          onReturnToHub?.()
        }}
        onClose={async () => {
          const type = modal.type
          const bombOwnerId = modal.bombOwner?.id
          actionLockRef.current = false
          setIsActing(false)
          setModal({ show: false, type: null, nonce: modalNonceRef.current })
          if (type === 'win' || type === 'lose') {
            resetGame()
            onGameEnd?.()
          } else if (type === 'success') {
            await advanceAfterChallenge('win')
          } else if (type === 'bomb') {
            await advanceAfterChallenge('loss', bombOwnerId)
          }
        }}
      />
    </div>
  )
}
