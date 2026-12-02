// CPU対戦の進行を保存しておき、別タブや再読み込みのあとも続きから遊べるようにする。
//
// 経緯: このゲームは静的な SPA で、対戦の状態は画面の中（メモリ）だけに持っていた。
// そのため「別タブで大きく開く」を押すと最初の画面に戻り、途中の対戦が消えていた。
// ボドゲ広場のゲームページに埋め込んで出しているので、このリンクはよく押される。
// GameScreen には「データが無ければトップへ戻す」処理があり、まさにそこへ落ちていた。
//
// ゲーム本体（/play/bomb/）と埋め込み元は同じオリジンなので、
// localStorage に置けば別タブからもそのまま読める。
// 通信対戦は状態がサーバー側にあるため、ここでは扱わない。

import type { Room, Player, GameState, PlacedDisc } from '../types/game'

const KEY = 'bomb_cpu_save_v1'

/**
 * これより古い保存は使わない。
 * 何日も前に離れた対戦を勝手に再開されても、本人には何のことか分からない。
 */
const MAX_AGE_MS = 24 * 60 * 60 * 1000

/** 復元に要るものだけ。通信まわり（購読など）は持ち越せないので入れない。 */
export interface CpuSnapshot {
  room: Room
  players: Player[]
  gameState: GameState
  myDiscs: PlacedDisc[]
  publicDiscs: PlacedDisc[]
  cpuDifficulty: 'easy' | 'normal' | 'hard'
  myPlayerId: string | null
  cpuDiscs: PlacedDisc[]
  foldedPlayerIds: string[]
  permCards: Record<string, { flowers: number; bombs: number }>
}

interface Stored {
  savedAt: number
  snapshot: CpuSnapshot
}

export function saveCpuGame(snapshot: CpuSnapshot): void {
  try {
    const stored: Stored = { savedAt: Date.now(), snapshot }
    window.localStorage.setItem(KEY, JSON.stringify(stored))
  } catch {
    // プライベートウィンドウや容量超過では書けない。
    // 保存できなくても、このタブで遊ぶぶんには支障がない。
  }
}

export function loadCpuGame(): CpuSnapshot | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed: Partial<Stored> = JSON.parse(raw)
    if (typeof parsed.savedAt !== 'number') return null
    if (Date.now() - parsed.savedAt > MAX_AGE_MS) {
      clearCpuGame()
      return null
    }
    const s = parsed.snapshot
    // 欠けた内容で盤面を出すと操作できない画面になって詰むので、
    // 要るものが揃っているときだけ返す。揃っていなければ最初から始めてもらう。
    if (!s) return null
    if (!s.room?.room_code || !s.gameState?.id) return null
    if (!Array.isArray(s.players) || s.players.length === 0) return null
    if (!Array.isArray(s.myDiscs) || !Array.isArray(s.publicDiscs)) return null
    return s
  } catch {
    return null
  }
}

export function clearCpuGame(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // 消せなくても MAX_AGE_MS で無効になる
  }
}
