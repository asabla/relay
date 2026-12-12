# Relay design

Relay should let an author draw a system once and use that drawing with or without telemetry. Operators need to see where a problem occurs. Readers of a manual need to understand what each component does. Both need the same names, connections and flow direction.

The [core package](../packages/core) implements the diagram model and validation. The [renderer](../packages/renderer) exports static SVGs and mounts interactive diagrams. The [browser example](../packages/renderer/examples/interactive.mjs) supplies simulated measurements, spans and log records. The [ground station prototype](ground-station.html) uses local sample data and has no framework dependency.

## One model, three views

| View | Data source | What the reader sees |
| --- | --- | --- |
| Network | Ground station diagram and current observations | The path from the receiver to the archive and the separate status path to the monitor |
| Decoder | Decoder diagram and worker observations | Two workers in parallel between an input buffer and a tile writer |
| Manual | Ground station diagram alone | The same connections, with functions and interfaces in place of operational values |

A node can reference a separate detail diagram by ID. The decoder diagram can also open directly. It does not need a parent, a telemetry provider or the rest of the network.

## TypeScript API

Use plain data for the diagram. This lets a build process generate a manual without a browser or an active connection. The following example isolates the image path.

```ts
import { defineDiagram } from "@relay/core"
import { renderSvg } from "@relay/renderer"

const imagePath = defineDiagram({
  id: "image-path",
  title: "Image processing",
  nodes: [
    { id: "gateway", label: "Gateway", symbol: "gateway", at: [0, 0] },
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

The browser entry point mounts the same diagram. The application supplies the host element, the source and a diagram with the ID `frame-decoder`.

```ts
import { mount, type Source } from "@relay/renderer/browser"

declare const host: HTMLElement
declare const source: Source
declare const decoder: import("@relay/core").Diagram

const display = mount(host, imagePath, {
  source,
  details: [{ diagram: decoder }],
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

function dispose() {
  display.destroy()
}
```

The example binds one value to one node. An edge ID can also be a target. For example, queue depth can appear on the connection that carries frames. A component with several measurements can show one primary value and expose the rest on selection.

## Navigate the system

A service can contain another service. The host supplies a flat list of detail diagrams. Relay resolves each node’s `detail` by diagram ID. A user can open a service directly from its symbol and return through the path above the display. Each level keeps its own selection and scroll position. A missing reference or a reference to an ancestor cannot open another level.

Keep the instrument panel, symbols and signal colors consistent across levels. Zoom starts at the selected service. Users who prefer reduced motion get an immediate view change. The host can highlight connections one at a time with `pulse`. Diagram order alone cannot determine the order of events in a distributed trace.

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
import type { Sample } from "@relay/renderer/browser"

const sample: Sample = {
  key: "decode.p95",
  value: 482,
  unit: "ms",
  observedAt: Date.now(),
}

display.update(sample)
```

For continuous input, pass a `Source` to `mount`. Its `subscribe(emit)` method sends one sample per call to `emit` and returns a function that stops the feed. A host that polls for snapshots can call `display.updateMany(samples)` instead.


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

## GitHub Pages showcase

Use the same NASA-inspired instrument design and component IDs across three modes.

| Mode | Purpose |
| --- | --- |
| Documentation image | Export a standalone SVG with readable labels and direction arrows. It must work without JavaScript. |
| Interactive map | Open a service from the overview, follow a flow step by step and return to the same point. Allow direct entry into a single service. |
| Simulated system | Follow requests across a larger set of internal services, queues, workers, data stores and external APIs. Show normal operation, delays, retries and recovery. |

The [symbol library](../packages/renderer#symbols) uses the same SVG artwork as the diagrams. The [static showcase](../site) builds all three diagram modes from the same diagram definitions as the local examples. The map uses simulated samples and the simulator processes synthetic OTLP JSON in the browser. The static site excludes the local receiver and SDK sender. Readers can open the exported SVGs without JavaScript.

## Distributed simulation

The [Earth observation model](../packages/renderer/examples/mission.mjs) contains 13 components in the overview and seven inside Intake and Processor. The [simulation](../packages/renderer/examples/simulation.mjs) schedules 18 frames per cycle. The normal interval is 180 ms. It builds synthetic OTLP JSON in the browser and passes the exports through the same adapter as the local receiver. It makes no calls to the external APIs.

The raw store publishes a receipt on the event bus. The notifier can deliver it while the image waits in the job queue. A single processor handles jobs in arrival order. Two workers run in parallel within a job. The merger waits for both workers before the next job can start.

The first frame establishes normal readings. In the slow worker scenario, Worker B takes 660 ms on frame 02. In the outage scenario the orbit provider returns HTTP 503 twice. The resolver waits 220 ms and then 440 ms before retrying. Each attempt has a distinct span ID and the same parent span ID. The third call succeeds.

A traffic burst reduces the interval to 32 ms for frames 03 through 10. Normal processing takes 67 ms, so the queue grows even when all external services respond. The cascade combines this burst with failed orbit requests on frame 02 and a slow worker on frame 04.

The replay starts at the first completed frame or at the selected incident. Queue depth counts jobs that have arrived and have yet to start. The timeline uses simulated milliseconds and plays at one tenth of the original speed by default. Playback repeats the same recording and clears pinned traces at the start of each cycle. Event shortcuts pause the clock and select a component. The final shortcut preserves a pinned trace. A trace row shows a completion log only after the operation ends. Selecting a row pins its frame and opens the relevant diagram. The map continues to show system readings at the chosen time.

## Local OpenTelemetry integration

The [OTLP adapter](../packages/otlp) receives JSON exports from an application. The local example uses the OpenTelemetry SDK to measure one request across two service resources. The gateway records the external policy call from the caller’s perspective. The decoder records the two parallel worker spans. Their shared parent identifies the request that started both operations.

A route matches service attributes, an operation and a gauge. The map shows the latest gauge for each key. The inspector can keep an earlier trace selected during navigation. A missing span or log leaves the measurement visible. The example keeps a bounded 60-second window in memory. It uses individual durations, while the separate simulated view demonstrates P95 latency.

## Next integration

Connect a persistent backend through the same application boundary when a deployment requires historical queries. Keep resource identity and the time range consistent across metric, trace and log queries. Use service measurements directly until an operational use case defines how to combine worker health. The choice of persistent backend remains open.
