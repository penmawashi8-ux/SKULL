// ゲームごとの差し色を、文字として読める濃さに直す。
//
// 差し色はアイコンや帯の「地」として選んだ色なので、紙色の上に文字として
// 置くと 3〜4 しかなく、WCAG の 4.5 に届かない。色みは変えずに明るさだけ
// 落として使う。記事ページ（GameEmbed）と最近遊んだゲームの両方で使う。

export const CARD_BG = '#dcceb3'
export const INK = '#4a3524'
export const PAPER = '#fffaf0'

export function toRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16)) as [number, number, number]
}
export function toHex(rgb: number[]): string {
  return '#' + rgb.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')
}
export function luminance(hex: string): number {
  const v = toRgb(hex).map(x => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
}
export function contrast(a: string, b: string): number {
  const l1 = luminance(a), l2 = luminance(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}
/** 文字として使える濃さまで落とした差し色。 */
export function readable(hex: string, bg: string, min = 4.5): string {
  let f = 1
  let out = hex
  while (f > 0.05) {
    out = toHex(toRgb(hex).map(x => x * f))
    if (contrast(out, bg) >= min) return out
    f -= 0.04
  }
  return INK
}
/** その色を地にしたとき、上に載せて読める文字色。 */
export function onColor(bg: string): string {
  return contrast(PAPER, bg) >= contrast(INK, bg) ? PAPER : INK
}
