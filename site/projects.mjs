import { examples } from "./examples.mjs"

export const projects = {
  distribution: "Satellite telemetry",
  routing: "Signal routing",
  checkout: "Checkout service",
  traces: "OTLP traces",
  compose: "Compose",
  packages: "Repository",
}

export function projectInfo(slug) {
  if (!slug) {
    return
  }

  const name = slug.replace(/-edited$/, "")
  if (!Object.hasOwn(projects, name)) {
    return
  }

  const edited = slug !== name
  const step = edited ? 1 : 0
  return {
    ...examples[name][step],
    name,
    slug,
    edited,
    other: name + (edited ? "" : "-edited"),
    promptLink: "./#" + name + (edited ? "/edit" : ""),
    map: "./map.html?example=" + slug,
    lab: "./lab.html?example=" + slug,
    svg: "./exports.html#diagram=" + slug + "&theme=manual",
  }
}

// Context travels in links so bookmarks, back and multiple tabs work independently.
export function linkProject(slug) {
  const info = projectInfo(slug)
  for (const link of document.querySelectorAll("a[data-destination]")) {
    const key = link.dataset.destination
    link.href = info?.[key] ?? link.dataset.default
  }

  const picker = document.getElementById("example")
  if (picker) {
    picker.value = info?.name ?? ""
    picker.onchange = () => {
      if (document.body.classList.contains("skill")) {
        location.hash = picker.value
      } else {
        location.assign(location.pathname + (picker.value ? "?example=" + picker.value : ""))
      }
    }
  }

  return info
}

// Give the recorded request and both published revisions the same coordinates.
// The skill template itself stays unpinned for authors who use automatic layout.
export function checkoutDiagram(template) {
  const project = structuredClone(template)
  const columns = ["Client", "Access", "Checkout", "Destinations"]
  const positions = { WEB: [0, 0], GW: [1, 0], ORD: [2, 0], DB: [3, 0], BUS: [3, 1] }
  for (const node of project.nodes) {
    node.at = positions[node.id]
    node.zone = columns[node.at[0]]
  }

  const steps = ["Request", "Validation", "Commit", "Publication"]
  for (const [index, node] of project.details[0].nodes.entries()) {
    node.at = [index, 0]
    node.zone = steps[index]
  }

  return project
}
