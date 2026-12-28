import { cp, mkdir, readFile, writeFile, rm } from "node:fs/promises"
import { zipSync } from "fflate"
import pkg from "./package.json" with { type: "json" }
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

// Keep the ZIP's standalone $relay command and expose relay:diagram in the plugin.
const plugin = new URL("plugin/", dist)
const diagram = new URL("skills/diagram/", plugin)
await rm(plugin, { recursive: true, force: true })
await cp(skill, diagram, { recursive: true })
const instructions = files["relay/SKILL.md"].toString().replace(/^name: relay$/m, "name: diagram")
const metadata = files["relay/agents/openai.yaml"].toString().replace("$relay", "$relay:diagram")
await writeFile(new URL("SKILL.md", diagram), instructions)
await writeFile(new URL("agents/openai.yaml", diagram), metadata)

const manifest = {
  name: "relay",
  version: pkg.version,
  description:
    "Map a system and export editable Relay projects, SVGs and interactive offline HTML.",
  author: { name: "asabla" },
  repository: "https://github.com/asabla/relay",
}
const codex = {
  ...manifest,
  $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  extensions: {
    "com.openai": {
      onboardingSkill: "./skills/diagram/SKILL.md",
      interface: {
        displayName: "Relay",
        shortDescription:
          "Create system diagrams from code, descriptions and OpenTelemetry evidence.",
        category: "Productivity",
        defaultPrompt: [
          "Map this repository and export an editable project, an SVG and offline HTML.",
        ],
      },
    },
  },
}
await mkdir(new URL(".claude-plugin/", plugin))
await writeFile(
  new URL(".claude-plugin/plugin.json", plugin),
  JSON.stringify(manifest, null, 2) + "\n",
)
await writeFile(new URL("plugin.json", plugin), JSON.stringify(codex, null, 2) + "\n")
console.log("Built dist/plugin/ for Codex and Claude Code")
