import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { tmpdir } from "node:os"
import { createHash } from "node:crypto"
import assert from "node:assert/strict"

const dist = resolve("dist/release")
mkdirSync(dist, { recursive: true })
const npm = (args, cwd) => execFileSync("npm", args, { cwd, encoding: "utf8" })
const archives = []
let version
for (const name of ["core", "renderer", "otlp", "cli"]) {
  const dir = resolve("packages", name)
  const pkg = JSON.parse(readFileSync(join(dir, "package.json")))
  version ??= pkg.version
  assert.equal(pkg.version, version)
  for (const [dep, v] of Object.entries(pkg.dependencies ?? {})) {
    if (dep.startsWith("@relay/")) {
      assert.equal(v, version)
    }
  }

  const [pack] = JSON.parse(
    npm(["pack", "--ignore-scripts", "--json", "--pack-destination", dist], dir),
  )
  archives.push(pack.filename)
}

const sandbox = mkdtempSync(join(tmpdir(), "relay-install-"))
try {
  writeFileSync(join(sandbox, "package.json"), '{"private":true,"type":"module"}')
  npm(
    [
      "install",
      "--offline",
      "--no-audit",
      "--no-fund",
      "--ignore-scripts",
      ...archives.map((name) => join(dist, name)),
    ],
    sandbox,
  )
  const run = (args) => execFileSync(process.execPath, args, { cwd: sandbox, encoding: "utf8" })
  const cli = join(sandbox, "node_modules/@relay/cli/bin/relay.mjs")
  run([cli, "init", "--template", "microservices"])
  run([cli, "render", "architecture.relay.json", "-o", "architecture.html"])
  assert.match(readFileSync(join(sandbox, "architecture.html"), "utf8"), /Checkout platform/)
  run([
    "--input-type=module",
    "-e",
    `
 import {arrangeDiagram} from "@relay/core"
 import {renderSvg} from "@relay/renderer"
 import {mount} from "@relay/renderer/browser"
 import {createOtlpStore} from "@relay/otlp"
 import {openHistory} from "@relay/otlp/sqlite"
 const history=openHistory(":memory:")
 history.append(createOtlpStore([]).snapshot())
 history.close()
 if(!renderSvg(arrangeDiagram({id:"root",title:"Root",nodes:[],edges:[]})).includes("<svg"))throw Error("Missing renderer")
 `,
  ])
} finally {
  rmSync(sandbox, { recursive: true, force: true })
}

const sums = archives.map(
  (name) =>
    createHash("sha256")
      .update(readFileSync(join(dist, name)))
      .digest("hex") +
    "  " +
    name,
)
writeFileSync(join(dist, "SHA256SUMS"), sums.join("\n") + "\n")
console.log("Verified Relay", version, "in", dist)
