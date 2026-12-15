# @relay/renderer

Use `renderSvg` to turn a Relay diagram into an SVG string. The renderer runs without a browser, network connection or telemetry source. It depends only on `@relay/core`. Follow the [TypeScript quickstart](../../docs/typescript.md) to save the result to disk.

```ts
import { arrangeDiagram, defineDiagram } from "@relay/core"
import { renderSvg } from "@relay/renderer"

const diagram = arrangeDiagram({
  id: "image-path",
  title: "Image processing",
  nodes: [
    { id: "gateway", label: "Gateway", symbol: "gateway" },
    { id: "decoder", label: "Decoder", symbol: "processor", detail: "frame-decoder" },
  ],
  edges: [{ id: "frames", from: "gateway", to: "decoder", label: "gRPC" }],
})

const svg = renderSvg(diagram)
const manual = renderSvg(diagram, { theme: "manual" })
```

The default theme is `mission-control`. Both themes use the same positions and connectors. The [ground station example](examples/ground-station.mjs) writes both SVGs to the current directory.

## Authoring

- Use `arrangeDiagram` to place components automatically. Use `at: [column, row]` to control the layout. Column numbers increase to the right. Row numbers increase downwards.
- Choose a [built-in symbol](#symbols). An unrecognized name draws a generic module.
- Use short labels and put additional information in the node description. The SVG contains a title and a description of the components and connections. Node descriptions also appear in the node titles.
- A square marks the sender. An arrow points to the recipient. The renderer routes connections around intervening components. A crossing does not join two connections.
- `renderSvg` produces a static image. A detail reference only enables navigation when the browser host supplies the matching diagram.

## Inspect a layout

Call `inspectDiagram(diagram)` before rendering. Each warning includes a `code` and the affected edge IDs in `edges`. An `EDGE_CROSSING` indicates an interior intersection of two perpendicular line segments. A `LABEL_COLLISION` indicates that the renderer could not place a label in a clear area. Use these warnings to review the static layout. Live telemetry can change label space.

## Symbols

Use the [symbol library](https://asabla.github.io/relay/symbols.html) to preview each drawing in both themes. Filter by category or search by name, ID or keyword. For example, search for `OTLP` to see telemetry signals and processing components. Use the arrow keys to browse the results. Home and End move to the first and last matches. Press Enter to select a symbol and read how to use it in a diagram. **Copy** puts a property such as `symbol: "collector"` on the clipboard.

| Use | Symbol IDs |
| --- | --- |
| Space | `antenna`, `satellite`, `rover`, `observatory`, `telescope`, `station`, `capsule`, `lander`, `planet`, `orbit` |
| Networks | `gateway`, `balancer`, `external`, `cloud`, `router`, `switch`, `wifi`, `dns`, `proxy`, `cdn` |
| Compute | `server`, `container`, `processor`, `rack`, `cluster`, `pod`, `vm`, `gpu`, `memory`, `edge` |
| Clients | `monitor`, `browser`, `laptop`, `phone`, `tablet`, `terminal`, `user`, `team`, `kiosk`, `watch` |
| Storage | `storage`, `database`, `bucket`, `cache`, `disk`, `tape`, `folder`, `file`, `backup`, `warehouse` |
| Data | `table`, `graph`, `document`, `vector`, `timeseries`, `lake`, `stream`, `index`, `shard`, `replica` |
| Messaging | `queue`, `bus`, `topic`, `broker`, `mail`, `webhook`, `pubsub`, `retry`, `deadletter`, `batch` |
| Services | `api`, `function`, `worker`, `scheduler`, `microservice`, `mesh`, `workflow`, `search`, `payment`, `notification` |
| Security | `firewall`, `lock`, `key`, `vault`, `certificate`, `shield`, `identity`, `fingerprint`, `token`, `vpn` |
| Observability | `collector`, `metrics`, `logs`, `traces`, `profiles`, `alert`, `dashboard`, `gauge`, `heartbeat`, `events` |
| Pipelines | `receiver`, `exporter`, `sampler`, `filter`, `transform`, `aggregate`, `buffer`, `enrich`, `route`, `pipeline` |
| Delivery | `git`, `branch`, `build`, `test`, `deploy`, `package`, `registry`, `config`, `code`, `flag` |
| Facilities | `factory`, `pump`, `valve`, `tank`, `motor`, `fan`, `power`, `battery`, `solar`, `transformer` |
| Sensors | `sensor`, `temperature`, `pressure`, `flow`, `meter`, `camera`, `radar`, `gps`, `tower`, `humidity` |
| AI | `model`, `agent`, `inference`, `embedding`, `dataset`, `training`, `prompt`, `context`, `tool`, `chatbot` |
| Reliability | `breaker`, `timeout`, `limiter`, `failover`, `redundancy`, `health`, `scale`, `snapshot`, `incident`, `maintenance` |
| Boundaries | `region`, `zone`, `datacenter`, `subnet`, `ingress`, `egress`, `peering`, `tunnel`, `endpoint`, `private` |
| Transport | `drone`, `aircraft`, `vessel`, `truck`, `train`, `car`, `depot`, `port`, `beacon`, `conveyor` |
| Measurements | `counter`, `histogram`, `latency`, `throughput`, `percentile`, `budget`, `span`, `exemplar`, `baggage`, `heatmap` |
| Diagnostics | `probe`, `correlation`, `redaction`, `scraper`, `detector`, `connector`, `tailsample`, `annotation`, `breakpoint`, `audit` |
| Orchestration | `namespace`, `controlplane`, `sidecar`, `replicaset`, `daemon`, `job`, `autoscaler`, `volume`, `rollout`, `operator` |
| Patterns | `fanout`, `fanin`, `saga`, `outbox`, `inbox`, `dedup`, `partition`, `quorum`, `backoff`, `mirror` |
| Connectivity | `ethernet`, `fiber`, `modem`, `bridge`, `repeater`, `patch`, `socket`, `nat`, `uplink`, `downlink` |
| Electronics | `board`, `resistor`, `capacitor`, `oscillator`, `diode`, `led`, `relay`, `fuse`, `usb`, `accelerator` |
| Automation | `plc`, `hmi`, `actuator`, `robot`, `encoder`, `joystick`, `scanner`, `hopper`, `crane`, `drive` |
| Energy | `wind`, `generator`, `grid`, `ups`, `charger`, `substation`, `inverter`, `hydro`, `fuel`, `ground` |
| Climate | `cooling`, `radiator`, `chiller`, `vent`, `heater`, `rain`, `anemometer`, `air`, `leak`, `thermostat` |
| Research | `microscope`, `flask`, `spectrometer`, `sample`, `waveform`, `magnet`, `lens`, `prism`, `experiment`, `calibration` |
| Astronomy | `earth`, `moon`, `sun`, `comet`, `constellation`, `eclipse`, `galaxy`, `horizon`, `observations`, `array` |
| Mission | `console`, `radome`, `payload`, `habitat`, `airlock`, `gyroscope`, `recorder`, `groundtrack`, `waypoint`, `chronometer` |

```ts
import { symbols, symbolGroups, isSymbolName, renderSymbol, type SymbolName } from "@relay/renderer"

const name: SymbolName = "collector"
const label = symbols[name]
const instruments = symbolGroups.Observability.map(id => ({ id, label: symbols[id] }))
const icon = renderSymbol(name, { theme: "manual" })

function preview(input: unknown) {
  return isSymbolName(input) ? renderSymbol(input) : undefined
}
```

`symbols` maps each ID to a label. `symbolGroups` contains read-only arrays of IDs grouped by use. Store the ID with your diagram. The position in the catalog can change.

`renderSymbol` returns a transparent 120 × 96 SVG. Use the manual theme on light backgrounds. An unknown ID passed directly to `renderSymbol` throws a `RangeError`.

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

Set `showNavigator` to enable **Find component or link**. The picker selects a component or connection in the current diagram. Use the link ID to distinguish calls that share a protocol and endpoints. **Fit** appears when the diagram is wider than its viewport. Select it again to return to the selected component at the usual scale.

Select a component to see its incoming and outgoing connections. Select a connection to inspect its endpoints. Use **Explore inside** to enter a service from the selection panel. Each live reading shows its signal key and the observation time in UTC.

Use **Save SVG** to download the open view. Call `display.exportSvg()` to get the same SVG as a string, or `display.exportSvg({ theme: "manual" })` for a light background. The export includes the title, descriptions and connection labels. It excludes other diagrams, controls and live values.

Choose **Save highlighted SVG** in the selection panel or in **Map tools** when the explorer is enabled. By default a component highlights its direct connections and a link highlights its endpoints. Choose **Upstream** or **Downstream** to follow the full path in the current view. Other components stay visible.

Use the same options for `display.exportSvg` and `renderSvg`. Set `notes: true` to print each component description with its ID and label below the map.

```ts
const target = display.selected
if (target !== null) {
  const snapshot = display.exportSvg({ target, direction: "upstream", theme: "manual", notes: true })
  console.log(snapshot)
}
```

Use `dependencies(diagram, target, direction)` for the nodes and edges on the path or `neighborhood(diagram, target)` for direct connections. The type `DependencyDirection` accepts `"upstream"` and `"downstream"`. A direction without a target or an unknown target throws a `RangeError`.

With `explorer: true` or `explorer: "links"`, click a component to inspect it. A round arrow marks a component with a nested diagram. Click the arrow, double-click the component or choose **Explore inside** in the inspector. Use **Views** to open the diagram list and the chevrons to expand or collapse branches. From the keyboard, press Enter to inspect a component and Enter again to open its detail. Use the arrow keys to move between components and [ or ] to focus a connection. Use the inspector to follow a connection to either endpoint or highlight an upstream or downstream path. Scroll the mouse wheel over the canvas to zoom around the pointer. Drag the map to pan and use **Fit map** to return to the overview. Choose `"links"` for a standalone page where Relay can manage the URL fragment and browser history.

Set `themeToggle: true` with the explorer to let readers switch between Manual (light) and Mission Control (dark). A saved choice takes precedence over `theme`. With neither, the viewer follows the system setting. The theme control is optional for embedded maps. The Manual palette omits live telemetry.

Without the explorer, use Tab to reach connections and components. On a connection, press Left for the sender or Right for the receiver. Home and End focus the first and last components in definition order. Use the arrow keys to move focus between components. Shift+Enter or Shift+click selects a service in place. A corner arrow marks a service with a detail diagram. Click it or press Enter or Space to open it. Use the path above the diagram to return to any parent. Relay restores the selection, horizontal scroll position and keyboard focus. Escape clears a selection on a focused component or connection. Otherwise it returns one level.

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
