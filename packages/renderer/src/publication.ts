import { defineDiagram, type Diagram } from "@relay/core"
import { draw, type RenderOptions } from "./svg.js"
import { layout } from "./layout.js"
import { printPlan, printSource, type PublicationOptions } from "./paper.js"
import { inspectDiagram } from "./inspect.js"

/** Prepare the artwork and its size check together, so preview and download agree. */
export function preparePublication(
  input: Diagram,
  options: PublicationOptions = {},
  glyphs?: RenderOptions["glyphs"],
) {
  const diagram = printSource(defineDiagram(input), options.profile === "minimal")
  const plan = printPlan(layout(diagram).width, options)
  const svg = draw(
    diagram,
    { theme: "manual", layer: "notes", ...(glyphs && { glyphs }) },
    undefined,
    plan,
  )
  const hasLabels = diagram.edges.some((e) => e.label || e.bundle || e.annotation)
  const pixels = (size: number) => Math.floor(100 * size * plan.scale) / 100
  const issues = inspectDiagram(diagram).filter((i) => i.code !== "LABEL_COLLISION")
  for (const id of plan.collisions) {
    issues.push({ code: "LABEL_COLLISION", edges: [id] })
  }

  const labelPx = hasLabels ? pixels(plan.size) : null
  const review = {
    diagram: diagram.id,
    profile: plan.profile,
    width: plan.width,
    optimized: plan.optimize,
    labelPx,
    originalLabelPx: hasLabels ? pixels(15) : null,
    minimumPx: 14,
    issues,
    passed: (!hasLabels || plan.size * plan.scale >= 14) && issues.length === 0,
  }
  return { svg, review }
}
