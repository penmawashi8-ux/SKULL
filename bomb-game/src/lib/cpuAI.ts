import type { Player, GameState, PlacedDisc, DiscType } from '../types/game'
import { CPU_TABLE } from './cpuTable'

function thinkDelay(): Promise<void> {
  return new Promise((resolve) =>
    setTimeout(resolve, 400 + Math.random() * 100)
  )
}

// ─── むずかしいCPU（学習した表で打つ） ─────────────────────────────────────────
//
// 自分どうしの対戦をくり返して作った「この状況ならどれを何割で選ぶか」の表を使う。
// 作り方と強さの確認は hub/analysis/bomb/（learn.cpp・match.cpp・crosscheck）。
// 見るのは、その席の人に見えていること（自分の札・枚数・宣言）だけ。

/** 0=りんご 1=爆弾 2=降りる 3〜6=今の宣言+1〜+4 */
const ACTIONS = 7
let table: Map<number, number[]> | null = null

function getTable(): Map<number, number[]> {
  if (table) return table
  table = new Map()
  let key = 0
  for (const item of CPU_TABLE.split(',')) {
    const [diff, rates] = item.split(':')
    key += parseInt(diff, 36)
    table.set(key, Array.from({ length: ACTIONS }, (_, i) => (i < rates.length ? parseInt(rates[i], 36) : 0)))
  }
  return table
}

// このラウンドで宣言した人。めくる順番と、自分が宣言済みかの判断に使う
let biddersRound = ''
const bidders = new Set<string>()
function noteBidder(gs: GameState, id: string | null) {
  const round = `${gs.room_id}:${gs.round_number}`
  if (round !== biddersRound) {
    biddersRound = round
    bidders.clear()
  }
  if (id) bidders.add(id)
}

function pickFromTable(cpu: Player, gs: GameState, players: Player[], discs: PlacedDisc[], bidding: boolean, canBid: boolean): number {
  const round = discs.filter((d) => d.round_number === gs.round_number)
  const own = round.filter((d) => d.player_id === cpu.id).sort((a, b) => a.position - b.position)
  const alive = players.filter((p) => !p.is_eliminated).length
  const total = round.length
  const bombPos = own.findIndex((d) => d.disc_type === 'bomb') + 1
  const bid = gs.highest_bid
  const holder = gs.highest_bidder_id

  const legal = Array.from({ length: ACTIONS }, (_, a) => {
    if (a === 0) return !bidding && cpu.flower_count > 0
    if (a === 1) return !bidding && cpu.bomb_count > 0
    if (a === 2) return bidding && holder !== null
    return (bidding || canBid) && bid + a - 2 <= total
  })

  let key = bidding ? 1 : 0
  const put = (v: number, m: number) => { key = key * m + Math.min(v, m - 1) }
  put(alive, 7)
  // 勝ち点と相手の残り枚数は、2人になったときだけ見る（表の作り方に合わせる）
  const rival = alive === 2 ? players.find((p) => !p.is_eliminated && p.id !== cpu.id) : undefined
  put(rival ? cpu.win_count : 0, 2)
  put(rival ? rival.win_count : 0, 2)
  put(rival ? rival.flower_count + rival.bomb_count + round.filter((d) => d.player_id === rival.id).length : 0, 5)
  put(cpu.flower_count + cpu.bomb_count + own.length, 5)
  put(cpu.flower_count, 4)
  put(cpu.bomb_count, 2)
  put(own.length, 5)
  put(bombPos, 5)
  put(total, 25)
  if (bidding) {
    put(bid, 13)
    put(holder ? round.filter((d) => d.player_id === holder).length : 0, 5)
    put(alive - 1 - gs.pass_count, 6)
    put(bidders.has(cpu.id) ? 1 : 0, 2)
  }

  const row = getTable().get(key)
  const weights = legal.map((ok, a) => (ok && row ? row[a] : 0))
  const sum = weights.reduce((a, b) => a + b, 0)
  if (sum > 0) {
    let u = Math.random() * sum
    for (let a = 0; a < ACTIONS; a++) {
      if (weights[a] === 0) continue
      u -= weights[a]
      if (u < 0) return a
    }
  }

  // 表に無い、めったに起きない状況。確実にめくれる枚数までは宣言する
  const safe = bombPos ? own.length - bombPos : own.length
  if (bidding) {
    if (holder === null) return 2 + Math.min(4, Math.max(1, safe))
    return bid < safe + (bombPos ? 0 : 1) ? 3 : 2
  }
  if (canBid && own.length >= 2) return 2 + Math.min(4, Math.max(1, safe))
  return legal[0] ? 0 : 1
}

/** 置く段での手。数字は宣言する枚数 */
function decideHardPlace(cpu: Player, gs: GameState, players: Player[], discs: PlacedDisc[], canBid: boolean): DiscType | number {
  noteBidder(gs, null)
  const a = pickFromTable(cpu, gs, players, discs, false, canBid)
  return a === 0 ? 'flower' : a === 1 ? 'bomb' : gs.highest_bid + a - 2
}

/**
 * 置く段の手番。全員が1枚以上置いたあとは、札を置くかわりに宣言を始めてもよい。
 * discs は中身の分かる札の一覧だが、使うのは自分の札の中身と、ほかの人の枚数だけ。
 */
export async function cpuDecideTurn(
  cpu: Player,
  gameState: GameState,
  players: Player[],
  discs: PlacedDisc[],
  difficulty: string,
  canBid: boolean
): Promise<{ action: 'bid'; amount: number } | { action: 'place'; disc: DiscType }> {
  if (difficulty === 'hard') {
    await thinkDelay()
    const move = decideHardPlace(cpu, gameState, players, discs, canBid)
    if (typeof move === 'number') {
      noteBidder(gameState, cpu.id)
      return { action: 'bid', amount: move }
    }
    return { action: 'place', disc: move }
  }
  if (canBid && Math.random() < (difficulty === 'normal' ? 0.35 : 0.2)) {
    return { action: 'bid', amount: gameState.highest_bid + 1 }
  }
  return { action: 'place', disc: await cpuDecidePlace(cpu, difficulty) }
}

// ─── cpuDecidePlace ───────────────────────────────────────────────────────────

async function cpuDecidePlace(
  cpu: Player,
  difficulty: string
): Promise<DiscType> {
  await thinkDelay()

  // 選択肢がない場合は強制
  if (cpu.bomb_count === 0) return 'flower'
  if (cpu.flower_count === 0) return 'bomb'

  if (difficulty === 'easy') {
    return Math.random() < 0.4 ? 'bomb' : 'flower'
  }

  // 残りカードが少ないほど爆弾を置く圧が高まる
  const totalCards = cpu.flower_count + cpu.bomb_count
  const bombRate = totalCards <= 1 ? 0.5 : 0.25
  return Math.random() < bombRate ? 'bomb' : 'flower'
}

// ─── cpuDecideBidOrFold ───────────────────────────────────────────────────────

export async function cpuDecideBidOrFold(
  cpu: Player,
  gameState: GameState,
  players: Player[],
  discs: PlacedDisc[],
  difficulty: string
): Promise<{ action: 'bid' | 'fold'; amount?: number }> {
  await thinkDelay()

  const round = gameState.round_number
  const currentBid = gameState.highest_bid
  const roundDiscs = discs.filter((d) => d.round_number === round)
  const totalDiscs = roundDiscs.length

  noteBidder(gameState, gameState.highest_bidder_id)

  // これ以上入札できない場合は必ずフォールド
  if (currentBid >= totalDiscs) return { action: 'fold' }
  if (difficulty === 'hard') {
    const a = pickFromTable(cpu, gameState, players, discs, true, true)
    if (a === 2) return { action: 'fold' }
    noteBidder(gameState, cpu.id)
    return { action: 'bid', amount: currentBid + a - 2 }
  }
  // 誰も入札していない場合は必ず入札（フォールドするとチャレンジャー不在でフリーズ）
  if (gameState.highest_bidder_id === null) return { action: 'bid', amount: currentBid + 1 }

  if (difficulty === 'easy') {
    if (Math.random() < 0.6) return { action: 'fold' }
    const amount = currentBid + 1 + Math.floor(Math.random() * 2)
    if (amount > totalDiscs) return { action: 'fold' }
    return { action: 'bid', amount }
  }

  const ownDiscs = roundDiscs.filter((d) => d.player_id === cpu.id)
  const ownFlowers = ownDiscs.filter((d) => d.disc_type === 'flower').length
  const ownHasBomb = ownDiscs.some((d) => d.disc_type === 'bomb')
  // 自分のスタックの安全枚数（爆弾を置いていれば花の枚数のみ）
  const ownSafeCount = ownHasBomb ? ownFlowers : ownDiscs.length

  // normal: 他プレイヤーの約40%が花と楽観的に見積もる
  const otherDiscsCount = totalDiscs - ownDiscs.length
  const bidTarget = ownSafeCount + Math.floor(otherDiscsCount * 0.4)
  if (bidTarget <= currentBid || Math.random() < 0.35) return { action: 'fold' }
  return { action: 'bid', amount: currentBid + 1 }
}

// ─── cpuDecideFlipTarget ──────────────────────────────────────────────────────

export async function cpuDecideFlipTarget(
  cpu: Player,
  _players: Player[],
  discs: PlacedDisc[],
  alreadyFlipped: string[],
  difficulty: string
): Promise<string> {
  await thinkDelay()

  const flippedSet = new Set(alreadyFlipped)
  const unflipped = discs.filter((d) => !flippedSet.has(d.id) && !d.is_flipped)

  // ルール上、自分のスタックを先にすべてめくる義務がある
  const ownUnflipped = unflipped
    .filter((d) => d.player_id === cpu.id)
    .sort((a, b) => b.position - a.position) // position大 = スタック上部

  if (ownUnflipped.length > 0) return ownUnflipped[0].id

  // 他プレイヤーのスタックから選択
  const othersUnflipped = unflipped.filter((d) => d.player_id !== cpu.id)

  if (othersUnflipped.length === 0) return ''

  if (difficulty === 'easy') {
    return othersUnflipped[Math.floor(Math.random() * othersUnflipped.length)].id
  }

  // normal: 枚数の少ないスタックの上部を優先
  // hard: 自分から宣言した人（りんごが多い）→ めくりかけの山 → 枚数の少ない山
  const byPlayer = new Map<string, PlacedDisc[]>()
  for (const disc of othersUnflipped) {
    if (!byPlayer.has(disc.player_id)) byPlayer.set(disc.player_id, [])
    byPlayer.get(disc.player_id)!.push(disc)
  }

  const rank = (id: string, rest: PlacedDisc[]) => {
    if (difficulty !== 'hard') return rest.length
    const started = discs.some((d) => d.player_id === id && (flippedSet.has(d.id) || d.is_flipped))
    return (bidders.has(id) ? 0 : 100) + (started ? 0 : 10) + rest.length
  }
  const sorted = [...byPlayer.entries()].sort((a, b) => rank(a[0], a[1]) - rank(b[0], b[1]))
  const targetStack = sorted[0][1].sort((a, b) => b.position - a.position)
  return targetStack[0].id
}
