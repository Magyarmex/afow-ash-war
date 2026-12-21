import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { HOME, distance, middle, navigate, toMap, type Point, type Frame } from '../ui/table'
import { playCue } from '../ui/audio'

type Line = { from: Point; to: Point }
const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const angle = (a: Point, b: Point) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
export function useWarTable(focus: Point | undefined) {
  const svg = useRef<SVGSVGElement>(null)
  const [frame, setFrame] = useState<Frame>({ width: 720, height: 360 })
  const [camera, setCamera] = useState(() =>
    focus && window.innerWidth <= 720 ? { ...HOME, center: focus, zoom: 3 } : HOME,
  )
  const [tool, setTool] = useState<'pan' | 'rotate' | 'plan'>('pan')
  const [lines, setLines] = useState<Line[]>([])
  const [draft, setDraft] = useState<Line | null>(null)
  const fingers = useRef(new Map<number, Point>())
  const start = useRef<Point | null>(null)
  const moved = useRef(false)
  const turning = useRef(false)
  const center = middle(frame)

  useEffect(() => {
    const node = svg.current
    if (!node) return
    const size = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      if (width > 0 && height > 0) setFrame({ width, height })
    })
    size.observe(node)
    return () => size.disconnect()
  }, [])
  useEffect(() => {
    const node = svg.current
    if (!node) return
    function wheel(e: WheelEvent) {
      e.preventDefault()
      const rect = svg.current!.getBoundingClientRect()
      const p = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      const delta = Math.max(-150, Math.min(150, e.deltaY * (e.deltaMode ? 18 : 1)))
      setCamera((c) => navigate(c, frame, p, p, Math.exp(-delta * 0.0028)))
      playCue('zoom')
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => node.removeEventListener('wheel', wheel)
  }, [frame])
  const locate = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (fingers.current.size >= 2) return
    if (e.pointerType === 'mouse') svg.current?.focus({ preventScroll: true })
    const p = locate(e)
    // Capture on the hit target so a tap still dispatches to that region.
    if (e.target instanceof Element) e.target.setPointerCapture(e.pointerId)
    fingers.current.set(e.pointerId, p)
    if (fingers.current.size === 2) {
      moved.current = true
      setDraft(null)
      for (const id of fingers.current.keys()) e.currentTarget.setPointerCapture(id)
      return
    }
    start.current = p
    turning.current = e.button === 2 || e.shiftKey || tool === 'rotate'
    moved.current = false
    if (tool === 'plan' && !turning.current) {
      const world = toMap(p, camera, frame)
      setDraft({ from: world, to: world })
    }
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const prev = fingers.current.get(e.pointerId)
    if (!prev) return
    const p = locate(e)
    if (!moved.current && start.current && distance(start.current, p) < 4) return
    if (!moved.current) {
      e.currentTarget.setPointerCapture(e.pointerId)
      playCue(turning.current ? 'rotate' : tool === 'plan' ? 'pencil' : 'pan')
    }
    moved.current = true
    fingers.current.set(e.pointerId, p)
    const other = [...fingers.current.entries()].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      const ratio = Math.max(8, distance(other, p)) / Math.max(8, distance(other, prev))
      const turn = angle(other, p) - angle(other, prev)
      setCamera((c) => navigate(c, frame, mid(other, prev), mid(other, p), ratio, turn))
    } else if (turning.current) {
      setCamera((c) => navigate(c, frame, center, center, 1, (p.x - prev.x) * 0.55))
    } else if (tool === 'plan') {
      setDraft((d) => d && { ...d, to: toMap(p, camera, frame) })
    } else setCamera((c) => navigate(c, frame, prev, p))
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    if (!fingers.current.delete(e.pointerId)) return
    if (
      draft &&
      e.type === 'pointerup' &&
      moved.current &&
      start.current &&
      distance(start.current, locate(e)) > 12
    ) {
      const line = { from: draft.from, to: toMap(locate(e), camera, frame) }
      setLines((all) => [...all.slice(-31), line])
      playCue('pin')
    }
    setDraft(null)
    if (!fingers.current.size) start.current = null
  }
  function zoom(ratio: number) {
    setCamera((c) => navigate(c, frame, center, center, ratio))
    playCue('zoom')
  }
  function turn(degrees: number) {
    setCamera((c) => navigate(c, frame, center, center, 1, degrees))
    playCue('rotate')
  }
  function reset() {
    setCamera(HOME)
    setTool('pan')
    playCue('back')
  }
  function centerOn(point = focus) {
    if (point) setCamera((c) => ({ ...c, center: point, zoom: Math.max(c.zoom, 3) }))
    playCue('pin')
  }
  function keyboard(e: KeyboardEvent<SVGSVGElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const key = e.key.toLowerCase()
    const dirs: Record<string, number[]> = { w: [0, 55], a: [55, 0], s: [0, -55], d: [-55, 0] }
    if (Object.hasOwn(dirs, key)) {
      const [x, y] = dirs[key]
      setCamera((c) => navigate(c, frame, center, { x: center.x + x, y: center.y + y }))
      playCue('pan')
    } else if (key === 'q' || key === 'e') turn(key === 'q' ? -15 : 15)
    else if (key === '+' || key === '=' || key === '-') zoom(key === '-' ? 0.7 : 1.45)
    else if (key === '0') reset()
    else if (key === 'f') centerOn()
    else return
    e.preventDefault()
  }
  return {
    frame,
    camera,
    tool,
    setTool,
    lines,
    draft,
    setLines,
    zoom,
    turn,
    reset,
    centerOn,
    svg,
    gestures: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onKeyDown: keyboard,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onClickCapture: (e: React.MouseEvent) => {
        if (e.detail > 0 && (moved.current || tool !== 'pan' || turning.current))
          e.stopPropagation()
      },
    },
  }
}
