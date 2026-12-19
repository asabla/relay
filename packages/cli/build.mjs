import { readFile, mkdir, writeFile, chmod } from "node:fs/promises"
import { build } from "esbuild"
import Ajv from "ajv"
import standalone from "ajv/dist/standalone/index.js"
import { schema } from "./src/schema.mjs"

// Compile once. The installed skill needs Node alone and never evaluates user code.
await mkdir("dist", { recursive: true })
const ajv = new Ajv({ code: { source: true, esm: true }, ownProperties: true })
await writeFile("dist/validate.mjs", standalone.default(ajv, ajv.compile(schema)))

async function font(name, family, weight) {
  const root = new URL("./", import.meta.resolve("@fontsource/" + name + "/package.json"))
  const data = await readFile(new URL("files/" + name + "-latin-" + weight + "-normal.woff2", root))
  const license = await readFile(new URL("LICENSE", root), "utf8")
  return (
    "/* " +
    license.replaceAll("&", "and").replaceAll("<", "(").replaceAll(">", ")") +
    " */\n" +
    `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${data.toString("base64")}) format("woff2")}`
  )
}

const fonts = await Promise.all([
  font("inter", "Inter", 400),
  font("inter", "Inter", 700),
  font("dm-mono", "DM Mono", 400),
])
const embedded = JSON.stringify(fonts.join("\n"))
const browser = await build({
  define: { RELAY_FONTS: embedded },
  entryPoints: ["src/browser.mjs"],
  platform: "browser",
  target: "es2022",
  bundle: true,
  minify: true,
  write: false,
})
const notices = await Promise.all(
  ["ajv", "fast-deep-equal"].map(
    async (name) =>
      "/* " +
      name +
      "\n" +
      (await readFile(new URL("LICENSE", import.meta.resolve(name + "/package.json")), "utf8")) +
      "*/",
  ),
)
await build({
  entryPoints: ["src/cli.mjs"],
  platform: "node",
  target: "node24",
  bundle: true,
  format: "esm",
  outfile: "dist/relay.mjs",
  banner: { js: ["#!/usr/bin/env node", ...notices].join("\n") },
  define: { RELAY_FONTS: embedded, RELAY_BROWSER: JSON.stringify(browser.outputFiles[0].text) },
})
await chmod("dist/relay.mjs", 0o755)
