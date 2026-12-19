import { bridges } from "./routing.js"
import { defineDiagram, type Diagram } from "@relay/core"
import { layout, type Route } from "./layout.js"
import { placeLabels } from "./labels.js"

export interface DiagramIssue {
  readonly code: "LABEL_COLLISION" | "EDGE_CROSSING" | "WAYPOINT_COLLISION"
  readonly edges: readonly string[]
}

export function routeIssues(routes: Route[], crossings: Map<string, string[]>) {
  const issues: DiagramIssue[] = []
  for (const { edge, step } of routes) {
    if (edge.waypoint && !step) {
      issues.push({ code: "WAYPOINT_COLLISION", edges: [edge.id] })
    }
  }

  for (const edges of crossings.values()) {
    issues.push({ code: "EDGE_CROSSING", edges })
  }

  return issues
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
  return issues.concat(routeIssues(routes, bridges(routes).all))
}
