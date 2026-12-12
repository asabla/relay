# @relay/otlp

[Follow a request through a local service](../../docs/examples.md#follow-an-opentelemetry-request) to see a measurement, a span and its log together.

Use this adapter in the host application to select measurements, spans and logs from [OTLP/HTTP JSON exports](https://opentelemetry.io/docs/specs/otlp/). The adapter has no runtime dependencies. The host owns transport and decides which records to expose to the browser.

## Map an operation

```ts
import { createOtlpStore, type Signal } from "@relay/otlp"

const store = createOtlpStore([
  {
    key: "decode",
    resource: {
      "service.namespace": "ground-station",
      "service.name": "frame-decoder",
    },
    metric: "relay.operation.duration",
    attributes: { operation: "decode.frames" },
    unit: "ms",
    operation: "decode.frames",
  },
])

function receive(signal: Signal, parsedBody: unknown) {
  store.ingest(signal, parsedBody)
}

function read() {
  const { samples, spans } = store.snapshot()
  return { samples, spans }
}
```

Pass `"metrics"`, `"traces"` or `"logs"` and the decoded export body to `ingest`. The [example receiver](../renderer/examples/receiver.mjs) accepts each signal separately. Pass the measurements to `display.updateMany(store.snapshot().samples)` or emit it from a [browser source](../renderer/examples/live.mjs). Bind `decode` to a node or connection in the renderer.

- Each route has a unique key. All configured resource attributes must match. Specify the deployment environment or service instance to isolate a deployment or replica.
- The metric name, unit and configured point attributes must match. The adapter accepts finite gauge values and integers within the JavaScript safe range. It keeps the newest observation per key in Unix milliseconds. It ignores sums, histograms, missing values and future timestamps. Calculate rates or percentiles upstream.
- The operation matches the span name. Spans retain their trace ID, span ID, parent span ID when present, start and end times, and duration. The most recently completed span comes first.
- A log must have a string body, trace ID and span ID. It can arrive before the span. Relay joins records only when both IDs, namespace, service, instance and deployment environment match. Use string attributes for resource identity and point filters. The adapter keeps the latest matching log per span and limits the message to 1,024 characters.

The second argument to `createOtlpStore` sets the observation window in milliseconds. It defaults to 60,000. Each read or write discards expired observations. The store holds at most 32 spans and 32 log entries per route. Recent records can displace earlier records before the window expires. A snapshot contains copies.

## Inspect a trace

```ts
const latest = store.snapshot().spans[0]
if (latest) {
  for (const span of store.trace(latest.traceId)) {
    console.log(span.name, span.durationMs, span.log?.message)
  }
}
```

`trace(id)` returns a copy of the retained spans in start order. It accepts upper or lower case hexadecimal IDs. Missing or expired IDs return an empty array. A trace can be partial because of retention limits. `clear()` removes all stored data and keeps the configured routes. Use the exported `OtlpStore` and `TraceSpan` types in your application.

## Run the local receiver

Run `npm run demo:otel` from the repository root and open [the OTLP view](http://127.0.0.1:8080/otel). Use `npm run send:otel` in another terminal. Add `-- --slow` to delay Worker B. The [sender](../renderer/examples/send.mjs) uses the OpenTelemetry JavaScript SDK to measure a simulated request. It creates two service resources and propagates the trace context to the parallel workers.

To use another sender, adapt the [route table](../renderer/examples/signals.mjs) and send uncompressed JSON with `Content-Type: application/json` to the loopback server.

| Method | Path | Body or result |
| --- | --- | --- |
| POST | `/v1/metrics` | OTLP resource metrics |
| POST | `/v1/traces` | OTLP resource spans |
| POST | `/v1/logs` | OTLP resource logs |
| GET | `/snapshot` | Latest gauges and recent spans with matching logs |

The server listens on `127.0.0.1:8080`. Use a local SDK or collector. The example rejects requests with an Origin header, compressed exports and bodies larger than 1 MiB. It accepts valid envelopes and filters unsupported or unmatched records. HTTP success does not guarantee that a record matched a route.

Use test data only. The receiver has no authentication or persistent storage. Other local processes can read the snapshot. Do not expose it on a public network. Keep the receiver separate from static documentation and the GitHub Pages site.
