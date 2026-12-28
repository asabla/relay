# Relay CLI

Use the CLI to create a JSON project, check it and export an SVG or an interactive HTML file. The CLI runs on Node.js 24. It works offline after the build.

[First diagram](../../README.md#create-your-first-map) · [Edit a diagram](#edit-a-diagram) · [MCP tools](#connect-an-mcp-client) · [Templates](#choose-a-template) · [Editor setup](#enable-editor-completion) · [Agent setup](#install-in-a-harness) · [Troubleshooting](#troubleshooting)

## Run in another repository

Relay has no published npm package yet. From a checkout of Relay, run `npm ci` and `npm run build`. Copy the single file `packages/cli/dist/relay.mjs` to your project. Keep the `.mjs` extension. No other dependencies are required there.

From the directory containing the copy, run the following commands.

```sh
node relay.mjs init --template telemetry -o pipeline.relay.json
node relay.mjs render pipeline.relay.json -o pipeline.html
node relay.mjs render pipeline.relay.json -o pipeline.svg --theme manual
node relay.mjs render pipeline.relay.json --target LOG --direction upstream --notes --theme manual -o logs.svg
```

Open `pipeline.html`. Select **Logs**, choose **Inspect**, then set **Highlight** to **Upstream** in the inspector. Follow the path from **Application** through **Collector** to **Logs**. The [map guide](../../docs/exploration.md#navigate-an-offline-export) covers zoom, keyboard navigation and sharing. For live readings, use the [OpenTelemetry adapter](../otlp).

Open `logs.svg` to see the complete path from the application through the collector to the logs. For SVG output, `--direction` follows a component or link upstream or downstream. Omit it for direct connections. Use `--notes` to print component descriptions below the diagram.

The examples below use `node relay.mjs`. In a built Relay checkout you can substitute `npm run relay --`. For scripts that parse stdout, use `npm run --silent relay --`.

## Choose a template

`node relay.mjs init` creates `architecture.relay.json` in the current directory. Add `--interactive` for prompts, or choose a template directly.

| Template | Starting point |
| --- | --- |
| `simple` (default) | An application and a database connected by SQL |
| `microservices` | A browser, gateway, order service, database and broker. Open the order service to see its internals. |
| `routing` | [Route a signal through a station](../../docs/relationships.md#route-a-signal-through-a-station) with explicit ports, processing steps and line jumps. |
| `distribution` | [Follow a simulated telemetry frame](../../docs/relationships.md) from a satellite to three subscribers. |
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

## Edit a diagram

Build a service and its database without writing JSON. Run these commands in a directory with a copy of `relay.mjs`. Each edit writes a new project. Keep the last project for the next change.

```sh
node relay.mjs init --id orders --title Orders --node API --label Entry --symbol api -o start.relay.json
node relay.mjs edit start.relay.json add --id DB --label Orders --symbol database --from API --via SQL -o linked.relay.json
node relay.mjs edit linked.relay.json detail --parent API --diagram inside --title Processing --id JOB --label Jobs --symbol worker -o orders.relay.json
node relay.mjs describe orders.relay.json --target DB
node relay.mjs inspect orders.relay.json --target edge-1
node relay.mjs render orders.relay.json --view inside --theme manual -o inside.svg
node relay.mjs render orders.relay.json --target edge-1 -o orders.html
```

Open `orders.html`. The SQL link is selected. Choose **Inspect**. In the inspector, choose **From · Entry**, then **Explore inside** to open **Processing** and see **Jobs**. The image in `inside.svg` shows only that detail diagram.

`--from API` connects the existing sender to the new database. Use `--to` when the new component sends to an existing receiver. Set the link label with `--via`. Both changes succeed or fail together.

Use `--target` with a node or link ID in the selected view. The default view is the overview.

| Command | Effect of `--target` |
| --- | --- |
| `describe` | List a component and its direct connections, or a link and its endpoints. Positions appear only for pinned components. |
| `inspect` | Show layout warnings that involve those links. |
| `render` | Highlight the selection in SVG or open HTML with that item selected. The rest of the diagram stays visible. |

Use `describe` to find IDs. Add `--view inside` to an edit to target the detail diagram. Without `-o`, an edit sends the new project to stdout. Use `-` as the input file to read a project from stdin. Never redirect output to the input file.

| Task | Command |
| --- | --- |
| Find a symbol | `node relay.mjs symbols search otel --limit 5` |
| Change a component label | `node relay.mjs edit orders.relay.json update --view inside --id JOB --label Worker` |
| Change an ID and keep its connections | `node relay.mjs edit orders.relay.json rename --id DB --name STORE` |
| Change a link label | `node relay.mjs edit orders.relay.json update --id edge-1 --label Read` |
| Highlight an existing link | `node relay.mjs render orders.relay.json --target edge-1 -o sql.svg` |
| Set a position | `node relay.mjs edit orders.relay.json update --id DB --at 2,1 -o fixed.relay.json` |
| Restore automatic placement | `node relay.mjs edit fixed.relay.json unpin --id DB` |
| Arrange a vertical flow | `node relay.mjs edit orders.relay.json layout --direction vertical` |
| Remove a connection | `node relay.mjs edit orders.relay.json remove --id edge-1` |
| Fail a CI check on layout warnings | `node relay.mjs validate orders.relay.json --strict --json` |

Remove connections before you remove a component. Relay rejects changes that leave an unreachable diagram. When deleting or renaming an item could change automatic link IDs, Relay saves those IDs in the edited view. Automatic positions stay automatic.

## Discover a system

Run the standalone CLI from the project directory. Each command creates a new editable project.

```sh
node relay.mjs discover . -o packages.relay.json
node relay.mjs discover compose.json -o services.relay.json
node relay.mjs discover traces.json -o calls.relay.json
node relay.mjs inspect calls.relay.json
node relay.mjs render calls.relay.json -o calls.html
```

| Input | Meaning of a connection |
| --- | --- |
| Directory with named npm packages | A dependency, optional dependency or peer dependency declared in a manifest. Add `--external` to include packages outside the directory. |
| Compose JSON, for example from `docker compose config --format json` | A service specifies another service in `depends_on`. |
| OTLP JSON trace export or array of exports | A parent and a child span belong to different services in one trace and environment. Missing or ambiguous parents produce no link. |

Use `-` for JSON on stdin. The directory reader skips hidden directories, dependency trees, common build folders and symbolic links. It does not execute package scripts. Review declared dependencies separately from observed traffic. Check service names before sharing the result.

Use `--zone` with `edit add` or `edit update` to group components. For the [microservices example](#choose-a-template), run `node relay.mjs edit orders.relay.json update --id DB --zone Storage -o grouped.relay.json`.

## Connect an MCP client

Use `node relay.mjs mcp` to start one local process per project. The client sends and receives protocol messages on standard input and output. Use the absolute path to the standalone CLI or the copy in the installed bundle. Run Node directly so that npm messages cannot affect the session.

For clients that accept an `mcpServers` configuration, replace the example paths with your own. Create the output directory first.

```json
{
  "mcpServers": {
    "relay": {
      "command": "node",
      "args": ["/work/relay.mjs", "mcp", "/work/orders.relay.json", "--output-dir", "/work/exports"]
    }
  }
}
```

Omit the project path to start from a single component with `relay_start`. Omit `--output-dir` to disable file creation. Tools cannot choose an input path or replace files. Edits stay in memory until you export. Closing the process discards unsaved changes.

| Goal | Tools |
| --- | --- |
| Read a host-approved source in an empty session | `relay_discover` with `--workspace` configured on the server |
| Follow a connection across the view | `relay_dependencies` |
| Apply up to 50 related edits together | `relay_batch` |
| Find IDs and choose symbols | `relay_describe`, `relay_symbols` |
| Build a diagram | `relay_start`, `relay_add`, `relay_connect`, `relay_detail` |
| Change components or positions | `relay_update`, `relay_rename`, `relay_unpin`, `relay_layout`, `relay_remove` |
| Check or reverse a change | `relay_inspect`, `relay_undo` |
| Check a print profile at the target width | `relay_review` |
| Get editable source or save a file | `relay_project`, `relay_export` |

To export a path from the telemetry project, pass the same `target` and `direction` to `relay_dependencies` and `relay_export`. For example, call `relay_export` with `{"name":"logs","format":"svg","target":"LOG","direction":"upstream","notes":true,"theme":"manual"}`.

For an edit, ask the client to open the Orders project, add a queue to the Processing diagram, connect Jobs to the queue and export the project and HTML as `queued`. See the [tool sequence](skill/references/authoring.md#edit-with-tools) for the arguments. Existing clients that run shell commands can use the same CLI edits without an MCP server.

## Enable editor completion

Save the schema next to the project.

```sh
node relay.mjs schema -o relay.schema.json
```

Add `"$schema": "./relay.schema.json",` immediately after the opening brace in the project. Editors with JSON Schema support can then suggest field names, themes and built-in symbol IDs. The CLI uses its bundled schema and never fetches the path. Run `validate` to check IDs, positions and navigation as well.

## Install in a harness

For Codex and Claude Code, [install the marketplace plugin](../../README.md#install-the-agent-plugin). It provides `$relay:diagram` or `/relay:diagram`. Use one installation method to avoid duplicate skills.

### Standalone ZIP

Choose **Get the skill** in the [Relay showcase](https://asabla.github.io/relay/) and download the ZIP or run `npm run build:skill` in the Relay checkout after `npm ci`. The build creates `dist/relay-skill.zip` and the unpacked `dist/skill/relay/`. Build from the same revision as these docs if the deployed site has an older version.

For a Codex project, put the archive in the root of the target repository and run the following commands there.

```sh
mkdir -p .agents/skills
unzip relay-skill.zip -d .agents/skills
node .agents/skills/relay/scripts/relay.mjs --help
```

For user-wide Codex access, extract to `~/.agents/skills`. For other [Agent Skills](https://agentskills.io/specification) harnesses, use the extracted `relay` folder containing `SKILL.md`. The harness needs Node.js 24 and permission to read the project and write outputs.

> Use $relay to map this repository. Include external dependencies and a detail view of one service. Identify uncertain links and return editable JSON, a README image and an offline HTML map.

To try a saved example first, open [the payment trace](https://asabla.github.io/relay/#traces). Download the synthetic input and place it in your workspace. Copy the initial prompt into the agent. Select **Explain the retry** to compare the follow-up with the original project.

The agent reads available evidence and writes the project. To infer service calls from an OTLP trace export, use [discover](#discover-a-system). To step through a recording, use [Flight lab](../../docs/exploration.md#explore-a-recorded-request).

## Command reference

Run `node relay.mjs help render` or `node relay.mjs render --help` for examples. Use `-` as an input file to read JSON from stdin.

| Command | Result |
| --- | --- |
| `discover <directory or JSON file> [--external] [-o file]` | Infer a project from packages, Compose or OTLP traces |
| `init [--template name] [--title text] [--theme theme] [-o file]` | New editable project. Existing files are protected. |
| `describe <file> [--view id] [--target id]` | List diagrams, component IDs and connections |
| `edit <file> <action> [--view id] [options] [-o file]` | [Change a diagram](#edit-a-diagram) and validate the result |
| `mcp [file] [--output-dir directory] [--workspace directory-or-file]` | [Serve tools to an MCP client](#connect-an-mcp-client) over standard input and output |
| `symbols [search <terms>]` | All symbols or matches by ID, name, category, keyword or meaning |
| `schema [-o file]` | Version 1.0 JSON Schema |
| `validate <file> [--strict]` | Check project structure and references |
| `inspect <file> [--view id] [--target id]` | Locate diagram and edge IDs for layout warnings |
| `review <file> [--view id] [--profile name] [--width pixels]` | [Check connection labels and layout](../../docs/relationships.md#check-an-svg-at-publication-size) before export |
| `layout <file> [-o file]` | Resolved JSON with positions and edge IDs |
| `render <file> [--view id] [--target id] [-o file] [--format svg\|html] [--theme theme]` | Static overview or interactive map with details |

- `-o` and `--output` select a file. Without one, render writes SVG to stdout by default. Use `--format html` to stream HTML. A file ending in `.svg` or `.html` selects that format. The extension and explicit format must agree.
- `--view` chooses the starting diagram. An SVG contains only that diagram. HTML includes that diagram and all diagrams reachable from it. Export from the overview to let readers navigate the full project.
- For a print SVG, use `--profile manual`, `--profile minimal` or `--profile monochrome` and an integer `--width` from 320 to 16384 pixels. Either option selects print output. The defaults are `manual` and 1120 px. You can specify `--view`. Omit other drawing options. The SVG excludes the recorded metrics, spans and logs. Check your labels and descriptions for sensitive content.
- Use `--layer map|notes|metrics` to choose connection captions. See [output presets](../../docs/relationships.md#choose-an-output) for defaults.
- `--target` selects a component or connection in that view. For SVG, add `--direction upstream` or `--direction downstream` to highlight a path and `--notes` to print descriptions. In HTML, readers choose the direction in the inspector and notes in **Map tools**.
- `--theme manual` selects a light background. `--theme mission-control` selects a dark background. For SVG and the HTML fallback without JavaScript, the render option overrides the project theme for that export. The interactive viewer starts with the system preference unless you supply `--theme`. Switching themes saves the reader’s choice in browser storage when available. That choice takes precedence on subsequent visits.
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
| A click selects a service but stays on the map | Click the round arrow on the service or choose **Explore inside** in the inspector. If neither appears, check the node's `detail` against the IDs in `details` and validate the project. |
| The map has no toolbar | Open the HTML file with JavaScript enabled. If it predates a viewer update, render it again from the JSON project with the current CLI. |
| A file already exists | Choose a new name. Use `--force` only if you intend to replace generated output. |
| `LABEL_COLLISION` or `EDGE_CROSSING` | Shorten labels, rearrange siblings or move a group of components to a detail view. Run `inspect` again. |

## Maintain the package

Edit the skill instructions and resources under `packages/cli/skill/`. Keep generated files off `main`. Run `npm test`, `npm run test:browser` and `npm run test:pages` before distributing a new archive.

### Building the plugin

Run `npm ci` and `npm run build:skill` at the repository root. The build packages the same CLI, examples, schema and authoring guide in the standalone ZIP and `dist/plugin/`. The plugin names the skill `diagram` under the `relay` namespace. The source folder `packages/cli/skill/` alone lacks the compiled renderer and generated schema.

Both plugin manifests take their version from [the CLI package](package.json). Run `npm test` to check the packaged skill in isolation. After the [showcase workflow](../../.github/workflows/pages.yml) verifies a build on `main`, it publishes changed plugin files to the [plugin branch](https://github.com/asabla/relay/tree/plugin). Edit the source on `main`. Clients can cache a plugin version, so update the package versions together when cutting a new release.
