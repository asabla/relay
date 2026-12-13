import { arrangeDiagram, DiagramError } from "@relay/core"
import { inspectDiagram, neighborhood } from "@relay/renderer"
import validate from "../dist/validate.mjs"
import { suggest } from "./catalog.mjs"

export class Problem extends Error {
  constructor(code, message, path = "$", suggestions = []) {
    super(message)
    this.issue = { code, path, message, ...(suggestions.length ? { suggestions } : {}) }
  }
}

function checkSchema(input) {
  if (validate(input)) {
    return
  }

  const { instancePath, keyword, params, message } = validate.errors[0]
  const parts = instancePath.split("/").slice(1)
  if (keyword === "required") {
    parts.push(params.missingProperty)
  }

  if (keyword === "additionalProperties") {
    parts.push(params.additionalProperty)
  }

  const path = parts.join(".").replace(/\.(\d+)(?=\.|$)/g, "[$1]") || "$"
  if (keyword === "enum" && path.endsWith(".symbol")) {
    const symbol = parts.reduce((value, key) => value[key], input)
    const suggestions =
      typeof symbol === "string" && symbol.trim()
        ? suggest(symbol)
            .slice(0, 5)
            .map((s) => s.id)
        : []
    throw new Problem(
      "UNKNOWN_SYMBOL",
      `Unknown symbol ${JSON.stringify(symbol)}. Run relay symbols search.`,
      path,
      suggestions,
    )
  }

  if (path === "version") {
    throw new Problem("VERSION", "Expected project version 1.0", path)
  }

  throw new Problem(
    "SCHEMA",
    message + (keyword === "enum" ? " (" + params.allowedValues.join(", ") + ")" : ""),
    path,
  )
}

function resolveDiagram(source, prefix) {
  const used = new Set([...source.nodes, ...source.edges].map((item) => item.id))
  let sequence = 1
  const edges = source.edges.map((edge) => {
    if (edge.id !== undefined) {
      return edge
    }

    while (used.has("edge-" + sequence)) {
      sequence++
    }

    return { ...edge, id: "edge-" + sequence++ }
  })
  const { direction = "horizontal", mode = "automatic" } = source.layout ?? {}
  if (mode === "manual") {
    const missing = source.nodes.findIndex((node) => !node.at)
    if (missing >= 0) {
      throw new Problem(
        "POSITION",
        "Manual layout requires [column, row]",
        prefix + `nodes[${missing}].at`,
      )
    }
  }

  try {
    const diagram = arrangeDiagram({ ...source, edges }, direction)
    const issues = inspectDiagram(diagram).map((issue) => ({ ...issue, diagram: diagram.id }))
    return { diagram: source.layout ? { ...diagram, layout: source.layout } : diagram, issues }
  } catch (error) {
    if (error instanceof DiagramError) {
      throw new Problem("DIAGRAM", error.message, prefix + error.path)
    }

    throw error
  }
}

// Detail links form a rooted DAG. Cycles in data flow are independent and legal.
function checkLinks(views) {
  const ids = new Map()
  views.forEach(({ diagram: { id }, prefix }, i) => {
    if (ids.has(id)) {
      throw new Problem("DUPLICATE_VIEW", `Duplicate diagram ${id}`, prefix + "id")
    }

    ids.set(id, i)
  })
  const incoming = views.map(() => 0)
  const links = views.map(({ diagram, prefix }) =>
    diagram.nodes.flatMap(({ detail }, i) => {
      if (!detail) {
        return []
      }

      const target = ids.get(detail)
      const path = prefix + `nodes[${i}].detail`
      if (target === undefined) {
        throw new Problem("UNKNOWN_DETAIL", `Unknown detail ${detail}`, path)
      }

      incoming[target]++
      return [target]
    }),
  )
  const queue = []
  if (!incoming[0]) {
    queue.push(0)
  }

  for (const index of queue) {
    for (const to of links[index]) {
      if (--incoming[to] === 0) {
        queue.push(to)
      }
    }
  }

  if (queue.length !== views.length) {
    const visited = new Set(queue)
    const missing = incoming.findIndex((count, i) => i > 0 && count === 0 && !visited.has(i))
    if (missing >= 0) {
      throw new Problem(
        "UNREACHABLE_VIEW",
        "No node opens this diagram",
        views[missing].prefix + "id",
      )
    }

    const index = incoming.findIndex((count) => count > 0)
    throw new Problem(
      "DETAIL_CYCLE",
      "Remove the cycle in the detail links",
      views[index].prefix + "id",
    )
  }
}

export function checkTarget(view, target) {
  if (target === undefined) {
    return
  }

  const ids = [...view.nodes, ...view.edges].map((item) => item.id)
  if (!ids.includes(target)) {
    throw new Problem(
      "UNKNOWN_TARGET",
      "Unknown target " + JSON.stringify(target) + " in " + view.id + ".",
      "target",
      ids.slice(0, 10),
    )
  }
}

export function describe({ project, source }, id, target) {
  const view = findView(project, id)
  checkTarget(view, target)
  const views = [project, ...project.details].map(({ id, title, nodes, edges }) => ({
    id,
    title,
    nodes: nodes.length,
    edges: edges.length,
  }))
  const original = findView(source, id)
  // Source nodes preserve deliberate pins without including generated positions.
  const originals = new Map(original.nodes.map((node) => [node.id, node]))
  const { nodes, edges } = target === undefined ? view : neighborhood(view, target)
  return {
    views,
    id: view.id,
    layout: {
      mode: original.layout?.mode ?? "automatic",
      direction: original.layout?.direction ?? "horizontal",
    },
    ...(target === undefined ? {} : { target }),
    nodes: nodes.map((node) => originals.get(node.id)),
    edges,
  }
}

export function inspect({ project, issues }, view, target) {
  if (view === undefined && target === undefined) {
    return { diagrams: 1 + project.details.length, issues }
  }

  const diagram = findView(project, view)
  checkTarget(diagram, target)
  const edges =
    target === undefined
      ? undefined
      : new Set(neighborhood(diagram, target).edges.map((edge) => edge.id))
  return {
    diagrams: 1,
    issues: issues.filter(
      (issue) =>
        issue.diagram === diagram.id && (!edges || issue.edges.some((id) => edges.has(id))),
    ),
  }
}

export function findView(project, id = project.id) {
  const views = [project, ...(project.details ?? [])]
  const view = views.find((view) => view.id === id)
  if (!view) {
    throw new Problem(
      "UNKNOWN_VIEW",
      "Unknown diagram " + JSON.stringify(id) + ".",
      "view",
      views.map((v) => v.id),
    )
  }

  return view
}

export function readProject(input) {
  checkSchema(input)
  const views = [input, ...(input.details ?? [])].map((source, i) => {
    const prefix = i ? `details[${i - 1}].` : ""
    return { ...resolveDiagram(source, prefix), prefix }
  })
  checkLinks(views)
  return {
    project: {
      ...(input.$schema === undefined ? {} : { $schema: input.$schema }),
      version: input.version,
      theme: input.theme ?? "mission-control",
      ...views[0].diagram,
      details: views.slice(1).map((v) => v.diagram),
    },
    issues: views.flatMap((v) => v.issues),
  }
}
