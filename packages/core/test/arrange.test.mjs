import { test } from "node:test"
import assert from "node:assert/strict"
import { arrangeDiagram } from "@relay/core"

function graph(ids, paths) {
  return {
    id: "map",
    title: "System",
    nodes: ids.map((id) => ({ id, label: id, symbol: "service" })),
    edges: paths.map(([from, to], i) => ({ id: "e" + i, from, to })),
  }
}

test("a fork and join center their common endpoints and leave the input untouched", () => {
  const input = graph(["a", "b", "c", "d"], ["ab", "ac", "bd", "cd"])
  const output = arrangeDiagram(input)
  assert.deepEqual(
    output.nodes.map((n) => n.at),
    [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 1],
    ],
  )
  assert.equal(input.nodes[0].at, undefined)
  const reversed = arrangeDiagram({ ...input, edges: [...input.edges].reverse() })
  assert.deepEqual(reversed.nodes, output.nodes)
  assert.ok(Object.isFrozen(output.nodes[0].at))
  assert.deepEqual(arrangeDiagram(output), output)
  assert.deepEqual(
    arrangeDiagram(input, "vertical").nodes.map((n) => n.at),
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [0, 2],
    ],
  )
})

test("manual positions reserve cells even for nodes later in the input", () => {
  const input = graph(["a", "b", "c"], ["ac"])
  input.nodes[1].at = [0, 0]
  assert.deepEqual(
    arrangeDiagram(input).nodes.map((n) => n.at),
    [
      [0, 1],
      [0, 0],
      [1, 0],
    ],
  )
  input.nodes[2].at = [0, 0]
  assert.throws(() => arrangeDiagram(input), { path: "nodes[2].at" })
})

test("parallel links, retries, loops and disconnected nodes keep their identities", () => {
  const input = graph(["a", "b", "c", "d", "e"], ["ab", "ab", "bc", "cb", "cc", "dd"])
  const output = arrangeDiagram(input)
  assert.deepEqual(output.edges, input.edges)
  assert.deepEqual(output, arrangeDiagram(input))
  assert.equal(new Set(output.nodes.map((n) => n.at.join())).size, 5)
  assert.throws(() => arrangeDiagram(graph(["a"], ["ab"])), { path: "edges[0].to" })
})
