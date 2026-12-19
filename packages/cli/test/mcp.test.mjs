import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const cli = fileURLToPath(new URL("../../../dist/skill/relay/scripts/relay.mjs", import.meta.url))
const example = fileURLToPath(new URL("../skill/assets/checkout.relay.json", import.meta.url))
const rpc = (method, id, params) => ({ jsonrpc: "2.0", method, id, params })
const init = rpc("initialize", 0, {
  protocolVersion: "2025-11-25",
  capabilities: {},
  clientInfo: { name: "test", version: "1" },
})
const ready = rpc("notifications/initialized")
const list = rpc("tools/list", 1)

function exchange(flags, requests) {
  const input =
    requests.map((r) => (typeof r === "string" ? r : JSON.stringify(r))).join("\n") + "\n"
  const result = spawnSync(process.execPath, [cli, "mcp", ...flags], {
    input,
    encoding: "utf8",
    timeout: 10000,
  })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr, "")
  return result.stdout
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line))
}

function session(flags, ...tools) {
  const calls = tools.map(([name, args], i) =>
    rpc("tools/call", i + 1, { name: "relay_" + name, arguments: args }),
  )
  const messages = exchange(flags, [init, ready, ...calls]).slice(1)
  assert.equal(messages.length, calls.length)
  return messages.map(({ id, result }, i) => {
    assert.equal(id, i + 1)
    const value = JSON.parse(result.content[0].text)
    assert.deepEqual(result.structuredContent, value)
    assert.equal(result.isError, Boolean(value.error))
    return value
  })
}

test("stdio recovers from malformed messages, negotiates once and omits disabled writes", () => {
  const messages = exchange(
    [],
    [
      "{",
      null,
      list,
      init,
      ready,
      rpc("ping", "ping"),
      list,
      rpc("tools/call", 3, { name: "relay_export" }),
    ],
  )
  assert.deepEqual(
    messages.map((x) => x.error?.code),
    [-32700, -32600, -32002, undefined, undefined, undefined, -32602],
  )
  assert.equal(messages[3].result.protocolVersion, "2025-11-25")
  assert.equal(messages[4].id, "ping")
  const tools = messages[5].result.tools
  assert.ok(tools.every((t) => t.inputSchema.additionalProperties === false))
  assert.ok(tools.some((t) => t.name === "relay_add"))
  assert.ok(!tools.some((t) => t.name === "relay_export"))
})

test("only successful edits change a session, including after a conflict or undo", () => {
  const results = session(
    [],
    ["symbols", { query: "message broker", limit: 1 }],
    ["start", { id: "orders", title: "Orders", node: "API", symbol: "api", label: "Entry" }],
    ["add", { id: "DB", symbol: "database", label: "Orders", revision: 1 }],
    ["connect", { from: "API", to: "DB", label: "SQL", revision: 2 }],
    ["update", { id: "API", label: "Outdated", revision: 1 }],
    ["update", { id: "API", symbol: "gateawy" }],
    ["remove", { id: "DB" }],
    ["update", { id: "API", at: [-1, 2] }],
    ["describe", { path: "unexpected" }],
    ["describe"],
    ["undo", { revision: 3 }],
    ["project"],
    ["undo"],
  )
  assert.equal(results[0].results[0].id, "broker")
  assert.equal(results[3].id, "edge-1")
  assert.deepEqual(
    results.slice(4, 9).map((r) => r.error.code),
    ["CONFLICT", "UNKNOWN_SYMBOL", "CONNECTED", "ARGUMENT", "ARGUMENT"],
  )
  assert.equal(results[9].revision, 3)
  assert.equal(results[9].edges[0].to, "DB")
  assert.equal(results[11].revision, 4)
  assert.deepEqual(results[11].project.edges, [])
  assert.equal(results[12].error.code, "NO_UNDO")
  assert.equal(session([], ["describe"])[0].error.code, "NO_PROJECT")
})

test("exports stay in the selected directory and preserve editable source", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-mcp-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const save = (format, fields = {}) => ["export", { format, name: "orders", ...fields }]
  const results = session(
    [example, "--output-dir", dir],
    [
      "detail",
      {
        parent: "DB",
        diagram: "inside",
        title: "Storage",
        id: "R",
        label: "Replica",
        symbol: "database",
      },
    ],
    ["describe", { view: "inside" }],
    ["inspect", { view: "inside" }],
    save("json"),
    save("html"),
    save("svg", { theme: "manual", view: "inside" }),
    save("json"),
    save("svg", { name: "../outside" }),
    save("json", { view: "inside" }),
  )
  assert.equal(results[1].nodes[0].id, "R")
  assert.deepEqual(results[2].issues, [])
  const read = (index) => readFileSync(join(dir, results[index].file), "utf8")
  assert.equal(JSON.parse(read(3)).details[1].id, "inside")
  assert.match(read(4), /<!doctype html>/)
  assert.match(read(5), /data-diagram="inside"/)
  assert.doesNotMatch(read(5), /PostgreSQL/)
  assert.deepEqual(
    results.slice(6).map((r) => r.error.code),
    ["EEXIST", "NAME", "ARGUMENT"],
  )
  assert.equal(JSON.parse(readFileSync(example, "utf8")).details.length, 1)
})

test("a connected addition is one revision and one undo, even after an invalid edit", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-linked-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const item = {
    id: "Q",
    symbol: "queue",
    label: "Work queue",
    from: "API",
    via: "Publish",
    revision: 1,
  }
  const [start, bad, added, selected, exported, invalid, undo, original] = session(
    ["--output-dir", dir],
    ["start", { id: "orders", title: "Orders", node: "API", label: "Entry", symbol: "api" }],
    ["add", { ...item, from: "missing" }],
    ["add", item],
    ["describe", { target: "edge-1" }],
    ["export", { name: "queue", format: "svg", target: "edge-1", revision: 2 }],
    ["update", { id: "edge-1", to: "unknown", revision: 2 }],
    ["undo", { revision: 2 }],
    ["project"],
  )
  assert.equal(start.revision, 1)
  assert.deepEqual(bad.error.suggestions, ["API"])
  assert.equal(added.revision, 2)
  assert.equal(added.connection, "edge-1")
  assert.deepEqual(selected.edges, [{ from: "API", to: "Q", id: "edge-1", label: "Publish" }])
  assert.match(readFileSync(join(dir, exported.file), "utf8"), /<desc>Highlighted edge-1/)
  assert.equal(invalid.error.path, "to")
  assert.equal(undo.revision, 3)
  assert.equal(original.project.nodes.length, 1)
  assert.deepEqual(original.project.edges, [])
})

test("a nested rename leaves the parent diagram untouched", () => {
  const view = "order-internals"
  const [renamed, changed, blocked, local, root] = session(
    [example],
    ["rename", { view, id: "VAL", name: "CHECK" }],
    ["update", { view, id: "edge-1", label: "Validate" }],
    ["remove", { view, id: "CHECK" }],
    ["describe", { view, target: "CHECK" }],
    ["describe", { target: "edge-1" }],
  )
  assert.equal(renamed.id, "CHECK")
  assert.equal(changed.revision, 3)
  assert.deepEqual(blocked.error.suggestions, ["edge-1", "edge-2"])
  assert.equal(local.edges[0].to, "CHECK")
  assert.equal(local.edges[0].label, "Validate")
  assert.equal(root.edges[0].from, "WEB")
})

test("host-scoped discovery and transactional batches", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "discover-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const compose = { services: { api: { depends_on: { db: {} } }, db: {} } }
  const input = JSON.stringify(compose)
  const file = join(dir, "services.json")
  const output = spawnSync(process.execPath, [cli, "discover", "-", "-o", file], {
    encoding: "utf8",
    input,
  })
  assert.equal(output.status, 0, output.stderr)
  assert.equal(JSON.parse(readFileSync(file, "utf8")).edges[0].label, "depends_on")
  const steps = [{ action: "add", args: { id: "UI", symbol: "browser", label: "UI", to: "api" } }]
  const result = session(
    ["--workspace", fileURLToPath(new URL("../../", import.meta.url))],
    ["discover"],
    ["describe"],
  )
  assert.ok(result[1].nodes.some((n) => n.id === "@relay/renderer"))
  assert.ok(result[1].edges.some((e) => e.to === "@relay/core"))
  const [bad, ok, parents, undo, original] = session(
    [file],
    ["batch", { edits: [...steps, ...steps] }],
    ["batch", { edits: steps, revision: 1 }],
    ["dependencies", { direction: "upstream", target: "db" }],
    ["undo"],
    ["describe"],
  )
  assert.ok(bad.error)
  assert.equal(ok.revision, 2)
  assert.equal(parents.nodes.length, 3)
  assert.equal(undo.revision, 3)
  assert.equal(original.nodes.length, 2)
})

test("relay_export uses the dependency query direction for annotated drawings", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-export-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const options = {
    name: "storage",
    target: "DB",
    format: "svg",
    notes: true,
    direction: "upstream",
  }
  const [updated, saved, ...invalid] = session(
    [example, "--output-dir", dir],
    ["update", { id: "DB", description: "Order records" }],
    ["export", options],
    ["export", { ...options, direction: "both" }],
    ["export", { ...options, notes: "true" }],
    ["export", { ...options, format: "html" }],
    ["export", { ...options, format: "json" }],
  )
  assert.equal(updated.error, undefined)
  assert.equal(saved.error, undefined)
  for (const result of invalid) {
    assert.ok(result.error)
  }

  const svg = readFileSync(join(dir, "storage.svg"), "utf8")
  assert.match(svg, /data-note="DB"[^]*>Order records</)
  assert.match(svg, /data-edge="edge-1" fill="#ff7942"/)
  assert.doesNotMatch(svg, /data-edge="edge-4" fill="#ff7942"/)
})

test("a broadcast has independent IDs and a rejected binding leaves both deliveries intact", () => {
  const metric = { label: "p95", unit: "ms", values: [14, 21], warningAbove: 20 }
  const [, , , failed, added, note, bad, bound, current, undo, previous] = session(
    [],
    ["start", { id: "orders", title: "Orders", node: "API", label: "Entry", symbol: "api" }],
    ["add", { id: "A", symbol: "worker", label: "First" }],
    ["add", { id: "B", symbol: "worker", label: "Second" }],
    [
      "broadcast",
      { from: "API", event: "Order", targets: ["A", "missing"], id: "order", revision: 3 },
    ],
    ["broadcast", { from: "API", event: "Order", targets: ["A", "B"], id: "order", revision: 3 }],
    ["annotate", { id: "order-A", annotation: "Retries", revision: 4 }],
    ["bind", { id: "order-B", metric: { ...metric, values: [] }, revision: 5 }],
    ["bind", { id: "order-A", metric, revision: 5 }],
    ["project"],
    ["undo", { revision: 6 }],
    ["project"],
  )
  assert.ok(failed.error)
  assert.deepEqual(added.connections, ["order-A", "order-B"])
  assert.equal(note.revision, 5)
  assert.ok(bad.error)
  assert.equal(bound.revision, 6)
  const [first, second] = current.project.edges
  assert.deepEqual(first.metric, metric)
  assert.equal(first.annotation, "Retries")
  assert.equal(second.metric, undefined)
  assert.equal(undo.revision, 7)
  assert.equal(previous.project.edges[0].metric, undefined)
})

test("review requires no write access and uses the same profile as export", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-print-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const fixture = fileURLToPath(new URL("../skill/assets/distribution.relay.json", import.meta.url))
  const options = { profile: "minimal", width: 1440 }
  const [checked, invalid] = session([fixture], ["review", options], ["review", { width: 100 }])
  assert.equal(checked.review.width, 1440)
  assert.equal(checked.review.profile, "minimal")
  assert.equal(checked.review.passed, true)
  assert.ok(invalid.error)
  const [saved] = session(
    [fixture, "--output-dir", dir],
    ["export", { ...options, name: "manual", format: "svg" }],
  )
  assert.equal(saved.file, "manual.svg")
  const svg = readFileSync(join(dir, saved.file), "utf8")
  assert.ok(svg.includes('width="1440"') && !svg.includes("Retain 30 d"))
})

test("edit port sides and processing steps without replacing the project", () => {
  const route = {
    id: "edge-1",
    kind: "stream",
    fromPort: "right",
    toPort: "left",
    waypoint: "transform",
  }
  const [changed, rejected, current] = session(
    [example],
    ["update", route],
    ["update", { ...route, waypoint: "unknown" }],
    ["project"],
  )
  assert.equal(changed.error, undefined)
  assert.ok(rejected.error)
  const edge = current.project.edges[0]
  for (const [key, value] of Object.entries(route).filter(([field]) => field !== "id")) {
    assert.equal(edge[key], value)
  }
})
