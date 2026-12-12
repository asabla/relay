import { Problem, readProject, describe, findView, inspect } from "./project.mjs"
import { render } from "./export.mjs"
import { statSync } from "node:fs"
import { join } from "node:path"
import { save } from "./files.mjs"
import { actions, edit, single } from "./edit.mjs"
import { search } from "./catalog.mjs"

export function session(source, outputDir) {
  if (
    outputDir !== undefined &&
    (!outputDir.trim() || !statSync(outputDir, { throwIfNoEntry: false })?.isDirectory())
  )
    throw new Problem("DIRECTORY", "Supply an existing output directory.")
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
    if (expected !== undefined && expected !== revision)
      throw new Problem("CONFLICT", "Project changed. Read relay_describe and retry.", "revision")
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
      if (current) throw new Problem("EXISTS", "Use the open project or start a separate process.")
      const source = single(args)
      return commit({ source, ...readProject(source) })
    },
  )
  function opened() {
    if (!current) throw new Problem("NO_PROJECT", "Use relay_start first.")
    return current
  }
  tool(
    "describe",
    "List diagram IDs and inspect a view. Supply target for one component and its direct connections or one link and its endpoints.",
    [],
    fields(["view", "target"]),
    ({ view, target }) => describe(opened(), view, target),
  )
  if (outputDir)
    tool(
      "export",
      "Save a new file in the enabled directory. Use a simple name without extension. JSON saves the entire project. SVG and HTML highlight the optional target in its diagram.",
      ["name", "format"],
      {
        name: { ...text, pattern: "^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$" },
        format: { type: "string", enum: ["json", "svg", "html"] },
        theme: { type: "string", enum: ["manual", "mission-control"] },
        ...fields(["view", "target"]),
        revision: guard,
      },
      ({ name, format, view, theme, target, revision: expected }) => {
        check(expected)
        if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(name))
          throw new Problem(
            "NAME",
            "Use a simple filename stem without a path or extension.",
            "name",
          )
        if (format === "json" && (theme || view || target))
          throw new Problem("ARGUMENT", "Use view, target or theme only with SVG and HTML.")
        const file = name + (format === "json" ? ".relay.json" : "." + format)
        const state = opened()
        const { content, issues } =
          format === "json"
            ? { content: JSON.stringify(state.source, null, 2), issues: state.issues }
            : render(state, format, { view, theme, target })
        try {
          save(join(outputDir, file), content)
        } catch (error) {
          if (error.issue?.code === "EEXIST")
            throw new Problem("EEXIST", "Choose a new name. Existing files are protected.", "name")
          throw error
        }
        return { file, warnings: issues.length }
      },
    )
  tool(
    "undo",
    "Undo the last successful edit once.",
    [],
    { revision: guard },
    ({ revision: expected }) => {
      check(expected)
      if (!previous) throw new Problem("NO_UNDO", "No edit to undo.")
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
    if (properties.direction) properties.direction.enum = ["horizontal", "vertical"]
    if (properties.at)
      properties.at = {
        description: "Fixed [column,row] with a zero origin.",
        type: "array",
        items: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
        minItems: 2,
        maxItems: 2,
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
          view: view.id,
          id: name === "connect" ? candidate.connection : name === "rename" ? args.name : args.id,
          ...(name === "add" && candidate.connection ? { connection: candidate.connection } : {}),
        }
      },
    )
  }
  return {
    list,
    has: (name) => handlers.has(name),
    call(name, args) {
      const { inputSchema, handler } = handlers.get(name)
      const { properties, required } = inputSchema
      for (const key of required)
        if (!Object.hasOwn(args, key)) throw new Problem("REQUIRED", "Supply " + key + ".", key)
      for (const [key, value] of Object.entries(args)) {
        if (!Object.hasOwn(properties, key))
          throw new Problem("ARGUMENT", "Unknown argument " + key + ".", key)
        const field = properties[key]
        if (field.enum && !field.enum.includes(value))
          throw new Problem("ARGUMENT", "Choose an allowed value.", key, field.enum)
        if (
          field.type === "integer" &&
          (!Number.isSafeInteger(value) || value < field.minimum || value > field.maximum)
        )
          throw new Problem("ARGUMENT", "Integer out of range.", key)
        if (
          field.type === "array" &&
          (!Array.isArray(value) ||
            value.length !== 2 ||
            value.some((n) => !Number.isSafeInteger(n) || n < 0))
        )
          throw new Problem("ARGUMENT", "Use [column,row] with nonnegative integers.", key)
        if (field.type === "string" && (typeof value !== "string" || !value.trim()))
          throw new Problem("ARGUMENT", "Supply nonblank text.", key)
      }
      const result = handler(args)
      return { revision, ...result }
    },
  }
}
