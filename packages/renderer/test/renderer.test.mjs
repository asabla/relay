import assert from "node:assert/strict"
import { test } from "node:test"
import { defineDiagram, DiagramError } from "@relay/core"
import { neighborhood, renderSvg } from "@relay/renderer"
import { layout } from "../dist/layout.js"
import { telemetry } from "../examples/telemetry.mjs"
import { placeLabels } from "../dist/labels.js"

function diagram(positions, connections = []) {
  return defineDiagram({
    id: "station",
    title: "Ground station",
    nodes: positions.map((at, i) => ({
      id: String(i),
      label: "Unit " + i,
      at,
      symbol: "server",
    })),
    edges: connections.map(([from, to, label], i) => ({
      id: "e" + i,
      from: String(from),
      to: String(to),
      label,
    })),
  })
}

test("renders a deterministic, self-contained diagram in both themes", () => {
  const d = diagram(
    [
      [0, 0],
      [1, 0],
    ],
    [[0, 1, "gRPC"]],
  )
  const wide = diagram(
    [
      [0, 0],
      [2, 0],
    ],
    [[0, 1, "gRPC"]],
  )
  assert.match(renderSvg(wide), /2 NODES +\/ +1 LINK</)
  const dark = renderSvg(d)
  const paper = renderSvg(d, { theme: "manual" })
  assert.equal(dark, renderSvg(structuredClone(d), { theme: "mission-control" }))
  assert.notEqual(dark, paper)
  assert.equal(dark.replaceAll(/#[a-f0-9]{6}/g, ""), paper.replaceAll(/#[a-f0-9]{6}/g, ""))
  for (const svg of [dark, paper]) {
    assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/)
    assert.match(svg, /<title>Ground station<\/title>/)
    assert.match(svg, /<desc>.*0 → 1 \(gRPC\).*<\/desc>/)
    assert.match(svg, />gRPC<\/text>/)
    assert.match(svg, /data-node="1"/)
    assert.match(svg, /data-edge="e0"/)
    assert.doesNotMatch(svg, /NODES/)
    assert.doesNotMatch(svg, /<script|href=|url\(|var\(|undefined|NaN|Infinity/)
  }
})

test("validates plain inputs and rejects two nodes in the same grid cell", () => {
  assert.throws(() => renderSvg({ id: "network" }), DiagramError)
  assert.throws(
    () =>
      renderSvg(
        diagram([
          [2, 1],
          [2, 1],
        ]),
      ),
    { diagramId: "station", path: "nodes[1].at" },
  )
  assert.throws(() => renderSvg(diagram([]), { theme: "constructor" }), TypeError)
  assert.throws(() => renderSvg(diagram([[Number.MAX_SAFE_INTEGER, 0]])), DiagramError)
})

test("handles empty and sparse grids without enumerating vacant cells", () => {
  assert.match(renderSvg(diagram([])), /<desc>station<\/desc>/)
  assert.ok(renderSvg(diagram([[99999, 0]])).length < 20000)
})

test("escapes all text and replaces characters that XML cannot represent", () => {
  const value = "\"<script>&'\u0000\ud800𐐀"
  const escaped = "&quot;&lt;script&gt;&amp;&apos;��𐐀"
  const svg = renderSvg({
    id: value,
    title: value,
    nodes: [{ id: value, label: value, description: value, symbol: value, at: [0, 0] }],
    edges: [{ id: "edge" + value, from: value, to: value, label: value }],
  })
  assert.ok(svg.includes(`data-diagram="${escaped}"`))
  assert.ok(svg.includes(`data-node="${escaped}"`))
  assert.ok(svg.includes(`data-edge="edge${escaped}"`))
  assert.ok(svg.includes(`>${escaped}</text>`))
  assert.doesNotMatch(svg, /<script|\u0000/)
})

test("uses distinct symbols and a neutral fallback for unregistered names", () => {
  const drawings = [
    "antenna",
    "processor",
    "storage",
    "server",
    "queue",
    "monitor",
    "external",
    "unknown",
    "__proto__",
  ].map((symbol) =>
    renderSvg({ ...diagram([]), nodes: [{ id: "n", label: "N", at: [0, 0], symbol }] }),
  )
  assert.equal(new Set(drawings).size, 8)
  assert.equal(drawings[7], drawings[8])
})

test("detours around intervening components in either direction", () => {
  for (const positions of [
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    [
      [0, 0],
      [0, 1],
      [0, 2],
    ],
  ]) {
    for (const edge of [
      [0, 2],
      [2, 0],
    ]) {
      const { routes, centers } = layout(diagram(positions, [edge]))
      const [cx, cy] = centers.get("1")
      const points = routes[0].points
      assert.ok(points.length > 2)
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1]
        const [u, v] = points[i]
        assert.ok(x === u || y === v)
        assert.ok(
          Math.max(x, u) < cx - 55 ||
            Math.min(x, u) > cx + 55 ||
            Math.max(y, v) < cy - 55 ||
            Math.min(y, v) > cy + 96,
        )
      }
    }
  }
})

test("keeps arrowheads pointing at the receiver", () => {
  for (const [to, angle] of [
    [[2, 1], 0],
    [[0, 1], 180],
    [[1, 2], 90],
    [[1, 0], -90],
  ]) {
    const svg = renderSvg(diagram([[1, 1], to], [[0, 1]]))
    assert.ok(svg.includes(`rotate(${angle})`))
  }
})

test("keeps separate paths for a loop, parallel edges and the return link", () => {
  const d = diagram(
    [
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0, "loop"],
      [0, 1, "GET"],
      [0, 1, "PUT"],
      [1, 0, "reply"],
    ],
  )
  const { routes } = layout(d)
  const starts = routes.map(({ points }) => points[0].join(","))
  assert.equal(new Set(starts.slice(1)).size, 3)
  assert.notDeepEqual(routes[0].points[0], routes[0].points.at(-1))
  assert.match(renderSvg(d), />loop<\/text>/)
})

test("the two gateway protocols appear on separate branches", () => {
  const d = diagram(
    [
      [0, 1],
      [1, 0],
      [1, 2],
    ],
    [
      [0, 1, "gRPC"],
      [0, 2, "NATS"],
    ],
  )
  const { routes, centers, halfWidth, width, height } = layout(d)
  const [grpc, nats] = placeLabels(routes, centers, halfWidth, width, height)
  assert.equal(grpc.text, "gRPC")
  assert.equal(nats.text, "NATS")
  assert.ok(grpc.y < centers.get("0")[1])
  assert.ok(nats.y > centers.get("0")[1])
})

test("the catalog lists each symbol once and keeps its groups immutable", async () => {
  const { symbols, symbolGroups } = await import("@relay/renderer")
  assert.ok(Object.isFrozen(symbolGroups))
  for (const ids of Object.values(symbolGroups)) {
    assert.ok(Object.isFrozen(ids) && ids.length > 0)
  }

  assert.deepEqual(Object.values(symbolGroups).flat().sort(), Object.keys(symbols).sort())
  assert.equal(new Set(Object.values(symbols)).size, Object.keys(symbols).length)
})

test("the public symbol catalog and both render paths share the same vector artwork", async () => {
  const { symbols, renderSymbol, isSymbolName } = await import("@relay/renderer")
  assert.ok(Object.isFrozen(symbols))
  for (const invalid of ["__proto__", "constructor", "", 0, null, ["server"]]) {
    assert.equal(isSymbolName(invalid), false)
    assert.throws(() => renderSymbol(invalid), RangeError)
  }

  assert.throws(() => renderSymbol("server", { theme: "constructor" }), TypeError)
  for (const theme of ["manual", "mission-control"]) {
    const fallback = renderSvg(
      {
        ...diagram([]),
        nodes: [{ id: "n", label: "N", at: [0, 0], symbol: "unknown" }],
      },
      { theme },
    )
    const seen = new Set()
    for (const [symbol, title] of Object.entries(symbols)) {
      assert.ok(isSymbolName(symbol))
      const svg = renderSymbol(symbol, { theme })
      assert.ok(svg.includes("<title>" + title + "</title>"))
      assert.doesNotMatch(svg, /<script|href=|url\(|undefined|NaN|Infinity/)
      const artwork = svg.slice(svg.indexOf("<g "), svg.indexOf("</svg>")).trim()
      assert.ok(!seen.has(artwork) && !fallback.includes(artwork), symbol)
      seen.add(artwork)
      const node = { id: "n", label: title, at: [0, 0], symbol }
      assert.ok(renderSvg({ ...diagram([]), nodes: [node] }, { theme }).includes(artwork))
    }
  }
})

test("the span label clears the vertical branches of the collector", () => {
  const { routes, centers, halfWidth, width, height } = layout(telemetry)
  const labels = placeLabels(routes, centers, halfWidth, width, height)
  const span = labels.find((label) => label.id === "traces")
  assert.equal(span.text, "Span")
  for (const route of routes.filter((r) => ["metrics", "logs"].includes(r.edge.id))) {
    const turn = route.points[1]
    assert.ok(Math.abs(turn[0] - span.x) > 22)
  }
})

test("SVG highlights exactly the selected neighbors in both themes", () => {
  const d = diagram(
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    [
      [0, 1, "Read"],
      [0, 1, "Write"],
      [1, 2, "Write"],
    ],
  )
  assert.deepEqual(
    neighborhood(d, "e0").nodes.map((n) => n.id),
    ["0", "1"],
  )
  assert.deepEqual(
    neighborhood(d, "0").edges.map((e) => e.id),
    ["e0", "e1"],
  )
  assert.throws(() => renderSvg(d, { target: "missing" }), RangeError)
  for (const [theme, ink] of [
    ["manual", "#bc4016"],
    ["mission-control", "#ff7942"],
  ]) {
    const svg = renderSvg(d, { theme, target: "e0" })
    assert.ok(svg.includes('data-edge="e0" fill="' + ink + '"'))
    assert.ok(!svg.includes('data-edge="e1" fill="' + ink + '"'))
    assert.match(svg, /<desc>Highlighted e0\./)
    assert.ok(svg.includes('data-node="2"'))
    assert.doesNotMatch(renderSvg(d, { theme }), /Highlighted/)
  }
})

test("directional drawings follow cycles and stop at unrelated branches", () => {
  const d = diagram(
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [1, 1],
    ],
    [
      [0, 1],
      [1, 2],
      [1, 0],
      [1, 3],
    ],
  )
  const highlighted = (options) =>
    [...renderSvg(d, options).matchAll(/data-edge="(e\d+)" fill="#ff7942"/g)]
      .map((m) => m[1])
      .sort()
  assert.deepEqual(highlighted({ target: "2" }), ["e1"])
  assert.deepEqual(highlighted({ target: "2", direction: "upstream" }), ["e0", "e1", "e2"])
  assert.deepEqual(highlighted({ target: "e1", direction: "upstream" }), ["e0", "e1", "e2"])
  assert.deepEqual(highlighted({ target: "e1", direction: "downstream" }), ["e1"])
  assert.deepEqual(highlighted({ target: "0", direction: "downstream" }), ["e0", "e1", "e2", "e3"])
  assert.throws(() => renderSvg(d, { direction: "upstream" }), /requires a target/)
  assert.throws(() => renderSvg(d, { target: "0", direction: "both" }), /upstream or downstream/)
  assert.throws(
    () => renderSvg(d, { target: "missing", direction: "downstream" }),
    /Unknown target/,
  )
})

test("a drawing with notes keeps the diagram in place and preserves long and escaped text", () => {
  const d = diagram([[0, 0]])
  assert.equal(renderSvg(d, { notes: true }), renderSvg(d))
  const token = "𝛼".repeat(75)
  const node = {
    ...d.nodes[0],
    id: "A&B",
    label: "<Port>",
    description: "Input & output\n" + token,
  }
  const input = { ...d, nodes: [node] }
  const plain = renderSvg(input)
  const svg = renderSvg(input, { target: node.id, direction: "upstream", notes: true })
  assert.equal(
    svg.match(/data-node=".*?transform="[^"]+"/)[0],
    plain.match(/data-node=".*?transform="[^"]+"/)[0],
  )
  assert.match(svg, /data-direction="upstream"[^]*A&amp;B · &lt;Port&gt;/)
  const notes = svg.split('data-note="A&amp;B"')[1]
  assert.match(notes, />Input &amp; output<\/text>/)
  assert.equal([...notes.matchAll(/>(𝛼+)<\/text>/gu)].map((m) => m[1]).join(""), token)
  assert.doesNotMatch(svg, /<Port>|�/)
})
