import { context, groups, matches, points, readLog, readSpan } from "./decode.js"

type Attributes = Readonly<Record<string, string>>

export interface Route {
  readonly key: string
  readonly resource: Attributes & { "service.name": string }
  readonly metric: string
  readonly unit: string
  readonly attributes?: Attributes
  readonly operation: string
}

export type Signal = "metrics" | "traces" | "logs"

export interface Measurement {
  key: string
  unit: string
  observedAt: number
  value: number
}

export interface Span {
  key: string
  traceId: string
  spanId: string
  parentSpanId?: string
  name: string
  startedAt: number
  endedAt: number
  durationMs: number
}

export interface Log {
  observedAt: number
  severity: string
  message: string
}

export type TraceSpan = Span & { log?: Log }

export interface OtlpStore {
  ingest(signal: Signal, input: unknown): void
  /** Read gauges and spans across the current observation window. */
  snapshot(): Snapshot
  /** Return matching spans in start order, with their most recent correlated log. */
  trace(traceId: string): TraceSpan[]
  /** Drop retained data while keeping route definitions. */
  clear(): void
}

export interface Snapshot {
  samples: Measurement[]
  spans: TraceSpan[]
}

// Bound memory even when the source has high cardinality or sends records out of order.
function remember<T>(entries: Map<string, T>, key: string, value: T, time: (item: T) => number) {
  const previous = entries.get(key)
  if (previous && time(previous) >= time(value)) return
  entries.set(key, value)
  if (entries.size > 32) {
    let oldest = key
    for (const [k, item] of entries) if (time(item) < time(entries.get(oldest)!)) oldest = k
    entries.delete(oldest)
  }
}

/** Project OTLP/HTTP JSON exports into a bounded, application-owned view. */
export function createOtlpStore(routes: readonly Route[], windowMs = 60_000): OtlpStore {
  if (!Number.isSafeInteger(windowMs) || windowMs <= 0)
    throw new RangeError("Expected a positive window in milliseconds")
  const keys = new Set<string>()
  const channels = routes.map((route, index) => {
    for (const field of ["resource", "attributes"] as const) {
      const values = route[field]
      if (field === "attributes" && values === undefined) continue
      if (
        !values ||
        typeof values !== "object" ||
        Array.isArray(values) ||
        Object.entries(values).some(([name, value]) => !name.trim() || typeof value !== "string")
      ) {
        throw new TypeError(`routes[${index}].${field} must contain string attributes`)
      }
    }
    if (
      ![route.key, route.metric, route.unit, route.operation, route.resource["service.name"]].every(
        (s) => typeof s === "string" && s.trim(),
      )
    )
      throw new TypeError("Expected a key, metric, unit, operation and service name")
    if (keys.has(route.key)) throw new RangeError("Duplicate route key: " + route.key)
    keys.add(route.key)
    return {
      route: { ...route, resource: { ...route.resource }, attributes: { ...route.attributes } },
      sample: undefined as Measurement | undefined,
      spans: new Map<string, Span>(),
      logs: new Map<string, Log>(),
    }
  })

  function prune(now: number) {
    const from = now - windowMs
    for (const channel of channels) {
      if (channel.sample && channel.sample.observedAt < from) channel.sample = undefined
      for (const [key, item] of channel.spans) if (item.endedAt < from) channel.spans.delete(key)
      for (const [key, item] of channel.logs) if (item.observedAt < from) channel.logs.delete(key)
    }
  }

  function ingest(signal: Signal, input: unknown) {
    const now = Date.now()
    const recent = (ms: number) => ms >= now - windowMs && ms <= now
    prune(now)
    for (const { resource, identity, records } of groups(signal, input)) {
      const targets = channels.filter((c) => matches(resource, c.route.resource))
      if (!targets.length) continue
      for (const record of records) {
        if (signal === "metrics") {
          for (const { observedAt, value, labels } of points(record)) {
            if (!recent(observedAt)) continue
            for (const channel of targets) {
              const { key, unit, metric, attributes } = channel.route
              if (record.name !== metric || record.unit !== unit || !matches(labels, attributes))
                continue
              if (!channel.sample || observedAt > channel.sample.observedAt)
                channel.sample = { key, unit, value, observedAt }
            }
          }
          continue
        }
        const ids = context(record)
        if (!ids) continue
        const correlation = identity + ids.traceId + ids.spanId
        if (signal === "logs") {
          const log = readLog(record)
          if (!log || !recent(log.observedAt)) continue
          for (const channel of targets)
            remember(channel.logs, correlation, log, (item) => item.observedAt)
        } else {
          const span = readSpan(record)
          if (!span || !recent(span.endedAt)) continue
          for (const { spans, route } of targets) {
            if (record.name !== route.operation) continue
            remember(
              spans,
              correlation,
              { ...ids, ...span, key: route.key, name: route.operation },
              (item) => item.endedAt,
            )
          }
        }
      }
    }
  }

  function spansFor(traceId?: string) {
    const spans: TraceSpan[] = []
    for (const channel of channels) {
      for (const [key, span] of channel.spans) {
        if (traceId !== undefined && span.traceId !== traceId) continue
        const log = channel.logs.get(key)
        spans.push(log ? { ...span, log: { ...log } } : { ...span })
      }
    }
    return spans
  }

  function snapshot(): Snapshot {
    prune(Date.now())
    const samples = channels.flatMap(({ sample }) => (sample ? [{ ...sample }] : []))
    const spans = spansFor().sort((a, b) => b.endedAt - a.endedAt)
    return { samples, spans }
  }

  function trace(traceId: string) {
    prune(Date.now())
    return spansFor(traceId.toLowerCase()).sort((a, b) => a.startedAt - b.startedAt)
  }

  function clear() {
    for (const channel of channels) {
      channel.sample = undefined
      channel.spans.clear()
      channel.logs.clear()
    }
  }

  return { ingest, snapshot, trace, clear }
}
