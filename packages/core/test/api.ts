import {
  defineDiagram,
  parseDiagram,
  type Diagram,
  type DiagramNode,
  type DiagramEdge,
  type GridPosition,
} from "@relay/core"

const at: GridPosition = [0, 0]
const gateway: DiagramNode = { id: "gateway", label: "Gateway", symbol: "server", at }
const frames: DiagramEdge = { id: "frames", from: "gateway", to: "decoder" }

const network: Diagram = defineDiagram({
  id: "network",
  title: "Ground station network",
  nodes: [
    gateway,
    { id: "decoder", label: "Decoder", symbol: "processor", at: [1, 0], detail: "dc" },
  ],
  edges: [frames],
})

declare const data: unknown
const imported: Diagram = parseDiagram(data)

// @ts-expect-error Untyped input must go through the parser.
defineDiagram(data)
// @ts-expect-error A node needs both grid coordinates.
defineDiagram({ ...network, nodes: [{ ...gateway, at: [0] }] })
// @ts-expect-error Edges require a destination.
defineDiagram({ ...network, edges: [{ id: "frames", from: "gateway" }] })
// @ts-expect-error The model is immutable after validation.
network.nodes[0]!.at[1] = 2
// @ts-expect-error A parsed diagram has the same read-only API.
imported.edges.push(frames)
