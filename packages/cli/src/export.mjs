import { renderSvg } from "@relay/renderer"
import { findView, checkTarget, Problem } from "./project.mjs"

// Keep only the reachable diagrams so a scoped HTML export cannot expose its siblings.
function subtree(project, view) {
  if (view === project) {
    return project
  }

  const views = new Map(project.details.map((detail) => [detail.id, detail]))
  const included = new Set([view])
  for (const current of included) {
    for (const node of current.nodes) {
      if (node.detail) {
        included.add(views.get(node.detail))
      }
    }
  }

  included.delete(view)
  return { ...view, details: [...included] }
}

function html(project, target) {
  // Keep data inert even if a label contains a closing script tag.
  const { $schema, ...diagram } = project
  const data = JSON.stringify({ ...diagram, target }).replaceAll("<", "\\u003c")
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relay</title><style>
body{margin:0;background:${project.theme === "manual" ? "#f5f2e7" : "#101b1e"}}
main{max-width:1600px;margin:auto}
noscript svg{display:block;width:100%;height:auto}
</style></head>
<body><main><noscript>${renderSvg(diagram, { theme: project.theme, target })}</noscript></main><script type="application/json" id="project">${data}</script>
<script>${RELAY_BROWSER}</script></body></html>`
}

export function render(
  { project, issues },
  format,
  { view: id, target, theme = project.theme, direction, notes } = {},
) {
  if (format !== "svg" && (notes || direction !== undefined)) {
    throw new Problem(
      "ARGUMENT",
      "Use notes and direction only with SVG.",
      notes ? "notes" : "direction",
    )
  }

  if (direction !== undefined) {
    if (!["upstream", "downstream"].includes(direction)) {
      throw new Problem("ARGUMENT", "Choose upstream or downstream.", "direction", [
        "upstream",
        "downstream",
      ])
    }

    if (!target) {
      throw new Problem("REQUIRED", "Supply a target for the dependency direction.", "target")
    }
  }

  const view = findView(project, id)
  checkTarget(view, target)
  const output = format === "html" ? subtree(project, view) : view
  const included = new Set([view.id])
  if (format === "html") {
    for (const detail of output.details) {
      included.add(detail.id)
    }
  }

  return {
    content:
      format === "html"
        ? html({ ...output, theme }, target)
        : renderSvg(view, { theme, target, direction, notes }),
    issues: issues.filter((issue) => included.has(issue.diagram)),
  }
}
