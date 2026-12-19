import { test } from "node:test"
import assert from "node:assert/strict"
import { connect, defineDiagram, ports, waypoints, connectionKinds } from "@relay/core"
import { renderSvg, inspectDiagram, preparePublication } from "@relay/renderer"
import { layout } from "../dist/layout.js"
import routing from "../../cli/skill/assets/routing.relay.json" with { type: "json" }
import distribution from "../../cli/skill/assets/distribution.relay.json" with { type: "json" }

function grid(patch = {}) {
  const nodes = Array.from({ length: 9 }, (_, i) => ({
    id: String(i),
    label: "Receiver station",
    symbol: "server",
    at: [i % 3, Math.floor(i / 3)],
  }))
  return defineDiagram({
    id: "grid",
    title: "Links",
    nodes,
    edges: [connect("0", patch.to ?? "8", { id: "wire", ...patch })],
  })
}

function side([x, y], [u, v]) {
  return x === u ? (y < v ? "bottom" : "top") : x < u ? "right" : "left"
}

function clears(a, b, x, y) {
  const left = Math.min(a[0], b[0]),
    right = Math.max(a[0], b[0])
  const top = Math.min(a[1], b[1]),
    bottom = Math.max(a[1], b[1])
  return (
    (left >= x + 54 || right <= x - 54 || top >= y + 48 || bottom <= y - 54) &&
    (left >= x + 96 || right <= x - 96 || top >= y + 96 || bottom <= y + 48)
  )
}

test("all port pairs leave and approach the requested sides around a filled grid", () => {
  for (const fromPort of ports) {
    for (const toPort of ports) {
      for (const to of ["0", "1", "2", "3", "4", "5", "6", "7", "8"]) {
        if (to === "0" && fromPort === toPort) {
          assert.throws(() => grid({ fromPort, toPort, to }), /toPort/)
          continue
        }

        const {
          routes: [{ points }],
          width,
          height,
          centers,
        } = layout(grid({ fromPort, toPort, to }))
        assert.equal(side(points[0], points[1]), fromPort)
        assert.equal(side(points.at(-1), points.at(-2)), toPort)
        for (const [i, p] of points.entries()) {
          assert.ok(p[0] >= 0 && p[0] <= width && p[1] >= 56 && p[1] <= height)
          if (!i) {
            continue
          }

          const prev = points[i - 1]
          assert.ok((prev[0] === p[0]) !== (prev[1] === p[1]))
          for (const [x, y] of centers.values()) {
            assert.ok(clears(prev, p, x, y))
          }
        }
      }
    }
  }
})

test("waypoints and connection patterns survive definition, rendering and highlighting", () => {
  const variants = new Set()
  for (const kind of connectionKinds) {
    const diagram = grid({ kind })
    assert.equal(diagram.edges[0].kind, kind)
    const svg = renderSvg(diagram)
    variants.add(svg.slice(svg.indexOf("<g data-edge="), svg.indexOf("<g data-node=")))
  }

  assert.equal(variants.size, connectionKinds.length)
  for (const waypoint of waypoints) {
    const d = grid({ waypoint })
    for (const theme of ["manual", "mission-control"]) {
      const svg = renderSvg(d, { theme, target: "wire" })
      assert.ok(svg.includes('data-waypoint="' + waypoint + '"'))
      assert.ok(!svg.includes("NaN"))
    }
  }

  for (const field of ["kind", "fromPort", "toPort", "waypoint"]) {
    assert.throws(() => grid({ [field]: '"><script>' }), new RegExp(field))
  }

  assert.throws(() => grid({ bundle: "A", kind: "replication" }), /bundle/)
})

test("line jumps cover crossings while a shared delivery keeps a single junction", () => {
  const diagram = defineDiagram(routing)
  assert.deepEqual(inspectDiagram(diagram), [
    { code: "EDGE_CROSSING", edges: ["BUS-ALM", "DEC-DB"] },
  ])
  for (const target of ["BUS-ALM", "DEC-DB", undefined]) {
    const svg = renderSvg(diagram, { target })
    const path = svg.match(/<path d="M[^"]+ C[^"]+" fill="none" stroke="[^"]+" stroke-width="7"/g)
    assert.equal(path?.length, 1)
  }

  const proof = preparePublication(diagram)
  assert.equal(proof.review.lineJumps, 1)
  assert.equal(proof.review.passed, true)
  assert.equal(preparePublication(distribution).review.lineJumps, 0)
})

test("the return channel clears the outgoing channel at publication size", () => {
  for (const profile of ["manual", "monochrome"]) {
    const { svg, review } = preparePublication(distribution, { profile, width: 960 })
    assert.equal(review.passed, true, JSON.stringify(review))
    assert.ok(review.labelPx >= 14)
    assert.ok(svg.includes("S-band") && svg.includes("X-band"))
  }
})

test("report crowded waypoints rather than claiming that a print is ready", () => {
  const diagram = grid({ to: "1", waypoint: "decision" })
  const crowded = defineDiagram({
    ...diagram,
    edges: Array.from({ length: 4 }, (_, i) => ({ ...diagram.edges[0], id: "w" + i })),
  })
  assert.ok(inspectDiagram(crowded).some((i) => i.code === "WAYPOINT_COLLISION"))
  assert.equal(preparePublication(crowded).review.passed, false)
})
