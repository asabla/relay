import { build } from "esbuild"
import { execFileSync } from "node:child_process"
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { renderSymbol, renderSvg, symbolGroups, symbols } from "@relay/renderer"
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
  ["map", "./", "System map", "M3 4h6v5H3z M15 15h6v5h-6z M3 15h6v5H3z M6 9v6m0-3h12v3"],
  ["simulation", "./simulation.html", "Simulation", "M2 12h5l3-9 4 18 3-9h5"],
  ["symbols", "./symbols.html", "Symbols", "M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5M12 12v10"],
  ["exports", "./exports.html", "SVG exports", "M5 3h10l4 4v14H5z M14 3v6h5 M9 13h6m-6 4h4"],
  ["lab", "./lab.html", "Lab", "M9 3h6M10 3v7L4 20h16l-6-10V3M8 14h8"],
]

function icon(d) {
  return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
}

// Keep the lettering as paths so the mark also works offline.
const wordmark = `<svg aria-hidden="true" width="158" height="48" viewBox="0 0 158 48">
  <circle cx="24" cy="24" r="17" fill="#ff6d36"/>
  <path d="M8 29h32M10 33h28M13 37h22" stroke="#142327" stroke-width="2"/>
  <g transform="rotate(-32 24 24)" fill="none">
    <path d="M6 17.5C-14 21 1 32 24 32S62 21 42 17.5" stroke="#142327" stroke-width="5"/>
    <path d="M6 17.5C-14 21 1 32 24 32S62 21 42 17.5" stroke="currentColor" stroke-width="2"/>
  </g>
  <path d="M39 2l1.2 4.8L45 8l-4.8 1.2L39 14l-1.2-4.8L33 8l4.8-1.2Z" fill="currentColor"/>
  <g transform="translate(57 14) skewX(-11)" stroke="currentColor" fill="none" stroke-width="4.6">
    <path d="M0 21V2H11a5 5 0 010 10H6l10 9M38 2H25q-3 0-3 4v9q0 4 3 4h13M22 10.5h14M44 0v15q0 4 4 4h10M61 21l8-18q1-2 2 0l8 18M79 0l9 12 9-12M88 12v9"/>
  </g>
</svg>`

function header(active) {
  return `<div class="mast" role="banner">
    <div class="bar">
      <a class="wordmark" href="./" aria-label="Relay home">${wordmark}</a>
      <nav aria-label="Showcase">${modes
        .map(
          ([mode, url, label, path]) =>
            `<a href="${url}" ${active === mode ? 'aria-current="page"' : ""}>${icon(path)}${label}</a>`,
        )
        .join("")}</nav>
      <div class="links">
        <a class="docs" href="${repo}#guides">Docs</a>
        <a class="repository" href="${repo}">GitHub ${icon("M6 18 18 6 M7 6h11v11")}</a>
      </div>
    </div>
  </div>`
}

function footer(source) {
  return `<div class="colophon" role="contentinfo">
    <span>Relay <b>/</b> Synoptic diagrams for TypeScript</span>
    <nav aria-label="Resources">
      <a href="./relay-skill.zip" download>Download agent skill ${icon("M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5")}</a>
      <a href="${repo}/tree/main/packages/cli#install-in-a-harness">Skill install guide</a>
      <a href="${repo}/blob/main/${source}">View source ${icon("M6 18 18 6 M7 6h11v11")}</a>
    </nav>
  </div>`
}

function page(mode, body, source) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${modes.find(([key]) => key === mode)[2]} | Relay</title>
<meta name="description" content="Explore Relay, a TypeScript framework for interactive synoptic diagrams, simulated OpenTelemetry signals and static SVG documentation.">
<link rel="stylesheet" href="./showcase.css">
</head><body class="showcase ${mode}">
${header(mode)}
${body}
${footer(source)}
</body></html>`
}

// Keep the interactive examples separate from the downloadable skill. The receiver and SDK sender stay local.
await rm(output, { recursive: true, force: true })
await mkdir(new URL("svg/", output), { recursive: true })
const modules = {
  core: ["index", "arrange"],
  renderer: [
    "explorer",
    "explorer-ui",
    "camera",
    "inspector",
    "layers",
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

for (const file of ["showcase.css", "exports.mjs", "symbols.mjs", "keywords.mjs"]) {
  await copyFile(new URL(file, site), new URL(file, output))
}

await copyFile(new URL("../dist/relay-skill.zip", site), new URL("relay-skill.zip", output))

// Render the skill's sample with the built CLI so the page is the real offline explorer.
const cli = fileURLToPath(new URL("../packages/cli/dist/relay.mjs", site))
const sample = fileURLToPath(new URL("../packages/cli/skill/assets/checkout.relay.json", site))
const checkout = fileURLToPath(new URL("checkout.html", output))
execFileSync(process.execPath, [cli, "render", sample, "-o", checkout], { stdio: "inherit" })

await emit(
  "index.html",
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
    .replace("<h1>Trace</h1>", "<h2>Trace</h2>")
    .replace("</head>", '<link rel="stylesheet" href="./showcase.css">\n</head>')
    .replace(
      heading,
      '<div class="brand"><h1>Distributed simulation</h1><span>Play 18 frames on a loop. Select a span to pause.</span></div>',
    )
    .replace("<body>", () => '<body class="showcase simulation">' + header("simulation"))
    .replace("</body>", () => footer("packages/renderer/examples/simulation.mjs") + "</body>"),
)

const gallery = [
  ["ground-station", station],
  ["gateway", gateway],
  ["decoder", decoder],
  ["telemetry", telemetry],
  ["earth-observation", diagrams[0]],
  ["intake", diagrams[1]],
  ["processor", diagrams[2]],
]

function escape(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;")
}

await mkdir(new URL("symbols/", output))
const sections = []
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
      `<a data-symbol="${id}" aria-description="${escape(meanings[id])}" href="${src}"><img width="100" height="80" alt="" loading="lazy" src="${src}">${escape(symbols[id])}</a>`,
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
    await emit(`svg/${slug}-${theme}.svg`, renderSvg(diagram, { theme }))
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
