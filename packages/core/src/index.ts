import type { Diagram, DiagramEdge, DiagramNode, GridPosition } from "./model.js"

export type { Diagram, DiagramEdge, DiagramNode, GridPosition } from "./model.js"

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
      from: endpoint(edge.from, `${path}.from`),
      to: endpoint(edge.to, `${path}.to`),
      ...(edge.label === undefined
        ? {}
        : {
            label: text(edge.label, `${path}.label`),
          }),
    })
  })

  return Object.freeze({ id, title, nodes, edges })
}

export { arrangeDiagram, type LayoutInput } from "./arrange.js"
