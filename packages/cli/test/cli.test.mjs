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

test("init creates valid editable projects with no fixed positions in the portable CLI", (t) => {
  const dir = temp(t)
  const files = unzipSync(readFileSync(new URL("../../../dist/relay-skill.zip", import.meta.url)))
  const cli = join(dir, "relay.mjs")
  writeFileSync(cli, files["relay/scripts/relay.mjs"])
  for (const template of ["simple", "microservices", "telemetry"]) {
    const output = template + ".relay.json"
    const report = JSON.parse(
      run(
        [
          "init",
          "--template",
          template,
          "--title",
          "Orders",
          "--theme",
          "manual",
          "-o",
          output,
          "--json",
        ],
        "",
        0,
        dir,
        cli,
      ),
    )
    assert.deepEqual(report, { template, output, format: "json" })
    const source = JSON.parse(readFileSync(join(dir, output), "utf8"))
    assert.equal(source.theme, "manual")
    assert.equal(source.title, "Orders")
    assert.ok(source.nodes.every((node) => !("at" in node)))
    const inspected = JSON.parse(run(["inspect", output, "--json"], "", 0, dir, cli))
    assert.equal(inspected.diagrams, template === "microservices" ? 2 : 1)
    assert.deepEqual(inspected.issues, [])
  }
})

test("initialization protects edited files and never prompts in automation", (t) => {
  const dir = temp(t)
  run(["init"], "", 0, dir)
  const source = join(dir, "architecture.relay.json")
  writeFileSync(source, "user edits")
  assert.match(run(["init"], "", 1, dir), /another path/)
  for (const args of [
    ["--template", "toString"],
    ["--force"],
    ["--interactive"],
    ["--title", " "],
  ]) {
    const issue = JSON.parse(run(["init", ...args, "--json"], "", 1, dir)).errors[0]
    assert.ok(["USAGE", "SCHEMA"].includes(issue.code))
  }
  assert.equal(readFileSync(source, "utf8"), "user edits")
})

test("the output suffix selects the format, including mixed case, and conflicts fail before writing", (t) => {
  const dir = temp(t)
  for (const [path, format] of [
    ["Orders map.HTML", "html"],
    ["diagram.Svg", "svg"],
    ["no-extension", "svg"],
  ]) {
    const result = JSON.parse(run(["render", "-", "-o", path, "--json"], fixture, 0, dir))
    assert.equal(result.format, format)
    assert.match(
      readFileSync(join(dir, path), "utf8"),
      format === "html" ? /^<!doctype html>/ : /^<svg/,
    )
  }
  const args = ["render", "-", "-o", "diagram.Svg", "--format", "html", "--force"]
  assert.match(run(args, fixture, 1, dir), /conflicts/)
  assert.match(readFileSync(join(dir, "diagram.Svg"), "utf8"), /^<svg/)
  assert.match(run(["render", "-", "-o", "map.png"], fixture, 1, dir), /Unsupported output/)
  assert.match(run(["render", "-", "--format", "html"]), /^<!doctype html>/)
})

test("local schema hints survive layout and stay out of interactive exports", (t) => {
  const dir = temp(t)
  run(["schema", "-o", "local.schema.json"], "", 0, dir)
  assert.deepEqual(
    JSON.parse(readFileSync(join(dir, "local.schema.json"), "utf8")),
    JSON.parse(run(["schema"])),
  )
  const source = JSON.stringify({ ...JSON.parse(fixture), $schema: "./local.schema.json" })
  assert.equal(JSON.parse(run(["layout", "-"], source)).$schema, "./local.schema.json")
  assert.doesNotMatch(run(["render", "-", "--format", "html"], source), /local\.schema\.json/)
  assert.match(run(["validate", "-"], source), /2 diagrams, 0 warnings/)
})

test("each command explains its options, gives an example and rejects unrelated flags", () => {
  const { commands } = JSON.parse(run(["--help", "--json"]))
  for (const name of Object.keys(commands)) {
    const usage = run([name, "--help"])
    assert.equal(usage, run(["help", name]))
    assert.ok(usage.includes(commands[name].example))
    assert.match(usage, /Example/)
  }
  assert.match(run(["validate", "-", "--template", "simple"], fixture, 1), /validate --help/)
  assert.match(run(["help", "missing"], fixture, 1), /Unknown command/)
})

test("diagnostics include a specific next action", (t) => {
  const dir = temp(t)
  assert.match(run(["render", "missing.json"], "", 1, dir), /Check the path/)
  assert.match(run(["render", "-", "-o", "missing/f.svg"], fixture, 1, dir), /parent directory/)
  assert.match(run(["validate", "-"], fixture.replace('"broker"', '"kafka"'), 1), /Try broker/)
  assert.match(run(["validate", "-"], '{\n "oops": 42,}', 1), /line 2 column/)
  assert.match(run(["symbols", "search", "xyzxyzunknown"]), /No matching symbols/)
})

// Exercise the actual commands shown to first-time users. Never run shell code from Markdown.
test("the README walkthrough renders the edited project in both formats", (t) => {
  const dir = temp(t)
  const readme = readFileSync(new URL("../../../README.md", import.meta.url), "utf8")
  const steps = [...readme.matchAll(/^npm run relay -- (.+)$/gm)]
  assert.ok(steps.length >= 5)
  for (const [, step] of steps) {
    const args = step.split(" ")
    if (args[0] === "validate") {
      const file = join(dir, "architecture.relay.json")
      const project = JSON.parse(readFileSync(file, "utf8"))
      const db = project.nodes.find((n) => n.id === "DB")
      assert.equal(db.label, "PostgreSQL")
      db.label = "Orders DB"
      writeFileSync(file, JSON.stringify(project))
    }
    run(args, "", 0, dir)
  }
  for (const ext of ["svg", "html"]) {
    assert.match(readFileSync(join(dir, "architecture." + ext), "utf8"), /Orders DB/)
  }
})

test("the TypeScript quickstart writes an SVG with both components", (t) => {
  const dir = temp(t)
  const guide = readFileSync(new URL("../../../docs/typescript.md", import.meta.url), "utf8")
  const example = guide.match(/```ts\n([\s\S]+?)\n```/)[1]
  // Keep the module in the workspace so Node can resolve the local SDK.
  const workspace = mkdtempSync(fileURLToPath(new URL("../dist/quickstart-", import.meta.url)))
  t.after(() => rmSync(workspace, { recursive: true, force: true }))
  const module = join(workspace, "ingest.mts")
  writeFileSync(module, example)
  const check = spawnSync(
    process.execPath,
    [
      fileURLToPath(import.meta.resolve("typescript/bin/tsc")),
      "--strict",
      "--noEmit",
      "--target",
      "es2022",
      "--module",
      "nodenext",
      "--types",
      "node",
      module,
    ],
    { cwd: workspace, encoding: "utf8" },
  )
  assert.equal(check.status, 0, check.stdout + check.stderr)
  const result = spawnSync(process.execPath, [module], { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr)
  const svg = readFileSync(join(dir, "ingest.svg"), "utf8")
  assert.match(svg, /data-node="app"/)
  assert.match(svg, /data-node="collector"/)
})
