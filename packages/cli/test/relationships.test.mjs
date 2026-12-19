import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { broadcast, connect, defineDiagram } from "@relay/core"
import { renderSvg, dependencies } from "@relay/renderer"
import distribution from "../skill/assets/distribution.relay.json" with { type: "json" }

test("two-way channels can be followed in either direction and preserve independent samples", () => {
  const metric = { label: "p95", unit: "ms", values: [20, 34] }
  const link = connect("GS", "RLY", { id: "duplex", direction: "both", metric })
  const diagram = defineDiagram({ ...distribution, edges: [link] })
  metric.values.push(44)
  assert.deepEqual(diagram.edges[0].metric.values, [20, 34])
  assert.ok(Object.isFrozen(diagram.edges[0].metric.values))
  for (const start of ["GS", "RLY", "duplex"]) {
    for (const direction of ["upstream", "downstream"]) {
      const result = dependencies(diagram, start, direction)
      assert.deepEqual(
        result.nodes.map((n) => n.id),
        ["GS", "RLY"],
      )
      assert.deepEqual(
        result.edges.map((e) => e.id),
        ["duplex"],
      )
    }
  }
})

test("invalid metrics, spans and incompatible shared channels fail at the public boundary", () => {
  const link = distribution.edges[3]
  const check = (patch) => defineDiagram({ ...distribution, edges: [{ ...link, ...patch }] })
  for (const values of [[], [Infinity], [NaN], new Array(257).fill(0)]) {
    assert.throws(() => check({ metric: { ...link.metric, values } }), /metric.values/)
  }

  assert.throws(() => check({ span: { traceId: "bad", durationMs: -1 } }), /span/)
  assert.throws(() => check({ direction: "both" }), /bundle/)
  assert.throws(() => check({ kind: "call" }), /bundle/)
  assert.throws(
    () =>
      defineDiagram({ ...distribution, edges: [link, { ...distribution.edges[4], from: "SAT" }] }),
    /bundle/,
  )
  assert.throws(() => broadcast("GS", { event: "X", targets: ["A", "A"] }), TypeError)
})

test("join a shared sender or receiver only when every branch can use the same track", () => {
  const edges = broadcast("RLY", { event: "Frame <ready>", targets: ["ARC", "OPS", "ALM"] })
  const render = (links, nodes = distribution.nodes) =>
    renderSvg(defineDiagram({ ...distribution, nodes, edges: links }))
  for (const links of [edges, edges.map(({ to, from, ...e }) => ({ ...e, to: from, from: to }))]) {
    const svg = render(links)
    assert.equal(svg.match(/data-bundle=/g).length, 1)
    assert.equal(svg.match(/data-edge=/g).length, 3)
    assert.match(svg, /Frame &lt;ready&gt;/)
    const fallback = render(
      links,
      distribution.nodes.map((n) => (n.id === "ALM" ? { ...n, at: [4, 2] } : n)),
    )
    assert.doesNotMatch(fallback, /data-bundle=/)
    assert.equal(fallback.match(/data-edge=/g).length, 3)
  }
})

test("the selected layer exports only its captions and the trace uses recorded durations", () => {
  const diagram = defineDiagram(distribution)
  const map = renderSvg(diagram)
  assert.doesNotMatch(map, /Retain 30 d|184 ms|Archive write/)
  const notes = renderSvg(diagram, { layer: "notes" })
  assert.match(notes, /Retain 30 d/)
  assert.doesNotMatch(notes, /184 ms/)
  assert.match(renderSvg(diagram, { layer: "metrics" }), /! p95 184 ms/)
  const trace = renderSvg(diagram, { traceId: "demo-042" })
  assert.match(trace, /231 ms/)
  assert.doesNotMatch(trace, /184 ms|Archive write/)
  assert.throws(() => renderSvg(diagram, { traceId: "other" }), RangeError)
})

test("CLI edits produce an annotated event and an offline metric on just one delivery", () => {
  const cli = fileURLToPath(new URL("../dist/relay.mjs", import.meta.url))
  const run = (input, ...args) =>
    execFileSync(process.execPath, [cli, ...args], { input, encoding: "utf8" })
  const project = JSON.stringify({ ...distribution, edges: [] })
  const sent = run(
    project,
    "edit",
    "-",
    "broadcast",
    "--id",
    "frame",
    "--from",
    "RLY",
    "--event",
    "Frame ready",
    "--targets",
    "ARC,OPS,ALM",
  )
  const noted = run(
    sent,
    "edit",
    "-",
    "annotate",
    "--id",
    "frame-ARC",
    "--annotation",
    "Retain <30 d",
  )
  const bound = run(
    noted,
    "edit",
    "-",
    "bind",
    "--id",
    "frame-ARC",
    "--metric",
    '{"label":"p95","unit":"ms","values":[24,45]}',
    "--span",
    '{"traceId":"t","durationMs":60}',
  )
  assert.match(run(bound, "render", "-", "--preset", "documentation"), /Retain &lt;30 d/)
  assert.equal(run(bound, "render", "-", "--preset", "operations").match(/p95 45 ms/g).length, 1)
})
