import { defineDiagram, type Diagram } from "@relay/core"
import { layout, type Point } from "./layout.js"
import { placeLabels } from "./labels.js"

export interface DiagramIssue {
  readonly code: "LABEL_COLLISION" | "EDGE_CROSSING"
  readonly edges: readonly string[]
}

function inside(value: number, a: number, b: number) {
  return Math.min(a, b) < value && value < Math.max(a, b)
}

/** Report crowded labels and interior crossings, excluding shared endpoints and bends. */
export function inspectDiagram(input: Diagram): DiagramIssue[] {
  const { width, height, centers, routes, halfWidth, bands } = layout(defineDiagram(input))
  const issues: DiagramIssue[] = []
  placeLabels(
    routes,
    centers,
    halfWidth,
    width,
    height,
    undefined,
    (id) => {
      issues.push({ code: "LABEL_COLLISION", edges: [id] })
    },
    bands,
  )
  type Segment = { from: Point; to: Point; id: string }
  const vertical: Segment[] = []
  const horizontal: Segment[] = []
  for (const { edge, points } of routes) {
    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1]!,
        to = points[i]!
      const segments = from[0] === to[0] ? vertical : horizontal
      segments.push({ from, to, id: edge.id })
    }
  }

  const seen = new Set<string>()
  for (const h of horizontal) {
    for (const v of vertical) {
      if (
        h.id === v.id ||
        !inside(h.from[1], v.from[1], v.to[1]) ||
        !inside(v.from[0], h.from[0], h.to[0])
      ) {
        continue
      }

      const edges = [h.id, v.id].sort()
      const key = JSON.stringify(edges)
      if (!seen.has(key)) {
        issues.push({ code: "EDGE_CROSSING", edges })
      }

      seen.add(key)
    }
  }

  return issues
}
