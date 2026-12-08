import type { ElementProps } from '@terminal/element'

export default function CircularGauge({ properties: p, emit, language }: ElementProps) {
  const low = Number(p.minimum), high = Number(p.maximum), value = Number(p.value)
  const available = p.available !== false
  const percent = available && high > low ? Math.min(100, Math.max(0, 100 * (value - low) / (high - low))) : 0
  const reading = available ? (p.readOnly ? value.toLocaleString(language) : String(value)) + String(p.unit ?? '') : '—'
  const label = String(p.label)
  const name = label + ' · ' + (available ? reading : language === 'ru' ? 'Нет данных' : 'No reading')
  const radius = p.readOnly ? 43 : 39, stroke = p.readOnly ? 7 : 8
  const face = <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
    <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" opacity=".15" strokeWidth={stroke} />
    {percent > 0 && <circle cx="50" cy="50" r={radius} fill="none" stroke={String(p.color)} strokeWidth={stroke} strokeLinecap="round"
      pathLength="100" strokeDasharray={percent + ' 100'} transform="rotate(-90 50 50)" />}
    <text x="50" y={p.readOnly ? 52 : 58} textAnchor="middle" fill="currentColor" fontSize="22" fontWeight={p.readOnly ? 650 : undefined}>{reading}</text>
    {p.readOnly && <text x="50" y="68" textAnchor="middle" fill="currentColor" fontSize="9.5">{label}</text>}
  </svg>
  if (p.readOnly) return <div className="element-fill" role="img" aria-label={name} title={name}>{face}</div>
  return <button disabled={!p.enabled} aria-label={name} onClick={() => emit('onClick')}
    style={{ border: 0, padding: 2, background: 'transparent' }}>{face}</button>
}
