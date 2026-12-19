import { broadcast } from "@relay/core"
import { Problem, findView, readProject } from "./project.mjs"

const connectionFields = [
  "kind",
  "fromPort",
  "toPort",
  "waypoint",
  "direction",
  "annotation",
  "marker",
  "bundle",
]
export const actions = {
  broadcast: {
    description: "Publish one event to distinct receiving components. Choose a stable ID prefix.",
    required: ["from", "event", "targets", "id"],
    optional: [],
  },
  annotate: {
    description: "Add or replace a short connection note.",
    required: ["id", "annotation"],
    optional: ["marker"],
  },
  bind: {
    description: "Attach a recorded metric or span to a link for offline inspection.",
    required: ["id"],
    optional: ["metric", "span"],
  },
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
    optional: ["label", "symbol", "zone", "description", "at", "from", "to", ...connectionFields],
  },
  connect: {
    description: "Connect components in flow order.",
    required: ["from", "to"],
    optional: ["id", "label", ...connectionFields],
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
  validateEdit(action, args)

  const next = structuredClone(source)
  const { view: target, ...fields } = args
  const view = findView(next, target)
  const before = findView(resolved, target)
  if (
    (action === "add" || action === "connect") &&
    fields.id !== undefined &&
    [...before.nodes, ...before.edges].some((item) => item.id === fields.id)
  ) {
    throw new Problem("DUPLICATE_ID", "This view already contains that ID.", "id")
  }

  switch (action) {
    case "rename":
      renameItem(view, before, fields)
      break
    case "layout":
      view.layout = { ...view.layout, direction: fields.direction }
      break
    case "unpin":
      delete requireNode(view, fields.id).at
      break
    case "remove":
      removeItem(view, before, fields)
      break
    case "detail":
      addDetail(next, view, fields)
      break
    case "broadcast":
      addBroadcast(view, before, fields)
      break
    case "bind":
    case "annotate":
    case "update":
      updateItem(view, before, fields)
      break
    case "connect":
      requireNode(view, fields.from, "from")
      requireNode(view, fields.to, "to")
      view.edges.push(fields)
      break
    case "add":
      addNode(view, fields)
      break
  }

  const result = readProject(next)
  const added = view.edges.length > before.edges.length
  const connections = added
    ? findView(result.project, target)
        .edges.slice(before.edges.length)
        .map((e) => e.id)
    : []
  const connection =
    added && connections.length === 1 ? findView(result.project, target).edges.at(-1).id : undefined
  return { source: next, ...result, connection, connections }
}

function validateEdit(action, args) {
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
}

function requireNode(view, id, field = "id") {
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

// Removing or renaming an ID can free a number in the edge-N sequence.
function preserveEdgeIds(view, before) {
  view.edges.forEach((item, i) => {
    item.id = before.edges[i].id
  })
}

function renameItem(view, before, fields) {
  const { id, name } = fields
  if ([...before.nodes, ...before.edges].some((item) => item.id === name)) {
    throw new Problem("DUPLICATE_ID", "Choose a new ID in this view.", "name")
  }

  const index = before.edges.findIndex((edge) => edge.id === id)
  if (index !== -1) {
    preserveEdgeIds(view, before)
    view.edges[index].id = name
    return
  }

  const item = requireNode(view, id)
  if (/^edge-[1-9]\d*$/.test(id)) {
    preserveEdgeIds(view, before)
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
}

function removeItem(view, before, fields) {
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
      preserveEdgeIds(view, before)
    }

    view.nodes.splice(index, 1)
  } else {
    const edge = before.edges.findIndex((e) => e.id === id)
    if (edge === -1) {
      throw new Problem("UNKNOWN_TARGET", "Run relay describe to list IDs.", "id")
    }

    preserveEdgeIds(view, before)
    view.edges.splice(edge, 1)
  }
}

function addDetail(next, view, fields) {
  const { parent, diagram, title, ...first } = fields
  const owner = requireNode(view, parent, "parent")
  if (owner.detail) {
    throw new Problem("HAS_DETAIL", "This component already opens " + owner.detail + ".", "parent")
  }

  owner.detail = diagram
  next.details ??= []
  next.details.push({ id: diagram, title, nodes: [first], edges: [] })
}

function updateItem(view, before, fields) {
  if (Object.keys(fields).length === 1) {
    throw new Problem("USAGE", "Supply a field to update.")
  }

  const { id, ...changes } = fields
  const index = before.edges.findIndex((edge) => edge.id === id)
  if (index < 0) {
    for (const key of ["from", "to", ...connectionFields, "metric", "span"]) {
      if (changes[key] !== undefined) {
        throw new Problem("ARGUMENT", "Choose a connection ID to change connection fields.", key)
      }
    }

    Object.assign(requireNode(view, id), changes)
  } else {
    for (const key of Object.keys(changes)) {
      if (key === "from" || key === "to") {
        requireNode(view, changes[key], key)
      } else if (!["label", ...connectionFields, "metric", "span"].includes(key)) {
        throw new Problem("ARGUMENT", "Choose a connection field.", key)
      }
    }

    Object.assign(view.edges[index], changes)
  }
}

function addBroadcast(view, before, { from, id, event, targets }) {
  if (
    !Array.isArray(targets) ||
    targets.length < 2 ||
    new Set(targets).size !== targets.length ||
    targets.includes(from)
  ) {
    throw new Problem(
      "ARGUMENT",
      "Supply at least two distinct receivers other than the sender.",
      "targets",
    )
  }

  requireNode(view, from, "from")
  for (const target of targets) {
    requireNode(view, target, "targets")
  }

  preserveEdgeIds(view, before)
  view.edges.push(...broadcast(from, { id, event, targets }))
}

function addNode(view, fields) {
  const { from, to, via, ...item } = fields
  if (via !== undefined && from === undefined && to === undefined) {
    throw new Problem("ARGUMENT", "Specify a sender or receiver for the link.", "via")
  }

  const link = via === undefined ? {} : { label: via }
  if (from !== undefined && to !== undefined) {
    throw new Problem("ARGUMENT", "Choose either from or to for one new connection.")
  }

  if (from !== undefined) {
    requireNode(view, from, "from")
  }

  if (to !== undefined) {
    requireNode(view, to, "to")
  }

  view.nodes.push(item)
  if (from !== undefined) {
    view.edges.push({ from, to: item.id, ...link })
  }

  if (to !== undefined) {
    view.edges.push({ from: item.id, to, ...link })
  }
}
