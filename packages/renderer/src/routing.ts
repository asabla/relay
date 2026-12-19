import type { Port } from "@relay/core"
import type { Point, Route } from "./layout.js"

const normals: Record<Port, Point> = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] }

function exit(center: Point, side: Port, offset: number, halfWidth: number): [Point, Point] {
  const [dx, dy] = normals[side]
  const [x, y] = center
  const port: Point = [
    x + 56 * dx + (dy ? offset : 0),
    y + (dy > 0 ? 98 : 56) * dy + (dx ? offset : 0),
  ]
  const length = dx ? Math.max(24, halfWidth - 44) : 20
  return [port, [port[0] + dx * length, port[1] + dy * length]]
}

function facing([x, y]: Point, [u, v]: Point): Port {
  if (x === u) {
    return y < v ? "bottom" : "top"
  }

  return x < u ? "right" : "left"
}

// Horizontal wires may pass beside a symbol, but the wider name below it
// also needs a clear strip. Test the two rectangles independently.
function blocked(a: Point, b: Point, centers: Map<string, Point>, halfWidth: number) {
  const left = Math.min(a[0], b[0]),
    right = Math.max(a[0], b[0])
  const top = Math.min(a[1], b[1]),
    bottom = Math.max(a[1], b[1])
  for (const [x, y] of centers.values()) {
    if (left < x + 54 && right > x - 54 && top < y + 48 && bottom > y - 54) {
      return true
    }

    if (left < x + halfWidth && right > x - halfWidth && top < y + 96 && bottom > y + 48) {
      return true
    }
  }

  return false
}

function simplify(points: Point[]) {
  const result: Point[] = []
  for (const point of points) {
    const a = result.at(-2),
      b = result.at(-1)
    if (b && point[0] === b[0] && point[1] === b[1]) {
      continue
    }

    if (a && b && ((a[0] === b[0] && b[0] === point[0]) || (a[1] === b[1] && b[1] === point[1]))) {
      if ((b[0] - a[0]) * (point[0] - b[0]) + (b[1] - a[1]) * (point[1] - b[1]) < 0) {
        return
      }

      result.pop()
    }

    result.push(point)
  }

  return result
}

function length(a: Point, b: Point) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
}

// Leave both endpoints along their normals, then try the intervening tracks.
// The four gutters beside each endpoint remain available on a fully occupied grid.
function* tracks(
  a: Point,
  b: Point,
  step: number,
  row: number,
  start: Point,
  end: Point,
): Generator<Point[]> {
  const [x, y] = a,
    [u, v] = b
  yield [[x, v]]
  yield [[u, y]]
  const xs = [
    (x + u) / 2,
    start[0] - step + 12,
    start[0] + step - 12,
    end[0] - step + 12,
    end[0] + step - 12,
  ]
  const ys = [
    (y + v) / 2,
    start[1] - row / 2 + 21,
    start[1] + row / 2 + 21,
    end[1] - row / 2 + 21,
    end[1] + row / 2 + 21,
  ]
  for (const col of xs) {
    yield [
      [col, y],
      [col, v],
    ]
  }

  for (const level of ys) {
    yield [
      [x, level],
      [u, level],
    ]
  }

  for (const col of xs.slice(1)) {
    for (const level of ys.slice(1)) {
      yield [
        [col, y],
        [col, level],
        [u, level],
      ]
      yield [
        [x, level],
        [col, level],
        [col, v],
      ]
    }
  }
}

function overlapsWire(a: Point, b: Point, c: Point, d: Point) {
  const axis = a[0] === b[0] ? 0 : 1
  if (a[axis] !== c[axis] || c[axis] !== d[axis]) {
    return false
  }

  const along = axis === 1 ? 0 : 1
  return (
    Math.max(Math.min(a[along], b[along]), Math.min(c[along], d[along])) <
    Math.min(Math.max(a[along], b[along]), Math.max(c[along], d[along]))
  )
}

function reused(a: Point, b: Point, placed: Route[]) {
  return placed.some(({ points }) =>
    points.some((p, i) => i > 0 && overlapsWire(a, b, points[i - 1]!, p)),
  )
}

function cost(points: Point[], centers: Map<string, Point>, halfWidth: number, placed: Route[]) {
  let total = points.length * 28
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!
    if (blocked(a, b, centers, halfWidth)) {
      return Infinity
    }

    total += length(a, b)
    if (reused(a, b, placed)) {
      total += 350
    }
  }

  return total
}

export function portRoute(
  route: Route,
  centers: Map<string, Point>,
  halfWidth: number,
  step: number,
  row: number,
  offset: number,
  placed: Route[],
) {
  const { edge } = route
  const start = centers.get(edge.from)!,
    end = centers.get(edge.to)!
  const loop = start === end
  const from =
    edge.fromPort ?? (loop ? (edge.toPort === "right" ? "left" : "right") : facing(start, end))
  const to = edge.toPort ?? (loop ? (from === "top" ? "right" : "top") : facing(end, start))
  const [entry, a] = exit(start, from, offset, halfWidth)
  const [target, b] = exit(end, to, offset, halfWidth)
  let best = route.points
  let shortest = Infinity
  for (const middle of tracks(a, b, step, row, start, end)) {
    const candidate = simplify([entry, a, ...middle, b, target])
    if (!candidate) {
      continue
    }

    const score = cost(candidate, centers, halfWidth, placed)
    if (score < shortest) {
      best = candidate
      shortest = score
    }
  }

  return best
}

export function needsRoute(route: Route, centers: Map<string, Point>, halfWidth: number) {
  if (route.edge.fromPort || route.edge.toPort) {
    return true
  }

  return route.points.some(
    (p, i, points) => i > 0 && blocked(points[i - 1]!, p, centers, halfWidth),
  )
}

export function crossing(a: Point, b: Point, c: Point, d: Point): Point | undefined {
  if ((a[0] === b[0]) === (c[0] === d[0])) {
    return
  }

  const [x, y] = a[0] === b[0] ? [a[0], c[1]] : [c[0], a[1]]
  const p: Point = [x, y]
  if (Math.min(length(a, p), length(b, p), length(c, p), length(d, p)) === 0) {
    return
  }

  if (
    length(a, p) + length(b, p) === length(a, b) &&
    length(c, p) + length(d, p) === length(c, d)
  ) {
    return p
  }
}

type Segment = { a: Point; b: Point; route: Route; index: number }

function segments(routes: Route[]) {
  return routes.flatMap((route) =>
    route.points.slice(1).map((b, index) => ({ a: route.points[index]!, b, route, index })),
  )
}

type Crossings = { bridged: number; conflicts: Map<string, string[]>; all: Map<string, string[]> }

function markCrossings(segment: Segment, others: Segment[], report: Crossings) {
  const { route, a, b, index } = segment
  for (const other of others) {
    if (other.route === route) {
      continue
    }

    const p = crossing(a, b, other.a, other.b)
    if (!p) {
      continue
    }

    const pair = [route.edge.id, other.route.edge.id].sort()
    const key = JSON.stringify(pair)
    report.all.set(key, pair)
    const jumps = route.jumps?.get(index) ?? []
    if (length(a, p) < 21 || length(b, p) < 21 || jumps.some((q) => length(p, q) < 20)) {
      report.conflicts.set(key, pair)
      continue
    }

    report.bridged++
    jumps.push(p)
    route.jumps ??= new Map()
    route.jumps.set(index, jumps)
  }
}

// Only the later wire gets the bridge. Its background stroke cuts a gap
// through the earlier wire and keeps crossings distinct from junctions.
export function bridges(routes: Route[]) {
  const report: Crossings = { bridged: 0, conflicts: new Map(), all: new Map() }
  const horizontal: Segment[] = [],
    vertical: Segment[] = []
  for (const segment of segments(routes)) {
    const across = segment.a[1] === segment.b[1]
    markCrossings(segment, across ? vertical : horizontal, report)
    ;(across ? horizontal : vertical).push(segment)
  }

  return report
}

export function locateSteps(routes: Route[]) {
  if (!routes.some((r) => r.edge.waypoint)) {
    return
  }

  const all = segments(routes)
  for (const route of routes) {
    if (!route.edge.waypoint) {
      continue
    }

    const choices = all
      .filter((s) => s.route === route)
      .sort((a, b) => length(b.a, b.b) - length(a.a, a.b))
    for (const { a, b } of choices) {
      const point = clearPoint(a, b, route, all)
      if (point) {
        route.step = point
        break
      }
    }
  }
}

function clearPoint(a: Point, b: Point, route: Route, all: Segment[]) {
  for (const f of [0.5, 0.32, 0.68, 0.2, 0.8]) {
    const x = a[0] + (b[0] - a[0]) * f,
      y = a[1] + (b[1] - a[1]) * f
    const p: Point = [x, y]
    if (Math.min(length(a, p), length(p, b)) < 29) {
      continue
    }

    const busy = all.some(
      (s) =>
        s.route !== route &&
        x > Math.min(s.a[0], s.b[0]) - 49 &&
        x < Math.max(s.a[0], s.b[0]) + 49 &&
        y > Math.min(s.a[1], s.b[1]) - 49 &&
        y < Math.max(s.a[1], s.b[1]) + 49,
    )
    if (!busy) {
      return p
    }
  }
}
