import { useId } from 'react'
import type { ElementProps } from '@terminal/element'
import './style.css'

export default function SegmentedMeter({ properties: p, language }: ElementProps) {
  const pattern = useId()
  const min = Number(p.minimum), max = Number(p.maximum)
  const value = Math.max(min, Number(p.value))
  const count = Math.max(1, Math.round(Number(p.segments)))
  const available = Boolean(p.available) && max > min
  const span = max - min
  const ratio = Number.isFinite(span) ? (value - min) / span : (value / 2 - min / 2) / (max / 2 - min / 2)
  // Even a one-pixel track can cover the entire 8192-unit authoring surface.
  const filled = available ? Math.min(8192, ratio) * count : 0
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 1 })
  const reading = available ? number.format(value) + String(p.unit) : '—'
  const missing = language === 'ru' ? 'Нет данных' : 'No reading'
  return <div className="segmented-meter" role={available ? 'meter' : 'img'}
    aria-label={String(p.label) + (available ? '' : ' · ' + missing)}
    aria-valuemin={available ? min : undefined} aria-valuemax={available ? max : undefined}
    aria-valuenow={available ? Math.min(value, max) : undefined} aria-valuetext={available ? reading : undefined}>
    <div className="segmented-caption"><span>{String(p.label)}</span><strong>{reading}</strong></div>
    <svg viewBox={'0 0 ' + count + ' 1'} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id={pattern + '-track'} width="1" height="1" patternUnits="userSpaceOnUse">
          <rect width=".78" height="1" rx=".08" fill="currentColor" />
        </pattern>
        <pattern id={pattern} width="1" height="1" patternUnits="userSpaceOnUse">
          <rect width=".78" height="1" rx=".08" fill={String(p.color)} />
        </pattern>
      </defs>
      <rect width={count} height="1" fill={'url(#' + pattern + '-track)'} opacity=".22" />
      <rect className="segmented-level" width={filled} height="1" fill={'url(#' + pattern + ')'} />
    </svg>
  </div>
}
