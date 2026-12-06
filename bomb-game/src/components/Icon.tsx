import { ICON_PATHS, type IconName } from '../iconPaths'

/**
 * 自作のアイコン。絵文字は端末まかせで、iOS・Android・PCでまったく別の絵になる。
 * 線の太さも色もこちらで決められるよう、線画のSVGで描く。
 * 形の実体は ../hub/public/play/lib/icons.js（サイト全体で共通）。
 */
export function Icon({ name, size = 16, className, style }: {
  name: IconName
  size?: number
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flexShrink: 0, ...style }}
      dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] }}
    />
  )
}
