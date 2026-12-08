import { useEffect, useMemo, useState } from 'react'
import type { ElementProps } from '@terminal/element'
import './style.css'

export default function ClockFace({ language, properties }: ElementProps) {
  const [now, setNow] = useState(Date.now)
  const showSeconds = properties.showSeconds === true
  const timeZone = properties.timeZone === 'local' ? undefined : String(properties.timeZone)
  const locale = language === 'ru' ? 'ru-RU' : 'en-US'
  const formats = useMemo(() => ({
    time: new Intl.DateTimeFormat(locale, {
      timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
      second: showSeconds ? '2-digit' : undefined, timeZoneName: 'shortOffset',
    }),
    date: new Intl.DateTimeFormat(locale, {
      timeZone, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    }),
  }), [locale, timeZone, showSeconds])

  useEffect(() => {
    const interval = showSeconds ? 1000 : 60000
    let timer: number | undefined
    function refresh() {
      window.clearTimeout(timer)
      if (document.hidden) return
      const current = Date.now()
      setNow(current)
      timer = window.setTimeout(refresh, interval - current % interval)
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [showSeconds])

  const parts = formats.time.formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value
  const localLabel = language === 'ru' ? 'Местное время' : 'Local time'
  return <div className="rpit-clock element-fill">
    <time className="rpit-clock-face" dateTime={new Date(now).toISOString()}>
      <span className="rpit-clock-zone">
        {timeZone ? part('timeZoneName') : localLabel}
      </span>
      <span className="rpit-clock-reading">
        {part('hour')}:{part('minute')}
        {showSeconds && <span className="rpit-clock-seconds">:{part('second')}</span>}
      </span>
      <span className="rpit-clock-date">{formats.date.format(now)}</span>
    </time>
  </div>
}
