import { defineDiagram } from "@relay/core"

export const station = defineDiagram({
  id: "SYS 01",
  title: "Ground station network",
  nodes: [
    { id: "RX-01", label: "Receiver", symbol: "antenna", at: [0, 1] },
    { id: "GW-01", label: "Gateway", symbol: "gateway", at: [1, 1], detail: "frame-gateway" },
    {
      id: "DC-01",
      label: "Decoder",
      symbol: "processor",
      at: [2, 0],
      detail: "frame-decoder",
      description: "Convert compressed frames into image tiles.",
    },
    { id: "ST-01", label: "Archive", symbol: "storage", at: [3, 0] },
    { id: "MQ-01", label: "Event bus", symbol: "bus", at: [2, 2] },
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

export const decoder = defineDiagram({
  id: "frame-decoder",
  title: "Frame decoder",
  nodes: [
    { id: "DC-IN", label: "Input buffer", symbol: "queue", at: [0, 1] },
    { id: "DC-A", label: "Worker A", symbol: "processor", at: [1, 0] },
    { id: "DC-B", label: "Worker B", symbol: "processor", at: [1, 2] },
    { id: "DC-OUT", label: "Tile writer", symbol: "server", at: [2, 1] },
  ],
  edges: [
    { id: "in-a", from: "DC-IN", to: "DC-A", label: "Frames" },
    { id: "in-b", from: "DC-IN", to: "DC-B", label: "Frames" },
    { id: "out-a", from: "DC-A", to: "DC-OUT", label: "Tiles" },
    { id: "out-b", from: "DC-B", to: "DC-OUT", label: "Tiles" },
  ],
})

export const gateway = defineDiagram({
  id: "frame-gateway",
  title: "Frame gateway",
  nodes: [
    { id: "GW-IN", label: "Ingress", symbol: "server", at: [0, 1] },
    { id: "GW-FILTER", label: "Filter", symbol: "processor", at: [1, 1] },
    {
      id: "EXT-01",
      label: "Policy API",
      symbol: "external",
      at: [2, 0],
      description: "External service that supplies the current admission policy.",
    },
    { id: "GW-OUT", label: "Router", symbol: "balancer", at: [2, 2] },
  ],
  edges: [
    { id: "packets", from: "GW-IN", to: "GW-FILTER", label: "Packets" },
    { id: "policy", from: "GW-FILTER", to: "EXT-01", label: "HTTPS" },
    { id: "accepted", from: "GW-FILTER", to: "GW-OUT", label: "Frames" },
  ],
})
