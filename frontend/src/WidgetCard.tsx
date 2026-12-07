import type { HTMLAttributes, ReactNode } from 'react'
import { cardAppearance } from './appearance'
import type { WidgetInstance } from './engine/model'
import { useTranslation } from './i18n'

interface Props extends HTMLAttributes<HTMLElement> {
  appearance: WidgetInstance['appearance']
  defaultTitle: string
  hasDetails?: boolean
  controls?: {
    move: () => void
    actions: () => void
    details?: () => void
    picked: boolean
    moveDisabled: boolean
  }
  children: ReactNode
}

export function WidgetCard({ appearance, defaultTitle, hasDetails, controls, children, ...article }: Props) {
  const { t } = useTranslation()
  const { customTitle, hideTitle, titlePalette, cardPalette } = cardAppearance(appearance)
  const title = customTitle || defaultTitle
  return <article {...article} className="widget-card" data-palette={cardPalette}>
    <div className="card-heading" inert={!controls}>
      <button type="button" className="handle" disabled={controls?.moveDisabled}
        aria-label={t('Переместить: {title}', { title })} aria-pressed={controls?.picked}
        title={t('Потяните для переноса или нажмите и выберите ячейку')} onClick={controls?.move}>
        <span className="grip" aria-hidden="true">⠿</span>
      </button>
      {!hideTitle && <span className="card-title" title={title}><span data-palette={titlePalette}>{title}</span></span>}
      {hasDetails && <button type="button" className="detail-trigger" aria-label={t('Подробнее')} title={t('Подробнее')}
        onClick={controls?.details}>↗</button>}
      <button type="button" className="widget-actions" aria-label={t('Действия с виджетом')} aria-haspopup="dialog"
        title={t('Действия с виджетом')} onClick={controls?.actions}>⋯</button>
    </div>
    <div className="widget-scroll">{children}</div>
  </article>
}
