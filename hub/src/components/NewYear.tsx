import { useEffect, useState, type ReactNode } from 'react'
import { games, type Game } from '../games'
import { isNewYear } from '../homeGroups'

const IDS = ['sugoroku', 'koikoi', 'hanaawase', 'babanuki', 'sevens', 'oichokabu', 'daifugo']

/**
 * お正月のあいだだけ、いちばん上に出す棚。
 * 日付で変わるので、配るHTMLには入れず、開いたあとに出す（中身が食い違わないように）。
 */
export default function NewYear({ grid, tile }: { grid: string; tile: (game: Game) => ReactNode }) {
  const [on, setOn] = useState(false)
  useEffect(() => { setOn(isNewYear(new Date())) }, [])
  if (!on) return null
  return (
    <section id="season" className="mb-5 p-3" style={{ background: '#ffe0d8', border: '2px solid #4a3524', borderRadius: '16px' }}>
      <h2 className="font-serif-jp font-black text-[14px] mb-2.5" style={{ color: '#4a3524' }}>お正月に遊ぶなら</h2>
      <div className={grid}>
        <a
          href="/play/fukuwarai/"
          className="flex flex-col items-center gap-1 px-1 pt-2 pb-1.5 no-underline transition-transform duration-150 active:scale-95"
          style={{ borderRadius: '14px', background: '#fffaf0', border: '2px solid #4a3524', boxShadow: '2px 2px 0 #4a3524' }}
        >
          <img src="/play/fukuwarai/icon.svg" alt="" className="w-[52px] h-[52px] rounded-full" style={{ border: '2.5px solid #4a3524' }} />
          <span className="font-sans-jp font-bold text-[11px] leading-tight text-center flex items-center" style={{ color: '#4a3524', minHeight: '28px' }}>福笑い</span>
          <span className="font-sans-jp font-bold text-[9px] leading-none" style={{ color: '#4a3524' }}>お正月だけ</span>
        </a>
        {IDS.map(id => games.find(g => g.id === id)).filter((g): g is Game => g?.status === 'available').map(tile)}
      </div>
    </section>
  )
}
