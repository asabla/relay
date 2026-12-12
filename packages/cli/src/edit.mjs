import { Problem, findView, readProject } from "./project.mjs"

export const actions = {
  layout: {
    description: "Set horizontal or vertical automatic placement.",
    required: ["direction"],
    optional: [],
  },
  unpin: {
    description: "Return one component to automatic layout.",
    required: ["id"],
    optional: [],
  },
  remove: {
    description: "Remove an isolated component or a connection.",
    required: ["id"],
    optional: [],
  },
  detail: {
    description:
      "Open a new diagram from a parent. Give its first component an ID, label and symbol.",
    required: ["parent", "diagram", "title", "id", "label", "symbol"],
    optional: ["description"],
  },
  update: {
    description: "Change a component without changing its ID.",
    required: ["id"],
    optional: ["label", "symbol", "description", "at"],
  },
  connect: {
    description: "Connect components in flow order.",
    required: ["from", "to"],
    optional: ["id", "label"],
  },
  add: {
    description: "Add a component.",
    required: ["id", "label", "symbol"],
    optional: ["description", "at"],
  },
}

export function single({ id, title, node, symbol, label }) {
  return { version: "1.0", id, title, nodes: [{ id: node, symbol, label }], edges: [] }
}

// Edit the original so automatic placement and optional source fields survive.
// Resolve generated IDs against the validated diagram before changing the graph.
export function edit(source, action, args, resolved) {
  if (!Object.hasOwn(actions, action))
    throw new Problem("USAGE", "Choose an edit action.", "action", Object.keys(actions))
  const { required, optional } = actions[action]
  for (const key of required)
    if (args[key] === undefined) throw new Problem("USAGE", "Supply --" + key + ".", key)
  for (const key of Object.keys(args)) {
    if (key !== "view" && ![...required, ...optional].includes(key))
      throw new Problem("USAGE", "Unexpected option --" + key + " for " + action + ".", key)
  }
  const next = structuredClone(source)
  const { view: target, ...fields } = args
  const view = findView(next, target)
  const before = findView(resolved, target)
  function node(id, field = "id") {
    const found = view.nodes.find((item) => item.id === id)
    if (!found)
      throw new Problem(
        "UNKNOWN_NODE",
        "Unknown component " + id + ".",
        field,
        view.nodes.map((n) => n.id),
      )
    return found
  }
  if (
    (action === "add" || action === "connect") &&
    fields.id !== undefined &&
    before.edges.some((e) => e.id === fields.id)
  ) {
    throw new Problem("DUPLICATE_ID", "A connection already uses this ID.", "id")
  }
  switch (action) {
    case "layout":
      view.layout = { ...view.layout, direction: fields.direction }
      break
    case "unpin":
      delete node(fields.id).at
      break
    case "remove": {
      const { id } = fields
      const index = view.nodes.findIndex((n) => n.id === id)
      if (index !== -1) {
        if (view.edges.some((e) => e.from === id || e.to === id))
          throw new Problem("CONNECTED", "Remove the attached connections first.", "id")
        view.nodes.splice(index, 1)
      } else {
        const edge = before.edges.findIndex((e) => e.id === id)
        if (edge === -1)
          throw new Problem("UNKNOWN_TARGET", "Run relay describe to list IDs.", "id")
        // Keep surviving IDs stable when the next auto ID would otherwise be reused.
        view.edges.forEach((item, i) => (item.id = before.edges[i].id))
        view.edges.splice(edge, 1)
      }
      break
    }
    case "detail": {
      const { parent, diagram, title, ...first } = fields
      const owner = node(parent, "parent")
      if (owner.detail)
        throw new Problem(
          "HAS_DETAIL",
          "This component already opens " + owner.detail + ".",
          "parent",
        )
      owner.detail = diagram
      next.details ??= []
      next.details.push({ id: diagram, title, nodes: [first], edges: [] })
      break
    }
    case "update":
      if (Object.keys(fields).length === 1) throw new Problem("USAGE", "Supply a field to update.")
      Object.assign(node(fields.id), fields)
      break
    case "connect":
      view.edges.push(fields)
      break
    case "add":
      view.nodes.push(fields)
      break
  }
  return { source: next, ...readProject(next) }
}
