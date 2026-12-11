# Relay

Relay is a proposed TypeScript framework for synoptic diagrams. A diagram shows how components connect and how data moves through them.

The goal is to use the same diagram for a network of systems, the internals of one service, and technical documentation. OpenTelemetry data can show the operating state of each component and connection.

Relay is in the design phase. There is no published package yet.

## Explore the design

Open [the ground station prototype](docs/ground-station.html) in a browser from a local checkout. It runs offline with simulated data. GitHub displays the source when you follow the link.

1. In **Network**, select the decoder. Compare **Nominal** with **Slow decode**.
2. Open **Decoder** to find the slow worker. Select **Traces** or **Logs** to inspect the sample data.
3. Open **Manual** to see how the same network reads without telemetry. Select a component to see its function, inputs and outputs.

Read the [architecture and TypeScript API proposal](docs/design.md) for the design decisions behind these views. The prototype illustrates the intended experience. It does not depend on a Relay runtime.
