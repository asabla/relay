import { parseArgs } from "node:util"
import { renderSvg } from "@relay/renderer"
import { search } from "./catalog.mjs"
import { schema } from "./schema.mjs"
import { Problem, readProject } from "./project.mjs"
import { help, commands, invocation } from "./help.mjs"
import { starter } from "./templates.mjs"
import { readSource, outputFormat, protectSource, save } from "./files.mjs"

function html(project) {
  // Keep data inert even if a label contains a closing script tag.
  const { $schema, ...diagram } = project
  const data = JSON.stringify(diagram).replaceAll("<", "\\u003c")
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
  if (command === "help" || values.help || !command)
    return { usage: help(command === "help" ? input : command, values.json) }
  if (!Object.hasOwn(commands, command))
    throw new Problem("USAGE", `Unknown command ${JSON.stringify(command)}. Run relay --help.`)
  const fail = (message) => {
    throw new Problem("USAGE", message + ` Run ${invocation} ${command} --help.`)
  }
  for (const key of Object.keys(values)) {
    if (key !== "json" && !commands[command].options.includes(key))
      fail(`Unexpected option --${key}.`)
  }
  if (values.force && !values.output) fail("--force requires --output.")
  if (command === "symbols") {
    if (input !== undefined && (input !== "search" || !terms.join(" ").trim()))
      fail("Expected symbols search <terms>.")
  } else if (command === "init" || command === "schema") {
    if (input !== undefined) fail("Use -o to specify the output file.")
  } else if (!input || terms.length) fail("Supply one project file or - for stdin.")
  if (values.theme !== undefined && !schema.properties.theme.enum.includes(values.theme))
    fail("Choose --theme manual or --theme mission-control.")
  return { command, input, terms, values }
}

async function execute() {
  const { usage, command, input, terms, values } = argumentsForCommand()
  if (usage) return usage
  if (command === "symbols") {
    const results = search(terms.join(" "))
    if (values.json) return json({ results })
    if (!results.length)
      return "No matching symbols. Try a role such as broker or run relay symbols."
    return results.map((r) => [r.id, r.name, r.category, r.meaning].join("\t")).join("\n")
  }
  if (command === "init") {
    const { source, output, template } = await starter(values)
    readProject(source)
    save(output, json(source), { init: true })
    if (values.json) return json({ output, template, format: "json" })
    const next =
      /^[a-zA-Z0-9_./ -]+$/.test(output) && !output.startsWith("-")
        ? `\n  ${invocation} render "${output}" -o preview.html`
        : ""
    return `Created ${output}. Edit the title or node labels, then render the project.${next}`
  }
  if (command === "schema") {
    if (values.output === undefined) return json(schema)
    save(values.output, json(schema), values)
    return values.json ? json({ format: "json", output: values.output }) : values.output
  }
  const source = readSource(input)
  protectSource(input, values)
  const format = command === "render" ? outputFormat(values) : "json"
  const { project, issues } = readProject(source)
  if (command === "validate" || command === "inspect") {
    const report = { valid: true, diagrams: 1 + project.details.length, issues }
    if (values.json || (command === "inspect" && !process.stdout.isTTY)) return json(report)
    const summary = `Valid project. ${report.diagrams} diagram${report.diagrams === 1 ? "" : "s"}, ${issues.length} warning${issues.length === 1 ? "" : "s"}.`
    if (!issues.length) return summary
    if (command === "validate") return summary + " Use relay inspect for details."
    return [
      summary,
      ...issues.map(({ diagram, edges, code }) => {
        const hint =
          code === "LABEL_COLLISION"
            ? "Shorten the label or move a node."
            : "Reorder siblings or pin a node to another cell."
        return `${diagram} / ${edges.join(", ")}  ${code}  ${hint}`
      }),
    ].join("\n")
  }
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
  save(values.output, content, values)
  return values.json ? json({ format, output: values.output, issues }) : values.output
}

try {
  console.log(await execute())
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
