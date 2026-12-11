# @relay/renderer

Use `renderSvg` to turn a Relay diagram into an SVG string. The renderer runs without a browser, network connection or telemetry source. It depends only on `@relay/core`.

```ts
import { defineDiagram } from "@relay/core"
import { renderSvg } from "@relay/renderer"

const diagram = defineDiagram({
  id: "image-path",
  title: "Image processing",
  nodes: [
    { id: "gateway", label: "Gateway", symbol: "server", at: [0, 0] },
    { id: "decoder", label: "Decoder", symbol: "processor", at: [1, 0] },
  ],
  edges: [{ id: "frames", from: "gateway", to: "decoder", label: "gRPC" }],
})

const display = renderSvg(diagram)
const manual = renderSvg(diagram, { theme: "manual" })
```

The default theme is `mission-control`. Both themes use the same positions and connectors. The [ground station example](examples/ground-station.mjs) writes both SVGs to the current directory.

## Authoring

- Assign one component to each occupied grid cell. Use `at: [column, row]` to control the layout. Column numbers increase to the right. Row numbers increase downwards.
- Choose a symbol from `antenna`, `server`, `processor`, `storage`, `queue` and `monitor`. Other names use a generic module.
- Use short labels and put additional information in the node description. The SVG contains a title and a description of the components and connections. Node descriptions also appear in the node titles.
- A square marks the sender. An arrow points to the recipient. The renderer routes connections around intervening components. A crossing does not join two connections.
- The output is static. A detail reference does not load another diagram or create an interactive link.

## Layout limits

The renderer estimates text width so it can run without font measurements. Text appearance depends on the viewer. Dense connections can share a path or leave insufficient space for labels. In that case, spread the components across more rows or columns.

Invalid definitions and duplicate cell positions throw a `DiagramError`. An unsupported theme throws a `TypeError`.
