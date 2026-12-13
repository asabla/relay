import test from "node:test"
import assert from "node:assert/strict"
import { arrangeDiagram } from "@relay/core"
import { renderSvg, inspectDiagram } from "@relay/renderer"
import { layout } from "../dist/layout.js"

function grid(size) {
  const nodes = Array.from({ length: size }, (_, i) => ({
    id: "N" + i,
    label: "Service " + i,
    zone: "Zone " + (i % 5),
    symbol: "server",
  }))
  const edges = nodes
    .slice(5)
    .map(({ id }, i) => ({ id: "E" + i, from: "N" + i, to: id, label: "HTTP" }))
  return { id: "net", title: "Network", nodes, edges }
}

for (const size of [10, 50, 100, 500]) {
  test("automatic routing and stable placement at " + size + " services", () => {
    const input = grid(size),
      diagram = arrangeDiagram(input)
    const next = arrangeDiagram(grid(size + 1), "horizontal", diagram)
    assert.deepEqual(next.nodes.slice(0, size), diagram.nodes)
    const { bands, centers, routes } = layout(diagram)
    assert.equal(bands.length, 5)
    assert.equal(new Set([...centers.values()].map(String)).size, size)
    assert.deepEqual(inspectDiagram(diagram), [])
    for (const { points } of routes) {
      for (const [i, [x, y]] of points.entries()) {
        if (i) {
          assert.ok(x === points[i - 1][0] || y === points[i - 1][1])
        }
      }
    }

    assert.equal(renderSvg(diagram).match(/data-node=/g).length, size)
  })
}

test("zones respect explicit positions and escape supplied captions", () => {
  const source = grid(3)
  source.nodes.forEach((n, i) => {
    n.at = [i, 0]
    n.zone = i === 1 ? "external" : "A < B"
  })
  const svg = renderSvg(arrangeDiagram(source))
  assert.equal(svg.match(/data-zone="A &lt; B"/g).length, 2)
})

test("instruments and drawings are portable and reject active content", async () => {
  const { renderInstrument, dependencies } = await import("@relay/renderer")
  const data = {
    label: "<LOAD>",
    min: 0,
    max: 100,
    values: [0, 1, 77],
    warningAbove: 50,
    plot: () => "M0 5H100",
  }
  for (const kind of [
    "digital",
    "dial",
    "scope",
    "strip",
    "sparkline",
    "warning",
    "lamp",
    "segments",
    "custom",
  ]) {
    for (const theme of ["manual", "mission-control"]) {
      const svg = renderInstrument({ ...data, kind, theme })
      assert.match(svg, /&lt;LOAD&gt; · Warning · 77/)
      assert.doesNotMatch(svg, /NaN|undefined|<script/)
    }
  }

  assert.throws(() => renderInstrument({ ...data, kind: "custom", plot: () => '"><script>' }))
  const d = grid(10)
  d.nodes[0].description = "<hello>"
  d.edges.push({ id: "reverse", from: "N5", to: "N0" })
  const diagram = arrangeDiagram(d)
  assert.equal(dependencies(diagram, "N5", "upstream").nodes.length, 2)
  const svg = renderSvg(diagram, { glyphs: { server: { outline: "M-30 0H30" } }, notes: true })
  assert.match(svg, /M-30 0H30/)
  assert.match(svg, /data-note="N0"[\s\S]*&lt;hello&gt;/)
  assert.throws(() => renderSvg(diagram, { glyphs: { server: { outline: '" onload="alert(1)' } } }))
})

test("intersecting column bends use separate vertical lanes", () => {
  const diagram = arrangeDiagram({
    id: "branches",
    title: "Branches",
    nodes: [
      [0, 0],
      [1, 2],
      [0, 2],
      [1, 0],
    ].map((at, i) => ({ id: String(i), label: "S" + i, symbol: "server", at })),
    edges: [
      { id: "down", from: "0", to: "1" },
      { id: "up", from: "2", to: "3" },
    ],
  })
  const { routes } = layout(diagram)
  assert.notEqual(routes[0].points[1][0], routes[1].points[1][0])
})

test("trend plots preserve time gaps and include the warning limit", async () => {
  const { renderInstrument } = await import("@relay/renderer")
  const data = {
    kind: "scope",
    label: "Latency",
    values: [0, 50, 100],
    times: [1000, 1100, 2000],
    unit: "ms",
    min: 0,
    max: 100,
    warningAbove: 80,
  }
  const svg = renderInstrument(data)
  assert.match(svg, /points="14,92 35.6,68 230,44"/)
  assert.match(svg, /Limit 80 ms/)
  assert.match(svg, /Warning · 100 ms/)
  for (const times of [
    [1, 2],
    [0, 2, 1],
    [1, NaN, 3],
  ]) {
    assert.throws(() => renderInstrument({ ...data, times }), RangeError)
  }

  assert.doesNotMatch(renderInstrument({ ...data, times: [0, 0, 0] }), /NaN|Infinity/)
})
