# Relay

Relay turns a JSON project or TypeScript model into a map of how data moves through a system. Start with the services, then open a component to see how it works inside.

Already have a Relay HTML file? Open it in your browser and [explore the map](docs/exploration.md#navigate-an-offline-export). The file works offline.

Export the same project as interactive HTML for readers and a static SVG for documentation. In a TypeScript application, connect OpenTelemetry data to inspect metrics, spans and logs as you follow a request.

[Try the agent skill](https://asabla.github.io/relay/) · [Create your first map](#create-your-first-map) · [Use TypeScript](docs/typescript.md) · [Explore the ground station](https://asabla.github.io/relay/map.html) · [Replay a failure](https://asabla.github.io/relay/simulation.html)

[![Ground station map. The gateway sends frames to the decoder and archive. Status events travel through the event bus to the monitor.](https://asabla.github.io/relay/svg/ground-station-manual.svg)](https://asabla.github.io/relay/map.html)

## Install the agent plugin

The [asabla marketplace](https://github.com/asabla/marketplace) distributes Relay with its renderer, examples and schema. Your agent needs Node.js 24 to run the renderer. You can skip the source build below.

If you already use this marketplace for Baseline, replace the first line with `codex plugin marketplace upgrade asabla` or `claude plugin marketplace update asabla` to refresh your catalogue.

### Codex CLI

```sh
codex plugin marketplace add asabla/marketplace
codex plugin add relay@asabla
```

### Claude Code

```sh
claude plugin marketplace add asabla/marketplace
claude plugin install relay@asabla
```

Start a new session in your project. Invoke `$relay:diagram` in Codex or `/relay:diagram` in Claude Code and try this request.

> Trace one request from the public endpoint to storage. Mark uncertain connections and return editable JSON, an SVG for the README and an offline HTML map.

For the standalone `$relay` skill, see [ZIP installation](packages/cli/README.md#install-in-a-harness).

## Create your first map

Trace the path from a web browser to the checkout database. You do not need a telemetry source.

### Build Relay

You need Git, Node.js 24, and npm. Build Relay from source because the packages are not published on npm.

```sh
git clone https://github.com/asabla/relay.git
cd relay
npm ci
npm run build
```

### Find the database

Create a project from the microservices template. Then list its components and connections.

```sh
npm run relay -- init --template microservices -o shop.relay.json
npm run relay -- describe shop.relay.json
```

Look for `ORD → DB` in the output. This SQL connection links **Order service** to **PostgreSQL**.

### Rename the database on the map

Change the label to **Orders DB**. Keep the ID `DB` so the SQL connection stays intact.

```sh
npm run relay -- edit shop.relay.json update --id DB --label "Orders DB" -o orders.relay.json
npm run relay -- validate orders.relay.json
```

Relay reports `Valid project. 2 diagrams, 0 warnings.` The project contains the checkout overview and a detail view of **Order service**.

### Follow an order

Export an interactive HTML map and a static SVG from the edited project.

```sh
npm run relay -- render orders.relay.json -o architecture.html
npm run relay -- render orders.relay.json -o architecture.svg --theme manual
```

1. Open `architecture.html` in a browser. Click **Order service**, then choose **Inspect**. The inspector lists the incoming call from **Gateway** and the outgoing connections to **Orders DB** and **Kafka**.
2. Choose **Explore inside** in the inspector. Follow the order from **Validator** to **Transaction**. The round arrow on **Order service** is a shortcut to this same diagram.
3. Choose **Checkout platform** above the map to return to the overview.
4. Select **Orders DB**. In the inspector, set **Highlight** to **Upstream**.

The map highlights the path from **Browser** through **Gateway** and **Order service** to **Orders DB**. The status reads **Upstream · 4 components · 3 connections**. Choose **Inspector** to hide the panel and give the path more room. Click an empty part of the map to clear the selection.

Use `architecture.svg` for a static overview on a light background. Keep `orders.relay.json` for future edits.

## Guides

- [Show two-way traffic, event deliveries and latency on a connection](docs/relationships.md).
- [Route a stream, mark an inline operation or show a fallback path](docs/relationships.md#route-a-signal-through-a-station).
- [Check an SVG at the width of your document](docs/relationships.md#check-an-svg-at-publication-size).
- [Build a diagram in TypeScript](docs/typescript.md) or [embed an interactive map](docs/exploration.md#embed-the-explorer).
- [Run the CLI in another repository](packages/cli/README.md#run-in-another-repository) or [edit a diagram](packages/cli/README.md#edit-a-diagram).
- [Map an existing system from npm manifests, Compose JSON, or traces](packages/cli/README.md#discover-a-system).
- [Follow an OpenTelemetry request](docs/examples.md#follow-an-opentelemetry-request) or [replay a recording](docs/exploration.md#explore-a-recorded-request).
- [Install the agent skill](packages/cli/README.md#install-in-a-harness) or [connect an MCP client](packages/cli/README.md#connect-an-mcp-client).

## Reference

- [CLI commands](packages/cli/README.md#command-reference)
- [Diagram model and validation](packages/core/README.md)
- [SVG renderer and browser API](packages/renderer/README.md)
- [OpenTelemetry adapter](packages/otlp/README.md)
- [Symbol catalog](https://asabla.github.io/relay/symbols.html) and [SVG examples](https://asabla.github.io/relay/exports.html)

## What does a connection mean?

The source of the map determines what each arrow means. In a map built from npm manifests, an arrow shows a declared dependency. In a map built from traces, it shows a recorded call between services. If a span is missing, the map can omit the call.

See [how telemetry reaches the diagram](docs/design.md#how-data-reaches-the-diagram).

## Help and contributions

Check the [troubleshooting guide](packages/cli/README.md#troubleshooting). When you [report a problem](https://github.com/asabla/relay/issues), include the command, the expected result, and the actual result. Remove sensitive data from examples.

[Emil Söderling](https://github.com/asabla) maintains Relay. Read the [contribution guidelines](AGENTS.md) before you open a pull request.

Run `npm run check` to check formatting and lint rules. Run `npm test` to test the packages.

For browser tests, install Chromium with `npx playwright-core install chromium` or set `CHROMIUM_PATH` to an existing Chromium executable.

```sh
npm run test:browser
npm run test:pages
```
