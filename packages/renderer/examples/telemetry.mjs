import { defineDiagram } from "@relay/core"

// Each branch represents one signal pipeline in the collector.
export const telemetry = defineDiagram({
  id: "OT 01",
  title: "OpenTelemetry pipelines",
  nodes: [
    {
      id: "APP",
      label: "Application",
      symbol: "container",
      at: [0, 1],
      description: "Send metrics, traces and logs over OTLP.",
    },
    {
      id: "COL",
      label: "Collector",
      symbol: "collector",
      at: [1, 1],
      description: "Route each signal to its processing pipeline.",
    },
    {
      id: "MET",
      label: "Metrics",
      symbol: "metrics",
      at: [2, 0],
      description: "Track request rates, latency and error counts.",
    },
    {
      id: "TRC",
      label: "Traces",
      symbol: "traces",
      at: [2, 1],
      description: "Follow a request through its service calls.",
    },
    {
      id: "LOG",
      label: "Logs",
      symbol: "logs",
      at: [2, 2],
      description: "Match events to requests by trace and span ID.",
    },
    {
      id: "UI",
      label: "Dashboard",
      symbol: "dashboard",
      at: [3, 1],
      description: "Compare trends with individual traces and log entries.",
    },
  ],
  edges: [
    { id: "export", from: "APP", to: "COL", label: "OTLP" },
    { id: "metrics", from: "COL", to: "MET", label: "Gauge" },
    { id: "traces", from: "COL", to: "TRC", label: "Span" },
    { id: "logs", from: "COL", to: "LOG", label: "Record" },
    { id: "value", from: "MET", to: "UI" },
    { id: "duration", from: "TRC", to: "UI" },
    { id: "message", from: "LOG", to: "UI" },
  ],
})
