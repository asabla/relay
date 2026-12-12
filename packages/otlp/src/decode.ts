import type { Signal } from "./index.js"
type Attributes = Readonly<Record<string, string>>
type Fields = Record<string, unknown>
function object(value: unknown): Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Fields)
    : {}
}
function list(value: unknown): Fields[] {
  return Array.isArray(value) ? value.map(object) : []
}
function attributes(input: unknown) {
  const values = new Map<string, string>()
  for (const entry of list(input)) {
    const value = object(entry.value).stringValue
    if (typeof entry.key === "string" && typeof value === "string") values.set(entry.key, value)
  }
  return values
}
export function matches(actual: Map<string, string>, required: Attributes) {
  return Object.entries(required).every(([key, value]) => actual.get(key) === value)
}

function nanos(value: unknown) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0 && value < 2 ** 64)
    return BigInt(value)
  if (typeof value === "string" && /^\d{1,20}$/.test(value)) {
    const n = BigInt(value)
    if (n > 0n && n < 2n ** 64n) return n
  }
  return undefined
}

function id(value: unknown, length: number) {
  if (
    typeof value === "string" &&
    value.length === length &&
    /^[0-9a-f]+$/i.test(value) &&
    !/^0+$/.test(value)
  )
    return value.toLowerCase()
}

function gauge(point: Fields) {
  if (point.flags !== undefined && (!Number.isInteger(point.flags) || Number(point.flags) & 1))
    return
  if (point.asInt !== undefined && point.asDouble === undefined) {
    const n = point.asInt
    if (typeof n === "string" && !/^-?\d{1,19}$/.test(n)) return
    if ((typeof n === "number" || typeof n === "string") && Number.isSafeInteger(Number(n)))
      return Number(n)
  }
  if (
    point.asInt === undefined &&
    typeof point.asDouble === "number" &&
    Number.isFinite(point.asDouble)
  )
    return point.asDouble
}

const envelope = {
  metrics: ["resourceMetrics", "scopeMetrics", "metrics"],
  traces: ["resourceSpans", "scopeSpans", "spans"],
  logs: ["resourceLogs", "scopeLogs", "logRecords"],
} as const

export function* groups(signal: Signal, input: unknown) {
  if (!Object.hasOwn(envelope, signal)) throw new TypeError("Unknown OTLP signal")
  const [resources, scopes, records] = envelope[signal]
  const groups = object(input)[resources]
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    (groups !== undefined && !Array.isArray(groups))
  )
    throw new TypeError("Invalid OTLP export")
  for (const group of list(groups)) {
    const resource = attributes(object(group.resource).attributes)
    // Never join evidence across different instances or environments.
    const identity = [
      "service.namespace",
      "service.name",
      "service.instance.id",
      "deployment.environment.name",
    ].map((k) => resource.get(k))
    if (identity.some((value) => value && value.length > 256)) continue
    for (const scope of list(group[scopes])) {
      yield { resource, identity: JSON.stringify(identity), records: list(scope[records]) }
    }
  }
}

export function* points(metric: Fields) {
  for (const point of list(object(metric.gauge).dataPoints)) {
    const time = nanos(point.timeUnixNano)
    const value = gauge(point)
    if (!time || value === undefined) continue
    yield { observedAt: Number(time / 1_000_000n), value, labels: attributes(point.attributes) }
  }
}

export function context(record: Fields) {
  const traceId = id(record.traceId, 32)
  const spanId = id(record.spanId, 16)
  if (traceId && spanId) return { traceId, spanId }
}

export function readLog(record: Fields) {
  const time = nanos(record.timeUnixNano) ?? nanos(record.observedTimeUnixNano)
  const message = object(record.body).stringValue
  if (!time || typeof message !== "string") return
  const severity = typeof record.severityText === "string" ? record.severityText.slice(0, 32) : ""
  return { observedAt: Number(time / 1_000_000n), severity, message: message.slice(0, 1024) }
}

export function readSpan(record: Fields) {
  const start = nanos(record.startTimeUnixNano)
  const end = nanos(record.endTimeUnixNano)
  if (!start || !end || start > end) return
  const parentSpanId = id(record.parentSpanId, 16)
  return {
    ...(parentSpanId ? { parentSpanId } : {}),
    startedAt: Number(start / 1_000_000n),
    endedAt: Number(end / 1_000_000n),
    durationMs: Number(end - start) / 1e6,
  }
}
