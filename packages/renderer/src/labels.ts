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
) {
  const obstacles = labelObstacles(routes, centers, halfWidth, bands)

  const labels = []
  for (const route of routes) {
    const { edge, points } = route
    const size = labelSize(route, live)
    if (!size) {
      continue
    }

    const { caption, radius, halfHeight, extra } = size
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

            consider(x + offset, y - 15 - extra)
            consider(x + offset, y + 15 + extra)
          }
        }
      }
    }

    function tryVerticalSegments() {
      for (let i = 1; i < points.length && fewest > 0; i++) {
        const [x, y] = points[i - 1]!
        const [u, v] = points[i]!
        if (x === u) {
          consider(x + radius + 7, (y + v) / 2)
          consider(x - radius - 7, (y + v) / 2)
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

    if (fewest > 0) {
      onCollision?.(edge.id)
    }

    if (best) {
      const box: Box = best
      labels.push({
        id: edge.id,
        text: caption,
        edge,
        x: box.left + radius,
        y: box.top + halfHeight + 4,
      })
      obstacles.push(box)
    }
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

  for (const { points } of routes) {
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

function labelSize({ edge, joined }: Route, live?: ReadonlySet<string>) {
  const bound = live?.has(edge.id)
  const caption = edge.label ?? (joined ? "" : edge.bundle) ?? ""
  const secondary = !!(edge.annotation || edge.span || edge.metric)
  if (!caption && !bound && !secondary) {
    return
  }

  // Keep a second line under the protocol for live values, even before the first sample.
  const extra = (bound || secondary) && caption ? 9 : 0
  const halfHeight = live ? 12 : 9
  const radius = Math.max(live ? 36 : 0, Math.ceil(connectionWidth(edge) / 2) + 4)
  return { caption, extra, halfHeight, radius }
}
