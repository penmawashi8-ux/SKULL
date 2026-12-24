import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useGameStore } from '../store/gameStore'
import type { RoomListItem } from '../types/game'
import { playButtonPress } from '../lib/sounds'

const RANDOM_NAMES = ['騎士', '魔法使い', '盗賊', '詩人', '商人', '旅人', '冒険者', '忍者', '吟遊詩人', '錬金術師']

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return `${diff}秒前`
  if (diff < 3600) return `${Math.floor(diff / 60)}分前`
  return `${Math.floor(diff / 3600)}時間前`
}

export function RoomListScreen() {
  const navigate = useNavigate()
  const { joinRoom, isLoading, error } = useGameStore()

  const [rooms, setRooms] = useState<RoomListItem[]>([])
  const [fetching, setFetching] = useState(true)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<RoomListItem | null>(null)
  const [defaultName] = useState(() => RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)])
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const joiningRef = useRef(false)

  async function fetchRooms() {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const { data } = await supabase
      .from('rooms')
      .select('id, room_code, max_players, password, created_at, players(id)')
      .eq('status', 'waiting')
      .gte('created_at', oneHourAgo)
      .order('created_at', { ascending: false })

    setFailed(!data)
    if (!data) { setFetching(false); return }

    const roomRows = data as Array<{
      id: string
      room_code: string
      max_players: number
      password: string | null
      created_at: string
      players: { id: string }[]
    }>

    setRooms(
      roomRows.map(r => ({
        id: r.id,
        room_code: r.room_code,
        max_players: r.max_players,
        current_players: Array.isArray(r.players) ? r.players.length : 0,
        has_password: r.password != null && r.password !== '',
        created_at: r.created_at,
      }))
    )
    setFetching(false)
  }

  useEffect(() => {
    fetchRooms()

    const ch = supabase
      .channel('room-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, fetchRooms)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, fetchRooms)
      .subscribe()

    return () => { supabase.removeChannel(ch) }
  }, [])

  async function handleJoin() {
    if (!selected || joiningRef.current || isSubmitting || isLoading) return
    joiningRef.current = true
    setIsSubmitting(true)
    try {
      await joinRoom(selected.room_code, name.trim() || defaultName, selected.has_password ? password : undefined)
      if (!useGameStore.getState().error) {
        navigate(`/room/${selected.room_code}`)
      }
    } finally {
      joiningRef.current = false
      setIsSubmitting(false)
    }
  }

  function openSheet(room: RoomListItem) {
    playButtonPress()
    setSelected(room)
    setPassword('')
  }

  function closeSheet() {
    setSelected(null)
    setPassword('')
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
          ルームを探す
        </h1>
        <button
          onClick={() => { fetchRooms() }}
          className="ml-auto text-[#5c4733] hover:text-[#4a3524] text-xs transition-colors"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif", touchAction: 'manipulation' }}
        >
          更新
        </button>
      </div>

      {/* Code join shortcut */}
      <div className="flex-shrink-0 px-6 pb-3">
        <button
          onClick={() => { playButtonPress(); navigate('/online/join') }}
          className="w-full py-2.5 rounded-xl border border-[rgba(74,53,36,0.16)] text-[#5c4733] text-sm active:scale-[0.97] transition-transform"
          style={{ fontFamily: "'Zen Maru Gothic', sans-serif", touchAction: 'manipulation' }}
        >
          コードで直接参加する →
        </button>
      </div>

      {/* Room list */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-8 flex flex-col gap-3">
        {fetching ? (
          <p className="text-[#5c4733] text-sm text-center pt-12" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            読み込み中...
          </p>
        ) : failed ? (
          <p role="alert" className="text-[#5c4733] text-sm text-center pt-12 leading-relaxed" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
            いまオンライン対戦につながりません。<br />時間をおいて「更新」を押してください。CPU対戦は遊べます。
          </p>
        ) : rooms.length === 0 ? (
          <div className="flex flex-col items-center gap-4 pt-16">
            <p className="text-[#5c4733] text-sm text-center" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
              待機中のルームがありません
            </p>
            <button
              onClick={() => { playButtonPress(); navigate('/online/create') }}
              className="px-6 py-3 rounded-xl text-[#4a3524] text-sm font-semibold active:scale-[0.97] transition-transform"
              style={{
                background: '#d53439',
                touchAction: 'manipulation',
              }}
            >
              ＋ ルームを作る
            </button>
          </div>
        ) : (
          rooms.map(room => (
            <button
              key={room.id}
              onClick={() => openSheet(room)}
              className="w-full text-left px-4 py-4 rounded-2xl border border-[rgba(74,53,36,0.16)] bg-[rgba(74,53,36,0.03)] active:scale-[0.98] transition-transform"
              style={{ touchAction: 'manipulation' }}
            >
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[#4a3524] font-bold text-lg tracking-wider"
                      style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                    >
                      {room.room_code}
                    </span>
                    {room.has_password && (
                      <span className="text-[rgba(232,192,32,0.80)] text-sm" title="パスワードあり"></span>
                    )}
                  </div>
                  <p className="text-[#5c4733] text-xs mt-0.5" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                    {timeAgo(room.created_at)}
                  </p>
                </div>
                <div className="flex-shrink-0 text-right">
                  <p
                    className={`text-sm font-bold ${
                      room.current_players >= room.max_players ? 'text-[#d53439]' : 'text-[#256336]'
                    }`}
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                  >
                    {room.current_players} / {room.max_players}
                  </p>
                  <p className="text-[#5c4733] text-xs" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>人</p>
                </div>
                <span className="text-[#5c4733] text-lg ml-1">›</span>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Join bottom sheet */}
      <AnimatePresence>
        {selected && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(74,53,36,0.35)] backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeSheet}
          >
            <motion.div
              className="w-full max-w-lg bg-[#fff3d6] border-t border-[rgba(74,53,36,0.16)] rounded-t-3xl p-6 pb-10"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-[rgba(74,53,36,0.14)] rounded-full mx-auto mb-5" />

              <div className="flex items-center gap-2 mb-5">
                <span
                  className="text-2xl font-bold text-[#4a3524] tracking-wider"
                  style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                >
                  {selected.room_code}
                </span>
                {selected.has_password && <span className="text-[rgba(232,192,32,0.80)]"></span>}
                <span className="ml-auto text-[#5c4733] text-sm" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                  {selected.current_players} / {selected.max_players} 人
                </span>
              </div>

              <div className="flex flex-col gap-4">
                {/* Name */}
                <div>
                  <label className="block text-[#5c4733] text-xs mb-1.5" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                    あなたの名前
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    maxLength={12}
                    placeholder={defaultName}
                    className="w-full px-4 py-3 rounded-xl bg-[rgba(74,53,36,0.03)] border border-[rgba(74,53,36,0.16)] text-[#4a3524] placeholder-white/20 focus:outline-none focus:border-[rgba(213,52,57,0.60)]"
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                  />
                </div>

                {/* Password (only if room is locked) */}
                {selected.has_password && (
                  <div>
                    <label className="block text-[#5c4733] text-xs mb-1.5" style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}>
                      パスワード
                    </label>
                    <input
                      type="text"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      maxLength={20}
                      placeholder="パスワードを入力"
                      autoComplete="off"
                      className="w-full px-4 py-3 rounded-xl bg-[rgba(74,53,36,0.03)] border border-[rgba(74,53,36,0.16)] text-[#4a3524] placeholder-white/20 focus:outline-none focus:border-[rgba(213,52,57,0.60)]"
                      style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                    />
                  </div>
                )}

                {error && (
                  <p
                    className="text-[#d53439] text-sm text-center bg-[rgba(213,52,57,0.30)] border border-[rgba(213,52,57,0.20)] rounded-xl py-2 px-3"
                    style={{ fontFamily: "'Zen Maru Gothic', sans-serif" }}
                  >
                    {error}
                  </p>
                )}

                <button
                  onClick={handleJoin}
                  disabled={isLoading || isSubmitting || (selected.has_password && !password.trim())}
                  className="w-full py-4 rounded-2xl text-[#4a3524] text-lg font-bold disabled:opacity-40 active:scale-[0.97] transition-transform"
                  style={{
                    background: '#d53439',
                    boxShadow: '3px 3px 0 #4a3524',
                    touchAction: 'manipulation',
                  }}
                >
                  {isLoading || isSubmitting ? '参加中...' : '参加する'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
