import { create } from 'zustand'
import { roomDb, getSessionId, RoomError, type CpuLog, type RoomChannel } from '../lib/roomDb'
import { generateRoomCode, getInitialPlayerState, getWinner } from '../lib/gameEngine'
import { safeName } from '../lib/ngName'
import { cpuDecideTurn, cpuDecideBidOrFold, cpuDecideFlipTarget } from '../lib/cpuAI'
import { clearCpuGame, saveCpuGame, type CpuSnapshot } from '../lib/cpuSave'
import type { Room, Player, GameState, PlacedDisc, DiscType, PlayerColor, EmoteType } from '../types/game'

const PLAYER_COLORS: PlayerColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'pink']

function getNextActivePlayer(
  players: Player[],
  currentPlayerId: string,
  skipIds: string[] = [],
): Player | null {
  const all = [...players]
    .filter(p => !p.is_eliminated)
    .sort((a, b) => a.seat_order - b.seat_order)
  const idx = all.findIndex(p => p.id === currentPlayerId)
  // Walk forward; never return the current player themselves (wrap-around guard)
  for (let i = 1; i < all.length; i++) {
    const candidate = all[(idx + i) % all.length]
    if (!skipIds.includes(candidate.id)) return candidate
  }
  return null
}

/**
 * 保存されている名前を、画面に出す前に通す。
 * この決まりを入れる前に作られた部屋には、まだ古い名前が残っているため。
 */
function cleanNames<T extends { player_name: string }>(list: T[] | null | undefined): T[] {
  return (list ?? []).map(p =>
    p.player_name === safeName(p.player_name) ? p : { ...p, player_name: safeName(p.player_name) })
}

function getNextPlayerWithHand(players: Player[], currentPlayerId: string): Player | null {
  const all = [...players]
    .filter(p => !p.is_eliminated)
    .sort((a, b) => a.seat_order - b.seat_order)
  const idx = all.findIndex(p => p.id === currentPlayerId)
  // 最後は自分に戻る。札が残っているのが自分だけなら、続けて置くか宣言するかを選べる
  for (let i = 1; i <= all.length; i++) {
    const candidate = all[(idx + i) % all.length]
    if (candidate.flower_count + candidate.bomb_count > 0) return candidate
  }
  return null
}

/** 札を置いたあとの手番。札を持つ人がもういなければ、最初の席から宣言の段に入る */
function afterPlacing(players: Player[], currentPlayerId: string): { phase: 'place' | 'bid'; current_player_id: string | null } {
  const next = getNextPlayerWithHand(players, currentPlayerId)
  if (next) return { phase: 'place', current_player_id: next.id }
  const first = [...players].filter(p => !p.is_eliminated).sort((a, b) => a.seat_order - b.seat_order)[0]
  return { phase: 'bid', current_player_id: first?.id ?? null }
}

function allHandsEmpty(players: Player[]): boolean {
  return players.filter(p => !p.is_eliminated).every(p => p.flower_count + p.bomb_count === 0)
}

function ts(): string {
  return new Date().toISOString()
}

export interface StoreState {
  room: Room | null
  players: Player[]
  gameState: GameState | null
  myDiscs: PlacedDisc[]
  publicDiscs: PlacedDisc[]
  sessionId: string
  isLoading: boolean
  error: string | null
  isCpuGame: boolean
  cpuDifficulty: 'easy' | 'normal' | 'hard'
  isReconnecting: boolean
  /** 部屋を作った人がいなくなって、部屋が終わった */
  roomClosed: boolean
  _subscription: RoomChannel | null
  _myPlayerId: string | null
  _cpuDiscs: PlacedDisc[]
  _foldedPlayerIds: string[]
  _permCards: Record<string, { flowers: number; bombs: number }>
  _cpuLog: CpuLog | null

  createRoom: (playerName: string, maxPlayers: number, code?: string) => Promise<string>
  joinRoom: (roomCode: string, playerName: string, patient?: boolean) => Promise<void>
  /** だれかと遊ぶ。待っている部屋があれば入り、なければ作る。部屋のコードを返す */
  quickMatch: (playerName: string) => Promise<string>
  /** 部屋から抜ける（オンラインのときだけ効く） */
  leaveRoom: () => void
  startGame: () => Promise<void>
  placeDisc: (discType: DiscType) => Promise<void>
  placeBid: (amount: number) => Promise<void>
  fold: () => Promise<void>
  flipDisc: (discId: string) => Promise<DiscType>
  advanceAfterChallenge: (result: 'win' | 'loss', bombOwnerId?: string) => Promise<void>
  addCpuPlayer: () => Promise<void>
  startCpuGame: (playerName: string, cpuCount: number, difficulty: string) => Promise<void>
  subscribeToRoom: (roomCode: string) => void
  unsubscribeFromRoom: () => void
  resetGame: () => void
  /** 保存しておいた CPU対戦を画面に戻す（別タブ・再読み込みからの続き）。 */
  restoreCpuGame: (snapshot: CpuSnapshot) => void
  resumeCpuTurns: () => Promise<void>
  sendEmote: (type: EmoteType) => Promise<void>
}

function onlineError(e: unknown): string {
  return (e as { message?: string } | null)?.message ?? String(e)
}

/** 「だれかと遊ぶ」で順に当たる部屋。遊んでいる最中・満員の部屋は飛ばす */
const QUICK_CODES = ['DAREKA', 'DAREKI', 'DAREKU', 'DAREKE', 'DAREKO']

/** 空いているいちばん小さい席の番号 */
function freeSeat(players: Player[]): number {
  let n = 1
  while (players.some(p => p.seat_order === n)) n++
  return n
}

// Mutex to prevent concurrent online CPU turn processing
let _onlineCpuProcessing = false
// When realtime fires while _onlineCpuProcessing is true, store the pending trigger here
let _pendingCpuRetrigger: { player: Player; gs: GameState } | null = null
// Mutex to prevent concurrent local CPU turn processing
let _cpuRunning = false
// Mutex to prevent concurrent addCpuPlayer calls (module-level for synchronous block)
let _addingCpu = false
// Mutex to prevent double-placing a disc (spam taps in online mode)
let _placingDisc = false
// Mutex to prevent double-flipping a disc
let _flippingDisc = false

export const useGameStore = create<StoreState>()((set, get) => {

  // ── helpers ──────────────────────────────────────────────────────────────────

  function allPlacedAtLeastOnce(players: Player[], discs: PlacedDisc[], round: number): boolean {
    const active = players.filter(p => !p.is_eliminated)
    return active.every(p => discs.some(d => d.player_id === p.id && d.round_number === round))
  }

  // ── startNextRound (CPU game) ─────────────────────────────────────────────
  function startNextRound(
    startingPlayerId: string,
    playersIn: Player[],
    roomIn: Room,
    gameStateIn: GameState,
  ) {
    const newRound = gameStateIn.round_number + 1
    const newGs: GameState = {
      ...gameStateIn,
      round_number: newRound,
      phase: 'place',
      current_player_id: startingPlayerId,
      highest_bid: 0,
      highest_bidder_id: null,
      pass_count: 0,
      flip_count: 0,
      turn_started_at: ts(),
      last_emote: null,
      updated_at: ts(),
    }
    // Restore hand to permanent totals (respects cards lost to bombs)
    const { _permCards } = get()
    const resetPlayers = playersIn.map(p => {
      if (p.is_eliminated) return p
      const perm = _permCards[p.id] ?? { flowers: 3, bombs: 1 }
      return { ...p, flower_count: Math.min(3, perm.flowers), bomb_count: Math.min(1, perm.bombs) }
    })
    set({
      gameState: newGs,
      players: resetPlayers,
      publicDiscs: [],
      myDiscs: [],
      _cpuDiscs: [],
      _foldedPlayerIds: [],
      room: { ...roomIn, current_round: newRound },
    })
  }

  // ── processCpuTurns ───────────────────────────────────────────────────────
  // _runCpuLoop: inner recursive implementation (no mutex check)
  async function _runCpuLoop(): Promise<void> {
    await new Promise(r => setTimeout(r, 700))
    const s = get()
    if (!s.isCpuGame || !s.gameState) return

    const currentPlayer = s.players.find(p => p.id === s.gameState!.current_player_id)
    if (!currentPlayer?.is_cpu) return

    const { cpuDifficulty, players, gameState, myDiscs, publicDiscs, _cpuDiscs, room, _foldedPlayerIds } = s
    const round = gameState.round_number
    const allReal = [...myDiscs, ..._cpuDiscs]

    // ── place phase ──────────────────────────────────────────────────────────
    if (gameState.phase === 'place') {
      const hasHand = currentPlayer.flower_count + currentPlayer.bomb_count > 0
      const placed = allPlacedAtLeastOnce(players, publicDiscs, round)

      // If no hand left, skip to next player with cards (or force bid if none)
      if (!hasHand) {
        const nextWithCards = getNextPlayerWithHand(players, currentPlayer.id)
        if (nextWithCards === null) {
          const firstActive = [...players]
            .filter(p => !p.is_eliminated)
            .sort((a, b) => a.seat_order - b.seat_order)[0]
          set(prev => ({
            gameState: {
              ...prev.gameState!,
              phase: 'bid',
              current_player_id: firstActive?.id ?? null,
              turn_started_at: ts(),
              updated_at: ts(),
            },
            _foldedPlayerIds: [],
          }))
          await _runCpuLoop()
          return
        }
        set(prev => ({
          gameState: { ...prev.gameState!, current_player_id: nextWithCards.id, turn_started_at: ts(), updated_at: ts() },
        }))
        await _runCpuLoop()
        return
      }

      // 全員が1枚以上置いていれば、置くかわりに宣言してもよい
      const move = await cpuDecideTurn(currentPlayer, gameState, players, allReal, cpuDifficulty, placed)
      // Re-verify turn hasn't shifted during the AI think delay
      if (get().gameState?.current_player_id !== currentPlayer.id) return

      if (move.action === 'bid') {
        const totalDiscs = publicDiscs.filter(d => d.round_number === round).length
        const next = getNextActivePlayer(players, currentPlayer.id, _foldedPlayerIds)
        // 場の総数を宣言したら、もう上乗せできないのでそのままめくる
        const goToFlip = move.amount >= totalDiscs || !next
        set(prev => ({
          gameState: {
            ...prev.gameState!,
            phase: goToFlip ? 'flip' : 'bid',
            highest_bid: move.amount,
            highest_bidder_id: currentPlayer.id,
            current_player_id: goToFlip ? currentPlayer.id : next!.id,
            turn_started_at: ts(),
            updated_at: ts(),
          },
          _foldedPlayerIds: [],
          _cpuLog: { id: crypto.randomUUID(), message: `${currentPlayer.player_name} が ${move.amount} 枚と宣言`, type: 'bid' },
        }))
        await _runCpuLoop()
        return
      }
      const discType = move.disc
      const position = publicDiscs.filter(
        d => d.player_id === currentPlayer.id && d.round_number === round,
      ).length + 1

      const realDisc: PlacedDisc = {
        id: crypto.randomUUID(),
        room_id: room!.id,
        player_id: currentPlayer.id,
        round_number: round,
        disc_type: discType,
        position,
        is_flipped: false,
        flipped_by: null,
        created_at: ts(),
      }
      const maskedDisc: PlacedDisc = { ...realDisc, disc_type: 'flower' }

      const updatedPlayers = players.map(p =>
        p.id !== currentPlayer.id ? p : {
          ...p,
          flower_count: discType === 'flower' ? p.flower_count - 1 : p.flower_count,
          bomb_count:   discType === 'bomb'   ? p.bomb_count   - 1 : p.bomb_count,
        },
      )

      const cpuPlaceLog = { id: crypto.randomUUID(), message: `${currentPlayer.player_name} がカードを置いた`, type: 'place' as const }

      const nextWithCards = getNextPlayerWithHand(updatedPlayers, currentPlayer.id)
      const cpuEmote = Math.random() < 0.4
        ? { playerId: currentPlayer.id, type: (Math.random() < 0.5 ? 'BOMB' : 'FLOWER') as EmoteType, sentAt: ts() }
        : null

      if (nextWithCards === null) {
        const firstActive = [...updatedPlayers]
          .filter(p => !p.is_eliminated)
          .sort((a, b) => a.seat_order - b.seat_order)[0]
        set(prev => ({
          players: updatedPlayers,
          publicDiscs: [...prev.publicDiscs, maskedDisc],
          _cpuDiscs: [...prev._cpuDiscs, realDisc],
          gameState: {
            ...prev.gameState!,
            phase: 'bid',
            current_player_id: firstActive?.id ?? null,
            turn_started_at: ts(),
            updated_at: ts(),
          },
          _foldedPlayerIds: [],
          _cpuLog: cpuPlaceLog,
        }))
        await _runCpuLoop()
        return
      }
      set(prev => ({
        players: updatedPlayers,
        publicDiscs: [...prev.publicDiscs, maskedDisc],
        _cpuDiscs: [...prev._cpuDiscs, realDisc],
        gameState: {
          ...prev.gameState!,
          current_player_id: nextWithCards.id,
          turn_started_at: ts(),
          updated_at: ts(),
          ...(cpuEmote ? { last_emote: cpuEmote } : {}),
        },
        _cpuLog: cpuPlaceLog,
      }))
      await _runCpuLoop()
      return
    }

    // ── bid phase ────────────────────────────────────────────────────────────
    if (gameState.phase === 'bid') {
      const result = await cpuDecideBidOrFold(
        currentPlayer, gameState, players, allReal, cpuDifficulty,
      )
      const activePlayers = players.filter(p => !p.is_eliminated)
      const newFoldedIds = result.action === 'fold'
        ? [..._foldedPlayerIds, currentPlayer.id]
        : _foldedPlayerIds

      // Challenge starts when only one non-folded player remains (the highest bidder)
      const nonFolded = activePlayers.filter(p => !newFoldedIds.includes(p.id))
      const isChallenge = nonFolded.length <= 1

      if (result.action === 'fold') {
        const foldLog = { id: crypto.randomUUID(), message: `${currentPlayer.player_name} がパス`, type: 'fold' as const }
        if (isChallenge) {
          const challenger = players.find(p => p.id === gameState.highest_bidder_id) ?? null
          if (!challenger) {
            // highest_bidder_id が null のまま flip 移行するとフリーズするので bid を継続
            const next = getNextActivePlayer(players, currentPlayer.id, newFoldedIds)
            set(prev => ({
              gameState: { ...prev.gameState!, current_player_id: next?.id ?? currentPlayer.id, turn_started_at: ts(), updated_at: ts() },
              _cpuLog: foldLog,
            }))
            await _runCpuLoop()
            return
          }
          set(prev => ({
            gameState: {
              ...prev.gameState!,
              pass_count: prev.gameState!.pass_count + 1,
              phase: 'flip',
              current_player_id: challenger.id,
              updated_at: ts(),
            },
            _foldedPlayerIds: newFoldedIds,
            _cpuLog: foldLog,
          }))
          await _runCpuLoop()
        } else {
          const next = getNextActivePlayer(players, currentPlayer.id, newFoldedIds)
          set(prev => ({
            gameState: {
              ...prev.gameState!,
              pass_count: prev.gameState!.pass_count + 1,
              current_player_id: next?.id ?? null,
              turn_started_at: ts(),
              updated_at: ts(),
            },
            _foldedPlayerIds: newFoldedIds,
            _cpuLog: foldLog,
          }))
          await _runCpuLoop()
        }
      } else {
        const totalPlaced = publicDiscs.filter(d => d.round_number === round).length
        const nextPlayer = getNextActivePlayer(players, currentPlayer.id, _foldedPlayerIds)
        const goToFlip = result.amount! >= totalPlaced || !nextPlayer
        set(prev => ({
          gameState: {
            ...prev.gameState!,
            highest_bid: result.amount!,
            highest_bidder_id: currentPlayer.id,
            current_player_id: goToFlip ? currentPlayer.id : nextPlayer!.id,
            phase: goToFlip ? 'flip' : 'bid',
            turn_started_at: ts(),
            updated_at: ts(),
          },
          _cpuLog: { id: crypto.randomUUID(), message: `${currentPlayer.player_name} が ${result.amount} 枚と宣言`, type: 'bid' },
        }))
        await _runCpuLoop()
      }
      return
    }

    // ── flip phase ───────────────────────────────────────────────────────────
    if (gameState.phase === 'flip') {
      if (gameState.highest_bidder_id !== currentPlayer.id) return

      const alreadyFlipped = publicDiscs
        .filter(d => d.is_flipped && d.round_number === round)
        .map(d => d.id)

      const targetId = await cpuDecideFlipTarget(
        currentPlayer,
        players,
        allReal.filter(d => d.round_number === round),
        alreadyFlipped,
        cpuDifficulty,
      )
      if (!targetId) return

      const realDisc = allReal.find(d => d.id === targetId)
      if (!realDisc) return

      const newFlipCount = gameState.flip_count + 1

      const flipLog = realDisc.disc_type === 'bomb'
        ? { id: crypto.randomUUID(), message: `${currentPlayer.player_name} が爆弾を踏んだ！`, type: 'result' as const }
        : { id: crypto.randomUUID(), message: `${currentPlayer.player_name} がカードをめくった`, type: 'flip' as const }

      set(prev => ({
        publicDiscs: prev.publicDiscs.map(d =>
          d.id === targetId
            ? { ...d, disc_type: realDisc.disc_type, is_flipped: true, flipped_by: currentPlayer.id }
            : d,
        ),
        _cpuDiscs: prev._cpuDiscs.map(d =>
          d.id === targetId ? { ...d, is_flipped: true, flipped_by: currentPlayer.id } : d,
        ),
        myDiscs: prev.myDiscs.map(d =>
          d.id === targetId ? { ...d, is_flipped: true, flipped_by: currentPlayer.id } : d,
        ),
        gameState: { ...prev.gameState!, flip_count: newFlipCount, updated_at: ts() },
        _cpuLog: flipLog,
      }))

      if (realDisc.disc_type === 'bomb') {
        // CPU challenger hit a bomb — lose a random card permanently
        const freshState = get()
        const currentPerm = freshState._permCards[currentPlayer.id] ?? { flowers: 3, bombs: 1 }
        const permTotal = currentPerm.flowers + currentPerm.bombs
        const loseBomb = permTotal > 0 && currentPerm.bombs > 0 && Math.random() < currentPerm.bombs / permTotal
        const newPerm = {
          flowers: loseBomb ? currentPerm.flowers : Math.max(0, currentPerm.flowers - 1),
          bombs:   loseBomb ? Math.max(0, currentPerm.bombs - 1) : currentPerm.bombs,
        }
        const isEliminated = newPerm.flowers + newPerm.bombs === 0
        const updatedPermCards = { ...freshState._permCards, [currentPlayer.id]: newPerm }
        const updatedPlayers = freshState.players.map(p => {
          if (p.id !== currentPlayer.id) return p
          return { ...p, flower_count: newPerm.flowers, bomb_count: newPerm.bombs, is_eliminated: isEliminated }
        })
        const winner = getWinner(updatedPlayers)
        set({
          players: updatedPlayers,
          _permCards: updatedPermCards,
          gameState: winner
            ? { ...freshState.gameState!, phase: 'place', updated_at: ts() }
            : freshState.gameState,
          _cpuLog: { id: crypto.randomUUID(), message: `${currentPlayer.player_name} が爆弾を踏んだ！カードを1枚失った`, type: 'result' },
        })
        if (!winner) {
          const failedChallenger = updatedPlayers.find(p => p.id === currentPlayer.id)
          const starterId = failedChallenger?.is_eliminated
            ? getNextActivePlayer(updatedPlayers, currentPlayer.id)?.id ?? currentPlayer.id
            : currentPlayer.id
          await new Promise(r => setTimeout(r, 1500))
          startNextRound(starterId, updatedPlayers, freshState.room!, freshState.gameState!)
          await _runCpuLoop()
        }
        return
      }

      if (newFlipCount >= gameState.highest_bid) {
        // CPU challenge succeeded
        const freshState = get()
        const updatedPlayers = freshState.players.map(p =>
          p.id !== currentPlayer.id ? p : { ...p, win_count: p.win_count + 1 },
        )
        const winner = getWinner(updatedPlayers)
        set({
          players: updatedPlayers,
          _cpuLog: { id: crypto.randomUUID(), message: `${currentPlayer.player_name} がチャレンジ成功！`, type: 'result' },
        })
        if (!winner) {
          await new Promise(r => setTimeout(r, 1500))
          startNextRound(currentPlayer.id, updatedPlayers, freshState.room!, freshState.gameState!)
          await _runCpuLoop()
        }
        return
      }

      await _runCpuLoop()
    }
  }

  // processCpuTurns: guarded entry point — drops concurrent calls via _cpuRunning mutex
  async function processCpuTurns(): Promise<void> {
    if (_cpuRunning) return
    _cpuRunning = true
    try {
      await _runCpuLoop()
    } finally {
      _cpuRunning = false
    }
  }

  // ── processOnlineCpuTurn ──────────────────────────────────────────────────
  // 部屋を作った人の画面だけが動かす。全員のところで動かすと、同じ手が2回打たれる
  async function processOnlineCpuTurn(cpuPlayer: Player, gs: GameState): Promise<void> {
    if (!roomDb.isHost() || getWinner(get().players)) return
    if (_onlineCpuProcessing) {
      // Busy with a previous turn — remember the latest trigger so the
      // finally block re-fires it instead of dropping this CPU turn.
      _pendingCpuRetrigger = { player: cpuPlayer, gs }
      return
    }
    _onlineCpuProcessing = true
    const gsUpdatedAt = gs.updated_at
    try {
      await new Promise(r => setTimeout(r, 700))

      const s = get()
      if (!s.room || s.isCpuGame || !s.gameState) return
      if (s.gameState.current_player_id !== cpuPlayer.id) return
      // Another client already processed this turn
      if (s.gameState.updated_at !== gsUpdatedAt) return

      const { players, publicDiscs, _foldedPlayerIds, room, cpuDifficulty } = s
      const round = s.gameState.round_number
      const allReal = roomDb.allDiscs()
      const gs2 = s.gameState

      // ── place ────────────────────────────────────────────────────────────
      if (gs2.phase === 'place') {
        const hasHand = cpuPlayer.flower_count + cpuPlayer.bomb_count > 0
        const placed = allPlacedAtLeastOnce(players, publicDiscs, round)

        if (!hasHand) {
          await roomDb.from('game_states').update({ ...afterPlacing(players, cpuPlayer.id), turn_started_at: ts(), updated_at: ts() }).eq('id', gs2.id)
          return
        }

        const move = await cpuDecideTurn(cpuPlayer, gs2, players, allReal, cpuDifficulty, placed)
        if (move.action === 'bid') {
          const totalDiscs = publicDiscs.filter(d => d.round_number === round).length
          const next = getNextActivePlayer(players, cpuPlayer.id, _foldedPlayerIds)
          const goToFlip = move.amount >= totalDiscs || !next
          await roomDb.from('game_states').update({
            phase: goToFlip ? 'flip' : 'bid', highest_bid: move.amount, highest_bidder_id: cpuPlayer.id,
            current_player_id: goToFlip ? cpuPlayer.id : next!.id, turn_started_at: ts(), updated_at: ts(),
          }).eq('id', gs2.id)
          set({ _foldedPlayerIds: [], _cpuLog: { id: crypto.randomUUID(), message: `${cpuPlayer.player_name} が ${move.amount} 枚と宣言`, type: 'bid' } })
          return
        }
        const discType = move.disc
        const position = publicDiscs.filter(d => d.player_id === cpuPlayer.id && d.round_number === round).length + 1
        const { data: insertedDisc } = await roomDb.from('placed_discs').insert({
          room_id: room.id, player_id: cpuPlayer.id, round_number: round, disc_type: discType, position,
        }).select().single()
        if (insertedDisc) set(prev => ({ _cpuDiscs: [...prev._cpuDiscs, insertedDisc] }))

        const newFlower = discType === 'flower' ? cpuPlayer.flower_count - 1 : cpuPlayer.flower_count
        const newBomb   = discType === 'bomb'   ? cpuPlayer.bomb_count   - 1 : cpuPlayer.bomb_count
        await roomDb.from('players').update({ flower_count: newFlower, bomb_count: newBomb }).eq('id', cpuPlayer.id)
        set(prev => ({
          players: prev.players.map(p => p.id !== cpuPlayer.id ? p : { ...p, flower_count: newFlower, bomb_count: newBomb }),
          _cpuLog: { id: crypto.randomUUID(), message: `${cpuPlayer.player_name} がカードを置いた`, type: 'place' },
        }))

        const cpuEmote = Math.random() < 0.4
          ? { playerId: cpuPlayer.id, type: (Math.random() < 0.5 ? 'BOMB' : 'FLOWER') as EmoteType, sentAt: ts() }
          : null

        const updatedPlayers = players.map(p => p.id !== cpuPlayer.id ? p : { ...p, flower_count: newFlower, bomb_count: newBomb })
        await roomDb.from('game_states').update({ ...afterPlacing(updatedPlayers, cpuPlayer.id), turn_started_at: ts(), updated_at: ts(), ...(cpuEmote ? { last_emote: cpuEmote } : {}) }).eq('id', gs2.id)
        return
      }

      // ── bid ──────────────────────────────────────────────────────────────
      if (gs2.phase === 'bid') {
        const result = await cpuDecideBidOrFold(cpuPlayer, gs2, players, allReal, cpuDifficulty)
        const activePlayers = players.filter(p => !p.is_eliminated)
        const newFoldedIds = result.action === 'fold' ? [..._foldedPlayerIds, cpuPlayer.id] : _foldedPlayerIds
        // Use pass_count (authoritative in DB) instead of local _foldedPlayerIds,
        // because guest folds are not propagated to the host's _foldedPlayerIds.
        const isChallenge = result.action === 'fold' && (gs2.pass_count + 1) >= (activePlayers.length - 1)

        if (result.action === 'fold') {
          set({ _foldedPlayerIds: newFoldedIds, _cpuLog: { id: crypto.randomUUID(), message: `${cpuPlayer.player_name} がパス`, type: 'fold' } })
          if (isChallenge) {
            const challenger = players.find(p => p.id === gs2.highest_bidder_id)
            await roomDb.from('game_states').update({
              pass_count: gs2.pass_count + 1, phase: 'flip',
              current_player_id: challenger?.id ?? null, updated_at: ts(),
            }).eq('id', gs2.id)
          } else {
            const next = getNextActivePlayer(players, cpuPlayer.id, newFoldedIds)
            await roomDb.from('game_states').update({
              pass_count: gs2.pass_count + 1, current_player_id: next?.id ?? null, turn_started_at: ts(), updated_at: ts(),
            }).eq('id', gs2.id)
          }
        } else {
          set({ _cpuLog: { id: crypto.randomUUID(), message: `${cpuPlayer.player_name} が ${result.amount} 枚と宣言`, type: 'bid' } })
          const round2 = gs2.round_number
          const totalPlaced2 = publicDiscs.filter(d => d.round_number === round2).length
          const nextPlayer2 = getNextActivePlayer(players, cpuPlayer.id, _foldedPlayerIds)
          const goToFlip2 = result.amount! >= totalPlaced2 || !nextPlayer2
          await roomDb.from('game_states').update({
            highest_bid: result.amount!, highest_bidder_id: cpuPlayer.id,
            current_player_id: goToFlip2 ? cpuPlayer.id : nextPlayer2!.id,
            phase: goToFlip2 ? 'flip' : 'bid',
            turn_started_at: ts(), updated_at: ts(),
          }).eq('id', gs2.id)
        }
        return
      }

      // ── flip (CPU is challenger) ──────────────────────────────────────────
      if (gs2.phase === 'flip' && gs2.highest_bidder_id === cpuPlayer.id) {
        const flipped = allReal.filter(d => d.is_flipped && d.round_number === round)
        // 挑戦の結果が出たところで抜けた人の続き。もうめくらず、結果だけを片づける
        const settled = flipped.find(d => d.disc_type === 'bomb')
          ?? (gs2.flip_count >= gs2.highest_bid ? flipped[0] : undefined)
        const targetId = settled?.id
          ?? await cpuDecideFlipTarget(cpuPlayer, players, allReal.filter(d => d.round_number === round), flipped.map(d => d.id), cpuDifficulty)
        const realDisc = allReal.find(d => d.id === targetId)
        if (!targetId || !realDisc) return

        const newFlipCount = settled ? gs2.flip_count : gs2.flip_count + 1
        if (!settled) {
          await roomDb.from('placed_discs').update({ is_flipped: true, flipped_by: cpuPlayer.id }).eq('id', targetId)
          await roomDb.from('game_states').update({ flip_count: newFlipCount, updated_at: ts() }).eq('id', gs2.id)
        }

        const flipLog = realDisc.disc_type === 'bomb'
          ? { id: crypto.randomUUID(), message: `${cpuPlayer.player_name} が爆弾を踏んだ！`, type: 'result' as const }
          : { id: crypto.randomUUID(), message: `${cpuPlayer.player_name} がカードをめくった`, type: 'flip' as const }

        set(prev => ({
          publicDiscs: prev.publicDiscs.map(d => d.id === targetId ? { ...d, disc_type: realDisc.disc_type, is_flipped: true } : d),
          _cpuDiscs: prev._cpuDiscs.map(d => d.id === targetId ? { ...d, is_flipped: true } : d),
          myDiscs: prev.myDiscs.map(d => d.id === targetId ? { ...d, is_flipped: true } : d),
          _cpuLog: flipLog,
        }))

        if (realDisc.disc_type === 'bomb') {
          // CPU hit a bomb — lose a random card
          const freshS = get()
          const currentPerm = freshS._permCards[cpuPlayer.id] ?? { flowers: 3, bombs: 1 }
          const permTotal = currentPerm.flowers + currentPerm.bombs
          const loseBomb = permTotal > 0 && currentPerm.bombs > 0 && Math.random() < currentPerm.bombs / permTotal
          const newPerm = {
            flowers: loseBomb ? currentPerm.flowers : Math.max(0, currentPerm.flowers - 1),
            bombs:   loseBomb ? Math.max(0, currentPerm.bombs - 1) : currentPerm.bombs,
          }
          const isEliminated = newPerm.flowers + newPerm.bombs === 0
          const updatedPerm = { ...freshS._permCards, [cpuPlayer.id]: newPerm }
          await roomDb.from('players').update({ flower_count: newPerm.flowers, bomb_count: newPerm.bombs, is_eliminated: isEliminated }).eq('id', cpuPlayer.id)
          const updatedPlayers = freshS.players.map(p => p.id !== cpuPlayer.id ? p : { ...p, flower_count: newPerm.flowers, bomb_count: newPerm.bombs, is_eliminated: isEliminated })
          set({
            players: updatedPlayers,
            _permCards: updatedPerm,
            _cpuLog: { id: crypto.randomUUID(), message: `${cpuPlayer.player_name} が爆弾を踏んだ！カードを1枚失った`, type: 'result' },
          })
          const winner = getWinner(updatedPlayers)
          if (!winner) {
            const failedChallenger = updatedPlayers.find(p => p.id === cpuPlayer.id)
            const starterId = failedChallenger?.is_eliminated
              ? getNextActivePlayer(updatedPlayers, cpuPlayer.id)?.id ?? cpuPlayer.id
              : cpuPlayer.id
            const newRound = gs2.round_number + 1
            const resetPlayers = updatedPlayers.map(p => {
              if (p.is_eliminated) return p
              const perm = updatedPerm[p.id] ?? { flowers: 3, bombs: 1 }
              return { ...p, flower_count: Math.min(3, perm.flowers), bomb_count: Math.min(1, perm.bombs) }
            })
            await new Promise(r => setTimeout(r, 1500))
            await roomDb.from('placed_discs').delete().eq('room_id', room.id).eq('round_number', gs2.round_number)
            await Promise.all(resetPlayers.filter(p => !p.is_eliminated).map(p =>
              roomDb.from('players').update({ flower_count: p.flower_count, bomb_count: p.bomb_count }).eq('id', p.id)
            ))
            await roomDb.from('game_states').update({
              round_number: newRound, phase: 'place', current_player_id: starterId,
              highest_bid: 0, highest_bidder_id: null, pass_count: 0, flip_count: 0,
              turn_started_at: ts(), last_emote: null, updated_at: ts(),
            }).eq('id', gs2.id)
            set({ players: resetPlayers, publicDiscs: [], myDiscs: [], _cpuDiscs: [], _foldedPlayerIds: [] })
          }
        } else if (newFlipCount >= gs2.highest_bid) {
          // CPU challenge succeeded
          await roomDb.from('players').update({ win_count: cpuPlayer.win_count + 1 }).eq('id', cpuPlayer.id)
          const freshS = get()
          const updatedPlayers = freshS.players.map(p => p.id !== cpuPlayer.id ? p : { ...p, win_count: p.win_count + 1 })
          set({
            players: updatedPlayers,
            _cpuLog: { id: crypto.randomUUID(), message: `${cpuPlayer.player_name} がチャレンジ成功！`, type: 'result' },
          })
          const winner = getWinner(updatedPlayers)
          if (!winner) {
            const newRound = gs2.round_number + 1
            const resetPlayers = updatedPlayers.map(p => {
              if (p.is_eliminated) return p
              const perm = freshS._permCards[p.id] ?? { flowers: 3, bombs: 1 }
              return { ...p, flower_count: Math.min(3, perm.flowers), bomb_count: Math.min(1, perm.bombs) }
            })
            await new Promise(r => setTimeout(r, 1500))
            await roomDb.from('placed_discs').delete().eq('room_id', room.id).eq('round_number', gs2.round_number)
            await Promise.all(resetPlayers.filter(p => !p.is_eliminated).map(p =>
              roomDb.from('players').update({ flower_count: p.flower_count, bomb_count: p.bomb_count }).eq('id', p.id)
            ))
            await roomDb.from('game_states').update({
              round_number: newRound, phase: 'place', current_player_id: cpuPlayer.id,
              highest_bid: 0, highest_bidder_id: null, pass_count: 0, flip_count: 0,
              turn_started_at: ts(), last_emote: null, updated_at: ts(),
            }).eq('id', gs2.id)
            set({ players: resetPlayers, publicDiscs: [], myDiscs: [], _cpuDiscs: [], _foldedPlayerIds: [] })
          }
        }
      }
    } finally {
      _onlineCpuProcessing = false
      // If the realtime event arrived while we were processing, it was blocked by
      // _onlineCpuProcessing. Re-fire it now so the next CPU turn isn't dropped.
      const retrigger = _pendingCpuRetrigger
      _pendingCpuRetrigger = null
      if (retrigger) {
        const freshGs = get().gameState
        const freshPlayer = get().players.find(p => p.id === retrigger.player.id)
        if (
          freshGs &&
          freshPlayer &&
          freshGs.current_player_id === retrigger.gs.current_player_id &&
          freshGs.round_number === retrigger.gs.round_number
        ) {
          processOnlineCpuTurn(freshPlayer, freshGs)
        }
      }
    }
  }

  // ── processOnlineEmptyHandTurn ────────────────────────────────────────────
  async function processOnlineEmptyHandTurn(player: Player, gs: GameState): Promise<void> {
    if (!roomDb.isHost()) return
    if (_onlineCpuProcessing) return
    _onlineCpuProcessing = true
    try {
      const s = get()
      if (!s.room || s.isCpuGame || !s.gameState) return
      if (s.gameState.current_player_id !== player.id || s.gameState.phase !== 'place') return

      const { data: freshPlayers } = await roomDb.from('players').select().eq('room_id', s.room.id)
      if (!freshPlayers) return

      const s2 = get()
      if (!s2.gameState || s2.gameState.current_player_id !== player.id || s2.gameState.phase !== 'place') return

      const freshPlayer = freshPlayers.find(p => p.id === player.id)
      if (!freshPlayer || freshPlayer.flower_count + freshPlayer.bomb_count > 0) return

      const { data: freshDiscs } = await roomDb.from('placed_discs').select().eq('room_id', s.room!.id)
      const placed = allPlacedAtLeastOnce(freshPlayers, freshDiscs ?? [], gs.round_number)

      // If allPlaced, the human player must bid — leave the turn as-is and let them use the BidController
      if (placed) return

      const next = getNextActivePlayer(freshPlayers, freshPlayer.id)
      await roomDb.from('game_states').update({
        current_player_id: next?.id ?? null, turn_started_at: ts(), updated_at: ts(),
      }).eq('id', gs.id)
    } finally {
      _onlineCpuProcessing = false
    }
  }

  return {
    // ── Initial state ─────────────────────────────────────────────────────────
    room: null,
    players: [],
    gameState: null,
    myDiscs: [],
    publicDiscs: [],
    sessionId: getSessionId(),
    isLoading: false,
    error: null,
    isCpuGame: false,
    cpuDifficulty: 'normal',
    isReconnecting: false,
    roomClosed: false,
    _subscription: null,
    _myPlayerId: null,
    _cpuDiscs: [],
    _foldedPlayerIds: [],
    _permCards: {},
    _cpuLog: null,

    // ── createRoom ────────────────────────────────────────────────────────────
    createRoom: async (playerName, maxPlayers, code) => {
      set({ isLoading: true, error: null, roomClosed: false, isReconnecting: false })
      try {
        const sessionId = get().sessionId
        const roomCode = code ?? generateRoomCode()
        await roomDb.host(roomCode, sessionId)

        const { data: room, error: roomErr } = await roomDb
          .from('rooms')
          .insert({ room_code: roomCode, host_id: sessionId, max_players: maxPlayers })
          .select()
          .single()
        if (roomErr) throw roomErr

        const playerInit = getInitialPlayerState(playerName, PLAYER_COLORS[0], 1, false)
        const { data: player, error: playerErr } = await roomDb
          .from('players')
          .insert({ room_id: room.id, session_id: sessionId, ...playerInit })
          .select()
          .single()
        if (playerErr) throw playerErr

        set({
          room, players: cleanNames([player]), _myPlayerId: player.id, isLoading: false,
          isCpuGame: false, gameState: null, myDiscs: [], publicDiscs: [], _cpuDiscs: [], _foldedPlayerIds: [], _permCards: {}, _cpuLog: null,
        })
        return roomCode
      } catch (e) {
        set({ error: onlineError(e), isLoading: false })
        throw e
      }
    },

    // ── joinRoom ──────────────────────────────────────────────────────────────
    joinRoom: async (roomCode, playerName, patient = true) => {
      set({ isLoading: true, error: null, roomClosed: false, isReconnecting: false })
      try {
        const sessionId = get().sessionId
        await roomDb.join(roomCode, sessionId, patient)

        const { data: room, error: roomErr } = await roomDb
          .from('rooms').select().eq('room_code', roomCode).single()
        if (roomErr) throw new RoomError('notfound', 'ルームが見つかりません')

        const { data: existing, error: existErr } = await roomDb
          .from('players').select().eq('room_id', room.id)
        if (existErr) throw existErr

        const fresh = {
          room, isLoading: false, isCpuGame: false, myDiscs: [], publicDiscs: [],
          _cpuDiscs: [], _foldedPlayerIds: [], _permCards: {}, _cpuLog: null,
        }

        // 画面を閉じてしまった人が同じ端末で戻ってきたら、対戦の途中でも元の席に戻す
        const rejoining = existing.find(p => p.session_id === sessionId)
        if (rejoining) {
          const { data: gs } = await roomDb.from('game_states').select().eq('room_id', room.id).maybeSingle()
          set({ ...fresh, players: cleanNames(existing), gameState: gs, _myPlayerId: rejoining.id })
          return
        }
        if (room.status !== 'waiting') throw new RoomError('refused', 'この部屋のゲームは、もう始まっています')
        if (existing.length >= room.max_players) throw new RoomError('refused', 'ルームが満員です')

        const seatOrder = freeSeat(existing)
        const color = PLAYER_COLORS[(seatOrder - 1) % PLAYER_COLORS.length]
        const playerInit = getInitialPlayerState(playerName, color, seatOrder, false)

        const { data: player, error: playerErr } = await roomDb
          .from('players')
          .insert({ room_id: room.id, session_id: sessionId, ...playerInit })
          .select()
          .single()
        if (playerErr) throw playerErr

        set({ ...fresh, players: cleanNames([...existing, player]), gameState: null, _myPlayerId: player.id })
      } catch (e) {
        roomDb.leave()
        set({ error: onlineError(e), isLoading: false })
        throw e
      }
    },

    // ── quickMatch ────────────────────────────────────────────────────────────
    quickMatch: async (playerName) => {
      for (const code of QUICK_CODES) {
        // 作ろうとした瞬間にほかの人が作っていたら、もう一度入ってみる
        for (let i = 0; i < 2; i++) {
          try {
            await get().joinRoom(code, playerName, false)
            return code
          } catch (e) {
            if (!(e instanceof RoomError) || e.kind === 'network') throw e
            if (e.kind === 'refused') break
          }
          try {
            return await get().createRoom(playerName, 4, code)
          } catch (e) {
            if (!(e instanceof RoomError) || e.kind !== 'taken') throw e
          }
        }
      }
      const error = 'いま混み合っています。少し待ってから、もう一度お試しください。'
      set({ error })
      throw new RoomError('refused', error)
    },

    leaveRoom: () => {
      const { room, isCpuGame } = get()
      if (!room || isCpuGame) return
      get().resetGame()
    },

    // ── startGame ─────────────────────────────────────────────────────────────
    startGame: async () => {
      set({ isLoading: true, error: null })
      try {
        const { room, players } = get()
        if (!room) throw new Error('ルームが存在しません')

        const firstPlayer = [...players]
          .filter(p => !p.is_eliminated)
          .sort((a, b) => a.seat_order - b.seat_order)[0]

        const { data: gs, error: gsErr } = await roomDb
          .from('game_states')
          .insert({
            room_id: room.id,
            round_number: 1,
            phase: 'place',
            current_player_id: firstPlayer.id,
            turn_started_at: new Date().toISOString(),
          })
          .select().single()
        if (gsErr) throw gsErr

        await roomDb.from('rooms').update({ status: 'playing' }).eq('id', room.id)
        const initPerm: Record<string, { flowers: number; bombs: number }> = {}
        for (const p of players) initPerm[p.id] = { flowers: p.flower_count, bombs: p.bomb_count }
        set({ gameState: gs, room: { ...room, status: 'playing' }, isLoading: false, _permCards: initPerm, _cpuDiscs: [] })
      } catch (e) {
        set({ error: onlineError(e), isLoading: false })
        throw e
      }
    },

    // ── addCpuPlayer ──────────────────────────────────────────────────────────
    addCpuPlayer: async () => {
      if (_addingCpu) return
      _addingCpu = true
      const { room, players, sessionId } = get()
      if (!room || room.host_id !== sessionId) { _addingCpu = false; return }
      if (players.length >= room.max_players) { _addingCpu = false; return }
      set({ isLoading: true, error: null })
      try {
        const cpuCount = players.filter(p => p.is_cpu).length
        const seatOrder = freeSeat(players)
        const color = PLAYER_COLORS[(seatOrder - 1) % PLAYER_COLORS.length]
        const { data: newPlayer, error } = await roomDb.from('players').insert({
          room_id: room.id,
          session_id: `cpu-${crypto.randomUUID()}`,
          player_name: `CPU ${cpuCount + 1}`,
          player_color: color,
          seat_order: seatOrder,
          is_cpu: true,
          flower_count: 3,
          bomb_count: 1,
          win_count: 0,
          is_eliminated: false,
        }).select().single()
        if (error) throw error
        // Update local state immediately so the next sequential addCpuPlayer
        // call sees the correct players count before the realtime event arrives
        set(s => ({
          isLoading: false,
          players: s.players.some(x => x.id === newPlayer.id)
            ? s.players
            : [...s.players, newPlayer],
        }))
      } catch (e) {
        set({ error: onlineError(e), isLoading: false })
      } finally {
        _addingCpu = false
      }
    },

    // ── placeDisc ─────────────────────────────────────────────────────────────
    placeDisc: async (discType) => {
      const { room, gameState, players, sessionId, isCpuGame, myDiscs, publicDiscs } = get()
      const myPlayer = players.find(p => p.session_id === sessionId)
      if (!myPlayer || !gameState || !room) return
      // Guard against stale double-fires (e.g. timeout auto-action after the turn moved on)
      if (gameState.current_player_id !== myPlayer.id) return

      const round = gameState.round_number
      const position = publicDiscs.filter(
        d => d.player_id === myPlayer.id && d.round_number === round,
      ).length + 1

      if (isCpuGame) {
        const newDisc: PlacedDisc = {
          id: crypto.randomUUID(),
          room_id: room.id,
          player_id: myPlayer.id,
          round_number: round,
          disc_type: discType,
          position,
          is_flipped: false,
          flipped_by: null,
          created_at: ts(),
        }
        const updatedPlayers = players.map(p =>
          p.id !== myPlayer.id ? p : {
            ...p,
            flower_count: discType === 'flower' ? p.flower_count - 1 : p.flower_count,
            bomb_count:   discType === 'bomb'   ? p.bomb_count   - 1 : p.bomb_count,
          },
        )
        const newPublicDiscs = [...publicDiscs, newDisc]

        const nextWithCards = getNextPlayerWithHand(updatedPlayers, myPlayer.id)
        if (nextWithCards === null) {
          const firstActive = [...updatedPlayers]
            .filter(p => !p.is_eliminated)
            .sort((a, b) => a.seat_order - b.seat_order)[0]
          set({
            myDiscs: [...myDiscs, newDisc],
            publicDiscs: newPublicDiscs,
            players: updatedPlayers,
            gameState: {
              ...gameState,
              phase: 'bid',
              current_player_id: firstActive?.id ?? null,
              turn_started_at: ts(),
              updated_at: ts(),
            },
            _foldedPlayerIds: [],
          })
          await processCpuTurns()
          return
        }
        set({
          myDiscs: [...myDiscs, newDisc],
          publicDiscs: newPublicDiscs,
          players: updatedPlayers,
          gameState: { ...gameState, current_player_id: nextWithCards.id, turn_started_at: ts(), updated_at: ts() },
        })
        await processCpuTurns()
        return
      }

      // Online
      if (_placingDisc) return
      _placingDisc = true
      set({ isLoading: true })
      try {
        await roomDb.from('placed_discs').insert({
          room_id: room.id, player_id: myPlayer.id,
          round_number: round, disc_type: discType, position,
        })
        await roomDb.from('players').update({
          flower_count: discType === 'flower' ? myPlayer.flower_count - 1 : myPlayer.flower_count,
          bomb_count:   discType === 'bomb'   ? myPlayer.bomb_count   - 1 : myPlayer.bomb_count,
        }).eq('id', myPlayer.id)

        const updatedPlayers = players.map(p =>
          p.id !== myPlayer.id ? p : {
            ...p,
            flower_count: discType === 'flower' ? p.flower_count - 1 : p.flower_count,
            bomb_count:   discType === 'bomb'   ? p.bomb_count   - 1 : p.bomb_count,
          },
        )
        if (allHandsEmpty(updatedPlayers)) {
          const nextBidder = getNextActivePlayer(updatedPlayers, myPlayer.id)
          await roomDb.from('game_states').update({
            phase: 'bid',
            current_player_id: nextBidder?.id ?? myPlayer.id,
            turn_started_at: ts(),
            updated_at: ts(),
          }).eq('id', gameState.id)
          set({ isLoading: false, _foldedPlayerIds: [] })
        } else {
          const next = getNextPlayerWithHand(updatedPlayers, myPlayer.id)
          if (next === null) {
            await roomDb.from('game_states').update({
              phase: 'bid', current_player_id: myPlayer.id, turn_started_at: ts(), updated_at: ts(),
            }).eq('id', gameState.id)
            set({ isLoading: false, _foldedPlayerIds: [] })
          } else {
            await roomDb.from('game_states').update({
              current_player_id: next.id, turn_started_at: ts(), updated_at: ts(),
            }).eq('id', gameState.id)
            set({ isLoading: false, _foldedPlayerIds: [] })
          }
        }
      } catch (e) {
        set({ error: onlineError(e), isLoading: false })
      } finally {
        _placingDisc = false
      }
    },

    // ── placeBid ──────────────────────────────────────────────────────────────
    placeBid: async (amount) => {
      const { room, gameState, players, sessionId, isCpuGame, _foldedPlayerIds, publicDiscs } = get()
      const myPlayer = players.find(p => p.session_id === sessionId)
      if (!myPlayer || !gameState || !room) return
      if (gameState.current_player_id !== myPlayer.id) return

      const round = gameState.round_number
      const totalPlaced = publicDiscs.filter(d => d.round_number === round).length
      const nextPlayer = getNextActivePlayer(players, myPlayer.id, _foldedPlayerIds)
      const goToFlip = amount >= totalPlaced || !nextPlayer

      const updates = goToFlip ? {
        phase: 'flip' as const,
        highest_bid: amount,
        highest_bidder_id: myPlayer.id,
        current_player_id: myPlayer.id,
        turn_started_at: ts(),
        updated_at: ts(),
      } : {
        phase: 'bid' as const,
        highest_bid: amount,
        highest_bidder_id: myPlayer.id,
        current_player_id: nextPlayer.id,
        turn_started_at: ts(),
        updated_at: ts(),
      }

      if (isCpuGame) {
        set(s => ({
          gameState: { ...s.gameState!, ...updates },
          _foldedPlayerIds: gameState.phase === 'place' ? [] : _foldedPlayerIds,
        }))
        await processCpuTurns()
        return
      }

      set({ isLoading: true })
      try {
        const { error } = await roomDb.from('game_states').update(updates).eq('id', gameState.id)
        if (error) throw error
        set({ isLoading: false, _foldedPlayerIds: gameState.phase === 'place' ? [] : _foldedPlayerIds })
      } catch (e) {
        set({ error: onlineError(e), isLoading: false })
      }
    },

    // ── fold ──────────────────────────────────────────────────────────────────
    fold: async () => {
      const { room, gameState, players, sessionId, isCpuGame, _foldedPlayerIds } = get()
      const myPlayer = players.find(p => p.session_id === sessionId)
      if (!myPlayer || !gameState || !room) return
      if (gameState.current_player_id !== myPlayer.id) return

      const newFoldedIds = [..._foldedPlayerIds, myPlayer.id]
      const activePlayers = players.filter(p => !p.is_eliminated)
      const nonFolded = activePlayers.filter(p => !newFoldedIds.includes(p.id))
      const isChallenge = nonFolded.length <= 1

      if (isCpuGame) {
        if (isChallenge) {
          const challenger = players.find(p => p.id === gameState.highest_bidder_id) ?? null
          if (!challenger) {
            // highest_bidder_id が null → フリーズ防止のため次プレイヤーへ継続
            const next = getNextActivePlayer(players, myPlayer.id, newFoldedIds)
            set(s => ({
              gameState: { ...s.gameState!, current_player_id: next?.id ?? myPlayer.id, turn_started_at: ts(), updated_at: ts() },
              _foldedPlayerIds: newFoldedIds,
            }))
            await processCpuTurns()
            return
          }
          set(s => ({
            gameState: {
              ...s.gameState!,
              pass_count: s.gameState!.pass_count + 1,
              phase: 'flip',
              current_player_id: challenger.id,
              updated_at: ts(),
            },
            _foldedPlayerIds: newFoldedIds,
          }))
          await processCpuTurns()
        } else {
          const next = getNextActivePlayer(players, myPlayer.id, newFoldedIds)
          set(s => ({
            gameState: {
              ...s.gameState!,
              pass_count: s.gameState!.pass_count + 1,
              current_player_id: next?.id ?? null,
              turn_started_at: ts(),
              updated_at: ts(),
            },
            _foldedPlayerIds: newFoldedIds,
          }))
          await processCpuTurns()
        }
        return
      }

      // Online: use pass_count (authoritative in DB) for isChallenge
      const isChallengeOnline = (gameState.pass_count + 1) >= (activePlayers.length - 1)
      set({ isLoading: true })
      try {
        const next = isChallengeOnline
          ? players.find(p => p.id === gameState.highest_bidder_id) ?? null
          : getNextActivePlayer(players, myPlayer.id, newFoldedIds)

        const updates = {
          pass_count: gameState.pass_count + 1,
          phase: (isChallengeOnline ? 'flip' : gameState.phase) as 'bid' | 'flip',
          current_player_id: next?.id ?? null,
          turn_started_at: ts(),
          updated_at: ts(),
        }
        const { error } = await roomDb.from('game_states').update(updates).eq('id', gameState.id)
        if (error) throw error
        set({ isLoading: false, _foldedPlayerIds: newFoldedIds })
      } catch (e) {
        set({ error: onlineError(e), isLoading: false })
      }
    },

    // ── flipDisc ──────────────────────────────────────────────────────────────
    flipDisc: async (discId): Promise<DiscType> => {
      if (_flippingDisc) return 'flower'
      _flippingDisc = true
      try {
        const { room, gameState, players, sessionId, isCpuGame, myDiscs, _cpuDiscs } = get()
        const myPlayer = players.find(p => p.session_id === sessionId)
        if (!myPlayer || !gameState || !room) return 'flower'

        const newFlipCount = gameState.flip_count + 1

        if (isCpuGame) {
          const realDisc = [...myDiscs, ..._cpuDiscs].find(d => d.id === discId)
          const realType = realDisc?.disc_type ?? 'flower'

          set(s => ({
            publicDiscs: s.publicDiscs.map(d =>
              d.id === discId
                ? { ...d, disc_type: realType, is_flipped: true, flipped_by: myPlayer.id }
                : d,
            ),
            myDiscs: s.myDiscs.map(d =>
              d.id === discId ? { ...d, is_flipped: true, flipped_by: myPlayer.id } : d,
            ),
            _cpuDiscs: s._cpuDiscs.map(d =>
              d.id === discId ? { ...d, is_flipped: true, flipped_by: myPlayer.id } : d,
            ),
            gameState: { ...s.gameState!, flip_count: newFlipCount, updated_at: ts() },
          }))

          return realType
        }

        // Online: optimistically mark as flipped locally to prevent double-tap
        set(s => ({
          isLoading: true,
          publicDiscs: s.publicDiscs.map(d =>
            d.id === discId ? { ...d, is_flipped: true, flipped_by: myPlayer.id } : d,
          ),
          myDiscs: s.myDiscs.map(d =>
            d.id === discId ? { ...d, is_flipped: true, flipped_by: myPlayer.id } : d,
          ),
        }))
        try {
          const { data: updatedDisc, error } = await roomDb.from('placed_discs')
            .update({ is_flipped: true, flipped_by: myPlayer.id })
            .eq('id', discId)
            .select()
            .single()
          if (error) throw error
          await roomDb.from('game_states').update({
            flip_count: newFlipCount, updated_at: ts(),
          }).eq('id', gameState.id)
          const realType = (updatedDisc?.disc_type as DiscType) ?? 'flower'
          set(s => ({
            isLoading: false,
            gameState: s.gameState ? { ...s.gameState, flip_count: newFlipCount } : null,
            publicDiscs: s.publicDiscs.map(d =>
              d.id === discId ? { ...d, disc_type: realType } : d,
            ),
          }))
          return realType
        } catch (e) {
          set({ error: onlineError(e), isLoading: false })
          return 'flower'
        }
      } finally {
        _flippingDisc = false
      }
    },

    // ── startCpuGame ──────────────────────────────────────────────────────────
    startCpuGame: async (playerName, cpuCount, difficulty) => {
      set({ isLoading: true, error: null })
      // Disconnect any active online subscription before starting a CPU game
      const prevSub = get()._subscription
      if (prevSub) {
        roomDb.removeChannel(prevSub)
        set({ _subscription: null })
      }
      roomDb.leave()
      const sessionId = get().sessionId
      const roomId = crypto.randomUUID()

      const room: Room = {
        id: roomId,
        room_code: generateRoomCode(),
        status: 'playing',
        host_id: sessionId,
        max_players: cpuCount + 1,
        current_round: 1,
        password: null,
        created_at: ts(),
        updated_at: ts(),
      }

      const humanId = crypto.randomUUID()
      const humanPlayer: Player = {
        id: humanId,
        room_id: roomId,
        session_id: sessionId,
        created_at: ts(),
        ...getInitialPlayerState(playerName, PLAYER_COLORS[0], 1, false),
      }

      const cpuPlayers: Player[] = Array.from({ length: cpuCount }, (_, i) => ({
        id: crypto.randomUUID(),
        room_id: roomId,
        session_id: `cpu-${i}-${crypto.randomUUID()}`,
        created_at: ts(),
        ...getInitialPlayerState(`CPU ${i + 1}`, PLAYER_COLORS[i + 1], i + 2, true),
      }))

      const allPlayers = [humanPlayer, ...cpuPlayers]
      const firstPlayer = [...allPlayers].sort((a, b) => a.seat_order - b.seat_order)[0]

      const initialGameState: GameState = {
        id: crypto.randomUUID(),
        room_id: roomId,
        round_number: 1,
        phase: 'place',
        current_player_id: firstPlayer.id,
        highest_bid: 0,
        highest_bidder_id: null,
        pass_count: 0,
        flip_count: 0,
        turn_started_at: ts(),
        last_emote: null,
        created_at: ts(),
        updated_at: ts(),
      }

      const initPermCards: Record<string, { flowers: number; bombs: number }> = {}
      for (const p of allPlayers) initPermCards[p.id] = { flowers: 3, bombs: 1 }

      set({
        room,
        players: allPlayers,
        gameState: initialGameState,
        myDiscs: [],
        publicDiscs: [],
        _cpuDiscs: [],
        _foldedPlayerIds: [],
        _permCards: initPermCards,
        isCpuGame: true,
        cpuDifficulty: difficulty as 'easy' | 'normal' | 'hard',
        _myPlayerId: humanId,
        isLoading: false,
      })

      _cpuRunning = false
      await processCpuTurns()
    },

    // ── subscribeToRoom ───────────────────────────────────────────────────────
    subscribeToRoom: (_roomCode) => {
      const { _subscription, room, _myPlayerId } = get()
      if (_subscription) roomDb.removeChannel(_subscription)
      if (!room) return

      const roomId = room.id

      roomDb.from('players').select().eq('room_id', roomId).then(({ data }) => {
        if (!data || data.length === 0) return
        // 別ルームへ移動済みの場合は古いフェッチ結果を捨てる
        if (get().room?.id !== roomId) return
        set({ players: cleanNames(data) })
      })

      const channel = roomDb
        .channel()
        .on('postgres_changes', { table: 'rooms' }, payload => {
          if (payload.eventType !== 'DELETE') {
            const newRoom = payload.new
            set({ room: newRoom })
            if (newRoom.status === 'finished') {
              roomDb.from('players').select().eq('room_id', roomId).then(({ data }) => {
                if (!data || get().room?.id !== roomId) return
                set({ players: cleanNames(data) })
              })
            }
          }
        })
        .on('postgres_changes', { table: 'players' }, payload => {
          if (payload.eventType === 'INSERT') {
            const p = payload.new
            set(s => s.players.some(x => x.id === p.id)
              ? {}
              : { players: [...s.players, p] })
          } else if (payload.eventType === 'UPDATE') {
            set(s => ({
              players: s.players.map(p => p.id === payload.new.id ? payload.new : p),
            }))
            // 番の途中で抜けた人の席を、CPU が引きつぐ
            const gs = get().gameState
            if (payload.new.is_cpu && !payload.old.is_cpu && gs?.current_player_id === payload.new.id) {
              processOnlineCpuTurn(payload.new, gs)
            }
          } else {
            set(s => ({ players: s.players.filter(p => p.id !== payload.old.id) }))
          }
        })
        .on('postgres_changes', { table: 'game_states' }, payload => {
          if (payload.eventType !== 'DELETE') {
            const newGs = payload.new
            const prevGs = get().gameState
            const roundChanged = prevGs != null && newGs.round_number !== prevGs.round_number

            // ゲーム開始時 (prevGs === null) はプレイヤー一覧と gameState を同時に
            // セットして「...の手番」フリーズを防ぐ。
            if (prevGs === null) {
              roomDb.from('players').select().eq('room_id', roomId).then(({ data }) => {
                if (get().room?.id !== roomId) return
                const freshPlayers = (data && data.length > 0) ? data : get().players
                const permCards: Record<string, { flowers: number; bombs: number }> = {}
                for (const p of freshPlayers) {
                  if (!p.is_eliminated) permCards[p.id] = { flowers: p.flower_count, bombs: p.bomb_count }
                }
                set(s => ({
                  gameState: newGs,
                  players: freshPlayers,
                  _permCards: Object.keys(s._permCards).length === 0 ? permCards : s._permCards,
                }))
                const s2 = get()
                if (!s2.isCpuGame) {
                  const cp2 = freshPlayers.find(p => p.id === newGs.current_player_id)
                  if (cp2?.is_cpu) {
                    processOnlineCpuTurn(cp2, newGs)
                  } else if (cp2 && !cp2.is_eliminated && newGs.phase === 'place') {
                    const check = () => {
                      const s3 = get()
                      const p3 = s3.players.find(p => p.id === cp2.id)
                      if (p3 && p3.flower_count + p3.bomb_count === 0) processOnlineEmptyHandTurn(p3, newGs)
                    }
                    if (cp2.flower_count + cp2.bomb_count === 0) check()
                    else setTimeout(check, 800)
                  }
                }
              })
              return
            }

            set({
              gameState: newGs,
              ...(roundChanged ? { publicDiscs: [], myDiscs: [], _cpuDiscs: [], _permCards: {} } : {}),
              _foldedPlayerIds: newGs.folded_ids ?? [],
            })

            if (roundChanged) {
              roomDb.from('players').select().eq('room_id', roomId).then(({ data }) => {
                if (!data || data.length === 0) return
                if (get().room?.id !== roomId) return
                const permCards: Record<string, { flowers: number; bombs: number }> = {}
                for (const p of data) {
                  if (!p.is_eliminated) permCards[p.id] = { flowers: p.flower_count, bombs: p.bomb_count }
                }
                set({ players: data, _permCards: permCards })
              })
            }

            // 再接続直後など current_player_id がローカルの players に見つからない場合も再フェッチする。
            const needsPlayerRefetch = (() => {
              if (!newGs.current_player_id) return false
              const freshState = get()
              return freshState.players.length > 0 &&
                !freshState.players.some(p => p.id === newGs.current_player_id)
            })()
            if (needsPlayerRefetch) {
              roomDb.from('players').select().eq('room_id', roomId).then(({ data }) => {
                if (!data || data.length === 0) return
                if (get().room?.id !== roomId) return
                const permCards: Record<string, { flowers: number; bombs: number }> = {}
                for (const p of data) {
                  if (!p.is_eliminated) permCards[p.id] = { flowers: p.flower_count, bombs: p.bomb_count }
                }
                set(s => ({
                  players: data,
                  _permCards: Object.keys(s._permCards).length === 0 ? permCards : s._permCards,
                }))
                // プレイヤー一覧更新後、CPUターンを再チェック
                const s2 = get()
                if (!s2.isCpuGame) {
                  const cp2 = data.find(p => p.id === newGs.current_player_id)
                  if (cp2?.is_cpu) processOnlineCpuTurn(cp2, newGs)
                }
              })
            }

            // Any client processes CPU turns and detects empty-hand human players
            const s = get()
            if (!s.isCpuGame) {
              const cp = s.players.find(p => p.id === newGs.current_player_id)
              if (cp?.is_cpu) {
                processOnlineCpuTurn(cp, newGs)
              } else if (cp && !cp.is_eliminated && newGs.phase === 'place') {
                const check = () => {
                  const s2 = get()
                  const p2 = s2.players.find(p => p.id === cp.id)
                  if (p2 && p2.flower_count + p2.bomb_count === 0) {
                    processOnlineEmptyHandTurn(p2, newGs)
                  }
                }
                if (cp.flower_count + cp.bomb_count === 0) check()
                else setTimeout(check, 800)
              }
            }
          }
        })
        .on('postgres_changes', { table: 'placed_discs' }, payload => {
          if (payload.eventType === 'DELETE') return
          const disc = payload.new
          const isOwn = disc.player_id === _myPlayerId
          const publicDisc: PlacedDisc = isOwn || disc.is_flipped
            ? disc
            : { ...disc, disc_type: 'flower' }

          if (payload.eventType === 'INSERT') {
            set(s => {
              if (s.publicDiscs.some(d => d.id === disc.id)) return {}
              return {
                publicDiscs: [...s.publicDiscs, publicDisc],
                myDiscs: isOwn ? [...s.myDiscs, disc] : s.myDiscs,
              }
            })
          } else {
            set(s => ({
              publicDiscs: s.publicDiscs.map(d => d.id === disc.id ? publicDisc : d),
              myDiscs: isOwn ? s.myDiscs.map(d => d.id === disc.id ? disc : d) : s.myDiscs,
            }))
          }
        })
        .on('system', {}, ({ link }) => {
          if (link === 'closed') { set({ isReconnecting: false, roomClosed: !getWinner(get().players) }); return }
          if (link === 'down') { set({ isReconnecting: true }); return }
          set({ isReconnecting: false })
          // つながった（つなぎ直した）とき。切れている間の動きは届いていないので、まるごと読み直す
          Promise.all([
            roomDb.from('rooms').select().eq('id', roomId).maybeSingle(),
            roomDb.from('players').select().eq('room_id', roomId),
            roomDb.from('game_states').select().eq('room_id', roomId).maybeSingle(),
            roomDb.from('placed_discs').select().eq('room_id', roomId),
          ]).then(([{ data: freshRoom }, { data: freshPlayers }, { data: gs }, { data: discs }]) => {
            const myId = get()._myPlayerId
            if (get().room?.id !== roomId || !freshRoom || !freshPlayers) return
            if (!freshPlayers.some(p => p.id === myId)) { set({ roomClosed: true }); return }
            set({ room: freshRoom, players: cleanNames(freshPlayers) })
            if (!gs) return
            const placed = (discs ?? []).filter(d => d.round_number === gs.round_number)
            const permCards: Record<string, { flowers: number; bombs: number }> = {}
            for (const p of freshPlayers) {
              if (p.is_eliminated) continue
              const own = placed.filter(d => d.player_id === p.id)
              const bombs = own.filter(d => d.disc_type === 'bomb').length
              permCards[p.id] = { flowers: p.flower_count + own.length - bombs, bombs: p.bomb_count + bombs }
            }
            set({
              gameState: gs,
              publicDiscs: placed.map(d => d.player_id === myId || d.is_flipped ? d : { ...d, disc_type: 'flower' as DiscType }),
              myDiscs: placed.filter(d => d.player_id === myId),
              _foldedPlayerIds: gs.folded_ids ?? [],
              _permCards: permCards,
            })
            const cp = freshPlayers.find(p => p.id === gs.current_player_id)
            if (cp?.is_cpu) processOnlineCpuTurn(cp, gs)
          })
        })
        .subscribe()

      set({ _subscription: channel })
    },

    // ── advanceAfterChallenge ─────────────────────────────────────────────────
    advanceAfterChallenge: async (result, _bombOwnerId) => {
      const { players, gameState, room, isCpuGame, sessionId } = get()
      const myPlayer = players.find(p => p.session_id === sessionId)
      if (!myPlayer || !gameState || !room) return

      if (result === 'win') {
        const updatedPlayers = players.map(p =>
          p.id !== myPlayer.id ? p : { ...p, win_count: p.win_count + 1 },
        )
        const winner = getWinner(updatedPlayers)
        if (winner) {
          if (!isCpuGame) {
            await Promise.all([
              roomDb.from('players').update({ win_count: myPlayer.win_count + 1 }).eq('id', myPlayer.id),
              roomDb.from('rooms').update({ status: 'finished' }).eq('id', room.id),
            ])
          }
          set({ players: updatedPlayers })
          return
        }
        if (isCpuGame) {
          startNextRound(myPlayer.id, updatedPlayers, room, gameState)
          await processCpuTurns()
        } else {
          const { data: roundDiscs } = await roomDb
            .from('placed_discs').select()
            .eq('room_id', room.id).eq('round_number', gameState.round_number)
          const permFromDB: Record<string, { flowers: number; bombs: number }> = {}
          for (const p of updatedPlayers) {
            if (p.is_eliminated) continue
            const placed = (roundDiscs ?? []).filter(d => d.player_id === p.id)
            permFromDB[p.id] = {
              flowers: p.flower_count + placed.filter(d => d.disc_type === 'flower').length,
              bombs:   p.bomb_count   + placed.filter(d => d.disc_type === 'bomb').length,
            }
          }
          set({ _permCards: permFromDB })
          const resetPlayers = updatedPlayers.map(p => {
            if (p.is_eliminated) return p
            const perm = permFromDB[p.id]
            return perm ? { ...p, flower_count: perm.flowers, bomb_count: perm.bombs } : p
          })
          await Promise.all(
            resetPlayers.filter(p => !p.is_eliminated).map(p =>
              roomDb.from('players').update({
                flower_count: p.flower_count,
                bomb_count: p.bomb_count,
                ...(p.id === myPlayer.id ? { win_count: myPlayer.win_count + 1 } : {}),
              }).eq('id', p.id)
            )
          )
          const newRound = gameState.round_number + 1
          await roomDb.from('game_states').update({
            round_number: newRound, phase: 'place',
            current_player_id: myPlayer.id,
            highest_bid: 0, highest_bidder_id: null,
            pass_count: 0, flip_count: 0,
            turn_started_at: ts(), last_emote: null, updated_at: ts(),
          }).eq('id', gameState.id)
          await roomDb.from('placed_discs')
            .delete().eq('room_id', room.id).eq('round_number', gameState.round_number)
          set({ players: resetPlayers, publicDiscs: [], myDiscs: [], _cpuDiscs: [], _foldedPlayerIds: [] })
        }
      } else {
        // Challenge loss: remove one random card permanently.
        if (isCpuGame) {
          const { _permCards } = get()
          const currentPerm = _permCards[myPlayer.id] ?? { flowers: 3, bombs: 1 }
          const permTotal = currentPerm.flowers + currentPerm.bombs
          const loseBomb = permTotal > 0 && currentPerm.bombs > 0 && Math.random() < currentPerm.bombs / permTotal
          const newPerm = {
            flowers: loseBomb ? currentPerm.flowers : Math.max(0, currentPerm.flowers - 1),
            bombs:   loseBomb ? Math.max(0, currentPerm.bombs - 1) : currentPerm.bombs,
          }
          const isEliminated = newPerm.flowers + newPerm.bombs === 0
          const updatedPermCards = { ..._permCards, [myPlayer.id]: newPerm }
          const updatedPlayers = players.map(p => {
            if (p.id !== myPlayer.id) return p
            return { ...p, flower_count: newPerm.flowers, bomb_count: newPerm.bombs, is_eliminated: isEliminated }
          })
          set({ _permCards: updatedPermCards })
          const winner = getWinner(updatedPlayers)
          if (winner) { set({ players: updatedPlayers }); return }
          const updatedMe = updatedPlayers.find(p => p.id === myPlayer.id)!
          const starterId = updatedMe.is_eliminated
            ? getNextActivePlayer(updatedPlayers, myPlayer.id)?.id ?? myPlayer.id
            : myPlayer.id
          startNextRound(starterId, updatedPlayers, room, gameState)
          if (_cpuRunning) {
            // Old CPU loop still sleeping; it will pick up the new round state when it wakes.
            // Safety retry in case it exits before processing this round's first CPU turn.
            setTimeout(() => {
              const s = get()
              if (!s.isCpuGame || !s.gameState || _cpuRunning) return
              const curr = s.players.find(p => p.id === s.gameState!.current_player_id)
              if (curr?.is_cpu) processCpuTurns()
            }, 900)
          } else {
            await processCpuTurns()
          }
        } else {
          // Online: fetch placed_discs first so bomb-loss is computed from authoritative perm values
          const { data: roundDiscs } = await roomDb
            .from('placed_discs').select()
            .eq('room_id', room.id).eq('round_number', gameState.round_number)
          const permFromDB: Record<string, { flowers: number; bombs: number }> = {}
          for (const p of players) {
            if (p.is_eliminated) continue
            const placed = (roundDiscs ?? []).filter(d => d.player_id === p.id)
            permFromDB[p.id] = {
              flowers: p.flower_count + placed.filter(d => d.disc_type === 'flower').length,
              bombs:   p.bomb_count   + placed.filter(d => d.disc_type === 'bomb').length,
            }
          }
          const currentPerm = permFromDB[myPlayer.id] ?? { flowers: 3, bombs: 1 }
          const permTotal = currentPerm.flowers + currentPerm.bombs
          const loseBomb = permTotal > 0 && currentPerm.bombs > 0 && Math.random() < currentPerm.bombs / permTotal
          const newPerm = {
            flowers: loseBomb ? currentPerm.flowers : Math.max(0, currentPerm.flowers - 1),
            bombs:   loseBomb ? Math.max(0, currentPerm.bombs - 1) : currentPerm.bombs,
          }
          const isEliminated = newPerm.flowers + newPerm.bombs === 0
          permFromDB[myPlayer.id] = newPerm
          set({ _permCards: permFromDB })
          const updatedPlayers = players.map(p => {
            if (p.id !== myPlayer.id) return p
            return { ...p, flower_count: newPerm.flowers, bomb_count: newPerm.bombs, is_eliminated: isEliminated }
          })
          const winner = getWinner(updatedPlayers)
          if (winner) {
            await Promise.all([
              roomDb.from('players').update({
                flower_count: newPerm.flowers,
                bomb_count: newPerm.bombs,
                is_eliminated: isEliminated,
              }).eq('id', myPlayer.id),
              roomDb.from('rooms').update({ status: 'finished' }).eq('id', room.id),
            ])
            set({ players: updatedPlayers })
            return
          }
          const updatedMe = updatedPlayers.find(p => p.id === myPlayer.id)!
          const starterId = updatedMe.is_eliminated
            ? getNextActivePlayer(updatedPlayers, myPlayer.id)?.id ?? myPlayer.id
            : myPlayer.id
          const resetPlayers = updatedPlayers.map(p => {
            if (p.is_eliminated) return p
            const perm = permFromDB[p.id]
            return perm ? { ...p, flower_count: perm.flowers, bomb_count: perm.bombs } : p
          })
          await Promise.all([
            ...resetPlayers.filter(p => !p.is_eliminated).map(p =>
              roomDb.from('players').update({
                flower_count: p.flower_count,
                bomb_count: p.bomb_count,
              }).eq('id', p.id)
            ),
            ...(isEliminated ? [
              roomDb.from('players').update({
                flower_count: 0, bomb_count: 0, is_eliminated: true,
              }).eq('id', myPlayer.id),
            ] : []),
          ])
          const newRound = gameState.round_number + 1
          await roomDb.from('game_states').update({
            round_number: newRound, phase: 'place',
            current_player_id: starterId,
            highest_bid: 0, highest_bidder_id: null,
            pass_count: 0, flip_count: 0,
            turn_started_at: ts(), last_emote: null, updated_at: ts(),
          }).eq('id', gameState.id)
          await roomDb.from('placed_discs')
            .delete().eq('room_id', room.id).eq('round_number', gameState.round_number)
          set({ players: resetPlayers, publicDiscs: [], myDiscs: [], _cpuDiscs: [], _foldedPlayerIds: [] })
        }
      }
    },

    // ── sendEmote ─────────────────────────────────────────────────────────────
    sendEmote: async (type: EmoteType) => {
      const { gameState, players, sessionId, isCpuGame } = get()
      const myPlayer = players.find(p => p.session_id === sessionId)
      if (!myPlayer || !gameState) return
      const emote = { playerId: myPlayer.id, type, sentAt: ts() }
      if (isCpuGame) {
        set(s => ({ gameState: s.gameState ? { ...s.gameState, last_emote: emote } : null }))
      } else {
        await roomDb.from('game_states').update({ last_emote: emote }).eq('id', gameState.id)
      }
    },

    // ── unsubscribeFromRoom ───────────────────────────────────────────────────
    unsubscribeFromRoom: () => {
      const channel = get()._subscription
      if (channel) {
        roomDb.removeChannel(channel)
        set({ _subscription: null })
      }
    },

    // ── resumeCpuTurns ────────────────────────────────────────────────────────
    restoreCpuGame: (snapshot) => {
      // 別のタブで走らせていた CPU処理はこのタブには無いので、必ず解いておく。
      _cpuRunning = false
      set({
        room: snapshot.room,
        players: snapshot.players,
        gameState: snapshot.gameState,
        myDiscs: snapshot.myDiscs,
        publicDiscs: snapshot.publicDiscs,
        isCpuGame: true,
        cpuDifficulty: snapshot.cpuDifficulty,
        _myPlayerId: snapshot.myPlayerId,
        _cpuDiscs: snapshot.cpuDiscs ?? [],
        _foldedPlayerIds: snapshot.foldedPlayerIds ?? [],
        _permCards: snapshot.permCards ?? {},
        isLoading: false,
        error: null,
        isReconnecting: false,
        roomClosed: false,
        _subscription: null,
        _cpuLog: null,
      })
    },

    resumeCpuTurns: async () => {
      const s = get()
      if (!s.isCpuGame || !s.gameState) return
      const current = s.players.find(p => p.id === s.gameState!.current_player_id)
      if (current?.is_cpu) await processCpuTurns()
    },

    // ── resetGame ─────────────────────────────────────────────────────────────
    resetGame: () => {
      clearCpuGame()
      _cpuRunning = false
      const channel = get()._subscription
      if (channel) roomDb.removeChannel(channel)
      roomDb.leave()
      set({
        room: null,
        players: [],
        gameState: null,
        myDiscs: [],
        publicDiscs: [],
        _cpuDiscs: [],
        _foldedPlayerIds: [],
        _permCards: {},
        isLoading: false,
        error: null,
        isCpuGame: false,
        cpuDifficulty: 'normal',
        isReconnecting: false,
        roomClosed: false,
        _subscription: null,
        _myPlayerId: null,
        _cpuLog: null,
      })
    },
  }
})

// CPU対戦の進行を保存しておく。
// 状態が変わるたびに書くので、どの時点で別タブを開いても続きから始められる。
// 通信対戦は、部屋を作った人の画面に状態があるため対象にしない。
useGameStore.subscribe(state => {
  if (!state.isCpuGame || !state.room || !state.gameState) return
  saveCpuGame({
    room: state.room,
    players: state.players,
    gameState: state.gameState,
    myDiscs: state.myDiscs,
    publicDiscs: state.publicDiscs,
    cpuDifficulty: state.cpuDifficulty,
    myPlayerId: state._myPlayerId,
    cpuDiscs: state._cpuDiscs,
    foldedPlayerIds: state._foldedPlayerIds,
    permCards: state._permCards,
  })
})

// CPU の動きの知らせは部屋を作った人の画面で作られるので、ほかの人にも配る
useGameStore.subscribe((state, prev) => {
  if (state._cpuLog && state._cpuLog !== prev._cpuLog && !state.isCpuGame && roomDb.isHost()) roomDb.sendLog(state._cpuLog)
})
roomDb.onLog(log => useGameStore.setState({ _cpuLog: log }))

// 手元の試験（?peerhost=…）のときだけ、2台の中身を見比べられるようにする
if (new URLSearchParams(location.search).has('peerhost')) Object.assign(window, { __bomb: useGameStore })
