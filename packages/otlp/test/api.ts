import { createOtlpStore, type Route, type Snapshot } from "@relay/otlp"

const route: Route = {
  key: "decode",
  resource: { "service.name": "frame-decoder" },
  metric: "relay.operation.duration",
  unit: "ms",
  operation: "decode.frames",
}
const store = createOtlpStore([route])
const snapshot: Snapshot = store.snapshot()
store.ingest("logs", {})
// @ts-expect-error A route must identify a service.
createOtlpStore([{ ...route, resource: { "service.namespace": "ground-station" } }])
// @ts-expect-error The adapter only accepts supported signals.
store.ingest("events", {})

import type { OtlpStore, TraceSpan } from "@relay/otlp"
const adapter: OtlpStore = store
const spans: TraceSpan[] = adapter.trace("a0".repeat(16))
adapter.clear()
