import { setTimeout as wait } from "node:timers/promises"
import { pathToFileURL } from "node:url"
import { ROOT_CONTEXT, trace } from "@opentelemetry/api"
import { resourceFromAttributes } from "@opentelemetry/resources"
import { TracerProvider, BatchSpanProcessor } from "@opentelemetry/sdk-trace"
import { LoggerProvider, BatchLogRecordProcessor } from "@opentelemetry/sdk-logs"
import { MeterProvider, PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics"
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http"
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http"
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http"
import { routes } from "./signals.mjs"

function instrument(resource, endpoint) {
  const traces = new TracerProvider({
    resource,
    spanProcessors: [
      new BatchSpanProcessor({ exporter: new OTLPTraceExporter({ url: endpoint + "/v1/traces" }) }),
    ],
  })
  const logs = new LoggerProvider({
    resource,
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({ url: endpoint + "/v1/logs" }),
      }),
    ],
  })
  const metrics = new MeterProvider({
    resource,
    readers: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter({ url: endpoint + "/v1/metrics" }),
      }),
    ],
  })
  const tracer = traces.getTracer("ground-station")
  const logger = logs.getLogger("ground-station")
  const duration = metrics
    .getMeter("ground-station")
    .createGauge("relay.operation.duration", { unit: "ms" })
  return {
    async run(name, parent, work) {
      const span = tracer.startSpan(name, {}, parent)
      const context = trace.setSpan(parent, span)
      const start = performance.now()
      try {
        const body = await work(context)
        const elapsed = Math.round(performance.now() - start)
        duration.record(elapsed, { operation: name }, context)
        logger.emit({
          context,
          body,
          severityText: elapsed > 200 ? "WARN" : "INFO",
          severityNumber: elapsed > 200 ? 13 : 9,
        })
        return span.spanContext().traceId
      } finally {
        span.end()
      }
    },
    close: () => Promise.all([metrics.shutdown(), traces.shutdown(), logs.shutdown()]),
  }
}

// Simulate work only. The SDK measures the operations and exports all three signals.
export async function sendRequest(endpoint, slow = false) {
  const services = new Map()

  function run(key, context, work) {
    const { operation, resource } = routes.find((r) => r.key === key)
    const name = resource["service.name"]
    if (!services.has(name)) {
      services.set(name, instrument(resourceFromAttributes(resource), endpoint))
    }

    return services.get(name).run(operation, context, work)
  }

  try {
    return await run("GW-01", ROOT_CONTEXT, async (gateway) => {
      await run("EXT-01", gateway, async () => {
        await wait(7)
        return "Policy accepted"
      })
      await run("DC-01", gateway, async (decoder) => {
        await Promise.all([
          run("DC-A", decoder, async () => {
            await wait(30)
            return "First tile decoded"
          }),
          run("DC-B", decoder, async () => {
            await wait(slow ? 475 : 35)
            return slow ? "Second tile decoded after retry" : "Second tile decoded"
          }),
        ])
        return "Both tiles ready"
      })
      return "Batch forwarded"
    })
  } finally {
    await Promise.all([...services.values()].map((service) => service.close()))
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const endpoint = "http://127.0.0.1:8080"
  const id = await sendRequest(endpoint, process.argv.includes("--slow"))
  const { spans } = await (await fetch(endpoint + "/snapshot")).json()
  if (!spans.some((span) => span.traceId === id)) {
    throw new Error("Trace did not reach the local receiver")
  }

  console.log("Trace", id, endpoint + "/otel")
}
