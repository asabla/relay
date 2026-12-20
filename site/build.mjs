import { draw } from "../packages/renderer/dist/svg.js"
import { keys, sample } from "../packages/renderer/dist/connections.js"
import { themes } from "../packages/renderer/dist/themes.js"
import { projects as names } from "./projects.mjs"
import { generateExamples } from "./generate.mjs"
import { examples as demos } from "./examples.mjs"
import { build } from "esbuild"
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { basename } from "node:path"
import { preparePublication, renderSymbol, renderSvg, symbolGroups, symbols } from "@relay/renderer"
import { station, gateway, decoder } from "../packages/renderer/examples/station.mjs"
import { telemetry } from "../packages/renderer/examples/telemetry.mjs"
import { diagrams } from "../packages/renderer/examples/mission.mjs"
import { meanings } from "./meanings.mjs"

const site = new URL("./", import.meta.url)
const output = new URL("../dist/pages/", site)
const repo = "https://github.com/asabla/relay"
const text = (url) => readFile(url, "utf8")
const emit = (name, content) => writeFile(new URL(name, output), content)

const modes = [
  ["skill", "./", "Skill demo"],
  ["map", "./map.html", "System map"],
  ["simulation", "./simulation.html", "Simulation"],
  ["lab", "./lab.html", "Lab"],
  ["symbols", "./symbols.html", "Symbols"],
  ["exports", "./exports.html", "SVG exports"],
]
const setup = await text(new URL("setup.html", site))

function icon(d) {
  return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
}

function projectBar(mode) {
  const options = Object.entries(names)
  if (mode === "map" || mode === "lab") {
    options.unshift(["", mode === "map" ? "Ground station" : "Recording"])
  }

  const choices = options.map(([key, label]) => `<option value="${key}">${label}</option>`)
  return `<select class="control" id="example" aria-label="Example">${choices.join("")}</select>`
}

function header(active) {
  const destinations = { skill: "promptLink", map: "map", lab: "lab", exports: "svg" }
  const links = modes.map(([key, url, label]) => {
    const route = destinations[key]
    const attributes =
      key === active
        ? 'aria-current="page"'
        : route
          ? `data-destination="${route}" data-default="${url}"`
          : ""
    return `<a href="${url}" ${attributes}>${label}</a>`
  })
  return `<div class="mast" role="banner">
    <a class="skip" href="#main">Skip to content</a>
    <div class="bar">
      <a class="wordmark" href="./" aria-label="Relay home"><i></i>RELAY</a>
      <nav aria-label="Showcase">${links.join("")}</nav>
      <div class="links"><a class="repository" href="${repo}">GitHub ${icon("M6 18 18 6 M7 6h11v11")}</a>
      </div>
    </div>
  </div>`
}

function footer(source) {
  return `<div class="colophon" role="contentinfo">
    <span>Relay <b>/</b> Synoptic diagrams for TypeScript</span>
    <a href="./relay-skill.zip" download>Download agent skill ${icon("M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5")}</a>
    <a id="start" href="${repo}/blob/main/packages/cli/README.md#install-in-a-harness" aria-haspopup="dialog">Get the skill ${icon("M6 18 18 6 M7 6h11v11")}</a>
    <a href="${repo}/blob/main/${source}">View source ${icon("M6 18 18 6 M7 6h11v11")}</a>
  </div>${setup}`
}

function expandButton() {
  const corners = icon("M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5")
  return `<button class="expand" aria-pressed="false">${corners}<span>Expand map</span></button>`
}

function connectionKey(diagram) {
  const legend = keys(diagram).map(
    ({ kind, label }) =>
      `<span><svg width="35" height="12" viewBox="0 -8 56 16" aria-hidden="true">${sample(kind, themes.manual.trace, themes.manual.background)}</svg>${label}</span>`,
  )
  return legend.join("")
}

function pageBody(mode, body) {
  return body
    .replace("<main>", '<main id="main">')
    .replace("<!-- projects -->", () => projectBar(mode))
    .replace("<!-- expand -->", expandButton)
    .replace("<!-- connection-key -->", () => connectionKey(mode === "map" ? station : diagrams[0]))
}

function page(mode, body, source) {
  const entry = mode === "skill" ? "demo" : mode
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${modes.find(([key]) => key === mode)[2]} | Relay</title>
<meta name="description" content="Explore Relay, a TypeScript framework for interactive synoptic diagrams, simulated OpenTelemetry signals and static SVG documentation.">
<link rel="stylesheet" href="${asset("showcase.css")}">
<link rel="stylesheet" href="${asset(entry + ".css")}">
</head><body class="showcase ${mode}">
${header(mode)}
${pageBody(mode, body)}
${footer(source)}
<script type="module" src="${asset("setup.mjs")}"></script>
<script type="module" src="${asset(entry + ".mjs")}"></script>
</body></html>`
}

// Keep the interactive examples separate from the downloadable skill. The receiver and SDK sender stay local.
await rm(output, { recursive: true, force: true })
await mkdir(new URL("svg/", output), { recursive: true })
for (const [name, weights] of [
  ["inter", [400, 700]],
  ["dm-mono", [400]],
]) {
  const root = new URL("./", import.meta.resolve("@fontsource/" + name + "/package.json"))
  await copyFile(new URL("LICENSE", root), new URL(name + "-license.txt", output))
  for (const weight of weights) {
    await copyFile(
      new URL("files/" + name + "-latin-" + weight + "-normal.woff2", root),
      new URL(name + "-" + weight + ".woff2", output),
    )
  }
}

// A page must load the scripts and styles from the build that generated its markup.
// Share the renderer between views without maintaining a list of SDK internals.
const entries = ["showcase.css", "setup.mjs"]
for (const [mode] of modes) {
  const name = mode === "skill" ? "demo" : mode
  entries.push(name + ".css", name + ".mjs")
}

const bundle = await build({
  entryPoints: entries.map((name) => fileURLToPath(new URL(name, site))),
  bundle: true,
  splitting: true,
  metafile: true,
  entryNames: "[name]-[hash]",
  external: ["*.woff2"],
  format: "esm",
  platform: "browser",
  target: "es2022",
  outdir: fileURLToPath(output),
})
const files = new Map()
for (const [path, meta] of Object.entries(bundle.metafile.outputs)) {
  if (meta.entryPoint) {
    files.set(basename(meta.entryPoint), basename(path))
  }
}

function asset(name) {
  const file = files.get(name)
  if (!file) {
    throw new Error("Missing browser asset " + name)
  }

  return "./" + file
}

await copyFile(new URL("../dist/relay-skill.zip", site), new URL("relay-skill.zip", output))
await emit("map.html", page("map", await text(new URL("map.html", site)), "site/map.mjs"))

await emit(
  "simulation.html",
  page("simulation", await text(new URL("simulation.html", site)), "site/simulation.html"),
)

const projects = await generateExamples(output)
const fallback = Object.entries(demos).flatMap(([name, steps]) =>
  steps.map(({ title }, i) => {
    const path = "./examples/" + name + (i ? "-edited" : "")
    return `<p>${escape(title)} · <a href="${path}.svg">SVG</a> · <a href="${path}.html">Interactive map</a> · <a href="${path}.relay.json" download>Project JSON</a></p>`
  }),
)
// The page supplies the title and key. Use the same borderless drawing as a mounted view.
const legends = []
for (const [slug, diagram] of projects) {
  const svg = draw(diagram, { theme: "manual", layer: "notes" }, new Set())
  await emit("examples/" + slug + "-preview.svg", svg)
  legends.push(`<div class="legend" data-for="${slug}" hidden>${connectionKey(diagram)}</div>`)
}

const home = (await text(new URL("demo.html", site)))
  .replace("<!-- legends -->", () => legends.join(""))
  .replace("<!-- static-examples -->", () => fallback.join(""))
await emit("index.html", page("skill", home, "site/examples.mjs"))
const gallery = [
  ["ground-station", station],
  ["gateway", gateway],
  ["decoder", decoder],
  ["telemetry", telemetry],
  ...projects,
  ["earth-observation", diagrams[0]],
  ["intake", diagrams[1]],
  ["processor", diagrams[2]],
]

function escape(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;")
}

await mkdir(new URL("symbols/", output))
const sections = []
const uses = new Map()
for (const [slug, diagram] of gallery) {
  for (const node of diagram.nodes) {
    if (!uses.has(node.symbol)) {
      uses.set(node.symbol, slug)
    }
  }
}

let symbolNumber = 0
const categories = []
for (const [group, ids] of Object.entries(symbolGroups)) {
  categories.push(`<option>${escape(group)}</option>`)
  const cards = []
  for (const id of ids) {
    for (const theme of ["mission-control", "manual"]) {
      await emit(`symbols/${id}-${theme}.svg`, renderSymbol(id, { theme }))
    }

    const src = `./symbols/${id}-manual.svg`
    cards.push(
      `<a data-number="${String(++symbolNumber).padStart(3, "0")}" data-symbol="${id}" data-example="${uses.get(id) ?? ""}" aria-description="${escape(meanings[id])}" href="${src}"><img width="100" height="80" alt="" loading="lazy" src="${src}">${escape(symbols[id])}</a>`,
    )
  }

  sections.push(
    `<section data-group="${escape(group)}"><h2 data-index="${String(sections.length + 1).padStart(2, "0")}" data-total="${ids.length} SYMBOLS">${escape(group)}</h2>${cards.join("\n")}</section>`,
  )
}

const catalog = (await text(new URL("symbols.html", site)))
  .replace("<!-- categories -->", () => categories.sort().join(""))
  .replace("<!-- symbols -->", () => sections.join("\n"))
await emit("symbols.html", page("symbols", catalog, "packages/renderer/src/symbols.ts"))

const options = []
const links = []
for (const [slug, diagram] of gallery) {
  for (const theme of ["manual", "mission-control"]) {
    await emit(`svg/${slug}-${theme}.svg`, renderSvg(diagram, { theme, layer: "notes" }))
  }

  for (const profile of ["manual", "minimal", "monochrome"]) {
    for (const width of [960, 1120, 1440]) {
      const { svg, review } = preparePublication(diagram, { profile, width })
      if (!review.passed) {
        throw Error("Layout review failed for " + slug + " " + JSON.stringify(review))
      }

      await emit(`svg/${slug}-${profile}-${width}.svg`, svg)
    }
  }

  links.push(
    `<div>${escape(diagram.title)} <a href="./svg/${slug}-manual.svg">Manual</a> <a href="./svg/${slug}-mission-control.svg">Mission control</a></div>`,
  )
  const name = names[slug.replace(/-edited$/, "")]
  const label = name
    ? name + (slug.endsWith("-edited") ? " · Follow-up" : " · Original")
    : diagram.title
  options.push(`<option value="${slug}">${escape(label)}</option>`)
}

const exportsPage = (await text(new URL("exports.html", site)))
  .replace("<!-- diagrams -->", () => options.join(""))
  .replace("<!-- static-links -->", () => links.join(""))
await emit("exports.html", page("exports", exportsPage, "site/exports.mjs"))
await emit("lab.html", page("lab", await text(new URL("lab.html", site)), "site/lab.mjs"))
console.log("Built Relay in", fileURLToPath(output))
