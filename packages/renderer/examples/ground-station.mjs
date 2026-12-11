import { writeFile } from "node:fs/promises"
import { defineDiagram } from "@relay/core"
import { renderSvg } from "@relay/renderer"

const station = defineDiagram({
  id: "SYS 01",
  title: "Ground station network",
  nodes: [
    { id: "RX-01", label: "Receiver", symbol: "antenna", at: [0, 1] },
    { id: "GW-01", label: "Gateway", symbol: "server", at: [1, 1] },
    {
      id: "DC-01",
      label: "Decoder",
      symbol: "processor",
      at: [2, 0],
      detail: "frame-decoder",
      description: "Convert compressed frames into image tiles.",
    },
    { id: "ST-01", label: "Archive", symbol: "storage", at: [3, 0] },
    { id: "MQ-01", label: "Event bus", symbol: "queue", at: [2, 2] },
    { id: "UI-01", label: "Monitor", symbol: "monitor", at: [3, 2] },
  ],
  edges: [
    { id: "link", from: "RX-01", to: "GW-01", label: "UDP" },
    { id: "frames", from: "GW-01", to: "DC-01", label: "gRPC" },
    { id: "tiles", from: "DC-01", to: "ST-01", label: "S3" },
    { id: "events", from: "GW-01", to: "MQ-01", label: "NATS" },
    { id: "status", from: "MQ-01", to: "UI-01", label: "NATS" },
  ],
})

for (const theme of ["manual", "mission-control"]) {
  await writeFile(`ground-station-${theme}.svg`, renderSvg(station, { theme }))
}
