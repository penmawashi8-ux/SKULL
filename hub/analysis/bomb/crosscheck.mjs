// node crosscheck.mjs まとめたstore 試合数 強さ 人数
import { pathToFileURL } from 'node:url'
const [, , file, M, diff, N] = process.argv
const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) }
globalThis.setTimeout = (f) => { queueMicrotask(f); return 0 } // 待ち時間をなくす
const { useGameStore } = await import(pathToFileURL(file).href)
let wins = 0
for (let i = 0; i < +M; i++) {
  await useGameStore.getState().startCpuGame('あなた', N - 1, diff); const over = () => { const { players } = useGameStore.getState(); const a = players.filter((p) => !p.is_eliminated); return players.find((p) => p.win_count >= 2) ?? (a.length === 1 ? a[0] : null) }
  let guard = 0
  while (!over()) {
    if (++guard > 5000) throw new Error('進まない ' + JSON.stringify(useGameStore.getState().gameState))
    const s = useGameStore.getState(), g = s.gameState, me = s.players.find((p) => !p.is_cpu)
    if (g.current_player_id !== me.id) { await s.resumeCpuTurns(); await null; continue }
    const discs = s.publicDiscs.filter((d) => d.round_number === g.round_number), total = discs.length, mine = s.myDiscs.filter((d) => d.round_number === g.round_number), bomb = mine.some((d) => d.disc_type === 'bomb')
    if (g.phase === 'place') { const all = s.players.every((p) => p.is_eliminated || discs.some((d) => d.player_id === p.id)); if (all && me.flower_count + me.bomb_count > 0) await s.placeBid(total); else await s.placeDisc(me.flower_count ? 'flower' : 'bomb') }
    else if (g.phase === 'bid') { if (g.highest_bidder_id === null) await s.placeBid(bomb ? 1 : total); else if (bomb) await s.fold(); else await s.placeBid(total) }
    else { const left = discs.filter((d) => !d.is_flipped), own = left.filter((d) => d.player_id === me.id).sort((a, b) => b.position - a.position); let t = own[0]; if (!t) { const by = {}; for (const d of left) (by[d.player_id] ??= []).push(d); t = Object.values(by).sort((a, b) => a.length - b.length)[0].sort((a, b) => b.position - a.position)[0] } const type = await s.flipDisc(t.id); if (type === 'bomb') await s.advanceAfterChallenge('loss'); else if (useGameStore.getState().gameState.flip_count >= g.highest_bid) await useGameStore.getState().advanceAfterChallenge('win') }
  }
  wins += !over().is_cpu
}
console.log(`${diff} ${N}人 強気の優勝 ${(100 * wins / M).toFixed(2)} 誤差 ${(100 * Math.sqrt(wins / M * (1 - wins / M) / M)).toFixed(2)}`)
process.exit(0)
