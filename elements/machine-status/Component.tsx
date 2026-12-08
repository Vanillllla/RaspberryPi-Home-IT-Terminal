import type { ElementProps } from '@terminal/element'
import './style.css'

export default function MachineStatus({ properties: p, language }: ElementProps) {
  const ru = language === 'ru'
  const state = String(p.status)
  const messages: Record<string, string> = {
    waiting: ru ? 'Ожидание опроса' : 'Waiting for first reading',
    online: ru ? 'На связи' : 'Online',
    offline: ru ? 'Нет связи' : 'Offline',
    invalid: ru ? 'Проверьте адрес сборщика' : 'Check collector address',
  }
  if (p.mode === 'host') return <div className="machine-heading">
    <strong title={String(p.host)}>{String(p.host) || (ru ? 'Монитор ресурсов' : 'Resource monitor')}</strong>
    <span className="machine-state" data-state={state}>{messages[state]}</span>
  </div>
  const cards = Array.isArray(p.cards) ? p.cards : []
  const time = Number(p.updatedAt)
  if (p.showGpu && state === 'online') return <div className="machine-footer" tabIndex={0} role="group"
    aria-label={ru ? 'Температуры видеокарт NVIDIA' : 'NVIDIA GPU temperatures'}>
    {cards.length ? cards.map((card, i) => {
      if (!card || typeof card !== 'object' || Array.isArray(card)) return null
      const value = typeof card.temperature === 'number' ? card.temperature.toLocaleString(language) + ' °C' : '—'
      return <span className="machine-gpu" key={String(card.index) + i} title={String(card.name)}>
        GPU {String(card.index)} <strong>{value}</strong><span className="gpu-name">{String(card.name)}</span></span>
    }) : <span>{ru ? 'NVIDIA · нет показаний' : 'NVIDIA · no readings'}</span>}
  </div>
  return <div className="machine-footer"><span>{time ? (state === 'online'
    ? (ru ? 'Обновлено' : 'Updated') : (ru ? 'Последняя попытка' : 'Last attempt'))
    : (ru ? 'Ожидание первого замера' : 'Waiting for first reading')}</span>
    {time > 0 && <time dateTime={new Date(time * 1000).toISOString()}>{new Date(time * 1000).toLocaleTimeString(language,
      { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>}</div>
}
