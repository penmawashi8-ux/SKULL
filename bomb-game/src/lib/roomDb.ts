// オンライン対戦の部屋。サーバーを使わず、部屋を作った人の画面が部屋のデータを持つ。
//
// ほかの人は、その画面に直接つないで（WebRTC）「この行を書きかえて」と頼み、
// 変わった行は全員に配られる。from().update().eq() や channel().on() の形は、
// 以前使っていた Supabase に合わせてある。ゲームの進行（gameStore）を変えずに済むため。
//
// 決まりごと
//  - 部屋を作った人がいなくなると、部屋も終わる
//  - ほかの人が抜けたら CPU が代わりに打つ。同じ端末で戻ってくれば、また自分で打てる

import type { DataConnection, Peer as PeerType, PeerOptions } from 'peerjs'
import type { Database } from './database.types'
import { safeName } from './ngName'

type Tables = Database['public']['Tables']
type TableName = keyof Tables
type Row<K extends TableName> = Tables[K]['Row']
type AnyRow = Record<string, unknown> & { id: string }

type Op = 'select' | 'insert' | 'update' | 'delete'
interface Request { op: Op; table: TableName; where: [string, unknown][]; values?: Record<string, unknown> }
interface RowEvent { table: TableName; eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: AnyRow; old: AnyRow }

export type CpuLog = { id: string; message: string; type: 'place' | 'bid' | 'fold' | 'flip' | 'result' }
export type Link = 'up' | 'down' | 'closed'

/** 部屋に入れない・作れないわけ */
export class RoomError extends Error {
  kind: 'notfound' | 'taken' | 'network' | 'refused'
  constructor(kind: RoomError['kind'], message: string) {
    super(message)
    this.kind = kind
  }
}

const NETWORK = 'いまオンライン対戦につながりません。電波のいいところで、もう一度お試しください。CPU対戦は遊べます。'
const PING_MS = 4_000
/** これだけ何も届かなければ、切れたとみなす */
const SILENT_MS = 16_000
/** 切れてからこれだけ待って、CPU に代わる */
const AWAY_MS = 10_000
/** 待合室で切れたままの人を、部屋から外すまで */
const WAITING_DROP_MS = 60_000
/** 部屋の人とつながらないとき、あきらめるまで */
const GIVE_UP_MS = 60_000

// ── 部屋の状態（この画面で同時に入れる部屋は1つ） ─────────────────────────────

let peer: PeerType | null = null
let role: 'none' | 'host' | 'guest' = 'none'
let code = ''
let session = ''
let ticker: ReturnType<typeof setInterval> | null = null
/** 入り直すたびに変わる番号。前の部屋の後始末が、今の部屋に効かないようにする */
let epoch = 0

// 部屋を作った人だけが使う
let store: Record<TableName, AnyRow[]> = emptyStore()
let guests = new Map<string, { conn: DataConnection; seen: number }>()
let dropped = new Map<string, number>()

// 入った人だけが使う
let hostConn: DataConnection | null = null
let hostSeen = 0
let downSince = 0
let nextId = 1
let waiting = new Map<number, { req: Request; done: (rows: AnyRow[] | null) => void }>()
let turnClock = { host: '', local: '' }

type Listener = { table?: TableName; cb: (payload: never) => void; system?: boolean }
class Channel {
  listeners: Listener[] = []
  on(type: 'system', cfg: object, cb: (e: { link: Link }) => void): this
  on<K extends TableName>(
    type: 'postgres_changes',
    cfg: { table: K },
    cb: (p: { eventType: RowEvent['eventType']; new: Row<K>; old: Row<K> }) => void,
  ): this
  on(type: string, cfg: { table?: TableName }, cb: (payload: never) => void): this {
    this.listeners.push({ table: cfg.table, cb, system: type === 'system' })
    return this
  }
  subscribe(): this {
    channels.add(this)
    if (role === 'host' || hostConn?.open) setTimeout(() => { if (channels.has(this)) this.link('up') })
    return this
  }
  link(link: Link) { for (const l of this.listeners) if (l.system) (l.cb as (e: { link: Link }) => void)({ link }) }
  row(e: RowEvent) { for (const l of this.listeners) if (l.table === e.table) (l.cb as unknown as (p: RowEvent) => void)(structuredClone(e)) }
}
export type RoomChannel = Channel
const channels = new Set<Channel>()
const emitRow = (e: RowEvent) => { for (const c of [...channels]) c.row(e) }
const emitLink = (l: Link) => { for (const c of [...channels]) c.link(l) }

let onLog: (log: CpuLog) => void = () => {}

function emptyStore(): Record<TableName, AnyRow[]> {
  return { rooms: [], players: [], game_states: [], placed_discs: [] }
}

const DEFAULTS: Record<TableName, Record<string, unknown>> = {
  rooms: { status: 'waiting', max_players: 6, current_round: 1, password: null },
  players: { is_cpu: false, flower_count: 3, bomb_count: 1, win_count: 0, is_eliminated: false },
  game_states: {
    phase: 'place', current_player_id: null, highest_bid: 0, highest_bidder_id: null,
    pass_count: 0, flip_count: 0, turn_started_at: null, last_emote: null, folded_ids: [],
  },
  placed_discs: { is_flipped: false, flipped_by: null },
}

// ── データの読み書き（部屋を作った人の画面で動く） ────────────────────────────

function run(req: Request): AnyRow[] {
  const rows = store[req.table]
  if (!rows) return []
  const hit = (r: AnyRow) => req.where.every(([k, v]) => r[k] === v)
  const out: RowEvent[] = []
  let result: AnyRow[] = []
  const now = new Date().toISOString()

  if (req.op === 'select') {
    result = rows.filter(hit)
  } else if (req.op === 'insert') {
    const v = req.values as AnyRow
    // 返事が届かずに送り直されたもの。2枚置いたことにしない
    const again = rows.find(r => r.id === v.id)
    if (again) return [structuredClone(again)]
    const row: AnyRow = { ...DEFAULTS[req.table], created_at: now, updated_at: now, ...v }
    if (req.table === 'players') row.player_name = safeName(String(row.player_name))
    rows.push(row)
    result = [row]
    out.push({ table: req.table, eventType: 'INSERT', new: row, old: row })
  } else if (req.op === 'update') {
    const v = { ...req.values }
    // 端末ごとに時計がずれているので、持ち時間はこの画面の時計でそろえる
    if ('turn_started_at' in v) v.turn_started_at = now
    result = rows.filter(hit)
    for (const row of result) {
      const old = { ...row }
      Object.assign(row, v)
      if (req.table === 'game_states') row.folded_ids = foldedAfter(old, row)
      out.push({ table: req.table, eventType: 'UPDATE', new: row, old })
    }
  } else {
    result = rows.filter(hit)
    store[req.table] = rows.filter(r => !hit(r))
    for (const row of result) out.push({ table: req.table, eventType: 'DELETE', new: row, old: row })
  }

  const events = structuredClone(out)
  if (events.length) {
    const mine = epoch
    setTimeout(() => {
      if (mine !== epoch) return
      for (const e of events) {
        for (const g of guests.values()) send(g.conn, { e })
        emitRow(e)
      }
    })
  }
  return structuredClone(result)
}

/** 降りた人の一覧。途中でつなぎ直した人にも正しく伝わるよう、データの側で数える */
function foldedAfter(old: AnyRow, row: AnyRow): unknown {
  const before = (old.folded_ids ?? []) as string[]
  if (row.round_number !== old.round_number || !row.pass_count) return []
  return (row.pass_count as number) > (old.pass_count as number) && old.current_player_id
    ? [...before, old.current_player_id]
    : before
}

// ── 問い合わせの組み立て ──────────────────────────────────────────────────────

type Result<T> = { data: T; error: null } | { data: null; error: Error }

class Query<K extends TableName, T> implements PromiseLike<Result<T>> {
  private one: '' | 'must' | 'maybe' = ''
  private req: Request
  constructor(req: Request) { this.req = req }
  eq(key: keyof Row<K> & string, value: unknown): this { this.req.where.push([key, value]); return this }
  select(): Query<K, Row<K>[]> { return this as unknown as Query<K, Row<K>[]> }
  single(): Query<K, Row<K>> { this.one = 'must'; return this as unknown as Query<K, Row<K>> }
  maybeSingle(): Query<K, Row<K> | null> { this.one = 'maybe'; return this as unknown as Query<K, Row<K> | null> }
  then<A = Result<T>, B = never>(
    ok?: ((v: Result<T>) => A | PromiseLike<A>) | null,
    ng?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): Promise<A | B> {
    return ask(this.req).then((rows): Result<T> => {
      if (!rows) return { data: null, error: new Error(NETWORK) }
      if (!this.one) return { data: rows as unknown as T, error: null }
      if (!rows.length && this.one === 'must') return { data: null, error: new Error('見つかりません') }
      return { data: (rows[0] ?? null) as unknown as T, error: null }
    }).then(ok, ng)
  }
}

function ask(req: Request): Promise<AnyRow[] | null> {
  if (role === 'host') return Promise.resolve(run(req))
  if (role === 'none') return Promise.resolve(null)
  return new Promise(resolve => {
    const id = nextId++
    waiting.set(id, { req, done: rows => { waiting.delete(id); resolve(rows) } })
    // 切れている間のぶんは、つなぎ直したときに送る
    if (hostConn?.open) send(hostConn, { q: id, req })
  })
}

// ── 通信 ──────────────────────────────────────────────────────────────────────

type Message =
  | { hello: string }
  | { welcome: true }
  | { refuse: string }
  | { bye: true }
  | { ping: true }
  | { q: number; req: Request }
  | { a: number; rows: AnyRow[] }
  | { e: RowEvent }
  | { log: CpuLog }

function send(conn: DataConnection | null, msg: Message) {
  if (conn?.open) try { void conn.send(msg) } catch { /* 切れかけ。見張りが拾う */ }
}

async function newPeer(id?: string): Promise<PeerType> {
  const { Peer } = await import('peerjs')
  const q = new URLSearchParams(location.search)
  // 手元の試験では、仲介役を自前のものに切り替える（本番では付けない）
  const opts: PeerOptions = q.get('peerhost')
    ? { debug: 0, host: q.get('peerhost')!, port: Number(q.get('peerport')), path: '/', secure: false, config: { iceServers: [] } }
    : { debug: 0 }
  return id ? new Peer(id, opts) : new Peer(opts)
}

const peerId = (c: string) => `bgcat-bomb-r-${c}`

function openPeer(p: PeerType): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new RoomError('network', NETWORK)), 12_000)
    p.on('open', () => { clearTimeout(timer); resolve() })
    p.on('error', e => {
      clearTimeout(timer)
      reject(e.type === 'unavailable-id' ? new RoomError('taken', 'その部屋はもうあります') : new RoomError('network', NETWORK))
    })
  })
}

/** 仲介役との線が切れたら（画面を離れたときなど）つなぎ直す。遊んでいる人どうしの線には関わらない */
function keepPeer() {
  if (peer && peer.disconnected && !peer.destroyed) try { peer.reconnect() } catch { /* 次の見回りで */ }
}

async function host(roomCode: string, sessionId: string): Promise<void> {
  leave()
  const mine = ++epoch
  const p = await newPeer(peerId(roomCode))
  try { await openPeer(p) } catch (e) { p.destroy(); throw e }
  if (mine !== epoch) { p.destroy(); throw new RoomError('network', NETWORK) }
  peer = p; role = 'host'; code = roomCode; session = sessionId
  store = emptyStore(); guests = new Map(); dropped = new Map()
  p.on('connection', acceptGuest)
  ticker = setInterval(hostTick, PING_MS)
}

function acceptGuest(conn: DataConnection) {
  const mine = epoch
  let who = ''
  conn.on('data', raw => {
    if (mine !== epoch) return
    const msg = raw as Message
    if ('hello' in msg) {
      if (msg.hello === session) { send(conn, { refuse: 'この端末で作った部屋です。ほかの端末から入ってください。' }); return }
      who = msg.hello
      const before = guests.get(who)
      if (before && before.conn !== conn) before.conn.close()
      guests.set(who, { conn, seen: Date.now() })
      dropped.delete(who)
      send(conn, { welcome: true })
      setAway(who, false)
      return
    }
    const g = guests.get(who)
    if (!g || g.conn !== conn) return
    g.seen = Date.now()
    if ('q' in msg) send(conn, { a: msg.q, rows: run(msg.req) })
    else if ('bye' in msg) { guests.delete(who); dropped.delete(who); removeGuest(who) }
  })
  conn.on('close', () => {
    if (mine !== epoch || guests.get(who)?.conn !== conn) return
    guests.delete(who)
    dropped.set(who, Date.now())
  })
}

function hostTick() {
  keepPeer()
  const now = Date.now()
  for (const [who, g] of [...guests]) {
    if (now - g.seen > SILENT_MS) { guests.delete(who); dropped.set(who, now); g.conn.close() }
    else send(g.conn, { ping: true })
  }
  const playing = store.rooms[0]?.status !== 'waiting'
  for (const [who, since] of [...dropped]) {
    if (playing && now - since > AWAY_MS) setAway(who, true)
    if (!playing && now - since > WAITING_DROP_MS) { dropped.delete(who); removeGuest(who) }
  }
}

const seatOf = (who: string) => store.players.find(p => p.session_id === who)

/** 席を CPU に渡す・本人に返す */
function setAway(who: string, away: boolean) {
  const p = seatOf(who)
  if (p && p.is_cpu !== away) run({ op: 'update', table: 'players', where: [['id', p.id]], values: { is_cpu: away } })
}

function removeGuest(who: string) {
  const p = seatOf(who)
  if (!p) return
  if (store.rooms[0]?.status === 'waiting') run({ op: 'delete', table: 'players', where: [['id', p.id]] })
  else setAway(who, true)
}

/** 部屋につなぐ。patient なら、部屋の人が画面を離れている間も少し待つ */
async function join(roomCode: string, sessionId: string, patient = true): Promise<void> {
  leave()
  const mine = ++epoch
  const p = await newPeer()
  try {
    await openPeer(p)
    const until = Date.now() + (patient ? 12_000 : 0)
    for (;;) {
      try { await dial(p, roomCode, sessionId, mine); break } catch (e) {
        if (!(e instanceof RoomError) || e.kind !== 'notfound' || Date.now() > until) throw e
        await new Promise(r => setTimeout(r, 1_500))
      }
      if (mine !== epoch) throw new RoomError('network', NETWORK)
    }
  } catch (e) {
    p.destroy()
    if (mine === epoch) { hostConn = null; role = 'none' }
    throw e
  }
  peer = p; role = 'guest'; code = roomCode; session = sessionId
  downSince = 0
  ticker = setInterval(guestTick, PING_MS)
}

function dial(p: PeerType, roomCode: string, sessionId: string, mine: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const conn = p.connect(peerId(roomCode), { reliable: true })
    let settled = false
    const fail = (e: RoomError) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      p.off('error', onError)
      conn.close()
      reject(e)
    }
    const onError = (e: { type: string }) => fail(e.type === 'peer-unavailable'
      ? new RoomError('notfound', 'ルームが見つかりません。コードと、部屋を作った人が画面を開いているかを確かめてください。')
      : new RoomError('network', NETWORK))
    const timer = setTimeout(() => fail(new RoomError('network',
      '部屋の人とつながりませんでした。ネットワークの種類によっては、つながらないことがあります。Wi-Fiに変えて試してください。')), 15_000)
    p.on('error', onError)
    conn.on('open', () => send(conn, { hello: sessionId }))
    conn.on('data', raw => {
      const msg = raw as Message
      if ('refuse' in msg) { fail(new RoomError('refused', msg.refuse)); return }
      if ('welcome' in msg && !settled) {
        settled = true
        clearTimeout(timer)
        p.off('error', onError)
        if (mine !== epoch) { conn.close(); reject(new RoomError('network', NETWORK)); return }
        hostConn = conn
        hostSeen = Date.now()
        resolve()
        return
      }
      if (mine === epoch && hostConn === conn) fromHost(msg)
    })
    conn.on('close', () => {
      fail(new RoomError('network', NETWORK))
      if (mine === epoch && hostConn === conn) lostHost()
    })
  })
}

/** 部屋の人の時計で書かれた手番の開始時刻を、この端末の時計に直す */
function localize(table: TableName, row: AnyRow): AnyRow {
  if (table !== 'game_states' || !row.turn_started_at) return row
  if (turnClock.host !== row.turn_started_at) {
    turnClock = { host: row.turn_started_at as string, local: new Date().toISOString() }
  }
  return { ...row, turn_started_at: turnClock.local }
}

function fromHost(msg: Message) {
  hostSeen = Date.now()
  if ('a' in msg) {
    const w = waiting.get(msg.a)
    w?.done(msg.rows.map(r => localize(w.req.table, r)))
  } else if ('e' in msg) emitRow({ ...msg.e, new: localize(msg.e.table, msg.e.new) })
  else if ('log' in msg) onLog(msg.log)
  else if ('bye' in msg) { leave(true); emitLink('closed') }
}

function lostHost() {
  const conn = hostConn
  hostConn = null
  conn?.close()
  if (!downSince) { downSince = Date.now(); emitLink('down') }
}

let redialing = false
function guestTick() {
  keepPeer()
  if (hostConn) {
    if (Date.now() - hostSeen > SILENT_MS) lostHost()
    else send(hostConn, { ping: true })
  }
  if (hostConn || redialing || !peer) return
  if (Date.now() - downSince > GIVE_UP_MS) { leave(true); emitLink('closed'); return }
  redialing = true
  const mine = epoch
  void (async () => {
    try {
      if (peer!.destroyed) { const p = await newPeer(); await openPeer(p); if (mine !== epoch) { p.destroy(); return } peer = p }
      await dial(peer!, code, session, mine)
      downSince = 0
      for (const [id, w] of waiting) send(hostConn, { q: id, req: w.req })
      emitLink('up')
    } catch { /* 次の見回りでもう一度 */ } finally { redialing = false }
  })()
}

/** 部屋から抜ける。部屋を作った人なら、部屋を閉じる */
function leave(silent = false) {
  epoch++
  if (ticker) clearInterval(ticker)
  ticker = null
  if (!silent) {
    send(hostConn, { bye: true })
    for (const g of guests.values()) send(g.conn, { bye: true })
  }
  const old = peer
  // 「抜けます」が届くまで、線を切るのを少し待つ
  if (old) setTimeout(() => old.destroy(), 400)
  peer = null; hostConn = null; role = 'none'
  guests = new Map(); dropped = new Map()
  for (const w of [...waiting.values()]) w.done(null)
  waiting = new Map()
}

if (typeof window !== 'undefined') {
  // タブを閉じたとき。ほかのアプリに切り替えただけでは呼ばれない
  window.addEventListener('pagehide', () => leave())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return
    keepPeer()
    if (role === 'guest') guestTick()
  })
}

export const roomDb = {
  host,
  join,
  leave: () => leave(),
  isHost: () => role === 'host',
  /** 全員ぶんの札。CPU の手を決める、部屋を作った人の画面だけが見る */
  allDiscs: () => structuredClone(store.placed_discs) as unknown as Row<'placed_discs'>[],
  onLog: (cb: (log: CpuLog) => void) => { onLog = cb },
  sendLog: (log: CpuLog) => { for (const g of guests.values()) send(g.conn, { log }) },

  from: <K extends TableName>(table: K) => ({
    select: () => new Query<K, Row<K>[]>({ op: 'select', table, where: [] }),
    insert: (values: Tables[K]['Insert']) =>
      new Query<K, Row<K>[]>({ op: 'insert', table, where: [], values: { id: crypto.randomUUID(), ...values } }),
    update: (values: Tables[K]['Update']) => new Query<K, Row<K>[]>({ op: 'update', table, where: [], values: { ...values } }),
    delete: () => new Query<K, Row<K>[]>({ op: 'delete', table, where: [] }),
  }),
  channel: () => new Channel(),
  removeChannel: (c: Channel) => { channels.delete(c) },
}

const SESSION_KEY = 'skull_session_id'

export function getSessionId(): string {
  let sessionId = localStorage.getItem(SESSION_KEY)
  if (!sessionId) {
    sessionId = crypto.randomUUID()
    localStorage.setItem(SESSION_KEY, sessionId)
  }
  return sessionId
}
