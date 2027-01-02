// 会員（Googleでログイン）の入口。/play/lib/member.js にまとめて置き、
// 記録のページと、会員が1局終えたときにだけ読み込む（record.js）。
import { initializeApp } from 'firebase/app'
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, signOut, deleteUser, connectAuthEmulator,
} from 'firebase/auth'
import { makeSync } from './core.js'

const C = window.BodogeMemberConfig
const R = window.BodogeRecord
const app = initializeApp(C.firebase)
// 記録のページだけ、押したらすぐ窓が開くように先に用意する（iPhoneは間があくと窓を止める）
const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  ...(C.page ? { popupRedirectResolver: browserPopupRedirectResolver } : {}),
})
if (C.emulator) connectAuthEmulator(auth, C.emulator, { disableWarnings: true })
auth.languageCode = 'ja'

const provider = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p }
const url = async (uid) => {
  const u = new URL(C.firebase.databaseURL + '/members/' + uid + '.json' + (C.ns ? '?ns=' + C.ns : ''))
  u.searchParams.set('auth', await auth.currentUser.getIdToken())
  return u
}
async function call(uid, init) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000)
  try { return await fetch(await url(uid), { ...init, signal: stop.signal, cache: 'no-store' }) } finally { clearTimeout(t) }
}

const core = makeSync({
  store: localStorage,
  get: async (uid) => { const r = await call(uid, {}); if (!r.ok) throw new Error('get ' + r.status); return r.json() },
  // 決まりに合わない（ほかの端末が先に書いた）ときは 401。読み直してやり直す
  put: async (uid, row) => { const r = await call(uid, { method: 'PUT', body: JSON.stringify(row) }); if (r.ok) return true; if (r.status === 401 || r.status === 403) return false; throw new Error('put ' + r.status) },
  del: async (uid) => { const r = await call(uid, { method: 'DELETE' }); if (!r.ok) throw new Error('del ' + r.status) },
  newId: () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(36).padStart(2, '0')).join(''),
  now: () => Date.now(),
  titles: R.award,
})

// 2つのタブが同時に合わせると、端末の記録を取りちがえる
const alone = (f) => (navigator.locks ? navigator.locks.request('bgc-member', f) : f())
const need = () => { if (!auth.currentUser) throw new Error('login'); return auth.currentUser.uid }
const sync = () => alone(() => core.sync(need()))

window.BodogeMember = {
  ready: () => auth.authStateReady(),
  on: () => !!auth.currentUser,
  state: core.state,
  sync,
  login: async () => { await signInWithPopup(auth, provider()); return sync() },
  logout: async () => {
    // まだ送っていない分があるまま消すと、その分がなくなる
    await sync()
    await alone(async () => { core.forget(); await signOut(auth) })
  },
  wipe: () => alone(() => core.wipe(need())),
  leave: async () => {
    // 退会は、本人かどうかをもう一度確かめてから。先に記録、次にログインの情報を消す
    await reauthenticateWithPopup(auth.currentUser, provider())
    await alone(async () => { await core.wipe(need()); await deleteUser(auth.currentUser); core.forget() })
  },
}
