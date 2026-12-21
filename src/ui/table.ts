export interface Point {
  x: number
  y: number
}
export interface Camera {
  center: Point
  zoom: number
  angle: number
}
export interface Frame {
  width: number
  height: number
}
export const HOME: Camera = { center: { x: 500, y: 219 }, zoom: 1, angle: 0 }
export const MAX_ZOOM = 12
export const scaleFor = (c: Camera, f: Frame) => Math.min(f.width / 970, f.height / 398) * c.zoom
export const middle = (f: Frame) => ({ x: f.width / 2, y: f.height / 2 })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const bound = (center: Point) => ({
  x: Math.max(0, Math.min(center.x, 1000)),
  y: Math.max(0, Math.min(center.y, 445)),
})
const rotate = (p: Point, angle: number, scale: number) => {
  const a = (angle * Math.PI) / 180
  return {
    x: (p.x * Math.cos(a) - p.y * Math.sin(a)) * scale,
    y: (p.x * Math.sin(a) + p.y * Math.cos(a)) * scale,
  }
}
export function toScreen(p: Point, c: Camera, f: Frame) {
  const offset = rotate({ x: p.x - c.center.x, y: p.y - c.center.y }, c.angle, scaleFor(c, f))
  return { x: f.width / 2 + offset.x, y: f.height / 2 + offset.y }
}
export function toMap(p: Point, c: Camera, f: Frame) {
  const offset = rotate(
    { x: p.x - f.width / 2, y: p.y - f.height / 2 },
    -c.angle,
    1 / scaleFor(c, f),
  )
  return { x: c.center.x + offset.x, y: c.center.y + offset.y }
}
// Keep the map point underneath a fingertip, mouse or pinch midpoint in place.
export function navigate(c: Camera, f: Frame, from: Point, to: Point, ratio = 1, turn = 0): Camera {
  const anchor = toMap(from, c, f)
  const next = {
    ...c,
    zoom: Math.max(1, Math.min(MAX_ZOOM, c.zoom * ratio)),
    angle: (c.angle + turn) % 360,
  }
  const after = toMap(to, next, f)
  return {
    ...next,
    center: bound({ x: c.center.x + anchor.x - after.x, y: c.center.y + anchor.y - after.y }),
  }
}
