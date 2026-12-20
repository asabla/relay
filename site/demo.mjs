import { linkProject } from "./projects.mjs"
import { examples } from "./examples.mjs"
import { copyPrompt } from "./setup.mjs"

const el = (id) => document.getElementById(id)
const view = el("view")
const picker = el("example")

function updatePreview(name, edited, current) {
  const slug = name + (edited ? "-edited" : "")
  for (const [id, extension] of Object.entries({ svg: "svg", html: "html", json: "relay.json" })) {
    const file = slug + "." + extension
    el(id).href = "./examples/" + file
    el(id).download = file
    el(id).setAttribute("aria-label", "Download " + file)
  }

  linkProject(slug)
  showInput(name)
  el("lab").textContent = name === "traces" ? "Replay in Lab →" : "Edit in Lab →"
  el("lab").href = "./lab.html?example=" + slug
  el("image").src = "./examples/" + slug + "-preview.svg"
  for (const legend of document.querySelectorAll("[data-for]")) {
    legend.hidden = legend.dataset.for !== slug
  }

  el("image").alt = current.title + ". " + current.prompt
  el("tip").textContent =
    "In the interactive map, " + current.hint[0].toLowerCase() + current.hint.slice(1)
}

function show() {
  view.close()
  const [id, part] = location.hash.slice(1).split("/")
  // Keep old station links working after moving the map off the landing page.
  if (["network", "gateway", "decoder", "manual"].includes(id)) {
    location.replace("./map.html#" + id)
    return
  }

  const name = Object.hasOwn(examples, id) ? id : picker.options[0].value
  const edited = part === "edit"
  const [initial, revision] = examples[name]
  const current = edited ? revision : initial
  el("heading").textContent = current.title
  el("initial").setAttribute("aria-pressed", String(!edited))
  el("next").setAttribute("aria-pressed", String(edited))
  el("initial").onclick = () => (location.hash = name)
  el("next").onclick = () => (location.hash = name + "/edit")
  updatePreview(name, edited, current)
  const number = (n) => String(n).padStart(2, "0")
  el("phase").textContent =
    "Skill demo   /   Example " + number(picker.selectedIndex + 1) + " of " + number(picker.length)
  el("prompt").textContent = current.prompt
  if (current.prompt.includes("$relay")) {
    const token = document.createElement("span")
    token.className = "em"
    token.textContent = "$relay"
    const [before, after] = current.prompt.split("$relay")
    el("prompt").replaceChildren(before, token, after)
  }

  const label = el("copy").querySelector("span")
  label.textContent = "Copy prompt"
  el("copy").onclick = () => copyPrompt(label, current.prompt)
  el("use").hidden = false
  el("demo-link").hidden = true
  el("use").dataset.label = edited ? "Copy both prompts" : "Copy example prompt"
  el("use").textContent = el("use").dataset.label
  el("use").onclick = () =>
    copyPrompt(el("use"), edited ? initial.prompt + "\n\n" + revision.prompt : initial.prompt)
}

function preview() {
  const item = document.createElement("img")
  item.src = el("svg").href
  item.alt = el("image").alt
  el("content").replaceChildren(item)
  el("zoom").textContent = "Zoom in"
  el("zoom").onclick = () =>
    (el("zoom").textContent = item.classList.toggle("zoom") ? "Fit diagram" : "Zoom in")
  view.showModal()
}

el("enlarge").onclick = preview
view.onclose = () => {
  // A new preview may open before the previous dialog's close event runs.
  if (!view.open) {
    el("content").replaceChildren()
  }
}

window.addEventListener("hashchange", show)
show()

function showInput(name) {
  const files = { packages: "packages.zip", traces: "traces.json", compose: "compose.json" }
  const link = el("input")
  const file = files[name]
  link.hidden = !file
  if (file) {
    link.href = "./examples/" + file
    link.textContent = "↓ " + file
  }

  const instruction =
    name === "packages"
      ? "Extract the ZIP into a new workspace."
      : file
        ? "Save the sample input in your agent’s workspace."
        : "The sample project comes with the skill."
  el("context").textContent =
    instruction + " This is a saved preview. Paste the prompt into your agent to run it."
}
