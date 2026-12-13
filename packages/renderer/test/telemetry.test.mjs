import assert from "node:assert/strict"
import { test } from "node:test"
import { station } from "../examples/station.mjs"
import { createTelemetry } from "../dist/telemetry.js"

const binding = {
  target: "DC-01",
  key: "decode.p95",
  label: "P95 latency",
  unit: "ms",
  warningAbove: 200,
  staleAfterMs: 30_000,
}
const sample = { key: binding.key, unit: "ms", value: 38, observedAt: 100_000 }

function setup(t, bindings = [binding]) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: sample.observedAt })
  const changes = []
  const telemetry = createTelemetry(station, bindings, (reading) => changes.push({ ...reading }))
  t.after(telemetry.stop)
  return { ...telemetry, changes, reading: telemetry.byTarget.get(binding.target)[0] }
}

test("no sample, zero, threshold, warning, silence and recovery", (t) => {
  const { reading, update } = setup(t)
  assert.equal(reading.state, "unknown")
  assert.equal(reading.value, undefined)
  for (const [value, state] of [
    [0, "nominal"],
    [200, "nominal"],
    [482, "warning"],
  ]) {
    t.mock.timers.tick(1)
    assert.equal(update({ ...sample, value, observedAt: Date.now() }), true)
    assert.equal(reading.state, state)
    assert.equal(reading.value, value)
  }

  t.mock.timers.tick(29_999)
  assert.equal(reading.state, "warning")
  t.mock.timers.tick(1)
  assert.equal(reading.state, "stale")
  assert.equal(reading.value, 482)
  assert.equal(reading.ageSeconds, 30)
  t.mock.timers.tick(1000)
  assert.equal(reading.ageSeconds, 31)
  update({ ...sample, observedAt: Date.now() })
  assert.equal(reading.state, "nominal")
})

test("rejected samples cannot replace or refresh the last value", (t) => {
  const { reading, update, changes } = setup(t)
  update(sample)
  t.mock.timers.tick(29_000)
  for (const invalid of [
    { unit: "s" },
    { key: "missing" },
    { value: NaN },
    { value: Infinity },
    { observedAt: 1 },
    { observedAt: sample.observedAt },
    { observedAt: NaN },
    { observedAt: 1.5 },
    { observedAt: Date.now() + 1 },
    { observedAt: -1 },
  ]) {
    assert.equal(update({ ...sample, value: 500, observedAt: Date.now(), ...invalid }), false)
  }

  assert.equal(changes.length, 1)
  t.mock.timers.tick(1000)
  assert.equal(reading.state, "stale")
  assert.equal(reading.value, 38)
})

test("the time of observation determines age, including data that arrives stale", (t) => {
  const { reading, update } = setup(t)
  update({ ...sample, observedAt: 0 })
  assert.equal(reading.state, "stale")
  assert.equal(reading.ageSeconds, 100)
  update({ ...sample, observedAt: Date.now() - 29_999 })
  assert.equal(reading.state, "nominal")
  t.mock.timers.tick(1)
  assert.equal(reading.state, "stale")
})

test("a fresh identical value postpones expiry without repainting", (t) => {
  const { update, changes } = setup(t)
  update(sample)
  t.mock.timers.tick(15_000)
  update({ ...sample, observedAt: Date.now() })
  t.mock.timers.tick(15_000)
  assert.equal(changes.length, 1)
  t.mock.timers.tick(15_000)
  assert.equal(changes.at(-1).state, "stale")
})

test("a shared signal has independent thresholds and expiry on nodes and edges", (t) => {
  const { reading, byTarget, update } = setup(t, [
    binding,
    { ...binding, target: "frames", warningAbove: 20, staleAfterMs: 1000 },
  ])
  const edge = byTarget.get("frames")[0]
  update(sample)
  assert.equal(edge.state, "warning")
  assert.equal(reading.state, "nominal")
  t.mock.timers.tick(1000)
  assert.equal(edge.state, "stale")
  assert.equal(reading.state, "nominal")
})

test("stopping cancels timers and ignores later samples", (t) => {
  const { update, changes, stop } = setup(t)
  update(sample)
  stop()
  t.mock.timers.tick(30_000)
  assert.equal(update({ ...sample, observedAt: Date.now() }), false)
  assert.equal(changes.length, 1)
})

test("invalid binding definitions identify the offending field", () => {
  for (const [field, value] of [
    ["target", "missing"],
    ["unit", ""],
    ["key", " "],
    ["label", null],
    ["warningAbove", NaN],
    ["scaleMax", Infinity],
    ["scaleMax", 0],
    ["scaleMax", -5],
    ["staleAfterMs", 0],
    ["staleAfterMs", 1.5],
  ]) {
    assert.throws(() => createTelemetry(station, [{ ...binding, [field]: value }], () => {}), {
      name: "DiagramError",
      diagramId: "SYS 01",
      path: "bindings[0]." + field,
    })
  }

  assert.throws(() => createTelemetry(station, [binding, binding], () => {}), /duplicate key/)
  assert.throws(
    () =>
      createTelemetry(station, [binding, { ...binding, target: "frames", unit: "s" }], () => {}),
    /inconsistent units/,
  )
})

test("lower limits and inclusive ranges recover at the boundary", (t) => {
  const { reading, update } = setup(t, [{ ...binding, warningBelow: 10 }])
  for (const [value, state] of [
    [9, "warning"],
    [10, "nominal"],
    [200, "nominal"],
    [201, "warning"],
  ]) {
    t.mock.timers.tick(1)
    update({ ...sample, value, observedAt: Date.now() })
    assert.equal(reading.state, state)
  }

  for (const warningBelow of [NaN, Infinity, 201]) {
    assert.throws(() => createTelemetry(station, [{ ...binding, warningBelow }], () => {}), {
      path: "bindings[0].warningBelow",
    })
  }
})
