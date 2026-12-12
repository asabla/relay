# @relay/core

Start with [automatic layout](#arrange-nodes-automatically) or the [runnable TypeScript example](../../docs/typescript.md). Use `defineDiagram` when you have positions for every node. Use `parseDiagram` for data of type `unknown`, such as the result of `JSON.parse`. Both functions validate the same model and return a frozen copy. They keep only the fields in the [model](src/model.ts). The caller can change the input without changing the result.

```ts
import { defineDiagram } from "@relay/core"

const network = defineDiagram({
  id: "ground-station",
  title: "Ground station",
  nodes: [
    { id: "gateway", label: "Gateway", symbol: "gateway", at: [0, 0] },
    {
      id: "decoder",
      label: "Decoder",
      symbol: "processor",
      at: [1, 0],
      detail: "frame-decoder",
    },
  ],
  edges: [{ id: "frames", from: "gateway", to: "decoder", label: "gRPC" }],
})
```

## Arrange nodes automatically

Use `arrangeDiagram` to assign positions before rendering. Omit `at` for automatic placement or set a fixed cell for a specific node. Explicit cells stay reserved. The result is a validated, immutable `Diagram`. The input keeps its original values.

```ts
import { arrangeDiagram } from "@relay/core"

const diagram = arrangeDiagram({
  id: "ingest",
  title: "Ingestion",
  nodes: [
    { id: "app", label: "Application", symbol: "container" },
    { id: "collector", label: "Collector", symbol: "collector" },
  ],
  edges: [{ id: "export", from: "app", to: "collector", label: "OTLP" }],
})
```

Pass `"vertical"` as the second argument for top-to-bottom flow. The default is `"horizontal"`. Input order breaks ties between siblings and within cycles. Feedback edges remain in the result. Long paths, explicit positions and dense networks can still produce crossings.

## Model rules

- Give the diagram an ID and a title. Supply both lists. A single node can have an empty edge list.
- Use a unique ID for each node and edge in the diagram. IDs are case-sensitive. Labels can repeat.
- Set `at` to a pair of zero-based grid coordinates in column, row order. Each coordinate must be a non-negative safe integer.
- Use node IDs for `from` and `to`. The edge runs from the sender to the recipient. The edge label is optional.
- Use `symbol` to identify a visual representation. An optional `description` explains the node. An optional `detail` identifies another diagram. Neither a symbol registry nor a parent diagram is required.
- Use non-blank strings for all text fields. Validation preserves the text as supplied.

## Errors

Both functions throw a `DiagramError` on the first invalid field. For example, if the recipient is missing from the node list, the error identifies `ground-station` in `diagramId` and `edges[0].to` in `path`. If the diagram ID is missing or invalid, `diagramId` is undefined. The path `$` refers to the entire input.
