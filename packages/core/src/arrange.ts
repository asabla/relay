import { DiagramError, parseDiagram } from "./index.js"
import type { Diagram, DiagramNode, GridPosition } from "./model.js"

export type LayoutInput = Omit<Diagram, "nodes"> & {
  readonly nodes: readonly (Omit<DiagramNode, "at"> & { readonly at?: GridPosition })[]
}

/** Place unpinned nodes in flow order. Explicit positions always use [column, row]. */
export function arrangeDiagram(
  input: LayoutInput,
  direction: "horizontal" | "vertical" = "horizontal",
  previous?: Diagram,
): Diagram {
  if (direction !== "horizontal" && direction !== "vertical") {
    throw new DiagramError(input.id, "direction", "expected horizontal or vertical")
  }

  // Validate IDs, coordinates and connections before building the graph.
  const diagram = parseDiagram({
    ...input,
    nodes: Array.isArray(input.nodes)
      ? input.nodes.map((node) => (node && node.at === undefined ? { ...node, at: [0, 0] } : node))
      : input.nodes,
  })
  const { positions, occupied } = reservePositions(input, diagram, previous)
  const { ids, incoming, layers, rank } = flowLayers(diagram)

  // Keep siblings together even when the input lists edges in a different order.
  const inputOrder = new Map(ids.map((id, i) => [id, i]))
  const order = new Map<string, number>()
  const widest = layers.reduce((size, layer) => Math.max(size, layer.length), 0)
  const { zones, bands } = zoneBands(diagram, layers)

  // The renderer uses half-height tracks for staggered adjacent columns.
  const stagger =
    !bands.size &&
    direction === "horizontal" &&
    positions.size === 0 &&
    diagram.edges.every((e) => Math.abs((rank.get(e.from) ?? 0) - (rank.get(e.to) ?? 0)) === 1)
  layers.forEach((layer, depth) => {
    // Use node order to break ties independently of the order of the links.
    const scores = new Map<string, number>()
    for (const id of layer) {
      const parents = [...incoming.get(id)!].filter((p) => order.has(p))
      scores.set(id, parents.reduce((sum, p) => sum + order.get(p)!, 0) / (parents.length || 1))
    }

    layer.sort((a, b) => scores.get(a)! - scores.get(b)! || inputOrder.get(a)! - inputOrder.get(b)!)
    let slot = Math.floor((widest - layer.length) * (stagger ? 1 : 0.5))
    const cursors = new Map(bands)
    for (const id of layer) {
      const zone = zones.get(id)
      slot = cursors.get(zone) ?? slot
      let at = positions.get(id)
      if (!at) {
        const cell = (): GridPosition =>
          direction === "horizontal" ? [depth, slot] : [slot, depth]
        while (occupied.has(cell().join())) {
          slot++
        }

        at = cell()
        positions.set(id, at)
        occupied.set(at.join(), id)
        slot += stagger ? 2 : 1
        if (bands.size) {
          cursors.set(zone, slot)
        }
      }

      order.set(id, at[direction === "horizontal" ? 1 : 0])
    }
  })
  return parseDiagram({
    ...diagram,
    nodes: diagram.nodes.map((n) => ({ ...n, at: positions.get(n.id)! })),
  })
}

function reservePositions(input: LayoutInput, diagram: Diagram, previous?: Diagram) {
  const positions = new Map<string, GridPosition>()
  const occupied = new Map<string, string>()
  diagram.nodes.forEach(({ id, at }, i) => {
    if (input.nodes[i]!.at === undefined) {
      return
    }

    const key = at.join()
    if (occupied.has(key)) {
      throw new DiagramError(diagram.id, `nodes[${i}].at`, `cell occupied by ${occupied.get(key)}`)
    }

    occupied.set(key, id)
    positions.set(id, at)
  })

  // Explicit pins take priority. Preserve surviving positions when editing a live map.
  if (previous?.id === diagram.id) {
    const prior = new Map(previous.nodes.map((n) => [n.id, n.at]))
    for (const { id } of diagram.nodes) {
      const cell = prior.get(id)
      if (!cell || occupied.has(cell.join()) || positions.has(id)) {
        continue
      }

      positions.set(id, cell)
      occupied.set(cell.join(), id)
    }
  }

  return { positions, occupied }
}

function flowLayers(diagram: Diagram) {
  const ids = diagram.nodes.map((n) => n.id)
  const incoming = new Map(ids.map((id) => [id, new Set<string>()]))
  const outgoing = new Map(ids.map((id) => [id, new Set<string>()]))
  for (const { from, to } of diagram.edges) {
    incoming.get(to)!.add(from)
    outgoing.get(from)!.add(to)
  }

  // Longest path from a source. Break cycles in input order when no source
  // remains. This only affects placement. Keep all return edges in the model.
  const waiting = new Set(ids)
  const remaining = new Map(ids.map((id) => [id, incoming.get(id)!.size]))
  const ready = ids.filter((id) => remaining.get(id) === 0)
  const rank = new Map<string, number>()
  const layers: string[][] = []
  let next = 0
  while (waiting.size) {
    const id = ready[next] ?? waiting.values().next().value!
    if (next < ready.length) {
      next++
    }

    waiting.delete(id)
    const depth = rank.get(id) ?? 0
    const layer = (layers[depth] ??= [])
    layer.push(id)
    for (const to of outgoing.get(id)!) {
      if (!waiting.has(to)) {
        continue
      }

      rank.set(to, Math.max(rank.get(to) ?? 0, depth + 1))
      const count = remaining.get(to)! - 1
      remaining.set(to, count)
      if (!count) {
        ready.push(to)
      }
    }
  }

  return { ids, incoming, layers, rank }
}

function zoneBands(diagram: Diagram, layers: string[][]) {
  const zones = new Map(diagram.nodes.map((n) => [n.id, n.zone]))
  // Reserve a band for each zone, sized by its busiest layer.
  const bands = new Map<string | undefined, number>()
  if (diagram.nodes.some((n) => n.zone)) {
    for (const layer of layers) {
      const counts = new Map<string | undefined, number>()
      for (const id of layer) {
        const zone = zones.get(id)
        const count = (counts.get(zone) ?? 0) + 1
        counts.set(zone, count)
        bands.set(zone, Math.max(count, bands.get(zone) ?? 0))
      }
    }

    let start = 0
    for (const [zone, size] of bands) {
      bands.set(zone, start)
      start += size
    }
  }

  return { zones, bands }
}
