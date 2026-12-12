# @relay/core

Use `defineDiagram` to describe a system in TypeScript. Use `parseDiagram` for data of type `unknown`, such as the result of `JSON.parse`. Both functions validate the same model and return a frozen copy. They keep only the fields in the [model](src/model.ts). The caller can change the input without changing the result.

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

## Model rules

- Give the diagram an ID and a title. Supply both lists. A single node can have an empty edge list.
- Use a unique ID for each node and edge in the diagram. IDs are case-sensitive. Labels can repeat.
- Set `at` to a pair of zero-based grid coordinates in column, row order. Each coordinate must be a non-negative safe integer.
- Use node IDs for `from` and `to`. The edge runs from the sender to the recipient. The edge label is optional.
- Use `symbol` to identify a visual representation. An optional `description` explains the node. An optional `detail` identifies another diagram. Neither a symbol registry nor a parent diagram is required.
- Use non-blank strings for all text fields. Validation preserves the text as supplied.

## Errors

Both functions throw a `DiagramError` on the first invalid field. For example, if the recipient is missing from the node list, the error identifies `ground-station` in `diagramId` and `edges[0].to` in `path`. If the diagram ID is missing or invalid, `diagramId` is undefined. The path `$` refers to the entire input.
