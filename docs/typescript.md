# Render an SVG from TypeScript

Use this path when your application owns the diagram data. To edit a JSON file instead, follow the [CLI quickstart](../README.md#create-your-first-map).

Use Node.js 24. From the Relay repository root, run `npm ci` and `npm run build` once. The SDK imports below resolve to the local workspace packages.

Save this example as `ingest.mts` in the repository root. The `.mts` extension lets Node run the TypeScript module directly.

```ts
import { writeFileSync } from "node:fs"
import { arrangeDiagram, type LayoutInput } from "@relay/core"
import { renderSvg } from "@relay/renderer"

const input: LayoutInput = {
  id: "ingest",
  title: "Telemetry ingestion",
  nodes: [
    { id: "app", label: "Application", symbol: "container" },
    { id: "collector", label: "Collector", symbol: "collector" },
  ],
  edges: [{ id: "export", from: "app", to: "collector", label: "OTLP" }],
}

const diagram = arrangeDiagram(input)
const svg = renderSvg(diagram, { theme: "manual" })
writeFileSync("ingest.svg", svg, { flag: "wx" })
```

```sh
node ingest.mts
```

Open `ingest.svg`. The arrow labeled **OTLP** points from the application to the collector. No live data or browser is needed to generate the file. The example uses exclusive creation to protect existing files. Change the output name for another export.

## Make a change

- Pass `"vertical"` as the second argument to `arrangeDiagram` to stack the components.
- Set `at: [0, 0]` on a node to keep it in the first column and row. Relay places the other nodes.
- Use `theme: "mission-control"` for a dark background.
- Add a [browser view](../packages/renderer#mount-a-browser-view) for navigation or [bind a measurement](../packages/renderer#bind-measurements) for live updates.

The SDK takes one diagram at a time. Give each edge an ID. The CLI accepts a versioned project and can generate edge IDs. The [model guide](../packages/core) explains these fields.
