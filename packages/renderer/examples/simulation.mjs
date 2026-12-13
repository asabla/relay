import { createOtlpStore } from "@relay/otlp"
import { nodes, measurement, external } from "./mission.mjs"

export const scenarios = ["nominal", "slow", "outage", "burst", "cascade"]
const batchCount = 18
const slowThreshold = 200

// A running operation can exceed the latency limit before it has a log.
export function spanSeverity(span, time) {
  if (span.end <= time) {
    return span.log.severity
  }

  return time - span.start > slowThreshold ? "WARN" : "INFO"
}

// Repeatable, nonzero identifiers keep the same frame selectable on each replay.
const identifier = (n) =>
  ((0x9e3779b97f4a7c15n * BigInt(n)) & 0xffffffffffffffffn).toString(16).padStart(16, "0")
const nano = (ms) => String(BigInt(ms) * 1_000_000n)

// In the burst, frames arrive faster than one processor can dispatch them.
// The cascade combines this pressure with a failed lookup and a late tile.
function schedule(scenario) {
  const events = []
  let available = 0
  let begin = 0
  const burst = scenario === "burst" || scenario === "cascade"
  for (let frame = 1; frame <= batchCount; frame++) {
    const seed = (scenarios.indexOf(scenario) + 1) * 100 + frame
    const traceId = identifier(seed) + identifier(seed + 1)
    if (frame > 1) {
      begin += burst && frame >= 3 && frame <= 10 ? 32 : 180
    }

    function operation(key, start, duration, parent, message, code) {
      const span = {
        key,
        traceId,
        frame,
        order: events.length,
        spanId: identifier(events.length + 1),
        start,
        end: start + duration,
        message,
        code,
        parentSpanId: parent?.spanId,
      }
      events.push(span)
      return span
    }

    const root = operation("rx", begin, 6, null, "Frame received")
    const intake = operation("intake", root.end, 32, root, "Processing job published")
    const parse = operation("parse", intake.start, 5, intake, "Header decoded")
    const verify = operation("verify", parse.end, 12, intake, "Sender verified")
    operation("auth", verify.start + 1, 10, verify, "GET /identity returned 200", 200)
    const write = operation("write", verify.end, 15, intake, "Original committed")
    const raw = operation("raw", write.start, 12, write, "Original frame stored")

    // A receipt can arrive while the corresponding job still waits for a worker.
    const receipt = operation("bus", raw.end, 10, raw, "Receipt delivered")
    const notify = operation("notify", receipt.end, 28, receipt, "Receipt accepted")
    operation("sms", notify.start + 1, 26, notify, "POST /messages returned 202", 202)

    const start = Math.max(available, intake.end)
    const queued = operation("queue", intake.end, start - intake.end, intake, "Frame dispatched")
    const processing = operation("processor", start, 0, queued, "Tiles merged")
    const load = resolveOrbit(operation, scenario, processing)

    const slow = (scenario === "slow" && frame === 2) || (scenario === "cascade" && frame === 4)
    const west = operation("west", load.end, 32, processing, "Western tile complete")
    const east = operation(
      "east",
      load.end,
      slow ? 660 : 38,
      processing,
      slow ? "Eastern tile exceeded 200 ms" : "Eastern tile complete",
    )
    const merge = operation(
      "merge",
      Math.max(west.end, east.end),
      9,
      processing,
      "Both tiles combined",
    )
    processing.end = merge.end
    available = processing.end
    const tiles = operation("tiles", available, 16, processing, "Image stored")
    operation("catalog", tiles.end, 8, tiles, "Image indexed")
  }

  return events
}

// Model the client operation for each external dependency. No remote spans are invented.
const owner = {
  auth: "intake",
  orbit: "resolver",
  sms: "notify",
  parse: "intake",
  verify: "intake",
  write: "intake",
  fetch: "processor",
  west: "processor",
  east: "processor",
  merge: "processor",
}
const routes = nodes.map(({ id: key }) => ({
  key,
  resource: { "service.name": owner[key] ?? key },
  operation: key,
  metric: "relay." + key,
  unit: measurement(key).unit,
}))

function project(events, origin) {
  const store = createOtlpStore(routes)
  const messages = events.filter((e) => e.key === "queue")
  const depth = (at) => messages.filter((e) => e.start <= at && at < e.end).length
  const samples = []
  const records = []

  function send(signal, key, record) {
    const resource = {
      attributes: [{ key: "service.name", value: { stringValue: owner[key] ?? key } }],
    }
    if (signal === "metrics") {
      store.ingest(signal, {
        resourceMetrics: [{ resource, scopeMetrics: [{ metrics: [record] }] }],
      })
    }

    if (signal === "traces") {
      store.ingest(signal, { resourceSpans: [{ resource, scopeSpans: [{ spans: [record] }] }] })
    }

    if (signal === "logs") {
      store.ingest(signal, { resourceLogs: [{ resource, scopeLogs: [{ logRecords: [record] }] }] })
    }
  }

  function gauge(key, at, value) {
    send("metrics", key, {
      name: "relay." + key,
      unit: measurement(key).unit,
      gauge: { dataPoints: [{ timeUnixNano: nano(origin + at), asDouble: value }] },
    })
    const sample = store.snapshot().samples.find((s) => s.key === key)
    samples.push({ ...sample, at })
  }

  for (const event of [...events].sort((a, b) => a.end - b.end)) {
    const { key, spanId, traceId, parentSpanId, start, end, code, message } = event
    const time = nano(origin + end)
    send("traces", key, {
      traceId,
      spanId,
      parentSpanId,
      name: key,
      startTimeUnixNano: nano(origin + start),
      endTimeUnixNano: time,
    })
    const value = code ?? end - start
    const severityText = code >= 400 ? "ERROR" : end - start > slowThreshold ? "WARN" : "INFO"
    send("logs", key, {
      traceId,
      spanId,
      timeUnixNano: time,
      severityText,
      body: { stringValue: message },
    })
    const span = store.trace(traceId).find((s) => s.spanId === spanId)
    records.push({
      ...span,
      frame: event.frame,
      order: event.order,
      start: span.startedAt - origin,
      end: span.endedAt - origin,
    })
    if (key !== "queue") {
      gauge(key, end, value)
    }
  }

  for (const at of [...new Set(messages.flatMap((e) => [e.start, e.end]))].sort((a, b) => a - b)) {
    gauge("queue", at, depth(at))
  }

  records.sort((a, b) => a.start - b.start || a.order - b.order)
  return { samples: samples.sort((a, b) => a.at - b.at), records }
}

export function simulate(scenario) {
  if (!scenarios.includes(scenario)) {
    throw new RangeError("Unknown scenario")
  }

  // Finish all synthetic exports in the past. Playback uses offsets from the first frame.
  const { samples, records } = project(schedule(scenario), Date.now() - 10_000)
  const steps = [...new Set(records.flatMap((s) => [s.start, s.end]))].sort((a, b) => a - b)
  const baseline = records.find((s) => s.key === "catalog" && s.frame === 1).end
  const finish = steps.at(-1)
  const span = (frame, key) => records.find((s) => s.frame === frame && s.key === key)
  const incident =
    scenario === "nominal" ? baseline : span(scenario === "burst" ? 10 : 5, "queue").start
  // Each shortcut is tied to a real event in the generated trace.
  const cues = [{ label: "Baseline", at: baseline, target: "catalog" }]
  if (scenario === "nominal") {
    cues.push(
      { label: "Verify", at: span(2, "auth").start, target: "auth" },
      { label: "Parallel tiles", at: span(2, "west").end, target: "processor" },
      { label: "Index", at: span(2, "catalog").end, target: "catalog" },
    )
  } else {
    if (scenario === "outage" || scenario === "cascade") {
      cues.push(
        { label: "HTTP 503", at: span(2, "orbit").end, target: "orbit" },
        {
          label: scenario === "cascade" ? "Surge" : "Retry",
          at: incident,
          target: scenario === "cascade" ? "queue" : "orbit",
        },
      )
    }

    if (scenario === "burst") {
      cues.push(
        { label: "Burst", at: span(3, "queue").start, target: "queue" },
        { label: "Backlog", at: incident, target: "queue" },
      )
    }

    if (scenario === "slow") {
      cues.push(
        { label: "Tile A ready", at: span(2, "west").end, target: "processor" },
        { label: "Tile B late", at: incident, target: "processor" },
      )
    }

    if (scenario === "cascade") {
      cues.push({ label: "Tile B late", at: span(4, "east").start + 201, target: "processor" })
    }

    const drain = records.find((s) => s.key === "processor" && s.end > cues.at(-1).at)
    cues.push({ label: "Drain", at: drain.end, target: "queue" })
  }

  cues.push({ label: "Complete", at: finish, target: "catalog" })

  function stateAt(time) {
    if (!Number.isFinite(time) || time < baseline || time > finish) {
      throw new RangeError("Time outside the replay")
    }

    const visible = records.filter((s) => s.start <= time)
    const issues = visible.filter((s) => spanSeverity(s, time) !== "INFO")
    const complete = visible.filter((s) => s.end <= time)
    const latest = new Map()
    for (const sample of samples) {
      if (sample.at <= time) {
        latest.set(sample.key, sample)
      }
    }

    // Display elapsed time while an operation runs. The previous frame can be healthy.
    for (const span of visible) {
      if (span.end > time && !external.has(span.key) && span.key !== "queue") {
        latest.set(span.key, { key: span.key, unit: "ms", value: time - span.start, at: time })
      }
    }

    const active = visible.findLast((s) => s.key === "processor")
    const intake = visible.findLast((s) => s.key === "rx")
    // Follow a new arrival immediately when the processor is idle.
    const following = active && active.end > intake.start ? active : intake
    const attempts = visible.filter((s) => s.key === "orbit")
    const lookups = new Set(attempts.map((s) => s.parentSpanId))
    return {
      latest,
      visible,
      issues,
      frame: following.frame,
      delivered: complete.filter((s) => s.key === "catalog").length,
      retries: attempts.length - lookups.size,
      waiting: latest.get("queue")?.value ?? 0,
    }
  }

  return {
    records,
    cues,
    steps: steps.filter((t) => t >= baseline),
    baseline,
    incident,
    finish,
    batchCount,
    // Preserve the usual gap between indexing one frame and receiving the next.
    cycleDuration: finish - baseline + (span(2, "rx").start - baseline),
    stateAt,
  }
}

function resolveOrbit(operation, scenario, processing) {
  const { start, frame } = processing
  const load = operation("fetch", start, 0, processing, "Orbit solution loaded")
  const resolve = operation("resolver", start + 2, 0, load, "Orbit solution received")
  let at = resolve.start
  const failures = (scenario === "outage" || scenario === "cascade") && frame === 2 ? 2 : 0
  for (let i = 0; i < failures; i++) {
    const delay = 220 * 2 ** i
    const failed = operation(
      "orbit",
      at,
      45,
      resolve,
      `GET /orbit returned 503. Retry in ${delay} ms.`,
      503,
    )
    at = failed.end + delay
  }

  const ok = operation("orbit", at, 15, resolve, "GET /orbit returned 200", 200)
  resolve.end = ok.end + 1
  load.end = resolve.end + 2

  return load
}
