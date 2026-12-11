# Relay

Relay is a TypeScript framework for synoptic diagrams. A diagram shows how components connect and how data moves through them.

The goal is to use the same diagram for a network of systems, the internals of one service, and technical documentation. OpenTelemetry data can show the operating state of each component and connection.

The [core package](packages/core) defines and validates diagrams. The [renderer](packages/renderer) generates standalone SVGs in two themes. Telemetry adapters are still planned. No package has been published.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm test
```

The test command builds the workspace, checks the public TypeScript declarations and runs the unit tests. Use `npm run build` to build without running tests.

## Render the ground station

After the build, run the example from the repository root.

```sh
node packages/renderer/examples/ground-station.mjs
```

Open `ground-station-mission-control.svg` and `ground-station-manual.svg` in a browser. Both use the same [diagram definition](packages/renderer/examples/ground-station.mjs). You can also embed them in documentation without running JavaScript.

## Explore the design

Open [the ground station prototype](docs/ground-station.html) in a browser from a local checkout. It runs offline with simulated data. GitHub displays the source when you follow the link.

1. In **Network**, select the decoder. Compare **Nominal** with **Slow decode**.
2. Open **Decoder** to find the slow worker. Select **Traces** or **Logs** to inspect the sample data.
3. Open **Manual** to see how the same network reads without telemetry. Select a component to see its function, inputs and outputs.

Read the [architecture and TypeScript API proposal](docs/design.md) for the design decisions behind these views. The prototype illustrates the intended experience. It does not depend on a Relay runtime.
