# Relay

Relay is a TypeScript framework for synoptic diagrams. A diagram shows how components connect and how data moves through them.

Start with a system map. Open a service to see its internal components, or use that service diagram on its own. Export the same definitions as images for technical documentation.

The [core package](packages/core) defines and validates diagrams. The [renderer](packages/renderer) generates standalone SVGs and interactive browser views. The [OTLP adapter](packages/otlp) connects gauge measurements, trace spans and log records to the map. No package has been published.

[Explore the system map](https://asabla.github.io/relay/) · [Run the simulation](https://asabla.github.io/relay/simulation.html) · [Browse symbols](https://asabla.github.io/relay/symbols.html) · [Export SVG](https://asabla.github.io/relay/exports.html)

## Use Relay in an agent harness

The [CLI and agent skill](packages/cli) turn an editable JSON project into a documentation SVG or an offline HTML map with service drill-down. The agent can search the symbol catalog, check connections and arrange nodes without calculating grid coordinates.

Use **Download agent skill** in the [showcase footer](https://asabla.github.io/relay/) after deployment or run `npm ci` and `npm run build:skill` to produce `dist/relay-skill.zip`. The extracted skill requires only Node.js 24.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm test
```

The test command builds the workspace, checks the public TypeScript declarations and runs the unit tests. Use `npm run build` to build without running tests.

## Create your first diagram

After the build, use the workspace packages from an ES module in this repository. This example needs no browser or telemetry source.

```ts
import { defineDiagram } from "@relay/core"
import { renderSvg } from "@relay/renderer"

const diagram = defineDiagram({
  id: "ingest",
  title: "Telemetry ingestion",
  nodes: [
    { id: "app", label: "Application", symbol: "container", at: [0, 0] },
    { id: "collector", label: "Collector", symbol: "collector", at: [1, 0] },
  ],
  edges: [{ id: "export", from: "app", to: "collector", label: "OTLP" }],
})

const svg = renderSvg(diagram, { theme: "manual" })
```

Save the returned string as an SVG or [mount the diagram in a browser](packages/renderer#mount-a-browser-view). The [complete pipeline](packages/renderer/examples/telemetry.mjs) routes metrics, traces and logs to a dashboard.

## Preview the GitHub Pages showcase

Run `npm run preview:pages` and open [the local showcase](http://127.0.0.1:8080/relay/). It uses the same project path as GitHub Pages. Stop any other Relay demo on port 8080 first.

- **System map** lets you follow connections and open a service to inspect its components.
- **Simulation** runs five scenarios with synthetic metrics, spans and logs.
- **Symbols** lets you browse 300 built-in symbols in 30 categories, copy a node property or download an SVG.
- **SVG exports** offers seven diagrams in two themes. Download an image or copy its Markdown link. The preview copies a local URL. Use the published site for links that other readers can open.

Use `npm run build:pages` to generate the static site in `dist/pages`. Use `npm run test:pages` to test the generated pages with Chromium. See the [publishing guide](site/README.md) for deployment instructions.

## Explore the network

Run `npm run demo` and open [the local ground station](http://127.0.0.1:8080/).

1. Select **Slow decode**. Decoder latency increases from 38 ms to 482 ms. The queue on the gRPC connection grows.
2. Click **Decoder** on the map. The view zooms into the service. Compare the workers and read the span and log for Worker B.
3. Select **Ground station network** above the diagram to go back. Open **Gateway** to inspect the external Policy API.
4. Select **Play** to follow 12 steps through the network, Gateway and Decoder. The route repeats until you select **Pause**. Select **Step** to advance one connection. If you open a service manually, playback stays inside that service. Select **Pause feed** to see stale readings after five seconds.
5. Use **Find component** to inspect a service without opening it. On a narrow screen, **Fit** shows the entire diagram. Select **Fit** again to restore the previous scale.
6. The **Decoder** tab opens the same service on its own. **Manual** hides telemetry.

The [browser example](packages/renderer/examples/interactive.mjs) runs locally. To run its Chromium tests, set `CHROMIUM_PATH` to an installed executable or run `npx playwright-core install chromium`. Then run `npm run test:browser`.

## Replay a distributed system

Run `npm run demo` and select **Simulation**, or open [the local simulator](http://127.0.0.1:8080/simulation). The browser generates OTLP JSON for 18 image frames per cycle. No receiver or external service is required.

1. **API outage** opens during a retry delay. Select either failed **Orbit EXT** call in the trace to pin frame 02. Select its parent span to inspect the resolver.
2. Select **Play** to watch the retries and recovery. Each cycle starts again automatically. Use **Pause** to hold the current time. Use **Step** to advance to the next start or completion. Select a speed from 0.05× to 1×.
3. Select **Slow worker** and open **Processor**. Compare the two workers. The merger must wait for both tiles.
4. Select **Traffic burst** to see the queue grow while all external services stay available. Compare it with **Cascade**, where a burst coincides with failed orbit requests and a slow tile.
5. Select **Nominal** for a healthy cycle. Select a timestamped event or drag the slider to pause at a specific point.

A pinned trace stays on its frame while the clock runs. Select **Follow** to track new work. Each new cycle clears the pin and starts at the first completed frame.

A dashed outline marks work in progress. Durations show elapsed time during a call and the last duration after completion. **EXT** marks external dependencies. The status code comes from the caller.

## Follow an OpenTelemetry request

Run `npm run demo:otel` instead of `npm run demo`. Open [the local OTLP view](http://127.0.0.1:8080/otel). In a second terminal, run the following command.

```sh
npm run send:otel -- --slow
```

The OpenTelemetry SDK measures a simulated request through the gateway and decoder. Select the trace ID under **Inspect request** and click **Decoder**. Check Worker B’s span and retry log. Run `npm run send:otel` to send a normal request. The map shows the latest durations while the inspector stays on the selected trace. Select **Latest trace** to follow new requests.

The local receiver keeps up to 60 seconds of data in memory. Gauges become stale after 30 seconds. Only the instrumented operations show values. The [adapter guide](packages/otlp) describes the supported JSON exports and how to map a different service.

## Render the ground station

After the build, run the example from the repository root.

```sh
node packages/renderer/examples/ground-station.mjs
```

Open `ground-station-mission-control.svg` and `ground-station-manual.svg` in a browser. Both use the same [diagram definition](packages/renderer/examples/station.mjs). You can also embed them in documentation without running JavaScript.

## Design

See the [design and roadmap](docs/design.md) and the [renderer API](packages/renderer). The [original prototype](docs/ground-station.html) is a separate offline design study.
