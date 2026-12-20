import { linkProject } from "./projects.mjs"
const diagram = document.querySelector("#diagram")
const width = document.querySelector("#width")
const profile = document.querySelector("#profile")
const themes = document.querySelectorAll("[data-theme]")
const preview = document.querySelector(".paper img")
const copy = document.querySelector("#copy")
const markdown = document.querySelector("#markdown")
let timer

const presets = {
  screen: ["", "manual", "Screen · Original layout"],
  readme: ["960", "minimal", "README · Compact labels"],
  manual: ["1440", "manual", "Manual · Full diagram"],
  runbook: ["1120", "monochrome", "Runbook · Black and white"],
}

for (const button of document.querySelectorAll("[data-preset]")) {
  button.onclick = () => {
    const [size, style] = presets[button.dataset.preset]
    width.value = size
    profile.value = style
    select(document.querySelector("[data-theme][aria-pressed=true]").dataset.theme)
  }
}

function publication(params, theme) {
  let caption = "Custom size"
  for (const button of document.querySelectorAll("[data-preset]")) {
    const [size, style, label] = presets[button.dataset.preset]
    const active = width.value === size && (!size || profile.value === style)
    if (active) {
      caption = label
    }

    button.setAttribute("aria-pressed", String(active))
  }

  document.querySelector("#format").textContent = caption
  document.querySelector(".paper").dataset.stock = width.value ? "manual" : theme
  const info = linkProject(diagram.value)
  const revision = document.querySelector("#revision")
  revision.hidden = !info
  if (info) {
    params.set("diagram", info.other)
    revision.href = "#" + params
    revision.textContent = info.edited ? "← View original" : "View follow-up →"
  }

  sourceLinks(info)
}

function sourceLinks(info) {
  const explore = document.querySelector("#explore")
  const station = ["ground-station", "gateway", "decoder"].includes(diagram.value)
  explore.hidden = !(
    info ||
    station ||
    ["processor", "intake", "earth-observation"].includes(diagram.value)
  )
  const tour = diagram.value === "ground-station" ? "./map.html" : "./map.html#" + diagram.value
  const replay = ["intake", "processor"].includes(diagram.value)
    ? "./simulation.html#view=" + diagram.value
    : "./simulation.html"
  explore.href = info?.map ?? (station ? tour : replay)
  explore.textContent = info || station ? "Open system map →" : "Open simulation →"
  document.querySelector("#caption").textContent =
    info?.prompt ??
    (station
      ? "Explore the ground station and its services with simulated telemetry."
      : diagram.value === "telemetry"
        ? "Follow traces, metrics and logs through the collector."
        : "Follow an image from intake to indexing in the Earth observation simulation.")
}

function show() {
  const params = new URLSearchParams(location.hash.slice(1))
  const match = Array.from(diagram.options).find((option) => option.value === params.get("diagram"))
  diagram.value = match?.value ?? diagram.options[0].value
  document.querySelector("#export-title").textContent =
    diagram.selectedOptions[0].text.split(" · ")[0]
  const theme = params.get("theme") === "mission-control" ? "mission-control" : "manual"
  for (const button of themes) {
    button.setAttribute("aria-pressed", button.dataset.theme === theme)
  }

  restore(width, params.get("width"))
  restore(profile, params.get("profile"))
  document.querySelector("#profile-control").hidden = !width.value
  document.querySelector(".switches").hidden = !!width.value
  publication(params, theme)
  const style = width.value ? profile.value + "-" + width.value : theme
  const file = diagram.value + "-" + style + ".svg"
  document.querySelector("#file").textContent = file
  preview.src = "./svg/" + file
  preview.alt = diagram.selectedOptions[0].text
  for (const link of document.querySelectorAll(".paper, .download, #open")) {
    link.href = preview.src
  }

  markdown.value = `![${preview.alt}](${preview.src})`
  copy.textContent = "Copy Markdown"
}

function select(theme) {
  const params = new URLSearchParams({ diagram: diagram.value, theme })
  if (width.value) {
    params.set("width", width.value)
    params.set("profile", profile.value)
  }

  location.hash = params.toString()
}

function restore(select, value) {
  select.value = value ?? ""
  if (select.selectedIndex < 0) {
    select.selectedIndex = 0
  }
}

diagram.onchange =
  width.onchange =
  profile.onchange =
    () => select(document.querySelector("[data-theme][aria-pressed=true]").dataset.theme)
for (const button of themes) {
  button.onclick = () => select(button.dataset.theme)
}

copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(markdown.value)
    copy.textContent = "Copied"
  } catch {
    markdown.select()
    copy.textContent = "Text selected"
  }

  clearTimeout(timer)
  timer = setTimeout(() => (copy.textContent = "Copy Markdown"), 2000)
}

window.addEventListener("hashchange", show)
show()
document.querySelector("main").dataset.ready = ""
