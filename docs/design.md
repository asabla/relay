# Relay design proposal

Relay should let an author draw a system once and use that drawing with or without telemetry. Operators need to see where a problem occurs. Readers of a manual need to understand what each component does. Both need the same names, connections and flow direction.

The [core package](../packages/core) implements the diagram model and validation. The [renderer](../packages/renderer) exports static SVGs. Mounting and telemetry are proposals. The [ground station prototype](ground-station.html) uses local sample data and has no framework dependency.

## One model, three views

| View | Data source | What the reader sees |
| --- | --- | --- |
| Network | Ground station diagram and current observations | The path from the receiver to the archive and the separate status path to the monitor |
| Decoder | Decoder diagram and worker observations | Two workers in parallel between an input buffer and a tile writer |
| Manual | Ground station diagram alone | The same connections, with functions and interfaces in place of operational values |

A node can reference a separate detail diagram by ID. The decoder diagram can also open directly. It does not need a parent, a telemetry provider or the rest of the network.

## Proposed TypeScript API

Use plain data for the diagram. This lets a build process generate a manual without a browser or an active connection. The following example isolates the image path.

```ts
import { defineDiagram } from "@relay/core"
import { renderSvg } from "@relay/renderer"

const imagePath = defineDiagram({
  id: "image-path",
  title: "Image processing",
  nodes: [
    { id: "gateway", label: "Gateway", symbol: "server", at: [0, 0] },
    {
      id: "decoder",
      label: "Decoder",
      symbol: "processor",
      at: [1, 0],
      detail: "frame-decoder",
      description: "Convert compressed frames into image tiles.",
    },
    { id: "archive", label: "Archive", symbol: "storage", at: [2, 0] },
  ],
  edges: [
    { id: "frames", from: "gateway", to: "decoder", label: "gRPC" },
    { id: "tiles", from: "decoder", to: "archive", label: "S3" },
  ],
})

const manual = renderSvg(imagePath, { theme: "manual" })
```

`at` gives the column and row on a logical grid. An arrow points from the sender to the recipient. Each node and edge has a unique ID within the diagram. A label can change without breaking a binding. Reject duplicate IDs, missing endpoints and invalid positions before rendering. Report the diagram ID and the offending field.

The proposed browser API would mount the same diagram in a host element. The application supplies the element and the telemetry source.

```ts
const display = mount(host, imagePath, {
  theme: "mission-control",
  bindings: [
    {
      target: "decoder",
      key: "decode.p95",
      label: "P95 latency",
      unit: "ms",
      warningAbove: 200,
      staleAfterMs: 30_000,
    },
  ],
})

const unsubscribe = source.subscribe(sample => display.update(sample))

function dispose() {
  unsubscribe()
  display.destroy()
}
```

The example binds one value to one node. An edge ID can also be a target. For example, queue depth can appear on the connection that carries frames. A component with several measurements can show one primary value and expose the rest on selection.

## How data reaches the diagram

```mermaid
flowchart TD
    D[Diagram definition] --> V[Validate and place components]
    V --> R[Render SVG]
    R --> M[Static manual]
    R --> L[Interactive display]
    O[OpenTelemetry backend] --> A[Application adapter]
    S[Simulated data] --> B[Resolve bindings and freshness]
    A --> B
    B --> L
    L -->|Select component| I[Inspect metrics, traces and logs]
```

The application adapter maps resource attributes, metric names and units to stable keys. For example, it can select observations for the decoder in one deployment and compute the 95th percentile over five minutes. It must calculate the percentile from the distribution before it sends the result to Relay. Do not average worker percentiles.

```ts
type Sample = {
  key: string
  value: number
  unit: string
  observedAt: number // Unix time in milliseconds
}

type Source = {
  subscribe(emit: (sample: Sample) => void): () => void
}
```

A sample carries the time of observation. The aggregation window and the maximum age of a value serve different purposes. A five-minute window can produce a new value every ten seconds.

For a selected component, the host can use the diagram ID, component ID and selected time range to query traces and logs. Keep backend URLs, credentials and query syntax outside the diagram. An unavailable trace query must leave the diagram and its metrics usable.

## Display behavior

For the example above, a sample of 482 ms puts the decoder in a warning state. The state applies to that measurement. It does not prove that the gateway or archive caused the delay.

| Condition | Display |
| --- | --- |
| Manual mode | Omit telemetry and state indicators. Keep functions and protocol labels. |
| Bound, no valid sample yet | Show “Unknown” and an empty value. |
| Fresh sample at or below 200 ms | Show the value and a nominal indicator. Zero is a valid value. |
| Fresh sample above 200 ms | Show the value, a warning symbol and a text label. |
| Last valid sample is at least 30 seconds old | Mark the value as stale and show its age, even if the source is silent. |

Ignore older or duplicate timestamps for the same key. Reject non-finite numbers and incompatible units. An invalid sample cannot refresh the age of the last valid value. Apply each accepted update to the affected elements without moving nodes, changing focus or clearing the selection. Stop timers and remove event handlers when the display closes.

## Visual language

Use spacecraft instruments as the main reference. Reserve the terminal style for measurements, identifiers and logs. A diagram should also work without the console frame.

- Give each component type a distinct silhouette. Use stable attachment points and directional arrows.
- Route connectors around labels. A crossing has no junction unless the author defines one.
- Use warm off-white controls, a dark instrument panel and muted green signals. Pair orange warnings with a symbol and text.
- Use a light background and dark line work for manuals. Include an SVG title and description. Keep labels as text and escape all author input.
- Support keyboard selection. Keep the same information available without hover, motion or color.

## First implementation milestone

Start with a framework-independent TypeScript core and an SVG renderer. Keep the API small until the three views work together. Package names and integration libraries remain open.

1. Define the image path above and render a deterministic, self-contained SVG without network access.
2. Mount it in a browser. Feed the decoder 38 ms, then 482 ms. Verify that only the bound state changes.
3. Stop the source. Advance the clock by 30 seconds. Verify the stale state, then send a fresh sample to recover.
4. Open the decoder as a standalone diagram and from the network. Confirm that selection and disposal work in both cases.
5. Connect one real OpenTelemetry backend through an adapter. Use the same diagram for the manual and compare the node IDs, labels and connections.

The first backend and the rules for aggregating worker health into service health need an operational use case. Until then, the network view uses service measurements directly.
