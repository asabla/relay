import { test } from "node:test"
import assert from "node:assert/strict"
import { simulate, scenarios } from "../examples/simulation.mjs"
import { nodes, external } from "../examples/mission.mjs"

test("all scenarios produce complete, correlated traces", () => {
  for (const scenario of scenarios) {
    const run = simulate(scenario)
    const { records, batchCount } = run
    const frameIds = new Set(records.map((s) => s.traceId))
    assert.equal(frameIds.size, batchCount)
    for (const id of frameIds) {
      const spans = records.filter((s) => s.traceId === id)
      assert.equal(new Set(spans.map((s) => s.key)).size, nodes.length)
      assert.equal(new Set(spans.map((s) => s.spanId)).size, spans.length)
      assert.equal(spans.filter((s) => !s.parentSpanId).length, 1)
      for (const span of spans) {
        assert.equal(span.log.observedAt, span.endedAt)
        assert.equal(span.durationMs, span.end - span.start)
        if (!span.parentSpanId) {
          continue
        }

        const parent = spans.find((p) => p.spanId === span.parentSpanId)
        assert.ok(parent && parent.start <= span.start)
        if (external.has(span.key)) {
          assert.match(span.log.message, /returned \d{3}/)
        }
      }
    }

    const end = run.stateAt(run.finish)
    assert.equal(end.waiting, 0)
    assert.equal(end.delivered, batchCount)
    assert.equal(end.latest.size, nodes.length)
  }

  assert.throws(() => simulate("other"), /Unknown scenario/)
})

test("outage retries, HTTP readings and queue depth follow event time", () => {
  const run = simulate("outage")
  const attempts = run.records.filter((s) => s.frame === 2 && s.key === "orbit")
  assert.deepEqual(
    attempts.map((s) => s.log.severity),
    ["ERROR", "ERROR", "INFO"],
  )
  assert.equal(new Set(attempts.map((s) => s.parentSpanId)).size, 1)
  assert.equal(attempts[1].start - attempts[0].end, 220)
  assert.equal(attempts[2].start - attempts[1].end, 440)
  const code = (t) => run.stateAt(t).latest.get("orbit").value
  assert.equal(code(attempts[0].end - 1), 200)
  assert.equal(code(attempts[0].end), 503)
  assert.equal(code(attempts[2].end - 1), 503)
  assert.equal(code(attempts[2].end), 200)
  const incident = run.stateAt(run.incident)
  assert.equal(incident.waiting, 3)
  assert.equal(incident.retries, 1)
  assert.equal(run.stateAt(run.finish).retries, 2)
  const jobs = run.records.filter((s) => s.key === "queue")
  for (const time of run.steps) {
    const state = run.stateAt(time)
    const waiting = jobs.filter((j) => j.start <= time && time < j.end)
    assert.equal(state.waiting, waiting.length)
    assert.ok([...state.latest.values()].every((s) => s.at <= time))
  }

  const receipt = run.records.find((s) => s.key === "sms" && s.frame === 3)
  assert.ok(receipt.end < jobs[2].end)
  assert.deepEqual(run.stateAt(run.incident), incident)
})

test("a slow tile delays the merge while its sibling finishes normally", () => {
  const run = simulate("slow")
  const frame = run.records.filter((s) => s.frame === 2)
  const span = (id) => frame.find((s) => s.key === id)
  assert.equal(span("west").start, span("east").start)
  assert.equal(span("west").parentSpanId, span("east").parentSpanId)
  assert.equal(span("merge").start, span("east").end)
  const { latest, retries } = run.stateAt(run.incident)
  assert.equal(retries, 0)
  assert.equal(latest.get("west").value, 32)
  assert.equal(latest.get("east").value, run.incident - span("east").start)
  assert.equal(latest.get("east").value, 520)
  assert.equal(run.stateAt(run.finish).latest.get("east").value, 38)
  const nominal = simulate("nominal")
  assert.ok(nominal.steps.every((t) => nominal.stateAt(t).waiting === 0))
})

test("every scenario has ordered shortcuts and complete traces for 18 frames", () => {
  for (const scenario of scenarios) {
    const run = simulate(scenario)
    assert.equal(run.batchCount, 18)
    assert.equal(run.cues[0].at, run.baseline)
    assert.equal(run.cues.at(-1).at, run.finish)
    assert.ok(run.cues.some((cue) => cue.at === run.incident))
    for (const [i, cue] of run.cues.entries()) {
      if (i) {
        assert.ok(run.cues[i - 1].at < cue.at)
      }

      const state = run.stateAt(cue.at)
      assert.ok(state.visible.some((s) => s.frame === state.frame && s.key === cue.target))
      if (cue.label === "Drain") {
        assert.ok(state.waiting > 0)
      }
    }
  }
})

test("a burst builds a backlog without an outage, while cascade also blocks the worker", () => {
  const burst = simulate("burst")
  const peak = burst.stateAt(burst.incident)
  assert.equal(peak.waiting, 5)
  assert.equal(peak.retries, 0)
  assert.equal(peak.latest.get("orbit").value, 200)
  const cascade = simulate("cascade")
  const state = (label) => cascade.stateAt(cascade.cues.find((cue) => cue.label === label).at)
  assert.equal(state("Surge").latest.get("orbit").value, 503)
  const late = state("Tile B late")
  assert.equal(late.retries, 2)
  assert.equal(late.latest.get("orbit").value, 200)
  assert.equal(late.latest.get("east").value, 201)
  assert.ok(late.waiting > peak.waiting)
  assert.equal(state("Complete").waiting, 0)
})

test("the issue history uses only elapsed time and completed logs", () => {
  const run = simulate("cascade")
  const failed = run.records.find((record) => record.log.severity === "ERROR")
  const worker = run.records.find((record) => record.key === "east" && record.frame === 4)
  const issues = (at) => run.stateAt(at).issues
  assert.deepEqual(issues(failed.end - 1), [])
  assert.deepEqual(issues(failed.end), [failed])
  assert.ok(!issues(worker.start + 200).includes(worker))
  assert.ok(issues(worker.start + 201).includes(worker))
  assert.ok(issues(run.finish).includes(worker))
  assert.ok(issues(run.finish).includes(failed))
  assert.deepEqual(issues(run.baseline), [])
})
