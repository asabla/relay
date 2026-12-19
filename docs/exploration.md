# Explore a Relay map

[Read an HTML map](#navigate-an-offline-export) · [Replay a recording](#explore-a-recorded-request) · [Arrange and print](#arrange-and-print-a-map) · [Embed the explorer](#embed-the-explorer) · [Prepare a release](#prepare-a-local-release)

## Navigate an offline export

Open the `.html` file in a browser with JavaScript enabled. Everything you need is in the file. If you have an SVG, ask for the HTML export or [make one from the project](../README.md#follow-an-order).

### Follow a connection

Select a component and choose **Inspect**. The **Inspector** lists its incoming and outgoing connections. Choose a connection from the list or click its line on the map. **From** selects the sender and **To** selects the receiver.

Try this in the [checkout example](../README.md#create-your-first-map). Select **Order service**, choose **Inspect**, then choose the **SQL** connection to **Orders DB**, then choose **To · Orders DB**. Under **Highlight**, choose **Upstream**. You can now see every step from **Browser** to the database in this diagram.

- **Downstream** follows the arrows from your selection. Choose **All connections** to highlight only the immediate connections.
- **Fit selection** frames the highlighted path, or the selection and its neighbours when no direction is set.
- Click empty space or the **×** in the inspector to clear the selection. To keep the selection and hide the panel, choose **Inspector** in the toolbar.

### Open a nested diagram

A round arrow marks a component with its own diagram. Click the arrow or double-click the component to open that diagram. To check the destination first, select the component and look for the diagram name on the **Explore inside** button. Choose a parent in the path above the map to return to its previous position and selection.

On maps with multiple diagrams, choose **Views** to open the list. The first level is expanded and deeper branches are folded. A chevron shows or hides children without moving you to another diagram. Choose a diagram name to open it.

Press `/` to search across diagrams for a component, connection or view. You can also search by ID, zone or a phrase from a description. Use the up and down arrows to move through results, Enter to visit one and Escape to cancel.

### Adjust the workspace

**Views** and **Inspector** work independently. On a phone, the left-panel icon controls Views and the right-panel icon controls Inspector. The inspector sits below the map. Close both panels to use the available screen for the diagram.

Both panels start closed by default. Select an item to see a short description and the **Inspect** button. If the diagram includes [connection notes or measurements](relationships.md), use **Notes** or **Metrics** to show them. While it is hidden you can change views, switch themes and select other items. Reopen it to see the current selection.

Point at the area you want to examine and scroll up to zoom in or down to zoom out. You can also pinch or use the zoom buttons. Drag the grid to pan. On large diagrams, click the minimap to jump to another area. **Fit map** shows the entire current diagram.

Choose **Dark** for Mission Control or **Light** for Manual. Relay remembers your choice when browser storage is available. Until you choose, it uses the author's starting theme or follows your system setting.

### Save or share a path

Open **Map tools** (the sliders icon on a phone).

- With a selection, **Save highlighted SVG** captures the current diagram with the selection and its highlighted connections. **Save SVG** saves the same diagram without highlights. If components have descriptions, choose **Include notes** to print them below the diagram.
- **Link to view** gives you an address to copy. It records the diagram, selection and highlight direction. For a map with connection layers, it also records the layer, inspector state, theme and whether to show the selected trace. Relay looks up the trace on the selected connection. The link excludes trace IDs and log text. The recipient needs access to the same HTML file. A local file address works only at that path. To share an offline map, send the HTML file itself.
- **Back** and **Forward** revisit earlier selections. You can also use browser history when the browser allows the page to update its address.

### Use the keyboard

Press `?` for shortcuts. Tab to the map to use these keys.

| Key | Action |
| --- | --- |
| Arrow keys | Move between components. On a connection, Left and Right move to its endpoints. |
| `[` or `]` | Step through the focused component's connections. |
| Enter or Space | Inspect the focused item. Press again on a selected component to open its nested diagram if it has one. |
| Escape | Clear the selection. With nothing selected, go up one level. |
| `+` or `-` | Zoom in or out. |
| `0` or `F` | Fit the whole diagram or fit the selection. |

## Explore a recorded request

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
