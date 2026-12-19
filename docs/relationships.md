# Follow one delivery

An event can reach three subscribers while only one of them is slow. Use the distribution example to find the slow delivery and check the recorded request. All values in this example are simulated.

From the repository root, run these commands after `npm ci`.

```sh
npm run build
npm run relay -- init --template distribution -o radio.relay.json
npm run relay -- render radio.relay.json --preset documentation -o radio.svg
npm run relay -- render radio.relay.json --preset investigation --target archive -o radio.html
```

Open `radio.svg`. The two lines between the satellite and ground station carry different signals. The ground station and frame relay use one two-way channel. The dashed **Frame ready** line splits into three deliveries. The note on the archive branch gives the retention period.

Open `radio.html`. The archive delivery has a five-minute p95 latency of 184 ms. Its limit is 150 ms. Choose **Show trace**. The map shows the recorded span durations for one request. The archive write took 231 ms and the log reports a retry. The other subscribers remain visible at lower contrast. Choose **Hide trace** to return to the aggregate measurements.

Choose **System map** to close the inspector. Select a delivery, then choose **Investigate**. If you have no connection selected, Relay opens the first connection above its limit when one exists. Compare span durations in the lower panel. The recorded data has no start times, so bar lengths indicate duration only. Expand **Connection details and endpoints** to follow a connection.

## Choose a connection

| What the reader needs to see | How to represent it |
| --- | --- |
| A request from A to B | Use one connection with `from`, `to` and a short `label`. Use `kind: "call"` for a solid line. |
| A channel that works in both directions | Set `direction: "both"`. Dependency searches follow it both ways. |
| Different protocols or timing in each direction | Create two connections with opposite endpoints and different IDs. |
| An asynchronous delivery | Use `kind: "event"` for a dashed line. |
| One event with several subscribers | Use `broadcast` or assign the same `bundle` name to the deliveries. Each branch has an ID. |
| Several senders and one receiver | Give the incoming connections the same `bundle` name. |

Use one group name per event in each view. Place the subscribers in a column next to the sender to get a shared line. The same rule applies in reverse for several senders. Relay keeps individual routes for other layouts and for parallel connections between the same endpoints.

To label a section, set `zone` on each component. Relay numbers adjacent groups of columns when all the components in each column share a zone. Mixed columns keep their row boundaries.

Use an `annotation` for information specific to one connection. You can add a `marker` to the note. Choose `lock`, `clock`, `refresh` or `limit`. Make the note clear by itself. A short branch can omit the marker to fit the text.

The TypeScript helpers return ordinary connection definitions. Include the results in the diagram's `edges` array.

```ts
import { broadcast, connect } from "@relay/core"

const edges = [
  connect("GS", "RLY", { id: "tunnel", label: "Secure tunnel", direction: "both" }),
  ...broadcast("RLY", { id: "frame", event: "Frame ready", targets: ["ARC", "OPS", "ALM"] }),
]
```

For the same event in the CLI, start with a project named `stations.relay.json` that contains the four components RLY, ARC, OPS and ALM. Use a copy without the example deliveries.

```sh
npm run relay -- edit stations.relay.json broadcast --from RLY --id frame --event "Frame ready" --targets ARC,OPS,ALM -o sent.relay.json
npm run relay -- edit sent.relay.json annotate --id frame-ARC --annotation "Retain 30 d" --marker clock -o noted.relay.json
npm run relay -- edit noted.relay.json bind --id frame-ARC --metric '{"label":"p95","unit":"ms","values":[24,45]}' --span '{"traceId":"t","durationMs":60}' -o bound.relay.json
```

`bind` stores a snapshot. Supply 1 to 256 finite samples in time order. The map shows the last value. Set `warningAbove` to mark a value that exceeds a limit. Use `window` to identify the measurement interval. Relay displays the supplied statistic. It does not calculate percentiles.

A connection can store one span with a trace ID, a duration in milliseconds and an optional log message. Relay highlights the connections in the current view that share the ID. See [OpenTelemetry playback](exploration.md#explore-a-recorded-request) for full recordings.

## Route a signal through a station

The routing example shows a data stream, a compressed archive write and a separate alert. The archive write crosses the alert line. The small arc means the lines do not connect. A filled dot marks a shared event junction.

```sh
npm run relay -- init --template routing -o station.relay.json
npm run relay -- render station.relay.json --preset documentation -o station.html
npm run relay -- review station.relay.json --profile manual --width 960
npm run relay -- render station.relay.json --profile manual --width 960 -o station.svg
```

Open `station.html` and select the lock on **Frames**. Choose **Inspect**. The step belongs to the connection from the ground station to the decoder. Switch between **Map** and **Notes**. The step stays on the line when the annotation disappears.

| Connection kind | Line | Example |
| --- | --- | --- |
| `call` | Solid | Submit a frame |
| `event` | Dashed | Report a loss of signal |
| `stream` | Double | Send a continuous downlink |
| `replication` | Double with breaks | Copy frames to the mirror site |
| `optional` | Dotted | Enable a test feed |
| `fallback` | Long and short dashes | Replay buffered frames after a timeout |

Use `direction: "both"` for traffic in both directions. Use `bundle` only for events. The line pattern describes the relationship. It does not activate a retry or a failover.

To anchor a wire, set `fromPort` or `toPort` to `top`, `right`, `bottom` or `left`. Relay chooses the other side automatically. A fixed port keeps that delivery separate from a shared event trunk. A loop needs two different sides.

```ts
import { connect } from "@relay/core"

const archiveWrite = connect("DEC", "DB", {
  id: "DEC-DB",
  label: "Store",
  kind: "call",
  fromPort: "bottom",
  toPort: "top",
  waypoint: "compress",
  annotation: "Lossless",
})
```

Set one `waypoint` per connection. Choose `encrypt`, `authenticate`, `compress`, `transform`, `retry` or `decision`. Use a separate component for a process with its own inputs, outputs or telemetry.

To change a step, edit its connection.

```sh
npm run relay -- edit station.relay.json update --id DEC-DB --fromPort bottom --toPort top --waypoint transform --annotation "Convert format" -o converted.relay.json
```

`inspect` reports interior crossings. The print review counts the ones with room for an arc in `lineJumps` and flags unresolved crossings in `issues`. A `WAYPOINT_COLLISION` means the drawing has no clear segment for the step. Change a port or increase the distance between components and check the result again.

## Choose an output

| Preset | Initial layer | Appearance | Inspector in HTML |
| --- | --- | --- | --- |
| `architecture` | Map | Manual | Closed |
| `documentation` | Notes | Manual | Closed |
| `interactive` or `presentation` | Map | Default | Closed |
| `operations` | Metrics | Mission Control | Closed |
| `investigation` | Metrics | Mission Control | Open |

Use `--layer map`, `--layer notes` or `--layer metrics` to override the preset. The HTML controls show only layers with data. The SVG option `--notes` adds a separate index of component descriptions. With the SDK, use `renderSvg(diagram, { layer: "notes" })` or `renderSvg(diagram, { traceId: "demo-042" })`.

## Check an SVG at publication size

In the HTML file, choose **Export**. Select the width the diagram will occupy in your document. Use **Manual** for a light diagram with notes, **Minimal** to omit notes, section headings, the grid and the key, or **Monochrome** for grayscale printing.

Relay scales connection labels toward 14 px at the selected width. Select **Reset label sizes** to see the original scale. If a warning remains, increase the width or shorten a label. Select **Save SVG** for the drawing and **Save review JSON** for the measurements. The browser checks text overlaps after it loads the fonts.

To run the same layout check from the repository root, use the example above.

```sh
npm run relay -- review radio.relay.json --profile manual --width 1120
npm run relay -- render radio.relay.json --profile manual --width 1120 -o radio-manual.svg
```

The command reports the label size and layout warnings as JSON. Read `passed` to decide whether to publish. The command estimates text size. Only the browser measures the rendered text boxes. Check the final SVG in its destination, especially if the document scales it again.

**Before you share a map**, remove sensitive data. HTML includes the supplied measurements, trace IDs and log messages even when the Inspector is closed. An SVG shows the chosen captions without the interactive history.
