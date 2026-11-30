// public/ に置いた画像のURLを作る。
//
// これまで <img src="/bomb.svg"> のように絶対パスで書いていた。
// サイトの直下に置いている間はそれで正しかったが、ボドゲ広場本体へ
// /play/bomb/ として同梱したとき、boardgamecat.com/bomb.svg を
// 探しにいって404になり、画像が全部壊れた。
//
// import.meta.env.BASE_URL はビルド時の base（単体なら "/"、
// 同梱なら "/play/bomb/"）が入るので、これを前に付ければ
// どちらに置いても同じコードで正しいURLになる。
export function asset(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\//, '')
}
