import { Problem, findView, readProject } from "./project.mjs"

export const actions = {
  rename: {
    description: "Replace an ID in this view and keep its connections.",
    required: ["id", "name"],
    optional: [],
  },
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
    description:
      "Change component fields or the label and endpoints of a link. The ID stays the same.",
    required: ["id"],
    optional: ["label", "symbol", "zone", "description", "at", "from", "to"],
  },
  connect: {
    description: "Connect components in flow order.",
    required: ["from", "to"],
    optional: ["id", "label"],
  },
  add: {
    description:
      "Add a component. Use from for an existing sender or to for an existing receiver. Use via for the link label.",
    required: ["id", "label", "symbol"],
    optional: ["zone", "description", "at", "from", "to", "via"],
  },
}

export function single({ id, title, node, symbol, label }) {
  return { version: "1.0", id, title, nodes: [{ id: node, symbol, label }], edges: [] }
}

// Edit the original so automatic placement and optional source fields survive.
// Resolve generated IDs against the validated diagram before changing the graph.
export function edit(source, action, args, resolved) {
  if (!Object.hasOwn(actions, action)) {
    throw new Problem("USAGE", "Choose an edit action.", "action", Object.keys(actions))
  }

  const { required, optional } = actions[action]
  for (const key of required) {
    if (args[key] === undefined) {
      throw new Problem("USAGE", "Supply --" + key + ".", key)
    }
  }

  for (const key of Object.keys(args)) {
    if (key !== "view" && ![...required, ...optional].includes(key)) {
      throw new Problem("USAGE", "Unexpected option --" + key + " for " + action + ".", key)
    }
  }

  const next = structuredClone(source)
  const { view: target, ...fields } = args
  const view = findView(next, target)
  const before = findView(resolved, target)
  function node(id, field = "id") {
    const found = view.nodes.find((item) => item.id === id)
    if (!found) {
      throw new Problem(
        "UNKNOWN_NODE",
        "Unknown component " + id + ".",
        field,
        view.nodes.map((n) => n.id),
      )
    }

    return found
  }

  if (
    (action === "add" || action === "connect") &&
    fields.id !== undefined &&
    [...before.nodes, ...before.edges].some((item) => item.id === fields.id)
  ) {
    throw new Problem("DUPLICATE_ID", "This view already contains that ID.", "id")
  }

  // Removing or renaming an ID can free a number in the edge-N sequence.
  function preserveEdgeIds() {
    view.edges.forEach((item, i) => (item.id = before.edges[i].id))
  }

  switch (action) {
    case "rename": {
      const { id, name } = fields
      if ([...before.nodes, ...before.edges].some((item) => item.id === name)) {
        throw new Problem("DUPLICATE_ID", "Choose a new ID in this view.", "name")
      }

      const index = before.edges.findIndex((edge) => edge.id === id)
      if (index !== -1) {
        preserveEdgeIds()
        view.edges[index].id = name
        break
      }

      const item = node(id)
      if (/^edge-[1-9]\d*$/.test(id)) {
        preserveEdgeIds()
      }

      item.id = name
      for (const edge of view.edges) {
        if (edge.from === id) {
          edge.from = name
        }

        if (edge.to === id) {
          edge.to = name
        }
      }

      break
    }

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
        const attached = before.edges.filter((edge) => edge.from === id || edge.to === id)
        if (attached.length) {
          throw new Problem(
            "CONNECTED",
            "Remove or redirect these connections first.",
            "id",
            attached.map((edge) => edge.id),
          )
        }

        if (/^edge-[1-9]\d*$/.test(id)) {
          preserveEdgeIds()
        }

        view.nodes.splice(index, 1)
      } else {
        const edge = before.edges.findIndex((e) => e.id === id)
        if (edge === -1) {
          throw new Problem("UNKNOWN_TARGET", "Run relay describe to list IDs.", "id")
        }

        preserveEdgeIds()
        view.edges.splice(edge, 1)
      }

      break
    }

    case "detail": {
      const { parent, diagram, title, ...first } = fields
      const owner = node(parent, "parent")
      if (owner.detail) {
        throw new Problem(
          "HAS_DETAIL",
          "This component already opens " + owner.detail + ".",
          "parent",
        )
      }

      owner.detail = diagram
      next.details ??= []
      next.details.push({ id: diagram, title, nodes: [first], edges: [] })
      break
    }

    case "update": {
      if (Object.keys(fields).length === 1) {
        throw new Problem("USAGE", "Supply a field to update.")
      }

      const { id, ...changes } = fields
      const index = before.edges.findIndex((edge) => edge.id === id)
      if (index < 0) {
        for (const key of ["from", "to"]) {
          if (changes[key] !== undefined) {
            throw new Problem("ARGUMENT", "Choose a connection ID to change endpoints.", key)
          }
        }

        Object.assign(node(id), changes)
      } else {
        for (const key of Object.keys(changes)) {
          if (key === "from" || key === "to") {
            node(changes[key], key)
          } else if (key !== "label") {
            throw new Problem("ARGUMENT", "A link accepts only label, from and to.", key)
          }
        }

        Object.assign(view.edges[index], changes)
      }

      break
    }

    case "connect":
      node(fields.from, "from")
      node(fields.to, "to")
      view.edges.push(fields)
      break
    case "add": {
      const { from, to, via, ...item } = fields
      if (via !== undefined && from === undefined && to === undefined) {
        throw new Problem("ARGUMENT", "Specify a sender or receiver for the link.", "via")
      }

      const link = via === undefined ? {} : { label: via }
      if (from !== undefined && to !== undefined) {
        throw new Problem("ARGUMENT", "Choose either from or to for one new connection.")
      }

      if (from !== undefined) {
        node(from, "from")
      }

      if (to !== undefined) {
        node(to, "to")
      }

      view.nodes.push(item)
      if (from !== undefined) {
        view.edges.push({ from, to: item.id, ...link })
      }

      if (to !== undefined) {
        view.edges.push({ from: item.id, to, ...link })
      }

      break
    }
  }

  const result = readProject(next)
  const added = view.edges.length > before.edges.length
  const connection = added ? findView(result.project, target).edges.at(-1).id : undefined
  return { source: next, ...result, connection }
}
