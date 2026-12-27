import { useRegisterSW } from 'virtual:pwa-register/react'

// 新しい版が出ていたら、じゃまにならない時に自動で読み込み直す。画面には何も出さない。
//
// 直した問題は2つ。
// (1) 開いたままのタブに戻ってきたとき、古い版のままになっていた。
//     更新の確認が「ページを開いたとき」と「1時間ごと」だけで、
//     スマホは裏に回ったタブの時計を止めるため、確認が起きなかった。
//     → 画面に戻ってきたときにも確認する。
// (2) 新しい版が入ると、ゲームのページでも、その場で読み込み直していた。
//     オンライン対戦の途中なら、相手とのつながりが切れてしまう。
//     → ゲームのページでは読み込み直さない。次に開くページは新しい版になる。

// 確認のたびに通信するので、続けては行わない
const CHECK_GAP_MS = 5 * 60 * 1000
const TIMER_MS = 60 * 60 * 1000
// 戻ってきてからこの時間までは、読み込み直してもじゃまになりにくい
const FRESH_MS = 10 * 1000
const RELOADED_KEY = 'bgc:reloaded-at'

let shownAt = Date.now()
let checkedAt = Date.now()
let waiting = false
let registration: ServiceWorkerRegistration | undefined

/** 遊んでいる途中・書いている途中ではないか */
function safeToReload(): boolean {
  if (location.pathname.startsWith('/games/')) return false
  return ![...document.querySelectorAll('input, textarea')].some(el => (el as HTMLInputElement).value !== '')
}

function reloadIfGood() {
  if (!waiting || !safeToReload()) return
  // 見ている最中なら、次に裏へ回るか、戻ってくるまで待つ
  if (document.visibilityState === 'visible' && Date.now() - shownAt > FRESH_MS) return
  try {
    // 何かの間違いで、読み込み直しが続かないように
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_KEY)) < 30 * 1000) return
    sessionStorage.setItem(RELOADED_KEY, String(Date.now()))
  } catch { return }
  waiting = false
  location.reload()
}

function check() {
  if (!registration || Date.now() - checkedAt < CHECK_GAP_MS) return
  checkedAt = Date.now()
  registration.update().catch(() => { /* 電波が無いだけ。次に確認する */ })
}

function onShown() {
  shownAt = Date.now()
  reloadIfGood()
  check()
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') onShown()
    else reloadIfGood()
  })
  // 「戻る」で、前の画面がそのまま出てきたとき
  window.addEventListener('pageshow', e => { if (e.persisted) onShown() })
}

export function UpdatePrompt() {
  useRegisterSW({
    onRegisteredSW(_url, r) {
      registration = r
      if (r) setInterval(check, TIMER_MS)
    },
    onNeedReload() {
      waiting = true
      reloadIfGood()
    },
  })
  return null
}
