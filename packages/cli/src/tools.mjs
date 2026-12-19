import { schema } from "./schema.mjs"
import { discover } from "./discover.mjs"
import { dependencies, profiles } from "@relay/renderer"
import { Problem, readProject, describe, findView, inspect } from "./project.mjs"
import { publication, render, layers, presetNames } from "./export.mjs"
import { statSync } from "node:fs"
import { join } from "node:path"
import { save } from "./files.mjs"
import { actions, edit, single } from "./edit.mjs"
import { search } from "./catalog.mjs"

export function session(source, outputDir, workspace) {
  if (
    outputDir !== undefined &&
    (!outputDir.trim() || !statSync(outputDir, { throwIfNoEntry: false })?.isDirectory())
  ) {
    throw new Problem("DIRECTORY", "Supply an existing output directory.")
  }

  let current = source === undefined ? undefined : { source, ...readProject(source) }
  let previous
  let revision = current ? 1 : 0
  const guard = {
    type: "integer",
    minimum: 1,
    maximum: Number.MAX_SAFE_INTEGER,
    description: "Apply only if this is the current revision.",
  }

  function check(expected) {
    if (expected !== undefined && expected !== revision) {
      throw new Problem("CONFLICT", "Project changed. Read relay_describe and retry.", "revision")
    }
  }

  function commit(candidate) {
    revision++
    previous = current
    current = candidate
    return { diagram: current.project.id, warnings: current.issues.length }
  }

  const handlers = new Map()
  const list = []

  function tool(name, description, required, properties, handler) {
    const full = "relay_" + name
    const inputSchema = { type: "object", properties, required, additionalProperties: false }
    list.push({ name: full, description, inputSchema })
    handlers.set(full, { inputSchema, handler })
  }

  tool(
    "symbols",
    "Find symbol IDs by name or role.",
    ["query"],
    { query: { type: "string" }, limit: { type: "integer", minimum: 1, maximum: 25 } },
    ({ query, limit = 8 }) => ({
      results: search(query)
        .slice(0, limit)
        .map(({ keywords, ...match }) => match),
    }),
  )
  const text = { type: "string", pattern: "\\S" }
  const hints = {
    name: "Replacement component or link ID.",
    zone: "Service or infrastructure boundary.",
    via: "Protocol or action for the new link.",
    view: "Target diagram ID. Defaults to the overview.",
    target: "Component or link ID in the selected diagram.",
    id: "Stable ID in the selected diagram.",
    symbol: "Built-in symbol ID from relay_symbols.",
    parent: "ID of the component that opens the detail.",
    diagram: "Unique ID for the new diagram.",
    from: "Sending component ID.",
    to: "Receiving component ID.",
    label: "Short display name or protocol.",
    node: "First component ID.",
  }
  const fields = (names) =>
    Object.fromEntries(names.map((name) => [name, { ...text, description: hints[name] }]))
  const first = ["id", "title", "node", "symbol", "label"]
  tool(
    "start",
    "Create a session project with one component. id names the diagram and node names the component.",
    first,
    { ...fields(first), id: { ...text, description: "Unique diagram ID." } },
    (args) => {
      if (current) {
        throw new Problem("EXISTS", "Use the open project or start a separate process.")
      }

      const source = single(args)
      return commit({ source, ...readProject(source) })
    },
  )
  if (workspace && workspace !== "-") {
    tool(
      "discover",
      "Start a project from the workspace or export supplied by the host.",
      [],
      { external: { type: "boolean" } },
      ({ external }) => {
        if (current) {
          throw new Problem("EXISTS", "Use a separate session for discovery.")
        }

        if (external !== undefined && typeof external !== "boolean") {
          throw new Problem("ARGUMENT", "Use a boolean.", "external")
        }

        const source = discover(workspace, external)
        return commit({ source, ...readProject(source) })
      },
    )
  }

  tool(
    "dependencies",
    "Follow all upstream or downstream dependencies of a component or link.",
    ["target", "direction"],
    {
      ...fields(["view", "target"]),
      direction: { type: "string", enum: ["upstream", "downstream"] },
    },
    ({ view, target, direction }) => {
      const diagram = findView(opened().project, view)
      return dependencies(diagram, target, direction)
    },
  )

  function opened() {
    if (!current) {
      throw new Problem("NO_PROJECT", "Use relay_start first.")
    }

    return current
  }

  tool(
    "describe",
    "List diagram IDs and inspect a view. Supply target for one component and its direct connections or one link and its endpoints.",
    [],
    fields(["view", "target"]),
    ({ view, target }) => describe(opened(), view, target),
  )
  const printFields = {
    profile: { type: "string", enum: profiles },
    width: { type: "integer", minimum: 320, maximum: 16384 },
  }
  tool(
    "review",
    "Check the label size and layout of a print SVG at a target width.",
    [],
    { ...fields(["view"]), ...printFields },
    (args) => ({ review: publication(opened().project, args).review }),
  )
  if (outputDir) {
    tool(
      "export",
      "Save a new file in the enabled directory. Use a simple name without extension. JSON saves the entire project. SVG and HTML highlight the optional target in its diagram.",
      ["name", "format"],
      {
        name: { ...text, pattern: "^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$" },
        format: { type: "string", enum: ["json", "svg", "html"] },
        layer: { type: "string", enum: layers },
        ...printFields,
        preset: { type: "string", enum: presetNames },
        theme: { type: "string", enum: ["manual", "mission-control"] },
        notes: { type: "boolean", description: "Print component descriptions below the SVG." },
        direction: {
          type: "string",
          enum: ["upstream", "downstream"],
          description: "Follow all dependencies of target in an SVG. Requires target.",
        },
        ...fields(["view", "target"]),
        revision: guard,
      },
      ({
        name,
        format,
        view,
        theme,
        target,
        notes,
        direction,
        layer,
        preset,
        profile,
        width,
        revision: expected,
      }) => {
        check(expected)
        if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(name)) {
          throw new Problem(
            "NAME",
            "Use a simple filename stem without a path or extension.",
            "name",
          )
        }

        if (
          format === "json" &&
          [theme, view, target, direction, notes, layer, preset, profile, width].some(Boolean)
        ) {
          throw new Problem("ARGUMENT", "JSON saves the complete project. Remove drawing options.")
        }

        const file = name + (format === "json" ? ".relay.json" : "." + format)
        const state = opened()
        const { content, issues } =
          format === "json"
            ? { content: JSON.stringify(state.source, null, 2), issues: state.issues }
            : render(state, format, {
                view,
                theme,
                target,
                direction,
                notes,
                layer,
                preset,
                profile,
                width,
              })
        try {
          save(join(outputDir, file), content)
        } catch (error) {
          if (error.issue?.code === "EEXIST") {
            throw new Problem("EEXIST", "Choose a new name. Existing files are protected.", "name")
          }

          throw error
        }

        return { file, warnings: issues.length }
      },
    )
  }

  tool(
    "undo",
    "Undo the last successful edit once.",
    [],
    { revision: guard },
    ({ revision: expected }) => {
      check(expected)
      if (!previous) {
        throw new Problem("NO_UNDO", "No edit to undo.")
      }

      current = previous
      previous = undefined
      revision++
      return { diagram: current.project.id }
    },
  )
  tool(
    "inspect",
    "Check for layout problems. Use target for the selected link or a component’s connections. Omit both fields for all diagrams.",
    [],
    fields(["view", "target"]),
    ({ view, target }) => inspect(opened(), view, target),
  )
  tool(
    "project",
    "Get the full editable project. Prefer relay_describe for inspection.",
    [],
    {},
    () => ({ project: opened().source }),
  )
  for (const [name, { description, required, optional }] of Object.entries(actions)) {
    const properties = fields(["view", ...required, ...optional])
    if (name === "layout") {
      properties.direction.enum = ["horizontal", "vertical"]
    }

    configureFields(name, properties)
    if (properties.at) {
      properties.at = {
        description: "Fixed [column,row] with a zero origin.",
        type: "array",
        items: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
        minItems: 2,
        maxItems: 2,
      }
    }

    tool(
      name,
      description,
      required,
      { ...properties, revision: guard },
      ({ revision: expected, ...args }) => {
        check(expected)
        const { source, project } = opened()
        const candidate = edit(source, name, args, project)
        const view = findView(candidate.project, args.view)
        return {
          ...commit(candidate),
          ...(name === "broadcast" && { connections: candidate.connections }),
          view: view.id,
          id: name === "connect" ? candidate.connection : name === "rename" ? args.name : args.id,
          ...(name === "add" && candidate.connection ? { connection: candidate.connection } : {}),
        }
      },
    )
  }

  // Mirror the individual edit schemas so clients can generate typed batch inputs.
  const variants = Object.keys(actions).map((action) => {
    const { inputSchema } = handlers.get("relay_" + action)
    const { revision, ...properties } = inputSchema.properties
    return {
      type: "object",
      properties: { action: { const: action }, args: { ...inputSchema, properties } },
      required: ["action", "args"],
      additionalProperties: false,
    }
  })
  tool(
    "batch",
    "Apply up to 50 edits in order as one undoable change. Each item uses an edit tool name without relay_ and its arguments.",
    ["edits"],
    {
      edits: { type: "array", minItems: 1, maxItems: 50, items: { oneOf: variants } },
      revision: guard,
    },
    ({ edits, revision: expected }) => {
      check(expected)
      if (!Array.isArray(edits) || !edits.length || edits.length > 50) {
        throw new Problem("ARGUMENT", "Supply 1 to 50 edits.")
      }

      let candidate = opened()
      for (const step of edits) {
        if (
          !step ||
          typeof step !== "object" ||
          Object.keys(step).some((k) => k !== "action" && k !== "args")
        ) {
          throw new Problem("ARGUMENT", "Expected action and args.")
        }

        const { action, args } = step
        if (!args || typeof args !== "object" || Array.isArray(args)) {
          throw new Problem("ARGUMENT", "Supply edit arguments.")
        }

        candidate = edit(candidate.source, action, args, candidate.project)
      }

      return commit(candidate)
    },
  )
  return {
    list,
    has: (name) => handlers.has(name),
    call(name, args) {
      const { inputSchema, handler } = handlers.get(name)
      const { properties, required } = inputSchema
      for (const key of required) {
        if (!Object.hasOwn(args, key)) {
          throw new Problem("REQUIRED", "Supply " + key + ".", key)
        }
      }

      for (const [key, value] of Object.entries(args)) {
        if (!Object.hasOwn(properties, key)) {
          throw new Problem("ARGUMENT", "Unknown argument " + key + ".", key)
        }

        validateField(key, value, properties[key])
      }

      const result = handler(args)
      return { revision, ...result }
    },
  }
}

function validateField(key, value, field) {
  if (field.type === "boolean" && typeof value !== "boolean") {
    throw new Problem("ARGUMENT", "Supply true or false.", key)
  }

  if (field.enum && !field.enum.includes(value)) {
    throw new Problem("ARGUMENT", "Choose an allowed value.", key, field.enum)
  }

  if (
    field.type === "integer" &&
    (!Number.isSafeInteger(value) || value < field.minimum || value > field.maximum)
  ) {
    throw new Problem("ARGUMENT", "Integer out of range.", key)
  }

  if (field.type === "array" && key === "at" && !isGridPosition(value)) {
    throw new Problem("ARGUMENT", "Use [column,row] with nonnegative integers.", key)
  }

  if (field.type === "string" && (typeof value !== "string" || !value.trim())) {
    throw new Problem("ARGUMENT", "Supply nonblank text.", key)
  }
}

function isGridPosition(value) {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    !value.some((coordinate) => !Number.isSafeInteger(coordinate) || coordinate < 0)
  )
}

function configureFields(name, properties) {
  if (name === "broadcast") {
    properties.targets = {
      type: "array",
      items: { type: "string", pattern: "\\S" },
      minItems: 2,
      uniqueItems: true,
    }
    properties.id.description =
      "Delivery ID prefix. Each ID ends with a hyphen and its receiver ID."
  }

  if (name === "layout") {
    return
  }

  for (const key of [
    "kind",
    "fromPort",
    "toPort",
    "waypoint",
    "direction",
    "bundle",
    "annotation",
    "marker",
    "metric",
    "span",
  ]) {
    if (properties[key]) {
      properties[key] = schema.definitions.edge.properties[key]
    }
  }
}
