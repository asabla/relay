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
  const zoned = diagram.nodes.some((n) => n.zone)
  const cells = new Map<string, string>()
  diagram.nodes.forEach(({ id, at: [col, row], label, zone }, index) => {
    const key = `${col},${row}`
    if (cells.has(key)) {
      throw new DiagramError(diagram.id, `nodes[${index}].at`, `cell occupied by ${cells.get(key)}`)
    }

    cells.set(key, id)
    lastCol = Math.max(lastCol, col)
    lastRow = Math.max(lastRow, row)
    halfWidth = Math.max(
      halfWidth,
      Math.ceil(textWidth(zone ?? "", 12) / 2) + 16,
      Math.ceil(textWidth(label, 16) / 2) + 6,
      Math.ceil(textWidth(id, 12) / 2) + 6,
    )
  })
  for (const { label } of diagram.edges) {
    if (label) {
      labelWidth = Math.max(labelWidth, textWidth(label, 12))
    }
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
    !zoned &&
    diagram.nodes.every(({ at: [col, row] }) => !cells.has(`${col},${row + 1}`)) &&
    diagram.edges.every((e) => Math.abs(columns.get(e.from)! - columns.get(e.to)!) === 1)
  const rowStep = staggered ? fullStep / 2 : zoned ? fullStep + 42 : fullStep
  const height = heading + lastRow * rowStep + fullStep + (zoned ? 54 : 12)
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height)) {
    throw new DiagramError(diagram.id, "nodes", "grid exceeds the renderable coordinate range")
  }

  const centers = new Map<string, Point>()
  for (const {
    id,
    at: [col, row],
  } of diagram.nodes) {
    centers.set(id, [
      width / 2 + (2 * col - lastCol) * halfStep,
      heading + (zoned ? 135 : 100) + row * rowStep,
    ])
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

  // Reserve only the part of a track used by a bend. Disjoint paths can reuse it.
  function lanes() {
    const tracks = new Map<number, Array<[number, number]>>()
    return (base: number, from: number, to: number, offset: number) => {
      const left = Math.min(from, to),
        right = Math.max(from, to)
      const candidates = [0, -10, 10, -20, 20]
        .map((d) => base + d + offset)
        .filter((t) => Math.abs(t - base) <= 24)
      const free =
        candidates.find((t) => !(tracks.get(t) ?? []).some(([a, b]) => left < b && a < right)) ??
        base + offset
      const used = tracks.get(free) ?? []
      used.push([left, right])
      tracks.set(free, used)
      return free
    }
  }

  const horizontal = lanes(),
    vertical = lanes()
  const routes = diagram.edges.map((edge) => {
    const a = centers.get(edge.from)!
    const b = centers.get(edge.to)!
    const offset = offsets.get(edge.id)!
    return { edge, points: route(a, b, halfStep, centers, offset, horizontal, vertical) }
  })
  const bands = zoneBands(diagram, centers, halfStep, zoned)

  return { width, height, centers, routes, halfWidth, bands }
}

function route(
  a: Point,
  b: Point,
  halfStep: number,
  centers: Map<string, Point>,
  offset: number,
  horizontal: (y: number, a: number, b: number, offset: number) => number,
  vertical: (x: number, a: number, b: number, offset: number) => number,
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
  if (!dy && !rowBlocked(centers, x, toX, y)) {
    return [start, end]
  }

  const exit = x + dx * halfStep,
    entry = toX - dx * halfStep
  if (exit === entry) {
    const bend = vertical(exit, start[1], end[1], offset)
    return [start, [bend, start[1]], [bend, end[1]], end]
  }

  const track = horizontal(y + (dy > 0 ? bottom + 32 : -top - 32), exit, entry, offset / 2)
  const first = vertical(exit, start[1], track, offset)
  const last = vertical(entry, track, end[1], offset)
  return [start, [first, start[1]], [first, track], [last, track], [last, end[1]], end]
}

function zoneBands(
  diagram: Diagram,
  centers: Map<string, Point>,
  halfStep: number,
  zoned: boolean,
) {
  // Merge contiguous cells only. A hand-placed third party must stay outside the boundary.
  const bands: { zone: string; x: number; y: number; width: number }[] = []
  if (zoned) {
    for (const { id, zone } of [...diagram.nodes].sort(
      (a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0],
    )) {
      if (!zone) {
        continue
      }

      const [x, y] = centers.get(id)!
      const last = bands.at(-1)
      if (last && last.zone === zone && last.y === y && last.x + last.width === x - halfStep) {
        last.width += 2 * halfStep
      } else {
        bands.push({ zone, x: x - halfStep, y, width: 2 * halfStep })
      }
    }
  }

  return bands
}

function rowBlocked(centers: Map<string, Point>, x: number, toX: number, y: number) {
  for (const [cx, cy] of centers.values()) {
    if (cy === y && (cx - x) * (cx - toX) < 0) {
      return true
    }
  }

  return false
}
