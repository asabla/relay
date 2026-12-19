import type { Diagram, DiagramEdge, DiagramNode, GridPosition } from "./model.js"

export type {
  Diagram,
  DiagramEdge,
  DiagramNode,
  GridPosition,
  ConnectionMetric,
  ConnectionSpan,
  ConnectionKind,
  Port,
  Waypoint,
} from "./model.js"

export class DiagramError extends TypeError {
  readonly diagramId: string | undefined
  readonly path: string

  constructor(diagramId: string | undefined, path: string, reason: string) {
    super(`Diagram ${JSON.stringify(diagramId) ?? "<unknown>"}, ${path}: ${reason}`)
    this.name = "DiagramError"
    this.diagramId = diagramId
    this.path = path
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

/** Check a typed definition and return an immutable copy. */
export function defineDiagram(definition: Diagram): Diagram {
  return parseDiagram(definition)
}

/** Validate plain data, such as the result of JSON.parse. */
export function parseDiagram(input: unknown): Diagram {
  if (!isRecord(input)) {
    throw new DiagramError(undefined, "$", "expected an object")
  }

  const id = input.id
  if (!isText(id)) {
    throw new DiagramError(undefined, "id", "expected a non-blank string")
  }

  const error = (path: string, reason: string) => {
    return new DiagramError(id, path, reason)
  }

  function text(value: unknown, path: string): string {
    if (!isText(value)) {
      throw error(path, "expected a non-blank string")
    }

    return value
  }

  function entries<T>(
    value: unknown,
    field: string,
    read: (item: Record<string, unknown>, path: string) => T,
  ): readonly T[] {
    if (!Array.isArray(value)) {
      throw error(field, "expected an array")
    }

    const items = Array.from(value, (item: unknown, index) => {
      const path = `${field}[${index}]`
      if (!isRecord(item)) {
        throw error(path, "expected an object")
      }

      return read(item, path)
    })
    return Object.freeze(items)
  }

  const ids = new Set<string>()

  function uniqueId(value: unknown, path: string): string {
    const key = text(value, path)
    if (ids.has(key)) {
      throw error(path, `duplicate ID ${JSON.stringify(key)}`)
    }

    ids.add(key)
    return key
  }

  function coordinate(value: unknown, path: string): number {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
      throw error(path, "expected a non-negative safe integer")
    }

    return value
  }

  function position(value: unknown, path: string): GridPosition {
    if (!Array.isArray(value) || value.length !== 2) {
      throw error(path, "expected [column, row]")
    }

    return Object.freeze([
      coordinate(value[0], `${path}[0]`),
      coordinate(value[1], `${path}[1]`),
    ] as const)
  }

  const title = text(input.title, "title")
  const nodes = entries<DiagramNode>(input.nodes, "nodes", (node, path) => {
    return Object.freeze({
      id: uniqueId(node.id, `${path}.id`),
      label: text(node.label, `${path}.label`),
      symbol: text(node.symbol, `${path}.symbol`),
      ...(node.zone === undefined ? {} : { zone: text(node.zone, `${path}.zone`) }),
      at: position(node.at, `${path}.at`),
      ...(node.description === undefined
        ? {}
        : {
            description: text(node.description, `${path}.description`),
          }),
      ...(node.detail === undefined
        ? {}
        : {
            detail: text(node.detail, `${path}.detail`),
          }),
    })
  })

  const nodeIds = new Set(nodes.map((node) => node.id))

  function endpoint(value: unknown, path: string): string {
    const key = text(value, path)
    if (!nodeIds.has(key)) {
      throw error(path, `unknown node ${JSON.stringify(key)}`)
    }

    return key
  }

  const edges = entries<DiagramEdge>(input.edges, "edges", (edge, path) => {
    return Object.freeze({
      id: uniqueId(edge.id, `${path}.id`),
      ...connectionFields(edge, path, id),
      from: endpoint(edge.from, `${path}.from`),
      to: endpoint(edge.to, `${path}.to`),
      ...(edge.label === undefined
        ? {}
        : {
            label: text(edge.label, `${path}.label`),
          }),
    })
  })

  checkBundles(edges, id)
  return Object.freeze({ id, title, nodes, edges })
}

export { arrangeDiagram, type LayoutInput } from "./arrange.js"

function checkedBundle(edge: Record<string, unknown>, path: string, id: string) {
  const { kind, direction, bundle } = edge
  if (
    bundle !== undefined &&
    (!isText(bundle) ||
      direction === "both" ||
      (kind !== undefined && kind !== "event") ||
      edge.from === edge.to)
  ) {
    throw new DiagramError(
      id,
      path + ".bundle",
      "expected a named group of one-way event deliveries between distinct components",
    )
  }

  return bundle
}

function checkedMarker(
  edge: Record<string, unknown>,
  path: string,
  id: string,
): Partial<DiagramEdge> {
  const marker = edge.marker
  if (marker === undefined) {
    return {}
  }

  if (marker !== "lock" && marker !== "clock" && marker !== "refresh" && marker !== "limit") {
    throw new DiagramError(id, path + ".marker", "expected lock, clock, refresh or limit")
  }

  if (!edge.annotation) {
    throw new DiagramError(id, path + ".annotation", "a marker requires a note")
  }

  return { marker }
}

export const connectionKinds = [
  "call",
  "event",
  "stream",
  "replication",
  "optional",
  "fallback",
] as const
export const ports = ["left", "right", "top", "bottom"] as const
export const waypoints = [
  "encrypt",
  "authenticate",
  "compress",
  "transform",
  "retry",
  "decision",
] as const

function routingFields(edge: Record<string, unknown>, path: string, id: string) {
  const result: Record<string, string> = {}
  const choices = { kind: connectionKinds, fromPort: ports, toPort: ports, waypoint: waypoints }
  for (const [key, allowed] of Object.entries(choices)) {
    const value = edge[key]
    if (value === undefined) {
      continue
    }

    if (!isText(value) || !allowed.some((option) => option === value)) {
      throw new DiagramError(id, path + "." + key, "expected one of " + allowed.join(", "))
    }

    result[key] = value
  }

  if (edge.from === edge.to && result.fromPort && result.fromPort === result.toPort) {
    throw new DiagramError(id, path + ".toPort", "a loop needs two different ports")
  }

  return result
}

function connectionFields(
  edge: Record<string, unknown>,
  path: string,
  id: string,
): Partial<DiagramEdge> {
  const { direction, annotation, metric, span } = edge
  const bundle = checkedBundle(edge, path, id)

  if (direction !== undefined && direction !== "forward" && direction !== "both") {
    throw new DiagramError(id, path + ".direction", "expected forward or both")
  }

  if (annotation !== undefined && !isText(annotation)) {
    throw new DiagramError(id, path + ".annotation", "expected non-blank text")
  }

  return {
    ...routingFields(edge, path, id),
    ...(direction && { direction }),
    ...(annotation && { annotation }),
    ...checkedMarker(edge, path, id),
    ...(bundle && { bundle }),
    ...(metric !== undefined && { metric: readMetric(metric, id, path + ".metric") }),
    ...(span !== undefined && { span: readSpan(span, id, path + ".span") }),
  }
}

function readMetric(input: unknown, id: string, path: string) {
  if (!isRecord(input) || !isText(input.label) || !isText(input.unit)) {
    throw new DiagramError(id, path, "expected a metric label and unit")
  }

  const { values, warningAbove, window } = input
  if (
    !Array.isArray(values) ||
    !values.length ||
    values.length > 256 ||
    !Array.from(values).every(Number.isFinite)
  ) {
    throw new DiagramError(id, path + ".values", "expected 1 to 256 finite samples")
  }

  if (
    warningAbove !== undefined &&
    (typeof warningAbove !== "number" || !Number.isFinite(warningAbove))
  ) {
    throw new DiagramError(id, path + ".warningAbove", "expected a finite threshold")
  }

  if (window !== undefined && !isText(window)) {
    throw new DiagramError(id, path + ".window", "expected a time window")
  }

  return Object.freeze({
    label: input.label,
    unit: input.unit,
    values: Object.freeze([...values] as number[]),
    ...(warningAbove !== undefined && { warningAbove }),
    ...(window && { window }),
  })
}

function readSpan(input: unknown, id: string, path: string) {
  if (
    !isRecord(input) ||
    !isText(input.traceId) ||
    typeof input.durationMs !== "number" ||
    !Number.isFinite(input.durationMs) ||
    input.durationMs < 0
  ) {
    throw new DiagramError(id, path, "expected a trace ID and nonnegative duration in milliseconds")
  }

  const { traceId, durationMs, log } = input
  if (log !== undefined && !isText(log)) {
    throw new DiagramError(id, path + ".log", "expected non-blank text")
  }

  return Object.freeze({ traceId, durationMs, ...(log && { log }) })
}

function checkBundles(edges: readonly DiagramEdge[], id: string) {
  const groups = new Map<string, { senders: Set<string>; receivers: Set<string> }>()
  edges.forEach(({ from, to, bundle }, i) => {
    if (!bundle) {
      return
    }

    const group = groups.get(bundle) ?? { senders: new Set<string>(), receivers: new Set<string>() }
    group.senders.add(from)
    group.receivers.add(to)
    if (group.senders.size > 1 && group.receivers.size > 1) {
      throw new DiagramError(
        id,
        `edges[${i}].bundle`,
        "deliveries must share a sender or a receiver",
      )
    }

    groups.set(bundle, group)
  })
}

/** Create a directed link. Validation takes place when the diagram is defined. */
export function connect(
  from: string,
  to: string,
  options: Omit<DiagramEdge, "from" | "to">,
): DiagramEdge {
  return { ...options, from, to }
}

/** Stable delivery IDs do not depend on the order of the subscribers. */
export function broadcast(
  from: string,
  { event, targets, id = event }: { event: string; targets: readonly string[]; id?: string },
): DiagramEdge[] {
  if (
    !isText(event) ||
    !isText(id) ||
    !Array.isArray(targets) ||
    targets.length < 2 ||
    new Set(targets).size !== targets.length ||
    targets.includes(from) ||
    !targets.every(isText)
  ) {
    throw new TypeError(
      "Supply a named event and at least two distinct subscribers other than the sender",
    )
  }

  return targets.map((to) => connect(from, to, { id: id + "-" + to, kind: "event", bundle: event }))
}
