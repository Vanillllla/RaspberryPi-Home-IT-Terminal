import { useRef, useState, type PointerEvent } from 'react'
import { FitView, Surface, type Library } from '../engine/Renderer'
import { CELL, logicalSize, type Item, type Frame, type Project, type ViewName } from '../engine/model'
import { useTranslation, useWords } from '../i18n'
import { WidgetCard } from '../WidgetCard'

interface Gesture {
  pointer: number; id: string; x: number; y: number; frame: Frame; resize: boolean
  width: number; height: number; left: number; top: number; offsetX: number; offsetY: number; flow: boolean
  vertical: number[]; horizontal: number[]; scale: number
}

function snap(value: number, length: number, targets: number[], zoom: number, resized: boolean) {
  let best: number | undefined
  let distance = 6 / zoom
  let guide: number | undefined
  for (const anchor of resized ? [0] : [0, length / 2, length]) {
    for (const line of targets) {
      const difference = line - (value + anchor)
      if (Math.abs(difference) < distance) {
        distance = Math.abs(difference); best = value + difference; guide = line
      }
    }
  }
  return { value: Math.round(best ?? Math.round(value / 8) * 8), guide }
}

export function Canvas({ project, name, library, selected, select, move, add, zoom, cellSize }: {
  project: Project; name: ViewName; library: Library; selected: string; select: (id: string) => void
  move: (id: string, frame: Frame) => void; add: (type: string, x: number, y: number, parent: string) => void
  zoom: number; cellSize: number
}) {
  const w = useWords()
  const { language } = useTranslation()
  const plane = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({})
  const [fitScale, setFitScale] = useState(cellSize / CELL)
  const size = logicalSize(project, name)
  const widget = name === 'widget'
  const footprint = widget ? { width: project.width * cellSize, height: project.height * cellSize } : size
  // Keep the zoom in logical pixels even though the card is laid out at desktop size.
  const stageScale = widget ? zoom / fitScale : zoom
  function begin(e: PointerEvent<HTMLElement>, node: Item, resize: boolean) {
    if (e.button !== 0) return
    e.stopPropagation(); e.preventDefault()
    select(node.id)
    const part = e.currentTarget.closest<HTMLElement>('[data-element]')!
    const group = part.parentElement!
    const box = group.getBoundingClientRect()
    const root = plane.current!.getBoundingClientRect()
    const vertical = [0, group.clientWidth / 2, group.clientWidth]
    const horizontal = [0, group.clientHeight / 2, group.clientHeight]
    for (const sibling of Array.from(group.children)) {
      if (sibling === part || !(sibling instanceof HTMLElement)) continue
      const { offsetLeft: x, offsetTop: y, offsetWidth: width, offsetHeight: height } = sibling
      vertical.push(x, x + width / 2, x + width)
      horizontal.push(y, y + height / 2, y + height)
    }
    gesture.current = { pointer: e.pointerId, id: node.id, x: e.clientX, y: e.clientY, frame: node.frame, resize,
      width: group.clientWidth, height: group.clientHeight, left: part.offsetLeft, top: part.offsetTop,
      offsetX: (box.left - root.left) / zoom, offsetY: (box.top - root.top) / zoom,
      vertical, horizontal, flow: getComputedStyle(group).display === 'flex', scale: zoom }
    stage.current!.setPointerCapture(e.pointerId)
  }

  function drag(e: PointerEvent) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId || (g.flow && !g.resize)) return
    const dx = (e.clientX - g.x) / g.scale, dy = (e.clientY - g.y) / g.scale
    if (Math.abs(dx) + Math.abs(dy) < 2) return
    const { x, y, w: width, h } = g.frame
    const left = g.flow ? g.left : x, top = g.flow ? g.top : y
    const sx = snap(left + dx + (g.resize ? width : 0), width, g.vertical, g.scale, g.resize)
    const sy = snap(top + dy + (g.resize ? h : 0), h, g.horizontal, g.scale, g.resize)
    const frame = g.resize ? { x, y, w: Math.max(8, Math.min(g.width - left, sx.value - left)),
      h: Math.max(8, Math.min(g.height - top, sy.value - top)) } :
      { ...g.frame, x: Math.max(0, Math.min(g.width - width, sx.value)), y: Math.max(0, Math.min(g.height - h, sy.value)) }
    setGuides({ x: sx.guide === undefined ? undefined : sx.guide + g.offsetX,
      y: sy.guide === undefined ? undefined : sy.guide + g.offsetY })
    move(g.id, frame)
  }
  function end() { gesture.current = null; setGuides({}) }
  const design = { selected, select, begin }
  const lines = <>
    {guides.x !== undefined && <i className="guide vertical" style={{ left: guides.x }} />}
    {guides.y !== undefined && <i className="guide horizontal" style={{ top: guides.y }} />}
  </>
  return <div className="canvas-scroll" aria-label={w('Холст', 'Canvas')}>
    <div className={'canvas-footprint' + (widget ? ' canvas-card' : '')}
      style={{ width: footprint.width * stageScale, height: footprint.height * stageScale }}>
      <div ref={stage} className={'design-stage' + (widget ? ' widget-card-slot' : '')}
        style={{ ...footprint, transform: 'scale(' + stageScale + ')' }}
        onPointerDown={() => select('')} onPointerMove={drag} onPointerUp={end} onLostPointerCapture={end}
        onClickCapture={e => e.preventDefault()} onDragOver={e => e.preventDefault()} onDrop={e => {
          e.preventDefault()
          const type = e.dataTransfer.getData('application/x-terminal-element')
          if (!library.has(type) || !plane.current?.contains(e.target as Node)) return
          const part = (e.target as HTMLElement).closest<HTMLElement>('[data-element]')
          const parent = part && library.get(part.dataset.type!)?.container ? part : part?.parentElement?.closest<HTMLElement>('[data-element]')
          const box = (parent ?? plane.current!).getBoundingClientRect()
          add(type, (e.clientX - box.left) / zoom, (e.clientY - box.top) / zoom, parent?.dataset.element ?? '')
        }}>
        {widget ? <WidgetCard appearance={project.appearance} defaultTitle={project.name[language]} hasDetails={Boolean(project.views.details)}>
          <FitView project={project} name={name} library={library} design={design} planeRef={plane} onScale={setFitScale}>{lines}</FitView>
        </WidgetCard> : <div ref={plane} className="design-plane">
          <Surface project={project} name={name} library={library} design={design} />{lines}
        </div>}
      </div>
    </div>
  </div>
}
