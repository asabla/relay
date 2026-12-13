import assert from "node:assert/strict"
import { test } from "node:test"
import { defineDiagram, DiagramError, parseDiagram } from "@relay/core"

function imagePath() {
  return {
    id: "image-path",
    title: "Image processing",
    nodes: [
      { id: "gateway", label: "Gateway", symbol: "server", at: [0, 0] },
      {
        id: "decoder",
        label: "Decoder",
        symbol: "processor",
        at: [1, 0],
        detail: "frame-decoder",
        description: "Convert compressed frames into image tiles.",
      },
      { id: "archive", label: "Archive", symbol: "storage", at: [2, 0] },
    ],
    edges: [
      { id: "frames", from: "gateway", to: "decoder", label: "gRPC" },
      { id: "tiles", from: "decoder", to: "archive", label: "S3" },
    ],
  }
}

test("the image path round-trips as plain data without a renderer or telemetry", () => {
  const diagram = defineDiagram(imagePath())
  assert.deepEqual(diagram, imagePath())
  assert.deepEqual(parseDiagram(JSON.parse(JSON.stringify(diagram))), diagram)
})

test("a standalone component can use a custom symbol and no edges", () => {
  const input = {
    id: "frame-decoder",
    title: "Frame decoder",
    nodes: [{ id: "worker", label: "Worker", symbol: "custom.dsp", at: [0, 0] }],
    edges: [],
  }
  assert.deepEqual(defineDiagram(input), input)
})

test("two workers can share a label and send frames to the same writer", () => {
  const input = imagePath()
  input.nodes[0].label = input.nodes[1].label = "Worker"
  input.edges[0].to = "archive"
  delete input.edges[0].label
  assert.deepEqual(defineDiagram(input), input)
})

test("the result is independent of the caller and cannot be mutated", () => {
  const input = imagePath()
  const diagram = defineDiagram(input)
  input.nodes[0].at[0] = 12
  input.nodes[1].label = "Changed"
  input.edges.pop()
  assert.deepEqual(diagram, imagePath())
  for (const item of [
    diagram,
    diagram.nodes,
    diagram.nodes[0],
    diagram.nodes[0].at,
    diagram.edges,
    diagram.edges[0],
  ]) {
    assert.ok(Object.isFrozen(item))
  }
})

test("IDs that match JavaScript property names resolve as ordinary node IDs", () => {
  const input = imagePath()
  input.nodes[0].id = input.edges[0].from = "__proto__"
  assert.deepEqual(defineDiagram(input), input)
})

function expectError(input, path, diagramId) {
  assert.throws(
    () => parseDiagram(input),
    (error) => {
      assert.ok(error instanceof DiagramError)
      assert.equal(error.diagramId, diagramId)
      assert.equal(error.path, path)
      assert.ok(error.message.includes(path))
      assert.ok(error.message.includes(diagramId ?? "<unknown>"))
      return true
    },
  )
}

test("validation reports malformed input even without a diagram ID", () => {
  for (const value of [null, [], false, "image-path"]) {
    expectError(value, "$")
  }

  for (const id of [null, undefined, " ", 42]) {
    expectError({ id }, "id")
  }
})

for (const [reason, path, change] of [
  [
    "blank title",
    "title",
    (d) => {
      d.title = " "
    },
  ],
  [
    "missing nodes",
    "nodes",
    (d) => {
      delete d.nodes
    },
  ],
  [
    "invalid edge list",
    "edges",
    (d) => {
      d.edges = {}
    },
  ],
  [
    "sparse node list",
    "nodes[0]",
    (d) => {
      delete d.nodes[0]
    },
  ],
  [
    "null edge",
    "edges[0]",
    (d) => {
      d.edges[0] = null
    },
  ],
  [
    "empty node ID",
    "nodes[0].id",
    (d) => {
      d.nodes[0].id = ""
    },
  ],
  [
    "missing node label",
    "nodes[0].label",
    (d) => {
      delete d.nodes[0].label
    },
  ],
  [
    "blank symbol",
    "nodes[2].symbol",
    (d) => {
      d.nodes[2].symbol = " "
    },
  ],
  [
    "invalid detail",
    "nodes[1].detail",
    (d) => {
      d.nodes[1].detail = 4
    },
  ],
  [
    "invalid description",
    "nodes[1].description",
    (d) => {
      d.nodes[1].description = {}
    },
  ],
  [
    "invalid protocol",
    "edges[0].label",
    (d) => {
      d.edges[0].label = null
    },
  ],
  [
    "duplicate nodes",
    "nodes[1].id",
    (d) => {
      d.nodes[1].id = "gateway"
    },
  ],
  [
    "duplicate edges",
    "edges[1].id",
    (d) => {
      d.edges[1].id = "frames"
    },
  ],
  [
    "shared node and edge ID",
    "edges[0].id",
    (d) => {
      d.edges[0].id = "archive"
    },
  ],
  [
    "missing source",
    "edges[0].from",
    (d) => {
      delete d.edges[0].from
    },
  ],
  [
    "unknown destination",
    "edges[0].to",
    (d) => {
      d.edges[0].to = "missing"
    },
  ],
  [
    "edge as endpoint",
    "edges[1].from",
    (d) => {
      d.edges[1].from = "frames"
    },
  ],
]) {
  test(`rejects ${reason} at ${path}`, () => {
    const input = imagePath()
    change(input)
    expectError(input, path, input.id)
  })
}

test("rejects malformed or out-of-range grid coordinates", () => {
  const input = imagePath()
  for (const at of [undefined, null, [], [1], [1, 2, 3], "1,2"]) {
    input.nodes[0].at = at
    expectError(input, "nodes[0].at", input.id)
  }

  for (const n of [-1, 0.1, NaN, Infinity, 2 ** 53, "0", null]) {
    input.nodes[0].at = [n, 0]
    expectError(input, "nodes[0].at[0]", input.id)
    input.nodes[0].at = [0, n]
    expectError(input, "nodes[0].at[1]", input.id)
  }
})

test("typed definitions still check references at runtime", () => {
  const input = imagePath()
  input.edges[0].to = "unknown"
  assert.throws(() => defineDiagram(input), {
    name: "DiagramError",
    diagramId: "image-path",
    path: "edges[0].to",
    message: /unknown node "unknown"/,
  })
})

test("only model fields become part of the frozen diagram", () => {
  const input = imagePath()
  input.telemetry = { latency: 482 }
  input.nodes[0].selected = true
  input.edges[0].color = "green"
  assert.deepEqual(parseDiagram(input), imagePath())
})
