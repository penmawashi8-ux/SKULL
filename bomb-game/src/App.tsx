// HashRouter を使う理由:
// 静的ホスト（GitHub Pages）には SPA フォールバックが無いため、
// /game/XXX のような深いURLを直接開くと 404 になる。
// ハッシュなら常に index.html が返るので、どこに置いても壊れない。
// 参加はルームコードの入力で行いURLを配らないので、見た目以外の影響は無い。
import { HashRouter, Routes, Route } from 'react-router-dom'
import { HomeScreen } from './screens/HomeScreen'
import { ModeSelectScreen } from './screens/ModeSelectScreen'
import { CpuSetupScreen } from './screens/CpuSetupScreen'
import { CreateRoomScreen } from './screens/CreateRoomScreen'
import { JoinRoomScreen } from './screens/JoinRoomScreen'
import { RoomListScreen } from './screens/RoomListScreen'
import { LobbyScreen } from './screens/LobbyScreen'
import { GameScreen } from './screens/GameScreen'
import { ReconnectBanner } from './components/ReconnectBanner'
import { UpdatePrompt } from './components/UpdatePrompt'

export default function App() {
  return (
    <HashRouter>
      <ReconnectBanner />
      <UpdatePrompt />
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/menu" element={<ModeSelectScreen />} />
        <Route path="/cpu" element={<CpuSetupScreen />} />
        <Route path="/online/create" element={<CreateRoomScreen />} />
        <Route path="/online/join" element={<JoinRoomScreen />} />
        <Route path="/online/rooms" element={<RoomListScreen />} />
        <Route path="/room/:roomCode" element={<LobbyScreen />} />
        <Route path="/game/:roomCode" element={<GameScreen />} />
      </Routes>
    </HashRouter>
  )
}
