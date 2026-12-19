import { discover } from "./discover.mjs"
import { serve } from "./mcp.mjs"
import { edit } from "./edit.mjs"
import { parseArgs } from "node:util"
import { publication, render } from "./export.mjs"
import { search } from "./catalog.mjs"
import { schema } from "./schema.mjs"
import { Problem, readProject, inspect, describe } from "./project.mjs"
import { help, commands, invocation } from "./help.mjs"
import { starter } from "./templates.mjs"
import { readSource, outputFormat, protectSource, save } from "./files.mjs"

const json = (value) => JSON.stringify(value, null, 2)
const options = {
  kind: { type: "string" },
  fromPort: { type: "string" },
  toPort: { type: "string" },
  waypoint: { type: "string" },
  bundle: { type: "string" },
  annotation: { type: "string" },
  marker: { type: "string" },
  targets: { type: "string" },
  event: { type: "string" },
  metric: { type: "string" },
  span: { type: "string" },
  layer: { type: "string" },
  preset: { type: "string" },
  width: { type: "string" },
  profile: { type: "string" },
  workspace: { type: "string" },
  external: { type: "boolean" },
  name: { type: "string" },
  zone: { type: "string" },
  via: { type: "string" },
  target: { type: "string" },
  notes: { type: "boolean" },
  "output-dir": { type: "string" },
  direction: { type: "string" },
  at: { type: "string" },
  parent: { type: "string" },
  diagram: { type: "string" },
  from: { type: "string" },
  to: { type: "string" },
  id: { type: "string" },
  node: { type: "string" },
  symbol: { type: "string" },
  label: { type: "string" },
  description: { type: "string" },
  strict: { type: "boolean" },
  view: { type: "string" },
  limit: { type: "string" },
  json: { type: "boolean" },
  help: { type: "boolean", short: "h" },
  output: { type: "string", short: "o" },
  force: { type: "boolean" },
  format: { type: "string" },
  theme: { type: "string" },
  template: { type: "string" },
  title: { type: "string" },
  interactive: { type: "boolean" },
}

function argumentsForCommand() {
  let args
  try {
    args = parseArgs({ options, allowPositionals: true })
  } catch (error) {
    throw new Problem("USAGE", error.message + " Run relay --help.")
  }

  const {
    values,
    positionals: [command, input, ...terms],
  } = args
  if (command === "help" || values.help || !command) {
    return { usage: help(command === "help" ? input : command, values.json) }
  }

  if (!Object.hasOwn(commands, command)) {
    throw new Problem("USAGE", `Unknown command ${JSON.stringify(command)}. Run relay --help.`)
  }

  const fail = (message) => {
    throw new Problem("USAGE", message + ` Run ${invocation} ${command} --help.`)
  }

  for (const key of Object.keys(values)) {
    if (key !== "json" && !commands[command].options.includes(key)) {
      fail(`Unexpected option --${key}.`)
    }
  }

  if (values.force && !values.output) {
    fail("--force requires --output.")
  }

  validateInput(command, input, terms, fail)

  if (values.theme !== undefined && !schema.properties.theme.enum.includes(values.theme)) {
    fail("Choose --theme manual or --theme mission-control.")
  }

  return { command, input, terms, values }
}

function isSearch(input, terms) {
  return input === "search" && Boolean(terms.join(" ").trim())
}

function validateInput(command, input, terms, fail) {
  if (command === "mcp") {
    if (input === "" || input === "-" || terms.length) {
      fail("Supply one local project file or omit the path.")
    }
  } else if (command === "symbols") {
    if (input !== undefined && !isSearch(input, terms)) {
      fail("Expected symbols search <terms>.")
    }
  } else if (command === "edit") {
    if (!input || terms.length !== 1) {
      fail("Supply a project and one action.")
    }
  } else if (["init", "schema"].includes(command)) {
    if (input !== undefined) {
      fail("Use -o to specify the output file.")
    }
  } else if (!input || terms.length) {
    fail("Supply one project file or - for stdin.")
  }
}

function discoverProject(input, values) {
  const source = discover(input, values.external)
  const { issues } = readProject(source)
  if (values.output === undefined) {
    return json(source)
  }

  save(values.output, json(source))
  return values.json ? json({ output: values.output, issues }) : values.output
}

function listSymbols(terms, values) {
  if (values.limit !== undefined && !/^[1-9]\d*$/.test(values.limit)) {
    throw new Problem("USAGE", "Use a positive integer.", "--limit")
  }

  const results = search(terms.join(" ")).slice(
    0,
    values.limit === undefined ? undefined : Number(values.limit),
  )
  if (values.json) {
    return json({ results })
  }

  if (!results.length) {
    return "No matching symbols. Try a role such as broker or run relay symbols."
  }

  return results.map((r) => [r.id, r.name, r.category, r.meaning].join("\t")).join("\n")
}

async function createProject(values) {
  const { source, output, template } = await starter(values)
  readProject(source)
  save(output, json(source), { init: true })
  if (values.json) {
    return json({ output, template, format: "json" })
  }

  const next =
    /^[a-zA-Z0-9_./ -]+$/.test(output) && !output.startsWith("-")
      ? `\n  ${invocation} render "${output}" -o preview.html`
      : ""
  return `Created ${output}. Edit the title or node labels, then render the project.${next}`
}

function exportSchema(values) {
  if (values.output === undefined) {
    return json(schema)
  }

  save(values.output, json(schema), values)
  return values.json ? json({ format: "json", output: values.output }) : values.output
}

function editProject(source, project, action, values) {
  const { json: machine, output, force, ...fields } = values
  if (fields.at !== undefined) {
    if (!/^\d+,\d+$/.test(fields.at)) {
      throw new Problem("USAGE", "Use --at column,row.", "at")
    }

    fields.at = fields.at.split(",").map(Number)
  }

  if (fields.targets !== undefined) {
    fields.targets = fields.targets.split(",").map((target) => target.trim())
  }

  for (const key of ["metric", "span"]) {
    if (fields[key] !== undefined) {
      try {
        fields[key] = JSON.parse(fields[key])
      } catch {
        throw new Problem("USAGE", "Use a JSON object for --" + key + ".", key)
      }
    }
  }

  const result = edit(source, action, fields, project)
  if (output === undefined) {
    return json(result.source)
  }

  save(output, json(result.source), { force })
  return machine
    ? json({
        output,
        issues: result.issues,
        connection: result.connection,
        ...(action === "broadcast" && { connections: result.connections }),
      })
    : output
}

function describeProject(project, source, values) {
  const info = describe({ project, source }, values.view, values.target)
  if (values.json) {
    return json(info)
  }

  return [
    [info.id, info.layout.mode, info.layout.direction].join(" · "),
    ...(info.target ? ["Selected " + info.target] : []),
    ...info.views.map((v) =>
      [v.id === info.id ? "*" : " ", v.id, v.title, v.nodes + " nodes", v.edges + " links"].join(
        "  ",
      ),
    ),
    ...info.nodes.map((n) =>
      [n.id, n.label, n.symbol, n.at && "at " + n.at.join(","), n.detail && "opens " + n.detail]
        .filter(Boolean)
        .join("\t"),
    ),
    ...info.edges.map((e) =>
      [
        e.id,
        e.from + (e.direction === "both" ? " ↔ " : " → ") + e.to,
        e.label,
        e.bundle,
        e.kind,
        e.annotation,
      ]
        .filter(Boolean)
        .join("\t"),
    ),
  ].join("\n")
}

function reportIssues(project, issues, command, values) {
  if (values.strict && issues.length) {
    throw new Problem(
      "LAYOUT",
      issues.length +
        " layout warning" +
        (issues.length === 1 ? "" : "s") +
        ". Run relay inspect for details.",
    )
  }

  const report = { valid: true, ...inspect({ project, issues }, values.view, values.target) }
  if (values.json || (command === "inspect" && !process.stdout.isTTY)) {
    return json(report)
  }

  const warnings = report.issues
  const summary = `Valid project. ${report.diagrams} diagram${report.diagrams === 1 ? "" : "s"}, ${warnings.length} warning${warnings.length === 1 ? "" : "s"}.`
  if (!warnings.length) {
    return summary
  }

  if (command === "validate") {
    return summary + " Use relay inspect for details."
  }

  return [
    summary,
    ...warnings.map(({ diagram, edges, code }) => {
      const hint =
        code === "LABEL_COLLISION"
          ? "Shorten the label or move a node."
          : code === "WAYPOINT_COLLISION"
            ? "Leave more space for the inline step or change the connection ports."
            : "Reorder siblings or pin a node to another cell."
      return `${diagram} / ${edges.join(", ")}  ${code}  ${hint}`
    }),
  ].join("\n")
}

async function execute() {
  const { usage, command, input, terms, values } = argumentsForCommand()
  if (usage) {
    return usage
  }

  if (command === "mcp") {
    return serve(input ? readSource(input) : undefined, values["output-dir"], values.workspace)
  }

  if (command === "discover") {
    return discoverProject(input, values)
  }

  if (command === "symbols") {
    return listSymbols(terms, values)
  }

  if (command === "init") {
    return createProject(values)
  }

  if (command === "schema") {
    return exportSchema(values)
  }

  const source = readSource(input)
  protectSource(input, values)
  const format = command === "render" ? outputFormat(values) : "json"
  const { project, issues } = readProject(source)
  if (command === "edit") {
    return editProject(source, project, terms[0], values)
  }

  if (command === "describe") {
    return describeProject(project, source, values)
  }

  if (command === "review") {
    return json(publication(project, values).review)
  }

  if (command === "validate" || command === "inspect") {
    return reportIssues(project, issues, command, values)
  }

  return exportProject(project, issues, command, format, values)
}

function exportProject(project, issues, command, format, values) {
  const { content, issues: relevant } =
    format === "json"
      ? { content: json(project), issues }
      : render({ project, issues }, format, values)
  if (values.output === undefined) {
    if (command === "render" && values.json) {
      return json({ format, content, issues: relevant })
    }

    return content
  }

  save(values.output, content, values)
  return values.json ? json({ format, output: values.output, issues: relevant }) : values.output
}

try {
  const result = await execute()
  if (result !== undefined) {
    console.log(result)
  }
} catch (error) {
  const issue =
    error instanceof Problem
      ? error.issue
      : { code: error.code ?? "ERROR", path: "$", message: error.message }
  const suggestion = issue.suggestions?.length ? " Try " + issue.suggestions.join(", ") + "." : ""
  console.error(
    process.argv.includes("--json")
      ? json({ valid: false, errors: [issue] })
      : (issue.path === "$" ? "" : issue.path + "  ") + issue.message + suggestion,
  )
  process.exitCode = 1
}
