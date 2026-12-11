# Relay

Relay is a TypeScript framework for synoptic diagrams. A diagram shows how components connect and how data moves through them.

Start with a system map. Open a service to see its internal components, or use that service diagram on its own. Export the same definitions as images for technical documentation.

The [core package](packages/core) defines and validates diagrams. The [renderer](packages/renderer) generates standalone SVGs and interactive browser views. The example uses simulated metrics, traces and logs. A real OpenTelemetry adapter is still planned. No package has been published.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm test
```

The test command builds the workspace, checks the public TypeScript declarations and runs the unit tests. Use `npm run build` to build without running tests.

## Explore the network

Run `npm run demo` and open [the local ground station](http://127.0.0.1:8080/).

1. Select **Slow decode**. Decoder latency increases from 38 ms to 482 ms. The queue on the gRPC connection grows.
2. Click **Decoder** on the map. The view zooms into the service. Compare the workers and read the span and log for Worker B.
3. Select **Ground station network** above the diagram to go back. Open **Gateway** to inspect the external Policy API.
4. Use **Play flow** or **Next step** to follow the connections in the current diagram. Select **Pause feed** to see stale readings after five seconds.
5. The **Decoder** tab opens the same service on its own. **Manual** hides telemetry.

The [browser example](packages/renderer/examples/interactive.mjs) runs locally. To run its Chromium tests, set `CHROMIUM_PATH` to an installed executable or run `npx playwright-core install chromium`. Then run `npm run test:browser`.

## Render the ground station

After the build, run the example from the repository root.

```sh
node packages/renderer/examples/ground-station.mjs
```

Open `ground-station-mission-control.svg` and `ground-station-manual.svg` in a browser. Both use the same [diagram definition](packages/renderer/examples/station.mjs). You can also embed them in documentation without running JavaScript.

## Design

See the [design and roadmap](docs/design.md) and the [renderer API](packages/renderer). The [original prototype](docs/ground-station.html) is a separate offline design study.
