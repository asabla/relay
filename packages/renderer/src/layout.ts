import { DiagramError, type Diagram, type DiagramEdge } from "@relay/core"

export type Point = readonly [x: number, y: number]

export interface Route {
  edge: DiagramEdge
  points: Point[]
}

// Reserve space for the symbol, its name and its identifier.
const top = 56
const bottom = 98
const side = 56
const fullStep = top + bottom + 64
const heading = 56

export function textWidth(text: string, size: number): number {
  let width = 0
  for (const char of text) {
    width += /[ -~]/.test(char) && !/[MW@%]/.test(char) ? 0.75 : 1.1
  }
  return Math.ceil(width * size)
}

export function layout(diagram: Diagram) {
  let halfWidth = 64
  let labelWidth = 0
  let lastCol = 0
  let lastRow = 0
  const cells = new Map<string, string>()
  diagram.nodes.forEach(({ id, at: [col, row], label }, index) => {
    const key = `${col},${row}`
    if (cells.has(key)) {
      throw new DiagramError(diagram.id, `nodes[${index}].at`, `cell occupied by ${cells.get(key)}`)
    }
    cells.set(key, id)
    lastCol = Math.max(lastCol, col)
    lastRow = Math.max(lastRow, row)
    halfWidth = Math.max(
      halfWidth,
      Math.ceil(textWidth(label, 16) / 2) + 6,
      Math.ceil(textWidth(id, 12) / 2) + 6,
    )
  })
  for (const { label } of diagram.edges) {
    if (label) labelWidth = Math.max(labelWidth, textWidth(label, 12))
  }

  // Empty tracks between cells let connectors bypass intermediate nodes.
  const halfStep = halfWidth + Math.max(64, labelWidth + 26)
  const width = Math.max(
    320,
    2 * halfStep * (lastCol + 1),
    textWidth(diagram.title, 20) + textWidth(diagram.id, 13) + 100,
  )
  // Stagger adjacent columns more tightly when no route needs a horizontal bypass.
  const columns = new Map(diagram.nodes.map((node) => [node.id, node.at[0]]))
  const staggered =
    diagram.nodes.every(({ at: [col, row] }) => !cells.has(`${col},${row + 1}`)) &&
    diagram.edges.every((e) => Math.abs(columns.get(e.from)! - columns.get(e.to)!) === 1)
  const rowStep = staggered ? fullStep / 2 : fullStep
  const height = heading + lastRow * rowStep + fullStep + 12
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height)) {
    throw new DiagramError(diagram.id, "nodes", "grid exceeds the renderable coordinate range")
  }

  const centers = new Map<string, Point>()
  for (const {
    id,
    at: [col, row],
  } of diagram.nodes) {
    centers.set(id, [width / 2 + (2 * col - lastCol) * halfStep, heading + 100 + row * rowStep])
  }

  const parallel = new Map<string, DiagramEdge[]>()
  const offsets = new Map<string, number>()
  for (const edge of diagram.edges) {
    const pair = JSON.stringify([edge.from, edge.to].sort())
    const siblings = parallel.get(pair) ?? []
    siblings.push(edge)
    parallel.set(pair, siblings)
  }
  for (const siblings of parallel.values()) {
    const spacing = Math.min(24, 48 / siblings.length)
    siblings.forEach((edge, index) => {
      offsets.set(edge.id, (index - (siblings.length - 1) / 2) * spacing)
    })
  }
  const routes = diagram.edges.map((edge) => {
    const a = centers.get(edge.from)!
    const b = centers.get(edge.to)!
    const offset = offsets.get(edge.id)!
    return { edge, points: route(a, b, halfStep, centers, offset) }
  })
  return { width, height, centers, routes, halfWidth }
}

function route(
  a: Point,
  b: Point,
  halfStep: number,
  centers: Map<string, Point>,
  offset: number,
): Point[] {
  const [x, y] = a
  const [toX, toY] = b
  const dx = Math.sign(toX - x)
  const dy = Math.sign(toY - y)

  if (!dx && !dy) {
    const outside = x + halfStep - 24 + offset
    return [
      [x + side, y + offset],
      [outside, y + offset],
      [outside, y - 78 + offset / 2],
      [x + offset, y - 78 + offset / 2],
      [x + offset, y - top],
    ]
  }

  if (!dx) {
    for (const [cx, cy] of centers.values()) {
      if (cx === x && (cy - y) * (cy - toY) < 0) {
        const via = x + halfStep - 24 + offset
        return [
          [x + side, y + offset],
          [via, y + offset],
          [via, toY + offset],
          [x + side, toY + offset],
        ]
      }
    }
    return [
      [x + offset, y + (dy > 0 ? bottom : -top)],
      [x + offset, toY + (dy > 0 ? -top : bottom)],
    ]
  }

  const start: Point = [x + dx * side, y + dy * 12 + offset]
  const end: Point = [toX - dx * side, toY - dy * 12 + offset]
  if (!dy) {
    let blocked = false
    for (const [cx, cy] of centers.values()) {
      if (cy === y && (cx - x) * (cx - toX) < 0) blocked = true
    }
    if (!blocked) return [start, end]
  }

  const first = x + dx * halfStep + offset
  const last = toX - dx * halfStep + offset
  if (first === last) return [start, [first, start[1]], [first, end[1]], end]

  const track = y + (dy > 0 ? bottom + 32 : -top - 32) + offset / 2
  return [start, [first, start[1]], [first, track], [last, track], [last, end[1]], end]
}
