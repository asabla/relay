import { generateExamples } from "./generate.mjs"
import { examples as demos } from "./examples.mjs"
import { build } from "esbuild"
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { preparePublication, renderSymbol, renderSvg, symbolGroups, symbols } from "@relay/renderer"
import { station, gateway, decoder } from "../packages/renderer/examples/station.mjs"
import { telemetry } from "../packages/renderer/examples/telemetry.mjs"
import { diagrams } from "../packages/renderer/examples/mission.mjs"
import { meanings } from "./meanings.mjs"

const site = new URL("./", import.meta.url)
const examples = new URL("../packages/renderer/examples/", site)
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

function header(active) {
  const links = modes.map(
    ([key, url, label]) =>
      `<a href="${url}" ${key === active ? 'aria-current="page"' : ""}>${label}</a>`,
  )
  return `<div class="mast" role="banner">
    <a class="skip" href="#main">Skip to content</a>
    <div class="bar">
      <a class="wordmark" href="./" aria-label="Relay home"><i></i>RELAY</a>
      <nav aria-label="Showcase">${links.join("")}</nav>
      <div class="links"><a class="repository" href="${repo}">GitHub ${icon("M6 18 18 6 M7 6h11v11")}</a>
      <a id="start" href="${repo}/blob/main/packages/cli/README.md#install-in-a-harness" aria-haspopup="dialog">Get the skill ${icon("M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5")}</a></div>
    </div>
  </div>`
}

function footer(source) {
  return `<div class="colophon" role="contentinfo">
    <span>Relay <b>/</b> Synoptic diagrams for TypeScript</span>
    <a href="./relay-skill.zip" download>Download agent skill ${icon("M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5")}</a>
    <a href="${repo}/blob/main/${source}">View source ${icon("M6 18 18 6 M7 6h11v11")}</a>
  </div>${setup}`
}

function page(mode, body, source) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${modes.find(([key]) => key === mode)[2]} | Relay</title>
<meta name="description" content="Explore Relay, a TypeScript framework for interactive synoptic diagrams, simulated OpenTelemetry signals and static SVG documentation.">
<link rel="stylesheet" href="./showcase.css">
${mode === "skill" ? '<link rel="stylesheet" href="./demo.css">' : ""}
</head><body class="showcase ${mode}">
${header(mode)}
${body.replace("<main>", '<main id="main">')}
${footer(source)}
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

const modules = {
  core: ["index", "arrange"],
  renderer: [
    "explorer",
    "explorer-ui",
    "camera",
    "inspector",
    "layers",
    "paper",
    "publication",
    "review",
    "inspect",
    "preference",
    "search",
    "tree",
    "workspace-style",
    "browser",
    "xml",
    "panel",
    "view",
    "focus",
    "telemetry",
    "themes",
    "svg",
    "sheet",
    "symbols",
    "network",
    "hardware",
    "data",
    "services",
    "security",
    "signals",
    "delivery",
    "plant",
    "sensors",
    "workloads",
    "infrastructure",
    "instruments",
    "platform",
    "links",
    "controls",
    "environment",
    "mission",
    "drawing",
    "layout",
    "routing",
    "connections",
    "labels",
  ],
  otlp: ["index", "decode", "history", "topology"],
}
for (const [pkg, files] of Object.entries(modules)) {
  await mkdir(new URL(pkg + "/", output))
  for (const name of files) {
    await copyFile(
      new URL(`../packages/${pkg}/dist/${name}.js`, site),
      new URL(`${pkg}/${name}.js`, output),
    )
  }
}

for (const file of [
  "interactive.mjs",
  "station.mjs",
  "simulation.css",
  "console.mjs",
  "mission.mjs",
  "simulation.mjs",
]) {
  await copyFile(new URL(file, examples), new URL(file, output))
}

for (const file of [
  "showcase.css",
  "exports.mjs",
  "symbols.mjs",
  "keywords.mjs",
  "setup.mjs",
  "examples.mjs",
  "demo.mjs",
  "demo.css",
  "map.mjs",
  "guide.mjs",
]) {
  await copyFile(new URL(file, site), new URL(file, output))
}

await copyFile(new URL("../dist/relay-skill.zip", site), new URL("relay-skill.zip", output))
await emit(
  "map.html",
  page("map", await text(new URL("map.html", site)), "packages/renderer/examples/interactive.mjs"),
)

// Keep one simulator document for the local server and the static site.
const simulator = await text(new URL("simulation.html", examples))
const heading = /<!-- local-heading -->[\s\S]*?<!-- \/local-heading -->/
if (!heading.test(simulator)) {
  throw new Error("Missing simulator heading")
}

await emit(
  "simulation.html",
  simulator
    .replace("<main>", '<main id="main">')
    .replace("<h1>Trace</h1>", "<h2>Trace</h2>")
    .replace("</head>", '<link rel="stylesheet" href="./showcase.css">\n</head>')
    .replace(
      heading,
      '<div class="brand"><h1>Distributed simulation</h1><span>Follow 18 simulated frames. Select a span to pause.</span></div>',
    )
    .replace(
      "<body>",
      () =>
        '<body class="showcase simulation">' +
        header("simulation") +
        '<script type="module" src="./guide.mjs"></script>',
    )
    .replace("</body>", () => footer("packages/renderer/examples/simulation.mjs") + "</body>"),
)

const projects = await generateExamples(output)
const fallback = Object.entries(demos).flatMap(([name, steps]) =>
  steps.map(({ title }, i) => {
    const path = "./examples/" + name + (i ? "-edited" : "")
    return `<p>${escape(title)} · <a href="${path}.svg">SVG</a> · <a href="${path}.html">Interactive map</a> · <a href="${path}.relay.json" download>Project JSON</a></p>`
  }),
)
const home = (await text(new URL("demo.html", site))).replace("<!-- static-examples -->", () =>
  fallback.join(""),
)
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

const categories = []
for (const [group, ids] of Object.entries(symbolGroups)) {
  categories.push(`<option>${escape(group)}</option>`)
  const cards = []
  for (const id of ids) {
    for (const theme of ["mission-control", "manual"]) {
      await emit(`symbols/${id}-${theme}.svg`, renderSymbol(id, { theme }))
    }

    const src = `./symbols/${id}-mission-control.svg`
    cards.push(
      `<a data-symbol="${id}" data-example="${uses.get(id) ?? ""}" aria-description="${escape(meanings[id])}" href="${src}"><img width="100" height="80" alt="" loading="lazy" src="${src}">${escape(symbols[id])}</a>`,
    )
  }

  sections.push(
    `<section data-group="${escape(group)}"><h2>${escape(group)}</h2>${cards.join("\n")}</section>`,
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
    await emit(
      `svg/${slug}-${theme}.svg`,
      renderSvg(diagram, { theme, ...(Object.hasOwn(demos, slug) && { layer: "notes" }) }),
    )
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
  options.push(`<option value="${slug}">${escape(diagram.title)}</option>`)
}

const exportsPage = (await text(new URL("exports.html", site)))
  .replace("<!-- diagrams -->", () => options.join(""))
  .replace("<!-- static-links -->", () => links.join(""))
await emit(
  "exports.html",
  page("exports", exportsPage, "packages/renderer/examples/ground-station.mjs"),
)
await build({
  entryPoints: [fileURLToPath(new URL("lab.mjs", site))],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  outfile: fileURLToPath(new URL("lab.js", output)),
})
await emit("lab.html", page("lab", await text(new URL("lab.html", site)), "site/lab.mjs"))
console.log("Built Relay in", fileURLToPath(output))
