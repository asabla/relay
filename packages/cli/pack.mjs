import { mkdir, readFile, writeFile, rm } from "node:fs/promises"
import { zipSync } from "fflate"
import { schema } from "./src/schema.mjs"

const src = new URL("./", import.meta.url)
const dist = new URL("../../dist/", src)
const skill = new URL("skill/relay/", dist)
await rm(skill, { recursive: true, force: true })
const files = {}

async function add(name, content) {
  const file = new URL(name, skill)
  await mkdir(new URL("./", file), { recursive: true })
  const bytes = Buffer.from(content)
  await writeFile(file, bytes)
  files["relay/" + name] = bytes
}

// Only distribute the documented entry points, example and compiled CLI.
for (const name of [
  "SKILL.md",
  "agents/openai.yaml",
  "references/authoring.md",
  "assets/checkout.relay.json",
  "assets/distribution.relay.json",
  "assets/routing.relay.json",
]) {
  await add(name, await readFile(new URL("skill/" + name, src)))
}

await add("assets/relay.schema.json", JSON.stringify(schema, null, 2) + "\n")
await add("scripts/relay.mjs", await readFile(new URL("dist/relay.mjs", src)))
await writeFile(new URL("relay-skill.zip", dist), zipSync(files, { mtime: new Date(2000, 0, 1) }))
console.log("Built dist/relay-skill.zip and dist/skill/relay/")
