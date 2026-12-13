import assert from "node:assert/strict"
import { test } from "node:test"
import { createOtlpStore } from "@relay/otlp"

const now = 1_800_000_000_000
const ns = (offset = 0) => String(BigInt(now + offset) * 1_000_000n)
const attributes = (values) =>
  Object.entries(values).map(([key, stringValue]) => ({ key, value: { stringValue } }))
const route = {
  resource: { "service.name": "decoder", "deployment.environment.name": "staging" },
  key: "worker.a",
  metric: "duration",
  unit: "ms",
  attributes: { worker: "a" },
  operation: "decode",
}
const ids = { traceId: "A0".repeat(16), spanId: "B1".repeat(8) }
const span = {
  ...ids,
  name: "decode",
  startTimeUnixNano: ns(-3),
  endTimeUnixNano: ns(),
  parentSpanId: "C2".repeat(8),
}
const log = {
  ...ids,
  severityText: "INFO",
  body: { stringValue: "complete" },
  timeUnixNano: ns(-1),
}
const point = { timeUnixNano: ns(), asDouble: 1.75, attributes: attributes(route.attributes) }
const metric = (...dataPoints) => ({ name: "duration", unit: "ms", gauge: { dataPoints } })

function setup(t, routes = [route]) {
  t.mock.timers.enable({ apis: ["Date"], now })
  const store = createOtlpStore(routes, 1000)

  function send(signal, records, overrides = {}) {
    const resource = { attributes: attributes({ ...route.resource, ...overrides }) }
    if (signal === "metrics") {
      store.ingest(signal, {
        resourceMetrics: [{ resource, scopeMetrics: [{ metrics: records }] }],
      })
    }

    if (signal === "logs") {
      store.ingest(signal, { resourceLogs: [{ resource, scopeLogs: [{ logRecords: records }] }] })
    }

    if (signal === "traces") {
      store.ingest(signal, { resourceSpans: [{ resource, scopeSpans: [{ spans: records }] }] })
    }
  }

  return { ...store, send }
}

test("route by service, deployment, gauge, unit and point attributes", (t) => {
  const { send, snapshot } = setup(t, [
    route,
    { ...route, key: "worker.b", attributes: { worker: "b" } },
  ])
  send("metrics", [metric(point)], { "service.name": "router" })
  send("metrics", [metric(point)], { "deployment.environment.name": "prod" })
  send("metrics", [
    { ...metric(point), unit: "s" },
    { ...metric(point), name: "other" },
    { name: "duration", unit: "ms", sum: { dataPoints: [point] } },
  ])
  assert.deepEqual(snapshot().samples, [])
  send("metrics", [
    metric({ ...point, attributes: [] }, point, {
      attributes: attributes({ worker: "b" }),
      asInt: "0",
      timeUnixNano: Number(ns()),
    }),
  ])
  assert.deepEqual(snapshot().samples, [
    { key: "worker.a", observedAt: now, unit: "ms", value: 1.75 },
    { key: "worker.b", observedAt: now, unit: "ms", value: 0 },
  ])
})

test("invalid and duplicate samples cannot refresh a gauge", (t) => {
  const { send, snapshot } = setup(t)
  send("metrics", [metric({ ...point, timeUnixNano: ns(-100) })])
  const bad = [
    { asDouble: NaN },
    { asDouble: "2" },
    { asDouble: null },
    { asInt: "5" },
    { asDouble: undefined, asInt: "9007199254740993" },
    { flags: 1 },
    { timeUnixNano: ns(1) },
    { timeUnixNano: "abc" },
    { timeUnixNano: ns(-100) },
    { timeUnixNano: ns(-101) },
  ]
  send("metrics", [metric(...bad.map((fields) => ({ ...point, asDouble: 123, ...fields })))])
  assert.equal(snapshot().samples[0].value, 1.75)
  t.mock.timers.tick(901)
  assert.deepEqual(snapshot().samples, [])
})

test("logs can arrive before spans and retain sub-millisecond span duration", (t) => {
  const { send, snapshot } = setup(t)
  send("logs", [{ ...log, spanId: log.spanId.toLowerCase() }])
  assert.deepEqual(snapshot().spans, [])
  send("traces", [{ ...span, startTimeUnixNano: String(BigInt(ns()) - 125_000n) }])
  const record = snapshot().spans[0]
  assert.equal(record.durationMs, 0.125)
  assert.equal(record.traceId, ids.traceId.toLowerCase())
  assert.equal(record.parentSpanId, span.parentSpanId.toLowerCase())
  assert.equal(record.log.message, "complete")
  record.log.message = "edited"
  assert.equal(snapshot().spans[0].log.message, "complete")
  t.mock.timers.tick(1000)
  assert.equal(snapshot().spans[0].log, undefined)
  t.mock.timers.tick(1)
  assert.deepEqual(snapshot().spans, [])
})

test("a log must match the instance and both IDs", (t) => {
  const { send, snapshot } = setup(t)
  send("traces", [span])
  send("logs", [log], { "service.instance.id": "another" })
  send("logs", [
    { ...log, traceId: "8".repeat(32) },
    { ...log, spanId: "7".repeat(16) },
  ])
  assert.equal(snapshot().spans[0].log, undefined)
  send("logs", [
    { ...log, timeUnixNano: "0", observedTimeUnixNano: ns(), body: { stringValue: "new" } },
    log,
  ])
  assert.equal(snapshot().spans[0].log.message, "new")
})

test("invalid spans are ignored and only the newest 32 spans survive per route", (t) => {
  const { send, snapshot } = setup(t)
  send("traces", [
    null,
    { ...span, name: "wrong" },
    { ...span, traceId: "0".repeat(32) },
    { ...span, spanId: "abc" },
    { ...span, startTimeUnixNano: ns(20) },
    { ...span, endTimeUnixNano: ns(1) },
    { ...span, startTimeUnixNano: ns(-2000), endTimeUnixNano: ns(-1001) },
  ])
  assert.deepEqual(snapshot().spans, [])
  send(
    "traces",
    Array.from({ length: 50 }, (_, i) => ({
      ...span,
      startTimeUnixNano: ns(-100),
      endTimeUnixNano: ns(-i),
      spanId: (i + 1).toString(16).padStart(16, "0"),
    })),
  )
  assert.equal(snapshot().spans.length, 32)
  assert.equal(snapshot().spans.at(-1).endedAt, now - 31)
})

test("invalid configuration and malformed envelopes fail early", () => {
  assert.throws(() => createOtlpStore([route, route]), /Duplicate/)
  assert.throws(() => createOtlpStore([route], 0), /window/)
  assert.throws(() => createOtlpStore([{ ...route, resource: {} }]), /service name/)
  assert.throws(
    () => createOtlpStore([{ ...route, attributes: { worker: 2 } }]),
    /routes\[0\].attributes/,
  )
  const store = createOtlpStore([route])
  assert.throws(() => store.ingest("events", {}), /Unknown OTLP signal/)
  for (const payload of [null, 1, [], { resourceMetrics: {} }]) {
    assert.throws(() => store.ingest("metrics", payload), /Invalid/)
  }

  store.ingest("traces", { extra: "unknown" })
  assert.deepEqual(store.snapshot(), { samples: [], spans: [] })
})

test("trace inspection filters IDs, sorts by start and returns detached evidence", (t) => {
  const { send, trace, snapshot, clear } = setup(t)
  send("metrics", [metric(point)])
  send("traces", [
    span,
    { ...span, spanId: span.parentSpanId, startTimeUnixNano: ns(-10) },
    { ...span, traceId: "8".repeat(32) },
  ])
  send("logs", [log])
  const records = trace(ids.traceId)
  assert.deepEqual(
    records.map((s) => s.spanId),
    [span.parentSpanId.toLowerCase(), span.spanId.toLowerCase()],
  )
  records[1].log.message = "changed"
  assert.equal(trace(ids.traceId.toLowerCase())[1].log.message, "complete")
  assert.deepEqual(trace("unknown"), [])
  clear()
  assert.deepEqual(snapshot(), { samples: [], spans: [] })
  send("traces", [span])
  assert.equal(trace(ids.traceId)[0].log, undefined)
  t.mock.timers.tick(1001)
  assert.deepEqual(trace(ids.traceId), [])
})

test("monotonic rates respect delta intervals, replica identity and resets", (t) => {
  const { send, snapshot, clear } = setup(t, [{ ...route, statistic: "rate" }])

  function counter(ms, n, replica = "a", aggregationTemporality = 2) {
    send(
      "metrics",
      [
        {
          name: "duration",
          unit: "ms",
          sum: {
            isMonotonic: true,
            aggregationTemporality,
            dataPoints: [
              { ...point, timeUnixNano: ns(ms), startTimeUnixNano: ns(-1000), asDouble: n },
            ],
          },
        },
      ],
      { "service.instance.id": replica },
    )
  }

  counter(-950, 4)
  counter(-900, 12, "b")
  assert.equal(snapshot().samples.length, 0)
  counter(-450, 9)
  assert.equal(snapshot().samples[0].value, 10)
  counter(-400, 2)
  assert.equal(snapshot().samples[0].observedAt, now - 450)

  // A late sample must not replace the first reading after the reset.
  counter(-440, 21)
  counter(-200, 5)
  assert.equal(snapshot().samples[0].value, 15)

  clear()
  counter(-500, 2, "a", 1)
  assert.deepEqual(snapshot().samples, [
    { key: route.key, observedAt: now - 500, value: 4, unit: "ms/s" },
  ])
})

test("histogram quantiles reject malformed buckets and unknown upper bounds", (t) => {
  const { send, snapshot, clear } = setup(t, [{ ...route, statistic: "p95" }])

  function buckets(counts, max) {
    send("metrics", [
      {
        name: "duration",
        unit: "ms",
        histogram: {
          dataPoints: [
            {
              attributes: point.attributes,
              timeUnixNano: ns(),
              explicitBounds: [10, 20],
              bucketCounts: counts,
              max,
              count: "100",
            },
          ],
        },
      },
    ])
  }

  buckets([1, 2, 3])
  buckets([10, 80, 10])
  assert.deepEqual(snapshot().samples, [])
  buckets(["90", "5", "5"])
  assert.equal(snapshot().samples[0].value, 20)

  clear()
  buckets([10, 80, 10], 18)
  assert.deepEqual(snapshot().samples, [])
  buckets([10, 80, 10], 43)
  assert.equal(snapshot().samples[0].value, 43)
})

test("the archive persists a late log, filters and rewinds", async (t) => {
  const { openHistory } = await import("@relay/otlp/sqlite")
  const { replay, waterfall } = await import("@relay/otlp")
  const { mkdtempSync, rmSync } = await import("node:fs")
  const dir = mkdtempSync((await import("node:os")).tmpdir() + "/relay-")
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const { send, history } = setup(t)
  const range = { from: now - 1000, to: now }
  const archive = openHistory(dir + "/data")
  send("metrics", [metric({ ...point, timeUnixNano: ns(-100) }, point)])
  send("traces", [{ ...span, endTimeUnixNano: ns(-2) }])
  archive.append(history(range))
  send("logs", [log])
  archive.append(history(range))
  archive.close()
  const other = openHistory(dir + "/data")
  try {
    const data = await other.query({ ...range, text: "COMPL", severity: "INFO" })
    assert.equal(data.samples.length, 2)
    assert.equal(data.spans[0].log.message, "complete")
    assert.equal(replay(data, now - 2).spans[0].log, undefined)
    assert.equal(replay(data, now - 2).samples[0].observedAt, now - 100)
    assert.equal(waterfall(data.spans)[0].width, 1)
    other.prune(now + 1)
    assert.deepEqual(await other.query(range), { samples: [], spans: [] })
  } finally {
    other.close()
  }
})

test("discover calls across trace exports without crossing environments", async () => {
  const { discoverServices } = await import("@relay/otlp")

  function trace(service, record, env = "prod") {
    return {
      resourceSpans: [
        {
          resource: {
            attributes: attributes({ "service.name": service, "deployment.environment.name": env }),
          },
          scopeSpans: [{ spans: [record] }],
        },
      ],
    }
  }

  const child = trace("worker", span)
  const parent = { ...span, spanId: span.parentSpanId }
  assert.equal(discoverServices(child, trace("gateway", parent, "test")).edges.length, 0)
  const graph = discoverServices(child, trace("gateway", parent))
  assert.equal(graph.edges.length, 1)
  assert.equal(graph.edges[0].to, "prod/worker")
})
