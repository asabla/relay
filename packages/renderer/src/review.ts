import { preparePublication } from "./publication.js"
import type { Profile } from "./paper.js"
import type { View } from "./view.js"
import type { RenderOptions } from "./svg.js"

function save(doc: Document, filename: string, contents: string, type: string) {
  const link = doc.createElement("a")
  const url = URL.createObjectURL(new Blob([contents], { type }))
  link.download = filename
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Compare real text boxes in the preview as a second check after route placement.
function overlaps(svg: SVGSVGElement) {
  const boxes = Array.from(svg.querySelectorAll("text,[data-waypoint]"), (t) =>
    t.getBoundingClientRect(),
  ).sort((a, b) => a.left - b.left)
  let count = 0
  for (const [i, a] of boxes.entries()) {
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j]!
      if (b.left >= a.right) {
        break
      }

      if (a.top < b.bottom && a.bottom > b.top) {
        count++
      }
    }
  }

  return count
}

function reviewRow(doc: Document, label: string, value: string, ok = true) {
  const row = doc.createElement("div")
  const status = doc.createElement("span")
  status.textContent = ok ? "✓" : "!"
  status.dataset.pass = String(ok)
  const result = doc.createElement("b")
  result.textContent = value
  row.append(status, label, result)
  return row
}

type Report = ReturnType<typeof preparePublication>["review"]

function checks(panel: HTMLElement, review: Report, collisions: number) {
  const doc = panel.ownerDocument
  const readable = review.labelPx === null || review.labelPx >= review.minimumPx
  const px = review.labelPx === null ? "None" : review.labelPx.toFixed(1) + " px"
  panel.replaceChildren(
    reviewRow(doc, "Link labels", px, readable),
    reviewRow(doc, "Text overlaps", String(collisions), !collisions),
    reviewRow(doc, "Layout warnings", String(review.issues.length), !review.issues.length),
  )
  const status = doc.createElement("section")
  status.dataset.pass = String(review.passed && !collisions)
  status.setAttribute("role", "status")
  const title = doc.createElement("strong")
  title.textContent = review.passed && !collisions ? "Ready to export" : "Review needed"
  const reason = doc.createElement("p")
  reason.textContent = advice(review, collisions)
  status.append(title, reason)
  panel.append(status)
}

function advice(review: Report, count: number) {
  if (review.issues.length) {
    const issue = review.issues[0]!
    const reason =
      issue.code === "WAYPOINT_COLLISION"
        ? "No room for the inline step"
        : issue.code === "EDGE_CROSSING"
          ? "No room for a line jump"
          : "Crowded label"
    return reason + " on " + issue.edges.join(" and ") + ". Move a component or change the route."
  }

  if (count) {
    return "Check the routes and labels. Try a wider output or move the affected components."
  }

  if (review.labelPx === null) {
    return "This view has no connection labels."
  }

  if (review.labelPx < review.minimumPx) {
    return review.optimized
      ? "Use a wider output to reach 14 px."
      : "Optimize labels or increase the target width."
  }

  if (review.originalLabelPx !== null && review.labelPx > review.originalLabelPx) {
    return (
      "Increased link labels from " +
      review.originalLabelPx.toFixed(1) +
      " to " +
      review.labelPx.toFixed(1) +
      " px. Component positions are unchanged."
    )
  }

  return "Link labels meet the 14 px target at this width."
}

const template = `<section data-proof>
 <div data-proof-title><span></span><output></output></div><div data-paper></div><span>SVG preview</span>
 </section>
 <div data-settings>
 <div><h2>Export diagram</h2><button type="button" aria-label="Close preview" data-close-review>×</button></div>
 <label>Profile<select data-profile><option value="manual">Manual</option><option value="minimal">Minimal</option><option value="monochrome">Monochrome</option></select></label>
 <label>Target width<select data-width><option value="960">960 px</option><option value="1120" selected>1120 px</option><option value="1440">1440 px</option><option value="1920">1920 px</option></select></label>
 <h3>Layout review</h3><div data-checks></div>
 <button type="button" data-optimize></button><button type="button" data-report>Save review JSON</button>
 <p>Exports this diagram without metric samples, span IDs or logs. Review your own labels and descriptions before sharing.</p>
 <button type="button" data-save-print>Save SVG</button></div>`

export function setupReview(
  button: HTMLButtonElement,
  current: () => View,
  glyphs?: RenderOptions["glyphs"],
) {
  const doc = button.ownerDocument
  const dialog = doc.createElement("dialog")
  dialog.dataset.printReview = ""
  dialog.setAttribute("aria-label", "Export diagram")
  dialog.innerHTML = template
  const get = <T extends HTMLElement = HTMLButtonElement>(selector: string) =>
    dialog.querySelector<T>(selector)!
  const profile = get<HTMLSelectElement>("[data-profile]")
  const width = get<HTMLSelectElement>("[data-width]")
  const optimize = get("[data-optimize]")
  const sheet = get<HTMLElement>("[data-paper]")
  let optimized = true
  let version = 0

  function render() {
    const diagram = current().diagram
    const { svg, review } = preparePublication(
      diagram,
      { profile: profile.value as Profile, width: Number(width.value), optimize: optimized },
      glyphs,
    )
    const name = diagram.id.replace(/[^a-zA-Z0-9_-]+/g, "-") || "diagram"
    // The markup comes from the same escaping renderer as the live map.
    sheet.innerHTML = svg
    const image = sheet.querySelector("svg")!
    get("output").textContent = width.value + " × " + image.getAttribute("height") + " px"
    get("[data-proof-title] span").textContent = name + ".svg"
    optimize.textContent = optimized ? "Reset label sizes" : "Optimize labels"
    optimize.disabled =
      review.originalLabelPx === null || review.originalLabelPx >= review.minimumPx
    get("[data-save-print]").onclick = () => save(doc, name + ".svg", svg, "image/svg+xml")
    const token = ++version

    function measure() {
      if (!dialog.open || version !== token) {
        return
      }

      const textOverlaps = overlaps(image)
      checks(get("[data-checks]"), review, textOverlaps)
      const result = { ...review, textOverlaps, passed: review.passed && !textOverlaps }
      get("[data-report]").onclick = () =>
        save(doc, name + ".review.json", JSON.stringify(result, null, 2), "application/json")
    }

    measure()
    void doc.fonts.ready.then(measure)
  }

  dialog.onchange = render

  optimize.onclick = () => {
    optimized = !optimized
    render()
  }

  get("[data-close-review]").onclick = () => dialog.close()
  button.onclick = () => {
    button.closest("[data-relay-workspace]")!.append(dialog)
    dialog.showModal()
    render()
  }

  dialog.onclose = () => {
    dialog.remove()
    button.focus({ preventScroll: true })
  }

  return () => {
    dialog.remove()
    button.onclick = null
  }
}
