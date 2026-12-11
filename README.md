# Relay

Relay is a TypeScript framework for synoptic diagrams. A diagram shows how components connect and how data moves through them.

The goal is to use the same diagram for a network of systems, the internals of one service, and technical documentation. OpenTelemetry data can show the operating state of each component and connection.

The [core package](packages/core) defines and validates diagrams. It has no runtime dependencies. The SVG renderer and telemetry adapters are still planned. No package has been published.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm test
```

The test command builds the workspace, checks the public TypeScript declarations and runs the unit tests. Use `npm run build` to build without running tests.

## Explore the design

Open [the ground station prototype](docs/ground-station.html) in a browser from a local checkout. It runs offline with simulated data. GitHub displays the source when you follow the link.

1. In **Network**, select the decoder. Compare **Nominal** with **Slow decode**.
2. Open **Decoder** to find the slow worker. Select **Traces** or **Logs** to inspect the sample data.
3. Open **Manual** to see how the same network reads without telemetry. Select a component to see its function, inputs and outputs.

Read the [architecture and TypeScript API proposal](docs/design.md) for the design decisions behind these views. The prototype illustrates the intended experience. It does not depend on a Relay runtime.
