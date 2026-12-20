import { preparePublication, renderSvg } from "@relay/renderer"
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

// The interactive page follows the system theme unless the export chose one.
function html(project, target, chosenTheme, layer, inspector) {
  // Keep data inert even if a label contains a closing script tag.
  const { $schema, ...diagram } = project
  const data = JSON.stringify({ ...diagram, target, chosenTheme, layer, inspector }).replaceAll(
    "<",
    "\\u003c",
  )
  const systemLight = chosenTheme
    ? ""
    : "@media (prefers-color-scheme:light){body{background:#f5f2e7}}"
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relay</title><style>
body{margin:0;background:${project.theme === "manual" ? "#f5f2e7" : "#101b1e"}}
${systemLight}
body:has([data-relay-theme=manual]){background:#f5f2e7}
body:has([data-relay-theme=mission-control]){background:#101b1e}
main{max-width:1920px;margin:auto;--relay-map-height:max(320px,calc(100dvh - var(--relay-header-height,58px)))}
@media (max-width:899px){main:has([data-inspector]:not([hidden])){--relay-map-height:clamp(230px,36dvh,370px)}}
@media (max-width:720px){main:has([data-views]:not([hidden])){--relay-map-height:clamp(230px,36dvh,370px)}}
noscript svg{display:block;width:100%;height:auto}
main [data-relay-theme=manual] [data-header]{border-bottom:2px solid currentColor;padding-block:16px}
main [data-relay-theme=manual] [data-relay-path]::before{font-style:normal;font-size:26px;letter-spacing:-1.5px}
main [data-relay-theme=manual] [data-relay-path] strong{letter-spacing:-.03em;overflow:hidden;text-overflow:ellipsis}
main [data-relay-theme=manual] [data-viewport]{background:linear-gradient(90deg,#607d7414 1px,transparent 1px),linear-gradient(#607d7414 1px,transparent 1px);background-size:20px 20px}
main [data-relay-theme=manual] :is([data-map-controls],[data-summary],[data-layers]){border-radius:3px;box-shadow:none}
@media(min-width:1000px){main:has([data-relay-theme]){padding-inline:3.4%;box-sizing:border-box}}
</style></head>
<body><main><noscript>${renderSvg(diagram, { theme: project.theme, target, layer })}</noscript></main><script type="application/json" id="project">${data}</script>
<script>${RELAY_BROWSER}</script></body></html>`
}

const presets = {
  documentation: { theme: "manual", layer: "notes" },
  architecture: { theme: "manual", layer: "map" },
  interactive: { layer: "map" },
  presentation: { layer: "map" },
  operations: { theme: "mission-control", layer: "metrics" },
  investigation: { theme: "mission-control", layer: "metrics", inspector: true },
}
export const presetNames = Object.keys(presets)
export const layers = ["map", "notes", "metrics"]

function resolveOptions(options) {
  if (options.preset !== undefined && !Object.hasOwn(presets, options.preset)) {
    throw new Problem("ARGUMENT", "Unknown output preset.", "preset", presetNames)
  }

  const defaults = presets[options.preset] ?? {}
  const layer = options.layer ?? defaults.layer ?? "map"
  if (!layers.includes(layer)) {
    throw new Problem("ARGUMENT", "Choose map, notes or metrics.", "layer", layers)
  }

  return {
    ...options,
    theme: options.theme ?? defaults.theme,
    layer,
    inspector: defaults.inspector ?? false,
  }
}

export function render({ project, issues }, format, options = {}) {
  if (isPrint(options)) {
    return printOutput(project, format, options)
  }

  const {
    view: id,
    target,
    theme: chosenTheme,
    direction,
    notes,
    layer,
    inspector,
  } = resolveOptions(options)
  const theme = chosenTheme ?? project.theme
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
        ? html({ ...output, theme }, target, chosenTheme, layer, inspector)
        : renderSvg(view, { theme, target, direction, notes, layer }),
    issues: issues.filter((issue) => included.has(issue.diagram)),
  }
}

export function publication(project, { view, profile, width }) {
  const diagram = findView(project, view)
  try {
    return preparePublication(diagram, {
      profile,
      width: width === undefined ? undefined : Number(width),
    })
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Problem(
        "ARGUMENT",
        error.message,
        error.message.includes("width") ? "width" : "profile",
      )
    }

    throw error
  }
}

function printOutput(project, format, options) {
  if (
    format !== "svg" ||
    ["theme", "layer", "preset", "direction", "target", "notes"].some(
      (k) => options[k] !== undefined,
    )
  ) {
    throw new Problem("ARGUMENT", "Use a print profile with SVG and a view only.", "profile")
  }

  const { svg, review } = publication(project, options)
  return { content: svg, issues: review.issues, review }
}

function isPrint(options) {
  return options.profile !== undefined || options.width !== undefined
}
