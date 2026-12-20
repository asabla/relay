import routing from "../skill/assets/routing.relay.json" with { type: "json" }
import distribution from "../skill/assets/distribution.relay.json" with { type: "json" }
import { createInterface } from "node:readline/promises"
import checkout from "../skill/assets/checkout.relay.json" with { type: "json" }
import { telemetry } from "../../renderer/examples/telemetry.mjs"
import { Problem } from "./project.mjs"
import { single } from "./edit.mjs"
import { schema } from "./schema.mjs"

const templates = {
  simple: {
    version: "1.0",
    id: "service",
    title: "Application service",
    nodes: [
      { id: "API", label: "Application", symbol: "api" },
      { id: "DB", label: "Database", symbol: "database" },
    ],
    edges: [{ from: "API", to: "DB", label: "SQL" }],
  },
  microservices: checkout,
  distribution,
  routing,
  telemetry: {
    version: "1.0",
    ...telemetry,
    // Column headings belong to the fixed drawing. Automatic layout uses zones for rows.
    nodes: telemetry.nodes.map(({ at, zone, ...node }) => node),
  },
}

export const templateNames = Object.keys(templates)

function getTemplate(name) {
  if (!Object.hasOwn(templates, name)) {
    throw new Problem("USAGE", `Choose a template from ${templateNames.join(", ")}.`, "--template")
  }

  return templates[name]
}

export async function starter(options) {
  let { template = "simple", theme, title, output = "architecture.relay.json" } = options
  if (["id", "node", "symbol", "label"].some((key) => options[key] !== undefined)) {
    return singleComponent(options, theme, output)
  }

  if (options.interactive) {
    if (options.json || !process.stdin.isTTY || !process.stderr.isTTY) {
      throw new Problem("USAGE", "Use --template instead of --interactive for automation.")
    }

    const terminal = createInterface({ input: process.stdin, output: process.stderr })

    async function ask(label, initial) {
      return (await terminal.question(`${label} [${initial}] `)).trim() || initial
    }

    async function choose(label, choices, initial) {
      while (true) {
        const answer = await ask(`${label} (${choices.join(", ")})`, initial)
        if (choices.includes(answer)) {
          return answer
        }

        process.stderr.write("Enter one of the listed names.\n")
      }
    }

    try {
      template = await choose("Template", templateNames, template)
      title = await ask("Diagram title", title ?? getTemplate(template).title)
      theme = await choose("Theme", schema.properties.theme.enum, theme ?? "mission-control")
      output = await ask("Project file", output)
    } finally {
      terminal.close()
    }
  }

  const source = { ...getTemplate(template) }
  if (theme !== undefined) {
    source.theme = theme
  }

  if (title !== undefined) {
    source.title = title
  }

  return { source, output, template }
}

function singleComponent(options, theme, output) {
  if (options.template || options.interactive) {
    throw new Problem("USAGE", "Use a template, interactive setup or a single component.")
  }

  for (const key of ["id", "title", "node", "symbol", "label"]) {
    if (options[key] === undefined) {
      throw new Problem("USAGE", "Supply --" + key + " to create a single component.", key)
    }
  }

  return {
    source: { ...single(options), ...(theme ? { theme } : {}) },
    output,
    template: "single",
  }
}
