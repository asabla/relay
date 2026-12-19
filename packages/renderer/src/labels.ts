import { textWidth, connectionWidth, type Point, type Route } from "./layout.js"

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

// Try both sides of each segment. Keep text clear of symbols, wires and earlier labels.
export function placeLabels(
  routes: Route[],
  centers: Map<string, Point>,
  halfWidth: number,
  width: number,
  height: number,
  live?: ReadonlySet<string>,
  onCollision?: (id: string) => void,
  bands: readonly { zone: string; x: number; y: number }[] = [],
  size = 12,
) {
  const obstacles = labelObstacles(routes, centers, halfWidth, bands)

  const labels = []
  for (const route of routes) {
    const { edge, points, step } = route
    const dimensions = labelSize(route, size, live)
    if (!dimensions) {
      continue
    }

    const { caption, radius, halfHeight, extra, marker, noteWidth } = dimensions
    let best: Box | undefined
    let fewest = Infinity
    const consider = (x: number, y: number) => {
      if (fewest === 0) {
        return
      }

      const box = {
        left: x - radius,
        right: x + radius,
        top: y - halfHeight - extra,
        bottom: y + halfHeight + extra,
      }
      if (box.left < 2 || box.right > width - 2 || box.top < 60 || box.bottom > height - 2) {
        return
      }

      let count = 0
      for (const other of obstacles) {
        if (overlaps(box, other)) {
          count++
        }

        if (count >= fewest) {
          return
        }
      }

      best = box
      fewest = count
    }

    function tryHorizontalSegments() {
      // Prefer the receiving end so labels on a branching path stay separated.
      for (let i = points.length - 1; i > 0 && fewest > 0; i--) {
        const [x, y] = points[i - 1]!
        const [u, v] = points[i]!
        if (y === v && Math.abs(x - u) >= radius * 2) {
          // A branch can turn at the midpoint. Try each clear half before
          // accepting a collision with the vertical segment of another route.
          for (const fraction of [0.5, 0.75, 0.25]) {
            const offset = (u - x) * fraction
            if (Math.min(Math.abs(offset), Math.abs(u - x - offset)) < radius) {
              continue
            }

            const clearance = Math.max(15, halfHeight + 7) + extra + stepPadding(step, y)
            // Start outside a pair of opposed channels.
            const sign = labelSide(route, y, centers)
            consider(x + offset, y + sign * clearance)
            consider(x + offset, y - sign * clearance)
          }
        }
      }
    }

    function tryVerticalSegments() {
      for (let i = 1; i < points.length && fewest > 0; i++) {
        const [x, y] = points[i - 1]!
        const [u, v] = points[i]!
        if (x === u) {
          const anchor = verticalAnchor(x, y, v, step)
          consider(x - radius - anchor.gap, anchor.y)
          consider(x + radius + anchor.gap, anchor.y)
        }
      }
    }

    function tryRemainingIntervals() {
      // A long orthogonal segment may still have a clear interval off centre.
      for (let i = 1; i < points.length && fewest > 0; i++) {
        const [x, y] = points[i - 1]!
        const [u, v] = points[i]!
        const length = Math.abs(x - u) + Math.abs(y - v)
        const margin = x === u ? halfHeight + extra : radius
        for (let d = margin; d <= length - margin && fewest > 0; d += Math.max(8, length / 48)) {
          for (const sign of [-1, 1]) {
            if (x === u) {
              consider(x + sign * (radius + 7), y + Math.sign(v - y) * d)
            } else {
              consider(x + Math.sign(u - x) * d, y + sign * (15 + extra))
            }
          }
        }
      }
    }

    tryHorizontalSegments()
    tryVerticalSegments()
    tryRemainingIntervals()
    if (!best) {
      // A caption wider than every segment must still be visible to the author.
      const [x, y] = points[0]!,
        [u, v] = points[1]!
      const cx = Math.max(radius + 2, Math.min(width - radius - 2, (x + u) / 2))
      const cy = Math.max(
        60 + halfHeight + extra,
        Math.min(height - halfHeight - extra - 2, (y + v) / 2 - halfHeight - extra - 9),
      )
      best = {
        left: cx - radius,
        right: cx + radius,
        top: cy - halfHeight - extra,
        bottom: cy + halfHeight + extra,
      }
    }

    if (fewest > 0) {
      onCollision?.(edge.id)
    }

    const box: Box = best
    labels.push({
      id: edge.id,
      text: caption,
      marker,
      noteWidth,
      edge,
      x: box.left + radius,
      y: box.top + halfHeight + Math.round(size * 0.32),
    })
    obstacles.push(box)
  }

  return labels
}

function labelObstacles(
  routes: Route[],
  centers: Map<string, Point>,
  halfWidth: number,
  bands: readonly { zone: string; x: number; y: number }[],
) {
  const obstacles: Box[] = bands.map(({ zone, x, y }) => ({
    left: x + 24,
    right: x + 36 + textWidth(zone, 12),
    top: y - 110,
    bottom: y - 88,
  }))
  for (const [x, y] of centers.values()) {
    obstacles.push({ left: x - 54, right: x + 54, top: y - 54, bottom: y + 48 })
    obstacles.push({ left: x - halfWidth, right: x + halfWidth, top: y + 48, bottom: y + 96 })
  }

  for (const { points, step } of routes) {
    if (step) {
      const [x, y] = step
      obstacles.push({ left: x - 23, right: x + 23, top: y - 23, bottom: y + 23 })
    }

    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1]!
      const [u, v] = points[i]!
      obstacles.push({
        left: Math.min(x, u) - 2,
        right: Math.max(x, u) + 2,
        top: Math.min(y, v) - 2,
        bottom: Math.max(y, v) + 2,
      })
    }
  }

  return obstacles
}

export function lineSpacing(live: boolean, size: number, caption: boolean) {
  if (!caption) {
    return 0
  }

  return live ? 26 : Math.ceil(size * 0.7) * 2
}

function labelSide({ edge, joined, points }: Route, y: number, centers: Map<string, Point>) {
  const start = centers.get(edge.from)![1]
  // Separate the note on a straight delivery from the title above its shared trunk.
  if (joined && start === centers.get(edge.to)![1]) {
    return 1
  }

  return points.length === 2 && y > start ? 1 : -1
}

function stepPadding(step: Point | undefined, y: number) {
  return step && step[1] === y ? 24 : 0
}

function verticalAnchor(x: number, y: number, v: number, step: Point | undefined) {
  if (step && step[0] === x && step[1] >= Math.min(y, v) && step[1] <= Math.max(y, v)) {
    return { gap: 30, y: step[1] }
  }

  return { gap: 8, y: (y + v) / 2 }
}

function labelRoom(points: Point[], joined?: boolean) {
  if (points.length !== 2 || points[0]![1] !== points[1]![1]) {
    return Infinity
  }

  const length = Math.abs(points[0]![0] - points[1]![0])
  // Long channel notes can extend into the component names below the wire.
  return joined ? length : length - 60
}

function labelSize({ edge, joined, points }: Route, size: number, live?: ReadonlySet<string>) {
  const bound = live?.has(edge.id)
  const caption = edge.label ?? (joined ? "" : edge.bundle) ?? ""
  const secondary = !!(edge.annotation || edge.span || edge.metric)
  if (!caption && !bound && !secondary) {
    return
  }

  // Keep a second line under the protocol for live values, even before the first sample.
  const extra = lineSpacing(!!live, size, !!caption && !!(bound || secondary)) / 2
  const halfHeight = Math.max(live ? 12 : 9, Math.ceil(size * 0.58))
  const width = measureLabel(edge, caption, size, !!live, labelRoom(points, joined))
  return { caption, extra, halfHeight, ...width }
}

// A short branch can lose the optional pictogram. Preserve the authored text.
function measureLabel(
  edge: Route["edge"],
  caption: string,
  size: number,
  live: boolean,
  room: number,
) {
  if (size === 12) {
    return {
      marker: !!edge.marker,
      noteWidth: 0,
      radius: Math.max(live ? 36 : 0, Math.ceil(connectionWidth(edge) / 2) + 4),
    }
  }

  const max = Math.max(0, room - 24)
  const natural = textWidth(edge.annotation ?? "", size * 0.8)
  const marker = !!edge.marker && natural + size * 1.35 <= max
  const noteWidth = natural > max ? Math.max(natural * 0.8, max) : 0
  const width = Math.max(
    textWidth(caption, size),
    (noteWidth || natural) + (marker ? size * 1.35 : 0),
  )
  return { marker, noteWidth, radius: Math.ceil(width / 2) + 4 }
}
