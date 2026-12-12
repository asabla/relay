# Relay

Draw a service, a distributed system or an OpenTelemetry pipeline. Keep one editable JSON project and export it as a static SVG for documentation or an offline HTML map with service drill-down.

[Explore a map](https://asabla.github.io/relay/) · [Replay a failure](https://asabla.github.io/relay/simulation.html) · [Browse 300 symbols](https://asabla.github.io/relay/symbols.html) · [View sample SVGs](https://asabla.github.io/relay/exports.html)

## Create your first map

Use Node.js 24 and npm. Relay is available from source. The npm packages are unpublished.

```sh
git clone https://github.com/asabla/relay.git
cd relay
npm ci
npm run build
```

Run these commands from the repository root.

```sh
npm run relay -- init --template microservices
npm run relay -- render architecture.relay.json -o architecture.html
```

Open `architecture.html` in a browser. Search for `ORD` and press Enter to inspect **Order service**. Open **3 connections** to find the database and broker. Select **Open detail** to see how a request moves through the validator and transaction worker. Select **Checkout platform** to return.

### Modify the map and export an image

Find the database ID. Use it to change the label in a new project. The SQL connection still points to the same component.

```sh
npm run relay -- describe architecture.relay.json
npm run relay -- edit architecture.relay.json update --id DB --label "Orders DB" -o orders.relay.json
npm run relay -- validate orders.relay.json
npm run relay -- render orders.relay.json -o architecture.html --force
npm run relay -- render orders.relay.json -o architecture.svg --theme manual
```

Refresh the HTML file to see **Orders DB**. The SVG contains the overview. Embed it with `![Checkout platform](architecture.svg)` in Markdown. Keep `orders.relay.json` for later edits. To export a single service, add `--view order-internals` to the render command. To highlight its validator, also add `--target VAL`. Use `--force` only when replacing an existing export.

For a new project, run `npm run relay -- init --interactive` and choose a different file name. Use [the CLI guide](packages/cli) for templates, editor completion and troubleshooting.

## Explore an existing system

After the build, create a map of the packages in this checkout.

```sh
node packages/cli/dist/relay.mjs discover . -o packages.relay.json
node packages/cli/dist/relay.mjs render packages.relay.json -o packages.html
```

Open `packages.html`, search for a package and choose **Map tools** then **Downstream** to see its dependencies. Use a trace export to map observed service calls. See [discovery](packages/cli#discover-a-system) for supported inputs.

Run `npm run preview:pages` and open [Flight lab](http://127.0.0.1:8080/relay/lab.html). Select **insert** to inspect the slow database call. [Record your own example, embed an explorer or prepare local packages](docs/exploration.md).

## Choose a workflow

| Goal | Start here |
| --- | --- |
| Build a diagram one component at a time | [Edit a diagram](packages/cli#edit-a-diagram) |
| Give a harness tools to inspect and edit diagrams | [Connect an MCP client](packages/cli#connect-an-mcp-client) |
| Draw a diagram in another repository | [Use the standalone CLI](packages/cli#run-in-another-repository) |
| Ask an agent to map a codebase | [Install the agent skill](packages/cli#install-in-a-harness) |
| Write an SVG from TypeScript | [Run the SDK example](docs/typescript.md) |
| Embed an interactive map in an application | [Mount a browser view](packages/renderer#mount-a-browser-view) |
| Follow a request through metrics, spans and logs | [Run the OpenTelemetry demo](docs/examples.md#follow-an-opentelemetry-request) |
| Use an existing telemetry source | [Map OTLP signals](packages/otlp) |

## Develop Relay

Run `npm test` to build the workspaces and check the SDK and CLI. For browser tests, install Chromium with `npx playwright-core install chromium` or set `CHROMIUM_PATH`. Run `npm run test:browser` and `npm run test:pages`.

[Local examples](docs/examples.md) · [Model](packages/core) · [Renderer](packages/renderer) · [Preview and publish the site](site) · [Design](docs/design.md) · [Original prototype](docs/ground-station.html)
