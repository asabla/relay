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
  if (nodes.length === 0) {
    throw new RangeError("Unknown target " + target)
  }

  return { nodes, edges }
}

export type DependencyDirection = "upstream" | "downstream"

/** Follow all reachable senders or receivers, including cycles, exactly once. */
export function dependencies(diagram: Diagram, target: string, direction: DependencyDirection) {
  if (direction !== "upstream" && direction !== "downstream") {
    throw new RangeError("Expected upstream or downstream")
  }

  const upstream = direction === "upstream"
  const edge = diagram.edges.find((e) => e.id === target)
  const queue = new Set([edge ? (upstream ? edge.from : edge.to) : target])
  if (edge?.direction === "both") {
    queue.add(edge.from)
    queue.add(edge.to)
  }

  if (!edge && !diagram.nodes.some((n) => n.id === target)) {
    throw new RangeError("Unknown target " + target)
  }

  const byNode = indexConnections(diagram, upstream)

  const links = new Set(edge ? [edge] : [])
  for (const id of queue) {
    for (const e of byNode.get(id) ?? []) {
      links.add(e)
      queue.add(e.from === id ? e.to : e.from)
    }
  }

  if (edge) {
    queue.add(edge.from)
    queue.add(edge.to)
  }

  return { nodes: diagram.nodes.filter((n) => queue.has(n.id)), edges: [...links] }
}

function indexConnections(diagram: Diagram, upstream: boolean) {
  const byNode = new Map<string, Diagram["edges"][number][]>()
  for (const e of diagram.edges) {
    const key = upstream ? e.to : e.from
    if (e.direction === "both" && e.from !== e.to) {
      const other = upstream ? e.from : e.to
      const reverse = byNode.get(other) ?? []
      reverse.push(e)
      byNode.set(other, reverse)
    }

    const list = byNode.get(key) ?? []
    list.push(e)
    byNode.set(key, list)
  }

  return byNode
}
