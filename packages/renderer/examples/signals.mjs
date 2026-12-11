// Service identities and operation names are specific to this application.
const operations = [
  ["GW-01", "frame-gateway", "route.frames"],
  ["EXT-01", "frame-gateway", "GET /policy"],
  ["DC-01", "frame-decoder", "decode.frames"],
  ["DC-A", "frame-decoder", "decode.worker_a"],
  ["DC-B", "frame-decoder", "decode.worker_b"],
]

export const routes = operations.map(([key, service, operation]) => ({
  key,
  resource: { "service.name": service, "service.namespace": "ground-station" },
  metric: "relay.operation.duration",
  attributes: { operation },
  operation,
  unit: "ms",
}))
