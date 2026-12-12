import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { unzipSync } from "fflate"
import { renderSvg, symbols } from "@relay/renderer"

const entry = fileURLToPath(new URL("../bin/relay.mjs", import.meta.url))
const fixture = readFileSync(
  new URL("../skill/assets/checkout.relay.json", import.meta.url),
  "utf8",
)

function run(args, input = fixture, status = 0, cwd = undefined, cli = entry) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", input, cwd })
  assert.equal(result.status, status, result.stderr)
  assert.equal(status === 0 ? result.stderr : result.stdout, "")
  return status === 0 ? result.stdout : result.stderr
}
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), "relay-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test("stdin, resolved positions and SVG match the SDK", () => {
  const resolved = run(["layout", "-"])
  const project = JSON.parse(resolved)
  assert.equal(run(["layout", "-"], resolved), resolved)
  assert.ok(project.details[0].nodes.every((n) => n.at))
  assert.equal(
    run(["render", "-", "--theme", "manual"]),
    renderSvg(project, { theme: "manual" }) + "\n",
  )
  assert.equal(JSON.parse(run(["validate", "-", "--json"])).diagrams, 2)
  assert.deepEqual(JSON.parse(run(["inspect", "-"])).issues, [])
})

test("catalog and schema match the renderer", () => {
  const schema = JSON.parse(run(["schema"]))
  assert.deepEqual(schema.definitions.node.properties.symbol.enum, Object.keys(symbols))
  assert.equal(JSON.parse(run(["symbols", "--json"])).results.length, Object.keys(symbols).length)
  assert.equal(
    JSON.parse(run(["symbols", "search", "message broker", "--json"])).results[0].id,
    "broker",
  )
})

test("errors identify nested fields and suggest usable symbols", () => {
  function fail(change, path, code) {
    const p = JSON.parse(fixture)
    change(p)
    const issue = JSON.parse(run(["validate", "-", "--json"], JSON.stringify(p), 1)).errors[0]
    assert.equal(issue.code, code)
    assert.equal(issue.path, path)
    return issue
  }
  fail((p) => (p.version = "2.0"), "version", "VERSION")
  fail((p) => (p.nodes[1].typo = "x"), "nodes[1].typo", "SCHEMA")
  fail((p) => (p.layout = { mode: "manual" }), "nodes[0].at", "POSITION")
  fail((p) => (p.details[0].edges[0].to = "unknown"), "details[0].edges[0].to", "DIAGRAM")
  fail((p) => (p.nodes[2].detail = "bad"), "nodes[2].detail", "UNKNOWN_DETAIL")
  fail((p) => delete p.nodes[2].detail, "details[0].id", "UNREACHABLE_VIEW")
  fail((p) => (p.details[0].id = p.id), "details[0].id", "DUPLICATE_VIEW")
  fail((p) => (p.details[0].nodes[2].detail = p.id), "id", "DETAIL_CYCLE")
  const issue = fail(
    (p) => (p.details[0].nodes[0].symbol = "kafka"),
    "details[0].nodes[0].symbol",
    "UNKNOWN_SYMBOL",
  )
  assert.ok(issue.suggestions.includes("broker"))
  assert.equal(JSON.parse(run(["validate", "-", "--json"], "{", 1)).errors[0].code, "INVALID_JSON")
})

test("layout preserves pins and avoids explicit IDs when allocating links", () => {
  const p = JSON.parse(fixture)
  p.layout = { direction: "vertical" }
  p.edges[2].id = "edge-1"
  p.nodes[0].id = p.edges[0].from = "edge-2"
  p.nodes[0].at = [0, 4]
  const resolved = JSON.parse(run(["layout", "-"], JSON.stringify(p)))
  assert.deepEqual(resolved.nodes[0].at, [0, 4])
  assert.equal(resolved.edges[0].id, "edge-3")
  assert.deepEqual(resolved.layout, p.layout)
})

test("inspect reports actual crossings without treating a junction as a crossing", () => {
  const p = JSON.parse(fixture)
  p.nodes = p.nodes.slice(0, 4).map(({ id, label, symbol }, i) => ({
    id,
    label,
    symbol,
    at: [
      [0, 1],
      [2, 1],
      [1, 0],
      [1, 2],
    ][i],
  }))
  p.edges = [p.edges[0], p.edges[2]]
  delete p.details
  const report = JSON.parse(run(["inspect", "-"], JSON.stringify(p)))
  assert.deepEqual(report.issues, [
    { diagram: "checkout", code: "EDGE_CROSSING", edges: ["edge-1", "edge-2"] },
  ])
})

test("render requires an explicit overwrite and protects the input", (t) => {
  const dir = temp(t)
  writeFileSync(join(dir, "source.json"), fixture)
  const args = ["render", "source.json", "--output", "output.svg", "--json"]
  assert.equal(JSON.parse(run(args, "", 0, dir)).output, "output.svg")
  assert.match(run(args, "", 1, dir), /EEXIST/)
  run([...args, "--force"], "", 0, dir)
  assert.match(
    run(["render", "source.json", "--output", "source.json", "--force"], "", 1, dir),
    /overwrite/,
  )
  assert.equal(readFileSync(join(dir, "source.json"), "utf8"), fixture)
})

test("the archive runs in isolation with only Node and its data files", (t) => {
  const dir = temp(t)
  const files = unzipSync(readFileSync(new URL("../../../dist/relay-skill.zip", import.meta.url)))
  assert.match(Buffer.from(files["relay/SKILL.md"]).toString(), /^---\nname: relay\n/)
  const cli = join(dir, "relay.mjs")
  writeFileSync(cli, files["relay/scripts/relay.mjs"])
  const source = files["relay/assets/checkout.relay.json"]
  assert.deepEqual(
    JSON.parse(run(["schema"], "", 0, dir, cli)),
    JSON.parse(Buffer.from(files["relay/assets/relay.schema.json"]).toString()),
  )
  assert.equal(run(["render", "-"], source, 0, dir, cli), run(["render", "-"]))
})

test("inspect reports labels with no free space", () => {
  const p = JSON.parse(fixture)
  p.edges = Array.from({ length: 10 }, (_, i) => ({ from: "WEB", to: "GW", label: "Request " + i }))
  const report = JSON.parse(run(["inspect", "-"], JSON.stringify(p)))
  assert.ok(report.issues.some((issue) => issue.code === "LABEL_COLLISION"))
})
