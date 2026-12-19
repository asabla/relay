import { DiagramError, type Diagram, type DiagramEdge } from "@relay/core"
import { needsRoute, portRoute, locateSteps } from "./routing.js"

export type Point = readonly [x: number, y: number]

export interface Route {
  edge: DiagramEdge
  points: Point[]
  joined?: boolean
  jumps?: Map<number, Point[]>
  step?: Point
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

// A column header is unambiguous only when every occupied cell in the column
// belongs to the same zone. Mixed diagrams retain per-row boundaries.
function columnZones(diagram: Diagram) {
  const columns = new Map<number, string>()
  for (const {
    at: [x],
    zone,
  } of diagram.nodes) {
    if (!zone || (columns.has(x) && columns.get(x) !== zone)) {
      return
    }

    columns.set(x, zone)
  }

  if (columns.size < 2) {
    return
  }

  return [...columns].sort(([x], [y]) => x - y)
}

function columnBands(
  groups: [number, string][] | undefined,
  width: number,
  lastCol: number,
  halfStep: number,
) {
  const bands: { zone: string; x: number; width: number }[] = []
  for (const [col, zone] of groups ?? []) {
    const x = width / 2 + (2 * col - lastCol - 1) * halfStep
    const last = bands.at(-1)
    if (last && last.zone === zone && last.x + last.width === x) {
      last.width += halfStep * 2
    } else {
      bands.push({ x, width: halfStep * 2, zone })
    }
  }

  return bands
}

function rowSpacing(diagram: Diagram, zoned: boolean, groups: boolean, staggered: boolean) {
  const needsSpace = diagram.edges.some((e) => e.fromPort || e.toPort || e.waypoint)
  const rowStep = needsSpace
    ? zoned
      ? 260
      : 242
    : groups
      ? 204
      : staggered
        ? fullStep / 2
        : zoned
          ? fullStep + 42
          : fullStep
  const topPadding = needsSpace ? (groups ? 66 : 34) : 0
  const bottomPadding = needsSpace ? 44 : 0
  return { rowStep, topPadding, bottomPadding }
}

function dimensions(diagram: Diagram) {
  let halfWidth = 64
  let lastCol = 0
  let lastRow = 0
  const groups = columnZones(diagram)
  const zoned = !groups && diagram.nodes.some((n) => n.zone)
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
  const labelWidth = gapForLabels(diagram)
  // Empty tracks between cells let connectors bypass intermediate nodes.
  const halfStep = Math.max(halfWidth + 64, (groups ? side : halfWidth) + labelWidth + 26)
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
  const { rowStep, topPadding, bottomPadding } = rowSpacing(diagram, zoned, !!groups, staggered)
  const height =
    heading +
    lastRow * rowStep +
    fullStep +
    (zoned ? 54 : groups ? 32 : 12) +
    topPadding +
    bottomPadding
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height)) {
    throw new DiagramError(diagram.id, "nodes", "grid exceeds the renderable coordinate range")
  }

  const columnsLayout = columnBands(groups, width, lastCol, halfStep)
  return { width, height, halfWidth, halfStep, rowStep, lastCol, zoned, topPadding, columnsLayout }
}

export function layout(diagram: Diagram) {
  const { width, height, halfWidth, halfStep, rowStep, lastCol, zoned, topPadding, columnsLayout } =
    dimensions(diagram)
  const centers = new Map<string, Point>()
  for (const {
    id,
    at: [col, row],
  } of diagram.nodes) {
    centers.set(id, [
      width / 2 + (2 * col - lastCol) * halfStep,
      heading + topPadding + (zoned ? 135 : columnsLayout.length ? 124 : 100) + row * rowStep,
    ])
  }

  const parallel = new Map<string, DiagramEdge[]>()
  const offsets = new Map<string, number>()
  for (const edge of diagram.edges) {
    const pair = pairKey(edge)
    const siblings = parallel.get(pair) ?? []
    siblings.push(edge)
    parallel.set(pair, siblings)
  }

  for (const siblings of parallel.values()) {
    const spacing =
      siblings.length === 2
        ? siblings.some((e) => e.annotation || e.metric)
          ? 66
          : 40
        : Math.min(24, 48 / siblings.length)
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
  const routes: Route[] = []
  for (const edge of diagram.edges) {
    const a = centers.get(edge.from)!
    const b = centers.get(edge.to)!
    const offset = offsets.get(edge.id)!
    const path = { edge, points: route(a, b, halfStep, centers, offset, horizontal, vertical) }
    if (needsRoute(path, centers, halfWidth)) {
      path.points = portRoute(path, centers, halfWidth, halfStep, rowStep, offset, routes)
    }

    routes.push(path)
  }

  const bundles = joinDeliveries(routes, centers, halfStep, parallel)
  locateSteps(routes)
  const bands = zoneBands(diagram, centers, halfStep, zoned)

  return { width, height, centers, routes, halfWidth, bands, bundles, columnsLayout }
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

export function metricText(edge: DiagramEdge) {
  const m = edge.metric
  return m ? m.label + " " + m.values.at(-1) + " " + m.unit : ""
}

export function connectionWidth(edge: DiagramEdge) {
  return Math.max(
    textWidth(edge.label ?? "", 12),
    textWidth(edge.annotation ?? "", 12) + (edge.marker ? 20 : 0),
    textWidth(edge.bundle ?? "", 12),
    edge.metric
      ? textWidth(metricText(edge), 12) + (edge.metric.warningAbove === undefined ? 0 : 14)
      : 0,
    edge.span ? textWidth(edge.span.durationMs + " ms", 12) : 0,
  )
}

export interface Bundle {
  label: string
  ids: string[]
  start: Point
  joint: Point
  ends: Point[]
  incoming: boolean
}

function joinDeliveries(
  routes: Route[],
  centers: Map<string, Point>,
  halfStep: number,
  parallel: Map<string, DiagramEdge[]>,
) {
  const groups = new Map<string, Route[]>()
  for (const route of routes) {
    const name = route.edge.bundle
    if (!name) {
      continue
    }

    const group = groups.get(name) ?? []
    group.push(route)
    groups.set(name, group)
  }

  const bundles: Bundle[] = []
  for (const [name, group] of groups) {
    // Merging two parallel deliveries onto one track would hide one of them.
    if (
      group.some(
        ({ edge }) => edge.fromPort || edge.toPort || parallel.get(pairKey(edge))!.length > 1,
      )
    ) {
      continue
    }

    const result = sharedTrack(name, group, centers, halfStep)
    if (result) {
      bundles.push(result)
    }
  }

  return bundles
}

// Share a track only between adjacent columns. Otherwise preserve each routed path.
function sharedTrack(
  label: string,
  group: Route[],
  centers: Map<string, Point>,
  halfStep: number,
): Bundle | undefined {
  if (group.length < 2) {
    return
  }

  const first = group[0]!.edge
  const incoming = group.every(({ edge }) => edge.to === first.to)
  const hub = centers.get(incoming ? first.to : first.from)!
  const targets = group.map(({ edge }) => centers.get(incoming ? edge.from : edge.to)!)
  const x = targets[0]![0]
  if (
    Math.abs(x - hub[0]) !== 2 * halfStep ||
    targets.some((t) => t[0] !== x) ||
    new Set(targets).size !== group.length
  ) {
    return
  }

  const sign = Math.sign(x - hub[0])
  const lane = hub[0] + sign * halfStep
  const ends: Point[] = []
  group.forEach((route, i) => {
    const y = targets[i]![1]
    const end: Point = [lane, y]
    const socket: Point = [x - sign * side, y]
    ends.push(end)
    route.joined = true
    route.points = incoming ? [socket, end] : [end, socket]
  })
  return {
    label,
    ids: group.map((r) => r.edge.id),
    start: [hub[0] + sign * side, hub[1]],
    joint: [lane, hub[1]],
    ends,
    incoming,
  }
}

function gapForLabels(diagram: Diagram) {
  let labelWidth = 0
  const cellsById = new Map(diagram.nodes.map((n) => [n.id, n.at]))
  for (const edge of diagram.edges) {
    // Straight connections can use the full gap. A joined branch only gets half.
    const [x, y] = cellsById.get(edge.from)!
    const [u, v] = cellsById.get(edge.to)!
    const straight =
      (edge.annotation || edge.metric || edge.span) &&
      !edge.bundle &&
      y === v &&
      Math.abs(x - u) === 1
    const needed = connectionWidth(edge)
    labelWidth = Math.max(labelWidth, straight ? Math.ceil(needed / 2) : needed)
  }

  return labelWidth
}

function pairKey(edge: DiagramEdge) {
  return JSON.stringify([edge.from, edge.to].sort())
}
