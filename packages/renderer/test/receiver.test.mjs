import { test } from "node:test"
import { once } from "node:events"
import assert from "node:assert/strict"
import { exampleServer } from "../examples/server.mjs"
import { sendRequest } from "../examples/send.mjs"

async function start(t, otel) {
  const server = exampleServer({ otel }).listen(0, "127.0.0.1")
  await once(server, "listening")
  t.after(() => server.close())
  return "http://127.0.0.1:" + server.address().port
}

test("the simulation server does not expose telemetry endpoints", async (t) => {
  const url = await start(t, false)
  for (const path of ["/otel", "/snapshot", "/v1/logs", "/v1/metrics", "/v1/traces"]) {
    assert.equal((await fetch(url + path)).status, 404)
  }
})

test("accept only bounded local OTLP JSON exports", async (t) => {
  const url = await start(t, true)
  const post = (body, headers = {}) =>
    fetch(url + "/v1/logs", {
      method: "POST",
      body,
      headers: { "Content-Type": "application/json", ...headers },
    })
  assert.equal((await post("{}", { "Content-Type": "application/x-protobuf" })).status, 415)
  assert.equal((await post("{}", { "Content-Encoding": "gzip" })).status, 415)
  assert.equal((await post("{}", { Origin: "https://example.com" })).status, 403)
  assert.equal((await post("[")).status, 400)
  assert.equal((await post(" ".repeat(1024 * 1024 + 1))).status, 413)
  assert.equal((await fetch(url + "/v1/logs")).status, 405)
  const response = await post("{}", { "Content-Type": "application/json; charset=utf-8" })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {})
})

test("the OpenTelemetry SDK exports one request across two services", async (t) => {
  const url = await start(t, true)
  const id = await sendRequest(url)
  const { samples, spans } = await (await fetch(url + "/snapshot")).json()
  assert.equal(samples.length, 5)
  assert.equal(spans.length, 5)
  assert.ok(spans.every((span) => span.traceId === id && span.log?.message))
  const byKey = new Map(spans.map((span) => [span.key, span]))
  assert.equal(byKey.get("DC-01").parentSpanId, byKey.get("GW-01").spanId)
  assert.equal(byKey.get("EXT-01").parentSpanId, byKey.get("GW-01").spanId)
  for (const worker of ["DC-A", "DC-B"]) {
    assert.equal(byKey.get(worker).parentSpanId, byKey.get("DC-01").spanId)
  }
})
