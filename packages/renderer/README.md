# @relay/renderer

Use `renderSvg` to turn a Relay diagram into an SVG string. The renderer runs without a browser, network connection or telemetry source. It depends only on `@relay/core`.

```ts
import { defineDiagram } from "@relay/core"
import { renderSvg } from "@relay/renderer"

const diagram = defineDiagram({
  id: "image-path",
  title: "Image processing",
  nodes: [
    { id: "gateway", label: "Gateway", symbol: "gateway", at: [0, 0] },
    { id: "decoder", label: "Decoder", symbol: "processor", at: [1, 0], detail: "frame-decoder" },
  ],
  edges: [{ id: "frames", from: "gateway", to: "decoder", label: "gRPC" }],
})

const svg = renderSvg(diagram)
const manual = renderSvg(diagram, { theme: "manual" })
```

The default theme is `mission-control`. Both themes use the same positions and connectors. The [ground station example](examples/ground-station.mjs) writes both SVGs to the current directory.

## Authoring

- Assign one component to each occupied grid cell. Use `at: [column, row]` to control the layout. Column numbers increase to the right. Row numbers increase downwards.
- Choose a [built-in symbol](#symbols). An unrecognized name draws a generic module.
- Use short labels and put additional information in the node description. The SVG contains a title and a description of the components and connections. Node descriptions also appear in the node titles.
- A square marks the sender. An arrow points to the recipient. The renderer routes connections around intervening components. A crossing does not join two connections.
- `renderSvg` produces a static image. A detail reference only enables navigation when the browser host supplies the matching diagram.

## Symbols

Use the [symbol library](https://asabla.github.io/relay/symbols.html) to preview each drawing in both themes. **Copy** puts a property such as `symbol: "collector"` on the clipboard.

| Use | Symbol IDs |
| --- | --- |
| Space and networks | `antenna`, `satellite`, `gateway`, `balancer`, `external`, `cloud` |
| Computing | `server`, `container`, `processor`, `monitor` |
| Data and messaging | `storage`, `database`, `bucket`, `cache`, `queue`, `bus` |
| Observability | `collector`, `metrics`, `traces`, `logs` |

```ts
import { symbols, isSymbolName, renderSymbol, type SymbolName } from "@relay/renderer"

const name: SymbolName = "collector"
const label = symbols[name]
const icon = renderSymbol(name, { theme: "manual" })

function preview(input: unknown) {
  return isSymbolName(input) ? renderSymbol(input) : undefined
}
```

`symbols` maps each ID to a label. `renderSymbol` returns a transparent 120 × 96 SVG. Use the manual theme on light backgrounds. An unknown ID passed directly to `renderSymbol` throws a `RangeError`.

## Mount a browser view

Use the browser entry point with the same `diagram` and an element such as `<div id="map"></div>`.

```ts
import { mount } from "@relay/renderer/browser"

const decoder = defineDiagram({
  id: "frame-decoder",
  title: "Frame decoder",
  nodes: [
    { id: "input", label: "Buffer", symbol: "queue", at: [0, 0] },
    { id: "worker", label: "Worker", symbol: "processor", at: [1, 0] },
  ],
  edges: [{ id: "job", from: "input", to: "worker", label: "Frames" }],
})

const latency = {
  key: "decode.p95", label: "P95 latency", unit: "ms",
  warningAbove: 200, scaleMax: 500, staleAfterMs: 30_000,
}
const display = mount(document.getElementById("map")!, diagram, {
  showNavigator: true,
  bindings: [{ ...latency, target: "decoder" }],
  details: [{ diagram: decoder, bindings: [{ ...latency, key: "worker.p95", target: "worker" }] }],
  onSelect(target, diagramId) {
    // Use both IDs to look up logs and traces for the selection.
    console.log(diagramId, target)
  },
})

const observedAt = Date.now()
display.updateMany([
  { key: "decode.p95", unit: "ms", value: 482, observedAt },
  { key: "worker.p95", unit: "ms", value: 475, observedAt },
])
```

Set `showNavigator` to enable **Find component**. The picker selects a node in the current diagram. **Fit** appears when the diagram is wider than its viewport. Select it again to return to the selected component at the usual scale.

Use Tab to reach connections and components. Use the arrow keys to move focus between components. Shift+Enter or Shift+click selects a service in place.

A corner arrow marks a service with a detail diagram. Click it or press Enter or Space to open it. Use the path above the diagram to return to any parent. Relay restores the selection, horizontal scroll position and keyboard focus. Escape clears a selection on a focused component or connection. Otherwise it returns one level.

- `display.diagramId` and `display.selected` identify the active view and selection. `onNavigate(diagramId)` runs after a view change.
- `select(id)` inspects a node or edge in place. Use `select(null)` to clear it. An unknown ID throws a `RangeError`.
- `open(nodeId)` follows a detail reference. It returns false for a missing reference or a cycle. `back()` returns false at the root. Diagram IDs must be unique. Node and edge IDs are local to each diagram.
- `path` returns an array of diagram IDs from the root to the current view. `center(id)` scrolls horizontally to a component or connection. Omit the ID to center the selection. It returns false for a missing target.
- `clearPulses()` stops active highlights. Calls to `pulse` on an already active connection share one highlight.
- `pulse(edgeId)` highlights one connection in the direction of flow. It returns false for an unknown connection. Reduced motion disables zoom and uses a stationary highlight.
- `destroy()` stops timers, removes the view and unsubscribes. Mounting a replacement in the same element also releases the previous display.

## Bind measurements

Bind a numeric key to a node or edge. The first binding appears on the map. The selection panel shows all bindings. The state starts as unknown. A fresh value gives a warning below `warningBelow` or above `warningAbove`. Both bounds are optional. A value on the boundary is nominal. At `staleAfterMs`, Relay marks the last value as stale and shows its age.

Set `scaleMax` to a positive finite number to show a scale from zero to that value in the selection panel. Markers show the limits that fall within the scale. Relay hides the bar for stale, missing or out-of-range samples. The numeric value remains visible when available.

`updateMany(samples)` processes an iterable in order. It returns the number of accepted samples. A sample that updates multiple views counts once. A rejected sample does not stop the batch.

Use `update(sample)` or pass a `source` to `mount`. Relay calls `source.subscribe(emit)` once for all bound diagrams, including hidden views. Return a function that stops the feed. The manual theme ignores telemetry.

Use Unix milliseconds for `observedAt`. Relay rejects future, duplicate and older timestamps for each key. It also rejects unknown keys, non-finite values and incorrect units. `update` returns true if a binding accepted the sample.

The [example](examples/interactive.mjs) supplies simulated measurements and uses the selection to show a matching request span and log. The host controls playback order and trace and log queries.

## Layout limits

The renderer estimates text width so it can run without font measurements. Text appearance depends on the viewer. Dense connections can share a path or leave insufficient space for labels. In that case, spread the components across more rows or columns.

Invalid definitions and duplicate cell positions throw a `DiagramError`. An unsupported theme throws a `TypeError`.
