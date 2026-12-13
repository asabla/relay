export * from "./history.js"
export { discoverServices } from "./topology.js"
import { filterHistory, type TimeRange } from "./history.js"
import { aggregates, context, groups, matches, points, readLog, readSpan } from "./decode.js"

type Attributes = Readonly<Record<string, string>>

export interface Route {
  readonly key: string
  readonly resource: Attributes & { "service.name": string }
  readonly metric: string
  readonly unit: string
  readonly attributes?: Attributes
  readonly operation: string
  readonly statistic?: "gauge" | "counter" | "rate" | "p50" | "p95" | "p99"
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
  history(range: TimeRange): Snapshot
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
  if (previous && time(previous) >= time(value)) {
    return
  }

  entries.set(key, value)
  if (entries.size > 32) {
    let oldest = key
    for (const [k, item] of entries) {
      if (time(item) < time(entries.get(oldest)!)) {
        oldest = k
      }
    }

    entries.delete(oldest)
  }
}

/** Project OTLP/HTTP JSON exports into a bounded, application-owned view. */
export function createOtlpStore(routes: readonly Route[], windowMs = 60_000): OtlpStore {
  if (!Number.isSafeInteger(windowMs) || windowMs <= 0) {
    throw new RangeError("Expected a positive window in milliseconds")
  }

  const keys = new Set<string>()
  const channels = routes.map((route, index) => {
    for (const field of ["resource", "attributes"] as const) {
      const values = route[field]
      if (field === "attributes" && values === undefined) {
        continue
      }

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
    ) {
      throw new TypeError("Expected a key, metric, unit, operation and service name")
    }

    if (keys.has(route.key)) {
      throw new RangeError("Duplicate route key: " + route.key)
    }

    if (!["gauge", "counter", "rate", "p50", "p95", "p99"].includes(route.statistic ?? "gauge")) {
      throw new TypeError("Unknown metric statistic")
    }

    keys.add(route.key)
    return {
      route: { ...route, resource: { ...route.resource }, attributes: { ...route.attributes } },
      samples: new Map<string, Measurement>(),
      counters: new Map<string, { end: bigint; start: bigint | undefined; value: number }>(),
      sample: undefined as Measurement | undefined,
      spans: new Map<string, Span>(),
      logs: new Map<string, Log>(),
    }
  })

  function prune(now: number) {
    const from = now - windowMs
    for (const channel of channels) {
      for (const [key, item] of channel.samples) {
        if (item.observedAt < from) {
          channel.samples.delete(key)
        }
      }

      for (const [key, item] of channel.counters) {
        if (Number(item.end / 1000000n) < from) {
          channel.counters.delete(key)
        }
      }

      if (channel.sample && channel.sample.observedAt < from) {
        channel.sample = undefined
      }

      for (const [key, item] of channel.spans) {
        if (item.endedAt < from) {
          channel.spans.delete(key)
        }
      }

      for (const [key, item] of channel.logs) {
        if (item.observedAt < from) {
          channel.logs.delete(key)
        }
      }
    }
  }

  type Channel = (typeof channels)[number]
  type Recent = (timestamp: number) => boolean
  interface CounterPoint {
    start: bigint | undefined
    end: bigint
    series: string
    temporality: unknown
    value: number
  }

  function counterRate(channel: Channel, identity: string, point: CounterPoint) {
    if (point.temporality === 1 && point.start && point.start < point.end) {
      return (point.value * 1e9) / Number(point.end - point.start)
    }

    if (point.temporality !== 2 || point.series.length > 4096) {
      return
    }

    // Only compare cumulative counters from the same series and start time.
    const series = identity + point.series
    const last = channel.counters.get(series)
    if (last && point.end <= last.end) {
      return
    }

    remember(
      channel.counters,
      series,
      { end: point.end, start: point.start, value: point.value },
      (s) => Number(s.end / 1000000n),
    )
    if (last && point.start === last.start && point.value >= last.value) {
      return ((point.value - last.value) * 1e9) / Number(point.end - last.end)
    }
  }

  function ingestMetric(
    channel: Channel,
    record: Record<string, unknown>,
    identity: string,
    recent: Recent,
  ) {
    const { key, unit, metric, attributes, statistic = "gauge" } = channel.route
    if (record.name !== metric || record.unit !== unit) {
      return
    }

    const accept = (value: number, observedAt: number) => {
      if (!Number.isFinite(value)) {
        return
      }

      const sample = {
        key,
        unit: statistic === "rate" ? unit + "/s" : unit,
        value,
        observedAt,
      }
      remember(channel.samples, String(observedAt), sample, (s) => s.observedAt)
      if (!channel.sample || observedAt > channel.sample.observedAt) {
        channel.sample = sample
      }
    }

    if (statistic === "gauge") {
      for (const p of points(record)) {
        if (recent(p.observedAt) && matches(p.labels, attributes)) {
          accept(p.value, p.observedAt)
        }
      }

      return
    }

    for (const p of [...aggregates(record, statistic)].sort(
      (a, b) => a.observedAt - b.observedAt,
    )) {
      if (!recent(p.observedAt) || !matches(p.labels, attributes)) {
        continue
      }

      if (statistic !== "rate") {
        accept(p.value, p.observedAt)
        continue
      }

      const rate = counterRate(channel, identity, p)
      if (rate !== undefined) {
        accept(rate, p.observedAt)
      }
    }
  }

  function ingestEvidence(
    signal: "traces" | "logs",
    targets: Channel[],
    record: Record<string, unknown>,
    identity: string,
    recent: Recent,
  ) {
    const ids = context(record)
    if (!ids) {
      return
    }

    const correlation = identity + ids.traceId + ids.spanId
    if (signal === "logs") {
      const log = readLog(record)
      if (!log || !recent(log.observedAt)) {
        return
      }

      for (const channel of targets) {
        remember(channel.logs, correlation, log, (item) => item.observedAt)
      }
    } else {
      const span = readSpan(record)
      if (!span || !recent(span.endedAt)) {
        return
      }

      for (const { spans, route } of targets) {
        if (record.name !== route.operation) {
          continue
        }

        remember(
          spans,
          correlation,
          { ...ids, ...span, key: route.key, name: route.operation },
          (item) => item.endedAt,
        )
      }
    }
  }

  function ingest(signal: Signal, input: unknown) {
    const now = Date.now()
    const recent = (ms: number) => ms >= now - windowMs && ms <= now
    prune(now)
    for (const { resource, identity, records } of groups(signal, input)) {
      const targets = channels.filter((c) => matches(resource, c.route.resource))
      if (!targets.length) {
        continue
      }

      for (const record of records) {
        if (signal === "metrics") {
          for (const channel of targets) {
            ingestMetric(channel, record, identity, recent)
          }

          continue
        }

        ingestEvidence(signal, targets, record, identity, recent)
      }
    }
  }

  function spansFor(traceId?: string) {
    const spans: TraceSpan[] = []
    for (const channel of channels) {
      for (const [key, span] of channel.spans) {
        if (traceId !== undefined && span.traceId !== traceId) {
          continue
        }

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
      channel.samples.clear()
      channel.counters.clear()
      channel.spans.clear()
      channel.logs.clear()
    }
  }

  function history(range: TimeRange) {
    prune(Date.now())
    return filterHistory(
      { samples: channels.flatMap((c) => [...c.samples.values()]), spans: spansFor() },
      range,
    )
  }

  return { ingest, snapshot, trace, clear, history }
}
