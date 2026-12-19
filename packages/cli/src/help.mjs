import { actions } from "./edit.mjs"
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
  discover: {
    options: ["output", "external"],
    usage: "discover <directory|file|-> [--external] [-o file]",
    description: "Build a project from package manifests, Compose JSON or OTLP traces.",
    notes: [
      "Use --external to include third-party package dependencies. Existing outputs are protected.",
    ],
    example: "discover . -o packages.relay.json",
  },
  mcp: {
    options: ["output-dir", "workspace"],
    usage: "mcp [file] [--output-dir directory] [--workspace directory-or-file]",
    description: "Serve Relay tools to an MCP client over standard input and output.",
    notes: [
      "Use --workspace to allow discovery from one directory or export file.",
      "Supply an existing --output-dir to enable new JSON, SVG and HTML files.",
      "Use a separate process for each project. Close stdin to stop.",
    ],
    example: "mcp",
  },
  init: {
    options: [
      "template",
      "title",
      "theme",
      "output",
      "interactive",
      "id",
      "node",
      "label",
      "symbol",
    ],
    usage: "init [--template name] [--title text] [--theme theme] [-o file] [--interactive]",
    description: "Create an editable JSON project.",
    notes: [
      "Choose " + templateNames.join(", ") + ". The default is simple.",
      "For a single component use init --id orders --title Orders --node API --label Entry --symbol api.",
      "Use --interactive for guided setup in a terminal.",
      "Use -o or --output to change architecture.relay.json. Existing projects are protected.",
      "Choose mission-control (default) or manual as the theme.",
    ],
    example: "init --template microservices -o checkout.relay.json",
  },
  review: {
    options: ["view", "profile", "width"],
    description: "Check print label size and layout. Return a JSON report.",
    usage: "review <file> [--view id] [--profile manual|minimal|monochrome] [--width pixels]",
    notes: [input, "Use the same profile and width with render to save the reviewed SVG."],
    example: "review architecture.relay.json --profile manual --width 1120",
  },
  render: {
    options: [
      "output",
      "force",
      "theme",
      "format",
      "view",
      "target",
      "direction",
      "notes",
      "layer",
      "preset",
      "profile",
      "width",
    ],
    usage:
      "render <file> [-o file] [--view id] [--target id [--direction upstream|downstream]] [--layer map|notes|metrics] [--preset name] [--notes] [--format svg|html] [--theme mission-control|manual]",
    description: "Export a documentation SVG or interactive offline HTML.",
    notes: [
      input,
      write,
      "The .svg or .html extension sets the format. Without an output path, stdout defaults to SVG.",
      "Use --target to highlight a component or link. Other items remain visible.",
      "For SVG, add --direction upstream or --direction downstream to follow all dependencies of the target.",
      "For print SVG use --profile manual, minimal or monochrome with --width in pixels (default 1120).",
      "Use --layer map, notes or metrics for connection labels. Choose --preset documentation, architecture, interactive, operations, investigation or presentation.",
      "For SVG, use --notes to print component descriptions below the map.",
      "Use --view to start at a detail diagram. SVG contains only this view. --theme overrides the project theme.",
    ],
    example: "render architecture.relay.json -o architecture.html",
  },
  edit: {
    options: [
      ...new Set([
        "output",
        "force",
        "view",
        ...Object.values(actions).flatMap((a) => [...a.required, ...a.optional]),
      ]),
    ],
    usage: "edit <file> <action> [--view id] [options] [-o file]",
    description: "Make one validated change to a project.",
    notes: [
      "Use --direction both for one two-way channel or --kind event for asynchronous delivery.",
      "Use --kind call, event, stream, replication, optional or fallback. Set --fromPort or --toPort to left, right, top or bottom.",
      "Use --waypoint encrypt, authenticate, compress, transform, retry or decision for one step on the line.",
      "For annotate, use --marker lock, clock, refresh or limit with the note.",
      "For broadcast, separate --targets with commas. For bind, supply --metric or --span as JSON.",
      input,
      write,
      "Use --at column,row for a fixed position, starting at zero.",
      "Without -o the new project goes to stdout. The input file stays unchanged.",
      ...Object.entries(actions).map(([name, a]) =>
        [
          name,
          ...a.required.map((k) => "--" + k),
          ...a.optional.map((k) => "[--" + k + "]"),
          a.description,
        ].join(" "),
      ),
    ],
    example:
      "edit architecture.relay.json add --id PAY --symbol api --label Payments --to DB --via SQL -o payments.relay.json",
  },
  describe: {
    options: ["view", "target"],
    usage: "describe <file> [--view id] [--target id]",
    description: "List views, components and connections.",
    notes: [
      input,
      "Use --view to inspect one diagram. Automatic edge IDs are included.",
      "Use --target for a component and its direct connections or a link and its endpoints.",
    ],
    example: "describe architecture.relay.json --json",
  },
  validate: {
    options: ["strict"],
    usage: "validate <file> [--strict]",
    description: "Check project fields, IDs, symbols and detail links.",
    notes: [
      input,
      "Fix the reported field and run again. Use --strict to fail on layout warnings.",
    ],
    example: "validate architecture.relay.json --json",
  },
  inspect: {
    options: ["view", "target"],
    usage: "inspect <file> [--view id] [--target id]",
    description: "Locate crossing edges and crowded labels.",
    notes: [
      input,
      "Use --target to check one link or the connections of one component.",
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
    options: ["limit"],
    usage: "symbols [search <terms>] [--limit count]",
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
    if (json) {
      return JSON.stringify({ commands })
    }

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

  if (!Object.hasOwn(commands, command)) {
    throw new Problem("USAGE", `Unknown command ${JSON.stringify(command)}. Run relay --help.`)
  }

  const item = commands[command]
  if (json) {
    return JSON.stringify(item)
  }

  return [
    item.description,
    "",
    "  relay " + item.usage,
    "",
    ...item.notes,
    command === "mcp"
      ? "Use node directly to keep stdout clear for protocol messages."
      : "Use --json for structured results and errors.",
    "",
    "Example",
    `  ${invocation} ${item.example}`,
  ].join("\n")
}
