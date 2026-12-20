import { startTour } from "./tour.mjs"
import { mount } from "@relay/renderer/browser"
import { readProject, findView } from "../packages/cli/src/project.mjs"
import { linkProject, projectInfo, projects } from "./projects.mjs"

const el = (id) => document.getElementById(id)
const slug = new URLSearchParams(location.search).get("example")
const info = linkProject(slug)

// Match the walkthrough to a connection by its endpoints, including projects with generated IDs.
const targets = {
  routing: ["DEC", "DB"],
  checkout: ["ORD", "ORD"],
  distribution: ["ARC", "ARC"],
  traces: ["payments", "payments"],
  compose: ["db", "cache"],
  packages: ["storage", "audit"],
}

function describe(project, edge) {
  const name = (id) => project.nodes.find((node) => node.id === id).label
  return name(edge.from) + (edge.direction === "both" ? " ↔ " : " → ") + name(edge.to)
}

function connections(view, display) {
  el("paths").replaceChildren(
    ...view.edges.map((edge) => {
      const button = document.createElement("button")
      const note = document.createElement("span")
      note.textContent = [edge.label, edge.annotation].filter(Boolean).join(" · ")
      button.append(describe(view, edge), note)
      button.dataset.path = edge.id
      button.setAttribute("aria-pressed", String(display.selected === edge.id))
      button.onclick = () => {
        display.select(edge.id)
        display.center()
      }

      return button
    }),
  )
}

function tools(show) {
  const button = el("show-tools")
  button.hidden = false
  button.setAttribute("aria-expanded", String(show))
  button.textContent = show ? "Hide tools" : "Tools"
  el("drawing").toggleAttribute("data-simple", !show)
}

const steps = {
  encrypt: "The ground station encrypts the frames before transmission.",
  compress: "The decoder compresses each frame before storage.",
  retry: "The sender retries after a failed attempt.",
}

function markSelection(project, id, viewId) {
  const view = findView(project, viewId)
  const edge = view.edges.find((item) => item.id === id)
  const node = view.nodes.find((item) => item.id === id)
  const message = edge?.span?.log ?? steps[edge?.waypoint] ?? node?.description
  el("map-hint").textContent =
    message ?? (id ? "Select Inspect for details and connected components." : info.hint)
  for (const label of el("drawing").querySelectorAll("[data-edge-label]")) {
    label.toggleAttribute("data-picked", label.dataset.edgeLabel === id)
  }

  for (const row of el("paths").children) {
    row.setAttribute("aria-pressed", String(row.dataset.path === id))
  }
}

function setupTools() {
  tools(false)
  const button = el("show-tools")
  button.onclick = () => tools(button.getAttribute("aria-expanded") !== "true")
  // The explorer focuses these controls synchronously. Reveal them before its handlers run.
  el("drawing").addEventListener(
    "keydown",
    (event) => {
      if (
        event.target.closest("[data-viewport]") &&
        ["?", "/"].includes(event.key) &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        tools(true)
      }
    },
    true,
  )
  el("drawing").addEventListener(
    "click",
    (event) => {
      if (event.target.closest("[data-summary] button:not([aria-label])")) {
        tools(true)
      }
    },
    true,
  )
}

async function explore(info) {
  el("tour").remove()
  el("project-map").hidden = false
  el("map-title").textContent = projects[info.name]
  const picker = el("example")
  const choice = new Option("Change example", "choose", true, true)
  choice.disabled = true
  picker.prepend(choice)
  picker.selectedIndex = 0
  el("tour-views").remove()
  el("revisions").hidden = false
  el("map-hint").textContent = info.hint
  el("open-lab").textContent = info.name === "traces" ? "Replay in Lab →" : "Edit in Lab →"
  el("version").textContent = info.edited ? "Follow-up" : "Original"
  el("project-prompt").textContent = info.prompt
  el("original").href = projectInfo(info.name).map
  el("follow").href = projectInfo(info.name + "-edited").map
  el(info.edited ? "follow" : "original").setAttribute("aria-current", "page")
  el("offline").href = "./examples/" + info.slug + ".html"
  const response = await fetch("./examples/" + info.slug + ".relay.json")
  if (!response.ok) {
    throw Error("Could not load the project.")
  }

  const { project } = readProject(await response.json())
  setupTools()
  const display = mount(el("drawing"), project, {
    explorer: true,
    showNavigator: true,
    theme: "manual",
    layer: project.edges.some((edge) => edge.annotation) ? "notes" : "map",
    details: project.details.map((diagram) => ({ diagram })),
    onNavigate(id) {
      if (id !== project.id) {
        tools(true)
      }

      connections(findView(project, id), display)
    },
    onSelect: (id, viewId) => markSelection(project, id, viewId),
  })
  connections(project, display)
  const target = targets[info.name][Number(info.edited)]
  const open = info.name === "checkout" && !info.edited
  el("locate").textContent = open ? "Open order service →" : "Show connection →"
  el("locate").onclick = () => {
    while (display.back()) {}

    if (open) {
      display.open(target)
    } else {
      display.select(project.edges.find((edge) => edge.to === target).id)
      display.center()
    }
  }
}

if (info) {
  explore(info).catch(() => {
    el("map-error").textContent =
      "The project could not be opened. Choose another example or reload this page."
  })
} else {
  el("project-map").remove()
  startTour()
}
