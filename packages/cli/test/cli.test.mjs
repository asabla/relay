import { test } from "node:test"
import assert from "node:assert/strict"
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { unzipSync } from "fflate"
import { renderSvg, symbols } from "@relay/renderer"
import pkg from "../package.json" with { type: "json" }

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

test("the marketplace plugin renders from an isolated install with the ZIP's runtime", (t) => {
  const dir = temp(t)
  const install = join(dir, "installed plugin")
  cpSync(new URL("../../../dist/plugin/", import.meta.url), install, { recursive: true })
  const read = (name) => readFileSync(join(install, name), "utf8")
  const codex = JSON.parse(read("plugin.json"))
  const claude = JSON.parse(read(".claude-plugin/plugin.json"))
  for (const manifest of [codex, claude]) {
    assert.equal(manifest.name, "relay")
    assert.equal(manifest.version, pkg.version)
    assert.equal(manifest.repository, "https://github.com/asabla/relay")
  }

  const onboarding = codex.extensions["com.openai"].onboardingSkill
  assert.equal(onboarding, "./skills/diagram/SKILL.md")
  assert.match(read(onboarding), /^---\nname: diagram\n/)
  assert.match(read("skills/diagram/agents/openai.yaml"), /\$relay:diagram\b/)
  const files = unzipSync(readFileSync(new URL("../../../dist/relay-skill.zip", import.meta.url)))
  for (const [name, content] of Object.entries(files)) {
    if (name !== "relay/SKILL.md" && name !== "relay/agents/openai.yaml") {
      assert.equal(read(name.replace("relay/", "skills/diagram/")), Buffer.from(content).toString())
    }
  }

  const cli = join(install, "skills/diagram/scripts/relay.mjs")
  const source = join(install, "skills/diagram/assets/checkout.relay.json")
  for (const format of ["html", "svg"]) {
    const output = "checkout." + format
    run(["render", source, "-o", output], "", 0, dir, cli)
    assert.match(readFileSync(join(dir, output), "utf8"), /Checkout platform/)
  }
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
    const args = step.match(/"[^"]*"|[^\s"]+/g).map((word) => word.replace(/^"|"$/g, ""))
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

test("the CLI guide builds a project one change at a time", (t) => {
  const dir = temp(t)
  const guide = readFileSync(new URL("../README.md", import.meta.url), "utf8")
  const section = guide.split("## Edit a diagram")[1].split("\n## ")[0]
  for (const [, args] of section.matchAll(/^node relay\.mjs (.+)$/gm)) {
    run(args.split(" "), "", 0, dir)
  }

  const read = (name) => readFileSync(join(dir, name), "utf8")
  const project = JSON.parse(read("orders.relay.json"))
  assert.equal(project.nodes.length, 2)
  assert.equal(project.edges[0].to, "DB")
  assert.equal(project.nodes[0].detail, "inside")
  assert.ok(!project.nodes[0].at)
  assert.match(read("inside.svg"), /data-node="JOB"/)
  assert.doesNotMatch(read("inside.svg"), /data-node="DB"/)
  assert.match(read("orders.html"), /data-node="DB"/)
  assert.equal(JSON.parse(read("start.relay.json")).nodes.length, 1)
  assert.match(
    run(
      ["edit", "orders.relay.json", "remove", "--id", "DB", "-o", "orders.relay.json", "--force"],
      "",
      1,
      dir,
    ),
    /overwrite/,
  )
})

test("edits preserve automatic positions, detail references and stable edge IDs", () => {
  const change = (args, input = fixture) => run(["edit", "-", ...args.split(" ")], input)
  const updated = JSON.parse(change("update --id ORD --label Orders"))
  assert.equal(updated.nodes[2].detail, "order-internals")
  assert.deepEqual(updated.edges, JSON.parse(fixture).edges)
  const pinned = change("update --view order-internals --id API --at 2,1")
  assert.deepEqual(JSON.parse(pinned).details[0].nodes[0].at, [2, 1])
  assert.deepEqual(
    JSON.parse(change("unpin --view order-internals --id API", pinned)),
    JSON.parse(fixture),
  )
  const next = change("remove --id edge-1")
  assert.equal(JSON.parse(next).edges[0].id, "edge-2")
  assert.equal(JSON.parse(change("remove --id WEB", next)).nodes.length, 4)
  assert.equal(JSON.parse(change("layout --direction vertical")).layout.direction, "vertical")
  const fail = (args) =>
    JSON.parse(run(["edit", "-", ...args.split(" "), "--json"], fixture, 1)).errors[0]
  assert.equal(fail("remove --id DB").code, "CONNECTED")
  assert.equal(
    fail("detail --parent ORD --diagram X --title X --id N --label N --symbol api").code,
    "HAS_DETAIL",
  )
  assert.equal(fail("add --id edge-1 --label S --symbol api").code, "DUPLICATE_ID")
  assert.equal(fail("update --id WEB --symbol gateawy").suggestions[0], "gateway")
  assert.equal(fail("connect --from GW --to BUS --symbol api").path, "symbol")
  assert.equal(fail("update --id DB --at -2,5").code, "USAGE")
})

test("detail exports contain only reachable views and diagnostics", () => {
  const project = JSON.parse(fixture)
  project.edges = Array.from({ length: 10 }, (_, i) => ({
    from: "WEB",
    to: "GW",
    label: "Request " + i,
  }))
  const input = JSON.stringify(project)
  assert.equal(
    JSON.parse(run(["validate", "-", "--json", "--strict"], input, 1)).errors[0].code,
    "LAYOUT",
  )
  const view = ["--view", "order-internals"]
  assert.equal(JSON.parse(run(["inspect", "-", ...view], input)).diagrams, 1)
  const html = JSON.parse(run(["render", "-", ...view, "--format", "html", "--json"], input))
  assert.deepEqual(html.issues, [])
  assert.match(html.content, /<noscript><svg/)
  assert.doesNotMatch(html.content, /PostgreSQL/)
  const info = JSON.parse(run(["describe", "-", ...view, "--json"]))
  assert.equal(info.views.length, 2)
  assert.equal(info.edges[0].id, "edge-1")
  assert.equal(
    JSON.parse(run(["symbols", "search", "otel", "--limit", "3", "--json"])).results.length,
    3,
  )
  assert.match(run(["describe", "-", "--view", "absent"], fixture, 1), /order-internals/)
  assert.match(run(["describe", "-"], " ", 1), /empty/)
})

test("target scope is local and only explicit pins appear in the inventory", () => {
  const pinned = run(["edit", "-", "update", "--id", "DB", "--at", "3,2"])
  const db = JSON.parse(run(["describe", "-", "--target", "DB", "--json"], pinned))
  assert.deepEqual(
    db.nodes.map((n) => n.id),
    ["ORD", "DB"],
  )
  assert.deepEqual(db.nodes[1].at, [3, 2])
  assert.ok(!db.nodes[0].at)
  assert.equal(db.edges[0].id, "edge-3")
  const detail = ["--view", "order-internals", "--target", "VAL"]
  assert.match(run(["render", "-", ...detail]), /<desc>Highlighted VAL\./)
  const error = JSON.parse(run(["render", "-", "--target", "VAL", "--json"], fixture, 1)).errors[0]
  assert.equal(error.code, "UNKNOWN_TARGET")
  assert.ok(error.suggestions.includes("DB"))
  const crowded = JSON.parse(fixture)
  crowded.edges = Array.from({ length: 10 }, (_, i) => ({
    from: "WEB",
    to: "GW",
    label: "Request " + i,
  }))
  const inspect = (id) =>
    JSON.parse(run(["inspect", "-", "--target", id], JSON.stringify(crowded))).issues
  assert.ok(inspect("WEB").length)
  assert.deepEqual(inspect("DB"), [])
})

test("renaming and redirecting links preserves IDs and detail references", () => {
  const change = (args, input = fixture) => run(["edit", "-", ...args.split(" ")], input)
  const named = change("rename --id ORD --name PAY")
  const renamed = JSON.parse(named)
  assert.equal(renamed.nodes[2].detail, "order-internals")
  assert.equal(renamed.edges[1].to, "PAY")
  assert.equal(renamed.edges[2].from, "PAY")
  assert.equal(renamed.edges[3].from, "PAY")
  const link = change("rename --id edge-1 --name login", named)
  const updated = JSON.parse(change("update --id login --label HTTP --from GW --to PAY", link))
  assert.deepEqual(updated.edges[0], { id: "login", label: "HTTP", from: "GW", to: "PAY" })
  assert.equal(updated.edges[1].id, "edge-2")
  const extra = JSON.parse(fixture)
  extra.nodes.push({ id: "edge-1", label: "Extra", symbol: "api" })
  for (const command of ["rename --id edge-1 --name EXT", "remove --id edge-1"]) {
    assert.equal(JSON.parse(change(command, JSON.stringify(extra))).edges[0].id, "edge-2")
  }

  assert.equal(
    JSON.parse(change("add --id NEW --label Source --symbol api --to GW --via HTTP")).edges.at(-1)
      .from,
    "NEW",
  )
})

test("discover reads manifests and trace exports without copying payloads", (t) => {
  const dir = temp(t)
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ name: "shop", scripts: { test: "unused" }, dependencies: { cart: "1" } }),
  )
  assert.equal(JSON.parse(run(["discover", dir])).nodes.length, 1)
  const project = JSON.parse(run(["discover", dir, "--external"]))
  assert.equal(project.nodes[1].zone, "External")
  const edit = JSON.parse(
    run(["edit", "-", "update", "--id", "shop", "--zone", "Store"], JSON.stringify(project)),
  )
  assert.equal(edit.nodes[0].zone, "Store")
  const data = {
    resourceSpans: [
      {
        resource: { attributes: [{ key: "service.name", value: { stringValue: "checkout" } }] },
        scopeSpans: [
          {
            spans: [
              {
                traceId: "11".repeat(16),
                spanId: "22".repeat(8),
                startTimeUnixNano: "1000000",
                endTimeUnixNano: "2000000",
                name: "private operation",
              },
            ],
          },
        ],
      },
    ],
  }
  const output = run(["discover", "-"], JSON.stringify(data))
  assert.doesNotMatch(output, /private operation/)
  assert.equal(JSON.parse(output).nodes[0].id, "checkout")
})

test("the telemetry template exports the same annotated log path as the SDK", (t) => {
  const dir = temp(t)
  const file = "pipeline.relay.json"
  run(["init", "--template", "telemetry", "-o", file], "", 0, dir)
  const project = JSON.parse(run(["layout", file], "", 0, dir))
  run(
    [
      "render",
      file,
      "--target",
      "LOG",
      "--direction",
      "upstream",
      "--notes",
      "--theme",
      "manual",
      "-o",
      "logs.svg",
    ],
    "",
    0,
    dir,
  )
  const svg = readFileSync(join(dir, "logs.svg"), "utf8")
  assert.equal(
    svg.trimEnd(),
    renderSvg(project, { target: "LOG", direction: "upstream", notes: true, theme: "manual" }),
  )
  assert.match(svg, /data-edge="export" fill="#bc4016"/)
  assert.match(svg, /data-note="LOG"[^]*trace and span ID/)
  assert.match(run(["render", "--help"]), /--direction upstream\|downstream.*--notes/)
  for (const [args, path] of [
    [["--direction", "upstream"], "target"],
    [["--target", "DB", "--direction", "right"], "direction"],
    [["--format", "html", "--direction", "upstream", "--target", "DB"], "direction"],
    [["--format", "html", "--notes"], "notes"],
  ]) {
    const error = JSON.parse(run(["render", "-", ...args, "--json"], fixture, 1)).errors[0]
    assert.equal(error.path, path)
  }
})
