# Relay CLI

Use the CLI to create a JSON project, check it and export an SVG or an interactive HTML file. The CLI runs on Node.js 24. It works offline after the build.

[First diagram](../../README.md#create-your-first-map) · [Templates](#choose-a-template) · [Editor setup](#enable-editor-completion) · [Agent setup](#install-in-a-harness) · [Troubleshooting](#troubleshooting)

## Run in another repository

Relay has no published npm package yet. From a checkout of Relay, run `npm ci` and `npm run build`. Copy the single file `packages/cli/dist/relay.mjs` to your project. Keep the `.mjs` extension. No other dependencies are required there.

From the directory containing the copy, run the following commands.

```sh
node relay.mjs init --template telemetry -o pipeline.relay.json
node relay.mjs render pipeline.relay.json -o pipeline.html
node relay.mjs render pipeline.relay.json -o pipeline.svg --theme manual
```

Open `pipeline.html`. Follow the collector's three outgoing connections to metrics, traces and logs. This is a diagram of the pipeline. For live readings, use the [OpenTelemetry adapter](../otlp).

The examples below use `node relay.mjs`. In a built Relay checkout you can substitute `npm run relay --`. For scripts that parse stdout, use `npm run --silent relay --`.

## Choose a template

`node relay.mjs init` creates `architecture.relay.json` in the current directory. Add `--interactive` for prompts, or choose a template directly.

| Template | Starting point |
| --- | --- |
| `simple` (default) | An application and a database connected by SQL |
| `microservices` | A browser, gateway, order service, database and broker. Open the order service to see its internals. |
| `telemetry` | A collector sending three signals to a dashboard through separate paths |

```sh
node relay.mjs init --template microservices --title "Orders" -o orders.relay.json
node relay.mjs symbols search "message broker"
node relay.mjs validate orders.relay.json
node relay.mjs inspect orders.relay.json
node relay.mjs render orders.relay.json -o orders.html
```

To customize the map, edit `orders.relay.json`. Set the first node's `label` to `Storefront`. Leave `id` unchanged because connections use it. Run `node relay.mjs render orders.relay.json -o orders.html --force` and refresh the browser.

Relay places nodes automatically. Set `layout.direction` to `vertical` on a diagram for a top-to-bottom flow. Set `at` on individual nodes to pin them. Use `layout` to save a separate project with all positions fixed. See the [complete checkout project](skill/assets/checkout.relay.json) and [authoring guide](skill/references/authoring.md) for detail views and connections.

## Enable editor completion

Save the schema next to the project.

```sh
node relay.mjs schema -o relay.schema.json
```

Add `"$schema": "./relay.schema.json",` immediately after the opening brace in the project. Editors with JSON Schema support can then suggest field names, themes and built-in symbol IDs. The CLI uses its bundled schema and never fetches the path. Run `validate` to check IDs, positions and navigation as well.

## Install in a harness

Use **Download agent skill** at the bottom of the [Relay showcase](https://asabla.github.io/relay/) or run `npm run build:skill` in the Relay checkout after `npm ci`. The build creates `dist/relay-skill.zip` and the unpacked `dist/skill/relay/`. Build from the same revision as these docs if the deployed site has an older version.

For a Codex project, put the archive in the root of the target repository and run the following commands there.

```sh
mkdir -p .agents/skills
unzip relay-skill.zip -d .agents/skills
node .agents/skills/relay/scripts/relay.mjs --help
```

For user-wide Codex access, extract to `~/.agents/skills`. For other [Agent Skills](https://agentskills.io/specification) harnesses, use the extracted `relay` folder containing `SKILL.md`. The harness needs Node.js 24 and permission to read the project and write outputs.

> Use $relay to map this repository. Include external dependencies and a detail view of one service. Identify uncertain links and return editable JSON, a README image and an offline HTML map.

The agent reads available evidence and writes the project. The CLI renders explicit diagrams. Raw OTLP imports and live replay are outside this command set.

## Command reference

Run `node relay.mjs help render` or `node relay.mjs render --help` for examples. Use `-` as an input file to read JSON from stdin.

| Command | Result |
| --- | --- |
| `init [--template name] [--title text] [--theme theme] [-o file]` | New editable project. Existing files are protected. |
| `symbols [search <terms>]` | All symbols or matches by ID, name, category, keyword or meaning |
| `schema [-o file]` | Version 1.0 JSON Schema |
| `validate <file>` | Check project structure and references |
| `inspect <file>` | Locate diagram and edge IDs for layout warnings |
| `layout <file> [-o file]` | Resolved JSON with positions and edge IDs |
| `render <file> [-o file] [--format svg\|html] [--theme theme]` | Static overview or interactive map with details |

- `-o` and `--output` select a file. Without one, render writes SVG to stdout by default. Use `--format html` to stream HTML. A file ending in `.svg` or `.html` selects that format. The extension and explicit format must agree.
- `--theme manual` selects a light background. `--theme mission-control` selects a dark background. A render option overrides the project theme for that export only.
- `--force` replaces an existing output for render, layout or schema. Keep generated files separate from the source.

## Automation

Use `--json` for structured output. Avoid `--interactive` in automation. On success, read stdout. On failure, the CLI exits with code 1 and writes a JSON object to stderr. Read `errors[0].code`, `path`, `message` and optional `suggestions`.

- `init` returns the template name and output path.
- `validate` and `inspect` return `valid`, `diagrams` and `issues`. Warnings do not change the exit code.
- `render` returns `format`, `issues` and either `output` or `content`. For large maps, specify an output file to keep HTML out of the response.
- `layout` and `schema` print JSON directly unless you specify an output file.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Cannot find the CLI after cloning | Run `npm ci` and `npm run build` at the repository root. |
| Unknown symbol such as `kafka` | Search for the technology and use the ID in the first column. Use `broker` for the process or `topic` for a channel. |
| A service does not open | Export HTML. Match the node's `detail` to an ID in the root `details` array. Validate the project. |
| A file already exists | Choose a new name. Use `--force` only if you intend to replace generated output. |
| `LABEL_COLLISION` or `EDGE_CROSSING` | Shorten labels, rearrange siblings or move a group of components to a detail view. Run `inspect` again. |

## Maintain the package

Edit the skill instructions and resources under `packages/cli/skill/`. The build adds the generated schema and JavaScript. The source folder alone cannot run as an installed skill. Keep generated files out of Git. Run `npm test`, `npm run test:browser` and `npm run test:pages` before distributing a new archive.
