import { Component, lazy, Suspense, useCallback, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import type { ElementProps, ReadDataset } from './element'
import { logicalSize, type ElementType, type Item, type Layout, type Project, type Properties, type Published, type Signal, type ViewName } from './model'
import { useTranslation } from '../i18n'
import { trackPresence } from '../sync'
import './engine.css'

const modules = import.meta.glob<{ default: ComponentType<ElementProps> }>('../../../elements/*/Component.tsx')
const components = new Map(Object.entries(modules).map(([path, load]) => [path.split('/').at(-2)!, lazy(load)]))

class Boundary extends Component<{ children: ReactNode; fallback: ReactNode; node: Item; live?: object }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidUpdate(previous: Readonly<typeof this.props>) {
    if (this.state.failed && (previous.node !== this.props.node || previous.live !== this.props.live)) this.setState({ failed: false })
  }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export type Library = ReadonlyMap<string, ElementType>
export interface Design {
  selected: string
  select: (id: string) => void
  begin: (event: PointerEvent<HTMLElement>, node: Item, resize: boolean) => void
}
interface Props {
  project: Project | Published; name: ViewName; library: Library
  properties?: Properties; send?: (event: Signal) => void; design?: Design
  openDetails?: () => void; datasetBase?: string; instanceId?: number
}

export function layoutStyle(layout: Layout): CSSProperties {
  if (layout.mode === 'fixed') return { position: 'relative' }
  return { position: 'relative', display: 'flex', flexDirection: layout.mode, gap: layout.gap,
    alignItems: layout.align === 'stretch' ? 'stretch' : layout.align === 'center' ? 'center' : 'flex-' + layout.align }
}

export function Surface({ project, name, library, properties = {}, send, design, openDetails, datasetBase, instanceId }: Props) {
  const { language } = useTranslation()
  const readDataset = useCallback<ReadDataset>(async (key, options = {}) => {
    const query = new URLSearchParams()
    if (options.partition) query.set('partition', options.partition)
    if (options.since !== undefined) query.set('since', String(options.since))
    if (options.limit !== undefined) query.set('limit', String(options.limit))
    const response = await fetch(datasetBase + '/' + encodeURIComponent(key) + '?' + query, {
      cache: 'no-store', signal: options.signal, headers: { 'Accept-Language': language },
    })
    if (!response.ok) throw new Error(language === 'ru' ? 'Не удалось прочитать данные' : 'Could not load data')
    return response.json()
  }, [datasetBase, language])
  const view = project.views[name]
  if (!view) return null
  function draw(node: Item, parent: Layout) {
    const manifest = library.get(node.type)
    const Tag = components.get(node.type)
    const effective = Object.fromEntries(Object.entries(manifest?.properties ?? {}).map(([key, spec]) => {
      const live = properties[node.id]
      const value = live && Object.hasOwn(live, key) ? live[key] : Object.hasOwn(node.props, key) ? node.props[key] : spec.default
      const word = spec.localized && typeof value === 'string' ? project.strings[value] ?? manifest?.strings[value] : null
      return [key, word?.[language] ?? value]
    }))
    const frame = node.frame
    const fixed = parent.mode === 'fixed'
    const style: CSSProperties = {
      width: !fixed && parent.mode === 'column' && parent.align === 'stretch' ? undefined : frame.w,
      height: !fixed && parent.mode === 'row' && parent.align === 'stretch' ? undefined : frame.h,
      ...(fixed ? { position: 'absolute', left: frame.x, top: frame.y } : { flexGrow: Number(node.grow), flexShrink: 0 }),
    }
    const children = node.children.length > 0 && <div className="engine-children" style={layoutStyle(node.layout)}>
      {node.children.map(child => draw(child, node.layout))}
    </div>
    const fallback = <span className="element-fallback">{language === 'ru' ? 'Элемент недоступен' : 'Element unavailable'} · {node.type}</span>
    return <div key={node.id} data-element={node.id} data-type={node.type} className={'engine-node' + (design ? ' designing' : '')}
      data-selected={design?.selected === node.id || undefined} style={style}
      onPointerDown={design ? e => design.begin(e, node, false) : undefined}>
      {manifest && Tag ? <Boundary key={node.type + manifest.version} fallback={fallback} node={node} live={properties[node.id]}>
        <Suspense fallback={<span aria-busy="true">…</span>}>
          <Tag id={node.id} instanceId={instanceId} properties={effective} language={language}
            openDetails={design ? undefined : openDetails} readDataset={datasetBase && !design ? readDataset : undefined}
            emit={(event, changes) => { if (!design) send?.({ element: node.id, name: event, changes }) }}
            asset={filename => '/api/projects/' + project.id + '/assets/' + filename.split('/').map(encodeURIComponent).join('/')}>
            {children}
          </Tag>
        </Suspense>
      </Boundary> : <>{fallback}{children}</>}
      {design && design.selected === node.id && <button className="size-grip" aria-label={language === 'ru' ? 'Изменить размер' : 'Resize'}
        onPointerDown={e => design.begin(e, node, true)} />}
    </div>
  }
  return <div className="engine-surface" style={layoutStyle(view.layout)}>{view.nodes.map(node => draw(node, view.layout))}</div>
}

/** Widgets keep their authored size before scaling. Flow layouts in dialogs can use surplus space. */
export function FitView({ presence, ...props }: Props & { presence?: number }) {
  const outer = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState({ width: 0, height: 0 })
  const size = logicalSize(props.project, props.name)
  useLayoutEffect(() => {
    const el = outer.current!
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      setArea(previous => previous.width === width && previous.height === height ? previous : { width, height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (presence) return trackPresence(outer.current!, presence)
  }, [presence])
  const scale = Math.min(area.width / size.width, area.height / size.height)
  const widget = props.name === 'widget'
  const fluid = !widget && props.project.views[props.name]?.layout.mode !== 'fixed'
  const ratio = fluid ? Math.min(scale, 1) : scale
  const width = fluid ? area.width / ratio : size.width
  const height = fluid ? area.height / ratio : size.height
  return <div ref={outer} className="engine-fit">{ratio > 0 && <div className="engine-plane"
    style={{ width, height, left: widget ? (area.width - width * ratio) / 2 : 0,
      top: widget ? (area.height - height * ratio) / 2 : 0,
      transform: 'scale(' + ratio + ')' }}><Surface {...props} /></div>}</div>
}
