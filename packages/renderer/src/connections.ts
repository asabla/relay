import type { Diagram, DiagramEdge, Waypoint } from "@relay/core"
import type { Palette } from "./themes.js"
import type { Point, Route } from "./layout.js"

const names = {
  call: "One-way",
  both: "Two-way",
  event: "Event",
  stream: "Stream",
  replication: "Replication",
  optional: "Optional",
  fallback: "Fallback",
}
type Pattern = keyof typeof names

function pattern(edge: DiagramEdge): Pattern {
  if (edge.bundle) {
    return "event"
  }

  if (edge.direction === "both" && (!edge.kind || edge.kind === "call")) {
    return "both"
  }

  return edge.kind ?? "call"
}

export function lineName(edge: DiagramEdge) {
  const kind = pattern(edge)
  if (kind === "call") {
    return edge.kind ? "Call" : undefined
  }

  return (edge.direction === "both" && kind !== "both" ? "Two-way " : "") + names[kind]
}

function dashes(kind: Pattern) {
  switch (kind) {
    case "event":
      return ' stroke-dasharray="7 5"'
    case "optional":
      return ' stroke-dasharray="1 7" stroke-linecap="round"'
    case "fallback":
      return ' stroke-dasharray="14 5 3 5"'
    case "replication":
      return ' stroke-dasharray="14 4"'
    default:
      return ""
  }
}

function stroke(path: string, kind: Pattern, ink: string, background: string, width: number) {
  const twin = kind === "stream" || kind === "replication"
  const middle = twin
    ? '<g pointer-events="none"><path d="' +
      path +
      '" stroke="' +
      background +
      '" fill="none" stroke-width="2.75"/></g>'
    : ""
  return `<path d="${path}" fill="none" stroke="${ink}" stroke-width="${twin ? width + 4 : width}" stroke-linejoin="round"${dashes(kind)}/>${middle}`
}

export function wire(route: Route, path: string, ink: string, c: Palette, marked: boolean) {
  const kind = pattern(route.edge)
  const base = `<path d="${path}" fill="none" stroke="${c.background}" stroke-width="${kind === "stream" || kind === "replication" ? 11 : 7}"/>`
  return base + stroke(path, kind, ink, c.background, marked ? 3 : 2.1)
}

export function keys(diagram: Diagram) {
  const used = new Set(diagram.edges.map(pattern))
  return (Object.keys(names) as Pattern[])
    .filter((k) => used.has(k))
    .map((kind) => ({ kind, label: names[kind] }))
}

export function sample(kind: Pattern, ink: string, bg: string) {
  return (
    stroke("M1 0H50", kind, ink, bg, 2.4) +
    `<path d="M56 0l-11-5.5v11Z${kind === "both" ? "M0 0l11-5.5v11Z" : ""}" fill="${ink}"/>`
  )
}

const symbols: Record<Waypoint, string> = {
  encrypt: "M-7 -2h14v11H-7ZM-5 -2v-3a5 5 0 0 1 10 0v3M0 2v3",
  authenticate: "M0 -10l9 3v6Q8 6 0 10Q-8 6-9-1v-6ZM-4 0l3 3 5-6",
  compress: "M-9-9l6 6m0-5v5h-5M9-9 3-3v-5m0 5h5M9 9 3 3v5m0-5h5M-9 9l6-6h-5m5 0v5",
  transform: "M-10-5H5m-4-4 4 4-4 4M10 5H-5m4-4-4 4 4 4",
  retry: "M8-4A9 9 0 1 0 8 4M8-10v6H2",
  decision: "M-10 0H-5L2-7H9M-5 0l7 7h7M6-10l3 3-3 3M6 4l3 3-3 3",
}
export const steps: Record<Waypoint, string> = {
  encrypt: "Encryption",
  authenticate: "Authentication",
  compress: "Compression",
  transform: "Transformation",
  retry: "Retry",
  decision: "Decision",
}

export function waypoint({ edge, step }: Route, c: Palette) {
  if (!edge.waypoint || !step) {
    return ""
  }

  const outline =
    edge.waypoint === "decision"
      ? "M0-22 22 0 0 22-22 0Z"
      : "M-12-17H12L17-12V12L12 17H-12L-17 12V-12Z"
  return `<g data-waypoint="${edge.waypoint}" transform="translate(${step.join(" ")})" fill="${c.top}" stroke="${c.accent}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><title>${steps[edge.waypoint]}</title><path d="${outline}"/><path d="${symbols[edge.waypoint]}" fill="none"/></g>`
}

export function jumpPath(from: Point, to: Point, jumps?: Point[]) {
  if (!jumps?.length) {
    return ""
  }

  const dx = Math.sign(to[0] - from[0]),
    dy = Math.sign(to[1] - from[1])
  const distance = ([x, y]: Point) => dx * x + dy * y
  return jumps
    .sort((a, b) => distance(a) - distance(b))
    .map(([x, y]) => {
      const peakX = x + Math.abs(dy) * 12,
        peakY = y - Math.abs(dx) * 12
      return ` L${x - 9 * dx} ${y - 9 * dy} C${peakX - 9 * dx} ${peakY - 9 * dy} ${peakX + 9 * dx} ${peakY + 9 * dy} ${x + 9 * dx} ${y + 9 * dy}`
    })
    .join("")
}
