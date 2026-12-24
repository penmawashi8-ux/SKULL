import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useGameStore } from '../store/gameStore'

/**
 * オンラインの部屋の見張り。
 * ブラウザの「戻る」で部屋の画面を離れたら抜け、部屋を作った人がいなくなったら知らせる。
 */
export function RoomWatcher() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const roomClosed = useGameStore(s => s.roomClosed)
  const leaveRoom = useGameStore(s => s.leaveRoom)

  useEffect(() => {
    if (!/^\/(room|game|online)\b/.test(pathname)) leaveRoom()
  }, [pathname, leaveRoom])

  if (!roomClosed) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6" style={{ background: 'rgba(74,53,36,0.55)' }}>
      <div
        role="alertdialog"
        aria-labelledby="room-closed"
        className="w-full max-w-sm rounded-2xl p-6 text-center"
        style={{ background: '#fff3d6', border: '2.5px solid #4a3524', fontFamily: "'Zen Maru Gothic', sans-serif" }}
      >
        <p id="room-closed" className="text-[#4a3524] font-bold mb-2">部屋とのつながりが切れました</p>
        <p className="text-[#5c4733] text-sm mb-5 leading-relaxed">
          部屋を作った人が抜けると、その部屋は終わります。
        </p>
        <button
          onClick={() => { useGameStore.getState().resetGame(); navigate('/menu', { replace: true }) }}
          className="w-full py-3 rounded-xl text-[#fffaf0] font-bold"
          style={{ background: '#d53439', boxShadow: '3px 3px 0 #4a3524' }}
        >
          メニューへ戻る
        </button>
      </div>
    </div>
  )
}
