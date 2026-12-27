import { EASE_LABEL, easeOf } from '../ruleEase'

/** ルールのかんたんさを、5つの丸で出す。丸が多いほど、おぼえることが少ない */
export function EaseDots({ id, size = 6 }: { id: string; size?: number }) {
  const n = easeOf(id)
  return (
    <span role="img" aria-label={`ルールのかんたんさ 5段階の${n}（${EASE_LABEL[n]}）`} style={{ display: 'inline-flex', gap: size / 3, verticalAlign: 'middle' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} style={{ width: size, height: size, borderRadius: '50%', border: '1px solid #4a3524', background: i <= n ? '#4a3524' : 'transparent' }} />
      ))}
    </span>
  )
}
