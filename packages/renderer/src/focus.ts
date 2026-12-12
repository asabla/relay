import type { Diagram } from "@relay/core"

/** Return the selected link and its endpoints, or a component and its direct connections. */
export function neighborhood(diagram: Diagram, target: string) {
  const edges = diagram.edges.filter(
    (edge) => edge.id === target || edge.from === target || edge.to === target,
  )
  const ids = new Set([target])
  for (const edge of edges) {
    ids.add(edge.from)
    ids.add(edge.to)
  }
  const nodes = diagram.nodes.filter((node) => ids.has(node.id))
  if (nodes.length === 0) throw new RangeError("Unknown target " + target)
  return { nodes, edges }
}
