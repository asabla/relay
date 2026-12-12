import { templateNames } from "./templates.mjs"
import { Problem } from "./project.mjs"

const write = "Use -o or --output to write a file. Use --force to replace a generated file."
const input = "Supply - as the file to read JSON from stdin."
// Keep the next step runnable for workspace users and standalone downloads.
export const invocation =
  process.env.npm_lifecycle_event === "relay"
    ? "npm run relay --"
    : process.argv[1]?.endsWith(".mjs")
      ? 'node "' + process.argv[1] + '"'
      : "relay"

export const commands = {
  init: {
    options: ["template", "title", "theme", "output", "interactive"],
    usage: "init [--template name] [--title text] [--theme theme] [-o file] [--interactive]",
    description: "Create an editable JSON project.",
    notes: [
      "Choose " + templateNames.join(", ") + ". The default is simple.",
      "Use --interactive for guided setup in a terminal.",
      "Use -o or --output to change architecture.relay.json. Existing projects are protected.",
      "Choose mission-control (default) or manual as the theme.",
    ],
    example: "init --template microservices -o checkout.relay.json",
  },
  render: {
    options: ["output", "force", "theme", "format"],
    usage: "render <file> [-o file] [--format svg|html] [--theme mission-control|manual]",
    description: "Export a documentation SVG or interactive offline HTML.",
    notes: [
      input,
      write,
      "The .svg or .html extension sets the format. Without an output path, stdout defaults to SVG.",
      "HTML includes service details. SVG contains the root view. --theme overrides the project theme.",
    ],
    example: "render architecture.relay.json -o architecture.html",
  },
  validate: {
    options: [],
    usage: "validate <file>",
    description: "Check project fields, IDs, symbols and detail links.",
    notes: [input, "Fix the reported field and run again. Warnings do not change the exit code."],
    example: "validate architecture.relay.json --json",
  },
  inspect: {
    options: [],
    usage: "inspect <file>",
    description: "Locate crossing edges and crowded labels.",
    notes: [
      input,
      "Each warning identifies the diagram and affected edges. Try changing the node order or pinning a position.",
    ],
    example: "inspect architecture.relay.json",
  },
  layout: {
    options: ["output", "force"],
    usage: "layout <file> [-o file]",
    description: "Resolve automatic positions and edge IDs in a copy of the project.",
    notes: [
      input,
      write,
      "Without an output file, print the resolved JSON. Existing coordinates stay fixed.",
    ],
    example: "layout architecture.relay.json -o positioned.relay.json",
  },
  symbols: {
    options: [],
    usage: "symbols [search <terms>]",
    description: "Browse symbols or search by name, ID, category or keyword.",
    notes: ["Use the first column as the symbol ID in your project."],
    example: 'symbols search "message broker"',
  },
  schema: {
    options: ["output", "force"],
    usage: "schema [-o file]",
    description: "Save or print the version 1.0 JSON Schema for your editor.",
    notes: [write, 'Add "$schema": "./relay.schema.json" to the project root for editor hints.'],
    example: "schema -o relay.schema.json",
  },
}

export function help(command, json) {
  if (command === undefined) {
    if (json) return JSON.stringify({ commands })
    const list = Object.entries(commands).map(
      ([name, item]) => "  " + name.padEnd(11) + item.description,
    )
    return [
      "Relay  ·  System diagrams",
      "",
      ...list,
      "",
      "Start with a service map",
      `  ${invocation} init --template microservices`,
      `  ${invocation} render architecture.relay.json -o architecture.html`,
      "",
      "Run relay <command> --help for options and examples.",
      "Use --json for automation. Errors go to stderr.",
    ].join("\n")
  }
  if (!Object.hasOwn(commands, command))
    throw new Problem("USAGE", `Unknown command ${JSON.stringify(command)}. Run relay --help.`)
  const item = commands[command]
  if (json) return JSON.stringify(item)
  return [
    item.description,
    "",
    "  relay " + item.usage,
    "",
    ...item.notes,
    "Use --json for structured results and errors.",
    "",
    "Example",
    `  ${invocation} ${item.example}`,
  ].join("\n")
}
