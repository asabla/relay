import { readFileSync, writeFileSync, statSync } from "node:fs"
import { parseArgs } from "node:util"
import { renderSvg } from "@relay/renderer"
import { search } from "./catalog.mjs"
import { schema } from "./schema.mjs"
import { Problem, readProject } from "./project.mjs"

const usage = `Relay 1.0 project tools

  relay schema
  relay symbols [search <terms>]
  relay validate <file>
  relay inspect <file>
  relay layout <file> [--output path]
  relay render <file> [--format svg|html] [--theme mission-control|manual] [--output path]

Read a project from stdin with -. Use --json for structured errors and results.
Without --output, render writes the artifact to stdout. Use --force to replace an output file.`

function html(project) {
  // Keep data inert even if a label contains a closing script tag.
  const data = JSON.stringify(project).replaceAll("<", "\\u003c")
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relay</title><style>
body{margin:0;background:${project.theme === "manual" ? "#f5f2e7" : "#101b1e"}}
main{max-width:1600px;margin:auto}
</style></head>
<body><main></main><script type="application/json" id="project">${data}</script>
<script>${RELAY_BROWSER}</script></body></html>`
}

const json = (value) => JSON.stringify(value, null, 2)
const options = {
  json: { type: "boolean" },
  help: { type: "boolean", short: "h" },
  output: { type: "string", short: "o" },
  force: { type: "boolean" },
  format: { type: "string" },
  theme: { type: "string" },
}

function usageError(message) {
  throw new Problem("USAGE", message + " Run relay --help.")
}

function execute() {
  let args
  try {
    args = parseArgs({ options, allowPositionals: true })
  } catch (error) {
    usageError(error.message)
  }
  const {
    values,
    positionals: [command, input, ...terms],
  } = args
  if (values.help || !command) return usage
  const writable = command === "layout" || command === "render"
  if (!writable && (values.output !== undefined || values.force))
    usageError("This command has no output file.")
  if (command !== "render" && (values.format !== undefined || values.theme !== undefined))
    usageError("Only render accepts --format or --theme.")
  if (values.force && !values.output) usageError("--force requires --output.")
  if (command === "schema" && input === undefined) return json(schema)
  if (command === "symbols") {
    if (input !== undefined && (input !== "search" || !terms.join(" ").trim()))
      usageError("Expected symbols search <terms>.")
    const results = search(terms.join(" "))
    return values.json
      ? json({ results })
      : results.map((r) => [r.id, r.name, r.category, r.meaning].join("\t")).join("\n")
  }
  if (!["validate", "inspect", "render", "layout"].includes(command) || !input || terms.length)
    usageError("Expected one command and a project file.")
  if (values.format !== undefined && !["svg", "html"].includes(values.format))
    usageError("Expected svg or html.")
  if (values.theme !== undefined && !schema.properties.theme.enum.includes(values.theme))
    usageError("Unknown theme.")
  const source = readFileSync(input === "-" ? 0 : input, "utf8")
  let parsed
  try {
    parsed = JSON.parse(source)
  } catch {
    throw new Problem("INVALID_JSON", "Expected valid JSON.")
  }
  const { project, issues } = readProject(parsed)
  if (command === "validate" || command === "inspect") {
    const report = { valid: true, diagrams: 1 + project.details.length, issues }
    if (values.json || command === "inspect") return json(report)
    return `Valid project. ${report.diagrams} diagram(s), ${issues.length} warning(s).`
  }
  const format = command === "layout" ? "json" : (values.format ?? "svg")
  const theme = values.theme ?? project.theme
  const content =
    format === "json"
      ? json(project)
      : format === "html"
        ? html({ ...project, theme })
        : renderSvg(project, { theme })
  if (values.output === undefined) {
    if (command === "render" && values.json) return json({ format, content, issues })
    return content
  }
  if (values.force && input !== "-") {
    const target = statSync(values.output, { throwIfNoEntry: false })
    const original = statSync(input)
    if (target && target.dev === original.dev && target.ino === original.ino)
      usageError("Output would overwrite the source project.")
  }
  writeFileSync(values.output, content + "\n", { flag: values.force ? "w" : "wx" })
  return values.json ? json({ format, output: values.output, issues }) : values.output
}

try {
  console.log(execute())
} catch (error) {
  const issue =
    error instanceof Problem
      ? error.issue
      : { code: error.code ?? "ERROR", path: "$", message: error.message }
  console.error(
    process.argv.includes("--json")
      ? json({ valid: false, errors: [issue] })
      : issue.path + ": " + issue.message,
  )
  process.exitCode = 1
}
