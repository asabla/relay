# Relay CLI and agent skill

Build with Node.js 24 and npm from the repository root.

```sh
npm ci
npm run build:skill
```

The build produces `dist/skill/relay/` and `dist/relay-skill.zip`. Each contains the same skill. The runtime needs only Node.js 24. It does not install dependencies, start a server or send project data over the network.

## Install in a harness

After a Pages deployment, use **Download agent skill** at the bottom of the [Relay showcase](https://asabla.github.io/relay/). You can also use the local build above. Extract the archive into the harness's skill directory. Keep the enclosing `relay` folder.

For example, to enable Relay for a Codex project, run this from the target repository. Replace the archive path with the path to your copy.

```sh
mkdir -p .agents/skills
unzip /path/to/relay-skill.zip -d .agents/skills
node .agents/skills/relay/scripts/relay.mjs --help
```

For a user-wide Codex installation, extract the archive to `~/.agents/skills` instead. For other harnesses that support [Agent Skills](https://agentskills.io/specification), point discovery at the extracted folder containing `SKILL.md`. Allow local execution of Node.js and access to the project and output paths.

Try this request in a repository with more than one service.

> Use $relay to map this repository. Show the calls between services and external dependencies. Add a detail view for the checkout service. Identify uncertain links and return editable JSON, a README image and an offline HTML map.

The agent reads the evidence and writes a project. The CLI handles validation, layout and rendering. Treat telemetry as evidence for the map. Raw OTLP imports, live feeds and replay are outside this command set.

## Run without a harness

These commands use the same bundled entry point as the skill. Run them from the Relay repository after the build.

```sh
RELAY=dist/skill/relay
CLI="$RELAY/scripts/relay.mjs"
SOURCE="$RELAY/assets/checkout.relay.json"
node "$CLI" symbols search "message broker" --json
node "$CLI" validate "$SOURCE" --json
node "$CLI" inspect "$SOURCE"
node "$CLI" layout "$SOURCE" --output positioned.relay.json
node "$CLI" render "$SOURCE" --theme manual --output checkout.svg
node "$CLI" render "$SOURCE" --format html --output checkout.html
```

Open `checkout.html` in a browser. Select **Order service** to open its internal view. Use the breadcrumb to return. The SVG shows the root view. The HTML includes every detail diagram and works offline.

For development, `npm run --silent relay -- <command>` invokes the workspace build. The package also declares a `relay` executable. No npm release is required.

## Project format

Use a [version 1.0 JSON project](skill/assets/checkout.relay.json). See the [authoring guide](skill/references/authoring.md) for node placement and detail links. Run `node "$CLI" schema` to print the JSON Schema. Validation also checks graph constraints that the schema cannot express.

| Command | Result |
| --- | --- |
| `schema` | JSON Schema with the current symbol IDs |
| `symbols` or `symbols search <terms>` | All built-in symbols or matches by name, ID, category, keyword and meaning |
| `validate <file>` | Validity and warning count |
| `inspect <file>` | JSON warnings with diagram and edge IDs |
| `layout <file>` | Editable project with generated edge IDs and positions |
| `render <file>` | SVG by default, or standalone HTML with `--format html` |

- Supply `-` as the input file to read JSON from stdin. Use `--theme manual` or `--theme mission-control` to override the project theme for one export.
- Use `--output` with layout or render to save a file. The CLI refuses to replace an existing file unless you pass `--force`. Keep source and output separate.
- Use `--json` for automation. On success stdout contains the result. For render this is a report with `format`, `issues` and either `output` or `content`. Layout without an output file returns the resolved project. On failure the process exits with code 1 and writes an error object to stderr. Read `errors[0].code`, `path`, `message` and optional `suggestions`.
- Treat `EDGE_CROSSING` and `LABEL_COLLISION` as review hints. The checks use the renderer's routes and label bounds. They cannot determine whether the system model is correct or whether a human can read every label.

## Maintain the package

Edit the skill instructions and resources under `packages/cli/skill/`. The build adds the generated schema and JavaScript. The source folder alone cannot run as an installed skill. Keep generated files out of Git. Run `npm test`, `npm run test:browser` and `npm run test:pages` before distributing a new archive.
