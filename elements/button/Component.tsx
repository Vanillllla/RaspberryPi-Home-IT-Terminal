import type { ElementProps } from '@terminal/element'
import './style.css'

export default function Button({ properties, emit, openDetails }: ElementProps) {
  const details = properties.action === 'details'
  return <button type="button" disabled={!properties.enabled} aria-haspopup={details ? 'dialog' : undefined}
    className={details ? 'element-details-button' : undefined} onClick={details ? openDetails : () => emit('onClick')}>
    {details && <span aria-hidden="true">↗</span>}{String(properties.text)}</button>
}
