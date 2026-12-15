# Explore a recorded request

Use Node.js 24. From a clean checkout, run these commands.

```sh
npm ci
npm run record:otel
npm run preview:pages
```

The recorder starts a loopback receiver, sends three requests with the OpenTelemetry SDK and closes the receiver. It delays Worker B on the second request. Each run creates a directory under `dist/recordings` with a database, a diagram and a JSON recording.

1. Open [Flight lab](http://127.0.0.1:8080/relay/lab.html). Choose **Project**, then **Open project**. Select `station.relay.json`.
2. Use **Load history** to select `station.history.json` from the same directory. The browser reads the two files locally. Each file can contain up to 5 MB.
3. Expand **Latest request** and select the second trace ID under **Request**. Select **decode.worker_b** in the waterfall. Relay opens the decoder and selects Worker B. Check its warning and compare the width of the two worker spans.
4. Drag the playback control to the start. Only completed spans and available readings appear. Select **Play** to advance. The request selector keeps the chosen trace in view. **Latest request** follows the latest completed span.
5. Open **Map tools** and choose **Save SVG** to download the current view. Use **Project** → **Save project** to keep the editable diagram. Store the recording separately. Check the log text before you share a recording.

Choose **Trend**, **Dial** or **Level** beside the signal to change how the reading appears. Use **Edit** to change the selected component. Press Escape in either panel to close it.

Use the arrow keys on the playback slider to jump between recorded events. Home and End go to the start and end. Focusing a span pauses playback. An exclamation mark identifies a warning, error or fatal log. Selecting a component with no measurements clears the previous reading.

The built-in demo repeats until paused. An imported recording stops at the last event. The lab accepts [Relay snapshots](../packages/otlp#read-a-recording) with `samples` and `spans`. Give each route the ID of its diagram component or connection. Use unique IDs across views for direct navigation. When an ID occurs more than once, Relay prefers the current view. It will not guess between two other views.

## Navigate an offline export

Open a CLI HTML export. Select a component once to inspect its description and connections. Select a connection to see its endpoints. Click an empty part of the map to clear the selection.

A round arrow marks a component with its own diagram. Click the arrow to open that diagram, or select the component to see the diagram title in the inspector and choose **Explore inside**. You can also double-click the component. Follow the path above the diagram to return to a parent.

Search across views by name, ID, zone or a phrase from a component description. Use the up and down arrows to preview matches. Press Enter to visit a match or Escape to cancel.

Choose **Inspector** to hide or show the selection panel. It starts open. You can keep selecting components and connections while it is hidden. Reopen it to see the current selection.

For maps with more than one diagram, choose **Views** to open the sidebar. It starts closed. Use the chevron beside a diagram to expand or collapse its branch without leaving the current diagram. Choose a diagram name to go there.

To trace a signal in the [telemetry example](../packages/cli#run-in-another-repository), select **Logs**.

1. In the inspector, choose **Upstream**. The map highlights Application → Collector → Logs. Choose **Downstream** to see where the logs go next.
2. Use **Fit selection** on the canvas to frame the highlighted path. With all connections visible, it frames the selection and its immediate neighbours.
3. Switch between the light and dark themes. The diagram, selection, direction and zoom stay in place. Relay starts with the system preference unless the author supplied `--theme`. It remembers your choice when browser storage is available.
4. Open **Map tools**. Choose **Save highlighted SVG** to preserve the path or **Save SVG** for the full map without highlights. If components have descriptions, select **Include notes** to print them below the map.
5. Use browser Back and Forward to revisit your selection. Reload the page to restore it. To share the view, choose **Link to view** in **Map tools** and copy the address. The recipient needs access to the same HTML file. A local file address works only on a machine with that path.

Point at the part of the map you want to examine. Scroll up to zoom in or down to zoom out. You can also pinch or use the zoom controls on the canvas. Drag the grid to pan or click the minimap to move to another region. **Fit map** brings the whole diagram back into view.

With the map focused, use `+` and `-` to zoom, `0` to fit the map, and `F` to fit the selection. Press `/` to search or `?` for keyboard shortcuts. Press Escape inside **Map tools** to close the panel.

## Arrange and print a map

```ts
import { arrangeDiagram } from "@relay/core"
import { dependencies, renderInstrument, renderSvg } from "@relay/renderer"

const input = {
  id: "orders",
  title: "Orders",
  nodes: [
    { id: "GW", label: "Gateway", symbol: "gateway", zone: "Store" },
    { id: "PAY", label: "Payment", symbol: "external", zone: "Partners",
      description: "Authorizes the payment before dispatch." }
  ],
  edges: [{ id: "charge", from: "GW", to: "PAY", label: "HTTPS" }]
}
const diagram = arrangeDiagram(input)
const upstream = dependencies(diagram, "PAY", "upstream")
const drawing = renderSvg(diagram, { target: "PAY", direction: "upstream", theme: "manual", notes: true })
const instrument = renderInstrument({
  kind: "dial", label: "LATENCY", values: [38, 42, 218],
  unit: "ms", min: 0, max: 500, warningAbove: 200
})
```

For a live edit, pass the previous diagram as the third argument to `arrangeDiagram(input, "horizontal", diagram)`. Explicit `at` positions take priority. Omit the previous diagram to regroup unpinned components after a zone change. Dense routes can still cross. Run `inspectDiagram` or the CLI `inspect` command and move a subsystem to a detail view when necessary.

Use `glyphs: { gateway: { outline: "M-32 -22H32V22H-32Z", signal: "M-14 0H14" } }` in the SVG or mount options to replace gateway artwork. Supply SVG path data for `outline` and optionally `detail` and `signal`. The frame is 120 by 96 units centered at the origin. Keep custom artwork in the host application.

Instruments accept readings from oldest to newest. To show uneven intervals in a trend, pass a matching array of observation timestamps in `times`. Omit it for equal spacing. Choose `dial`, `digital`, `segments`, `lamp`, `warning`, `strip`, `sparkline` or `scope`. For `custom`, pass a `plot` function that maps normalized readings between 0 and 1 to SVG path data in a 200 by 52 plot.

## Embed the explorer

For a browser application, call `mount(host, diagram, { explorer: true, showNavigator: true })`. Include `details: [{ diagram: child }]` and set a parent node's `detail` to the child ID. Use `explorer: "links"` only when Relay can use the URL fragment. Call `display.destroy()` on removal.

In React, mount the map after the host element exists.

```tsx
import { useEffect, useRef } from "react"
import type { Diagram } from "@relay/core"
import { mount } from "@relay/renderer/browser"

export function SystemMap({ diagram }: { diagram: Diagram }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const display = mount(host.current!, diagram, { explorer: true })
    return () => display.destroy()
  }, [diagram])
  return <div ref={host} />
}
```

In Vue, register the element in the browser before mounting the app. Configure the Vue template compiler to recognize `relay-map` as a custom element. Pass the model as a DOM property.

```vue
<script setup lang="ts">
import { computed } from "vue"
import type { Diagram } from "@relay/core"
import { registerRelayMap } from "@relay/renderer/browser"

registerRelayMap()
const props = defineProps<{ diagram: Diagram }>()
const model = computed(() => ({ diagram: props.diagram, options: { explorer: true } }))
</script>

<template>
  <relay-map :model.prop="model" />
</template>
```

For plain HTML, call `registerRelayMap()` and assign `{ diagram, options }` to the element's `model` property. Read its `display` property to update measurements. It releases the display when disconnected.

## Prepare a local release

Run `npm run pack:release`. It builds the agent archive at `dist/relay-skill.zip`, checks that package versions match, and installs the four npm archives together in an empty project. The command writes the npm archives and `SHA256SUMS` to `dist/release`. To install in a separate ESM project, use the absolute path to the release directory.

```sh
npm install --offline /absolute/path/to/relay/dist/release/*.tgz
```

The packages target version 0.1.0. The project format remains 1.0. Existing projects can omit zones. Use the same package version for all imports. Browser integrations use `@relay/renderer/browser`. Import `@relay/otlp/sqlite` only from Node.js. The packaging command does not publish to npm or deploy the site.
