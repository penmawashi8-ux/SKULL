// 試験用。Googleの窓の代わりに、window.__who の人としてログインする
export * from 'firebase/auth'
import { GoogleAuthProvider, signInWithCredential, reauthenticateWithCredential } from 'firebase/auth'
const who = () => { if (!window.__who) throw Object.assign(new Error(), { code: 'auth/popup-closed-by-user' }); return GoogleAuthProvider.credential(JSON.stringify({ sub: window.__who, email: window.__who + '@example.com', email_verified: true })) }
export const signInWithPopup = async (a) => signInWithCredential(a, who())
export const reauthenticateWithPopup = async (u) => reauthenticateWithCredential(u, who())
