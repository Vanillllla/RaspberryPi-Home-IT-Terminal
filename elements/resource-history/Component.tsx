import { useEffect, useState } from 'react'
import type { ElementProps, ReadDataset } from '@terminal/element'
import './style.css'

const periods = {
  hour: { seconds: 3600, ru: 'Час', en: 'Hour' },
  day: { seconds: 86400, ru: 'День', en: 'Day' },
  week: { seconds: 7 * 86400, ru: 'Неделя', en: 'Week' },
  month: { seconds: 30 * 86400, ru: 'Месяц', en: 'Month' },
}
type Period = keyof typeof periods
type Metric = 'cpu' | 'ram'
type Rows = Awaited<ReturnType<ReadDataset>>
type Bucket = { at: number; time: number; step: number; cpu: number | null; ram: number | null }
type Result = { key: string; rows: Rows; failed: boolean }

function mean(value: unknown) {
  if (!Array.isArray(value) || typeof value[0] !== 'number' || typeof value[1] !== 'number' || value[1] <= 0) return null
  return value[0] / value[1]
}

function buckets(rows: Rows, start: number, end: number): Bucket[] {
  return rows.flatMap(([at, row]) => {
    if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.first !== 'number' ||
        typeof row.last !== 'number' || typeof row.step !== 'number' || row.last < start || row.first > end) return []
    return [{ at, time: Math.max(start, Math.min(end, (row.first + row.last) / 2)), step: row.step,
      cpu: mean(row.cpu), ram: mean(row.ram) }]
  })
}

function Plot({ data, metric, color, start, end, language, pending }: {
  data: Bucket[]; metric: Metric; color: string; start: number; end: number; language: 'ru' | 'en'; pending: boolean
}) {
  const title = metric === 'cpu' ? (language === 'ru' ? 'Загрузка CPU' : 'CPU usage') : (language === 'ru' ? 'Загрузка RAM' : 'RAM usage')
  let previous: Bucket | undefined
  let path = '', latest: number | null = null
  for (const point of data) {
    const value = point[metric]
    if (value !== null) {
      const connected = previous && previous[metric] !== null && point.at - previous.at <= point.step
      const x = 1000 * (point.time - start) / (end - start)
      path += (connected ? ' L' : ' M') + x.toFixed(2) + ' ' + (100 - value).toFixed(2)
      if (!connected) path += ' h0.001'  // A single observation is visible even before the next bucket.
      latest = value
    }
    previous = point
  }
  const reading = latest === null ? '—' : latest.toLocaleString(language, { maximumFractionDigits: 1 }) + '%'
  const empty = pending ? (language === 'ru' ? 'Загрузка…' : 'Loading…') : (language === 'ru' ? 'Нет замеров за период' : 'No readings in this period')
  return <section className="resource-plot" role="img" aria-label={title + ' · ' + (path ? reading : empty)}>
    <header><span>{title}</span><strong>{reading}</strong></header>
    <div className="resource-plot-area">
      <div className="resource-y" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
      <div className="resource-lines"><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        {[0, 50, 100].map(y => <line key={y} x1="0" x2="1000" y1={y} y2={y} stroke="currentColor"
          opacity=".22" strokeDasharray={y === 50 ? '3 5' : undefined} vectorEffect="non-scaling-stroke" />)}
        {path && <path d={path} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" vectorEffect="non-scaling-stroke" />}
      </svg>{!path && <span className="resource-empty">{empty}</span>}</div>
    </div>
  </section>
}

function savedPeriod(key: string) {
  try {
    const saved = key && window.localStorage.getItem(key)
    if (saved && Object.hasOwn(periods, saved)) return saved as Period
  } catch { /* The chart also works with browser storage disabled. */ }
  return 'hour'
}

export default function ResourceHistory({ properties: p, language, instanceId, id, readDataset }: ElementProps) {
  const preference = instanceId ? 'resource-monitor.range.' + instanceId + '.' + id : ''
  const [period, setPeriod] = useState<Period>(() => savedPeriod(preference))
  const [opened] = useState(() => Date.now() / 1000)
  const [result, setResult] = useState<Result | null>(null)
  const [retry, setRetry] = useState(0)
  const partition = String(p.partition)
  const key = JSON.stringify([instanceId, partition, period])
  const end = Number(p.updatedAt) || opened
  const start = end - periods[period].seconds
  useEffect(() => {
    if (!readDataset) return
    const controller = new AbortController()
    readDataset(period, { partition, signal: controller.signal }).then(rows => {
      if (!controller.signal.aborted) setResult({ key, rows, failed: false })
    }).catch(() => {
      if (!controller.signal.aborted) setResult(last => ({ key, rows: last?.key === key ? last.rows : [], failed: true }))
    })
    return () => controller.abort()
  }, [key, period, partition, end, readDataset, retry])
  const select = (next: Period) => {
    setPeriod(next)
    try { if (preference) window.localStorage.setItem(preference, next) } catch { /* Optional display preference. */ }
  }
  const current = result?.key === key ? result : null
  const data = buckets(current?.rows ?? [], start, end)
  const ru = language === 'ru'
  const tick = new Intl.DateTimeFormat(language, period === 'hour' ? { hour: '2-digit', minute: '2-digit' } :
    period === 'day' ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' })
  return <div className="resource-history">
    <h3>{ru ? 'История нагрузки' : 'Usage history'}</h3>
    <div className="resource-periods" role="group" aria-label={ru ? 'Период графика' : 'Chart period'}>
      {(Object.keys(periods) as Period[]).map(k => <button key={k} type="button" aria-pressed={k === period}
        onClick={() => select(k)}>{periods[k][language]}</button>)}
    </div>
    {current?.failed && <div role="alert">{ru ? 'Не удалось прочитать историю.' : 'Could not load history.'}
      <button onClick={() => setRetry(n => n + 1)}>{ru ? 'Повторить' : 'Retry'}</button></div>}
    {(['cpu', 'ram'] as const).map(metric => <Plot key={metric} data={data} metric={metric} start={start} end={end}
      language={language} color={String(metric === 'cpu' ? p.cpuColor : p.ramColor)} pending={Boolean(readDataset && !current)} />)}
    <div className="resource-time-axis">{[start, (start + end) / 2, end].map(t => <time key={t} dateTime={new Date(t * 1000).toISOString()}>
      {tick.format(t * 1000)}</time>)}</div>
  </div>
}
