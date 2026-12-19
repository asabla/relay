import { keys, sample } from "./connections.js"
import type { Diagram, DiagramEdge } from "@relay/core"
import { textWidth } from "./layout.js"
import type { Palette } from "./themes.js"
import { xml } from "./xml.js"

// The portable CLI embeds its licensed Latin font subsets. SDK hosts can supply
// the same families in their stylesheet or rely on system fonts.
declare const RELAY_FONTS: string
export const printFonts = typeof RELAY_FONTS === "string" ? RELAY_FONTS : ""
export const profiles = ["manual", "minimal", "monochrome"] as const
export type Profile = (typeof profiles)[number]
export interface PublicationOptions {
  readonly profile?: Profile
  readonly width?: number
  readonly optimize?: boolean
}

export function printPlan(naturalWidth: number, options: PublicationOptions) {
  const { profile = "manual", width = 1120, optimize = true } = options
  if (!profiles.includes(profile)) {
    throw new RangeError("Choose manual, minimal or monochrome")
  }

  if (!Number.isSafeInteger(width) || width < 320 || width > 16384) {
    throw new RangeError("Choose an integer SVG width from 320 to 16384 pixels")
  }

  const scale = width / naturalWidth
  // Stop growing text before a single line can consume a whole icon row.
  const size = optimize ? Math.min(26, Math.max(15, Math.ceil(14 / scale))) : 15
  return {
    profile,
    width,
    scale,
    size,
    optimize,
    collisions: new Set<string>(),
    crossings: { bridged: 0, conflicts: new Map<string, string[]>() },
  }
}

export type PrintPlan = ReturnType<typeof printPlan>

export function printSource(input: Diagram, minimal: boolean): Diagram {
  const edges = input.edges.map(({ metric, span, annotation, marker, ...edge }) =>
    minimal
      ? edge
      : {
          ...edge,
          ...(annotation && { annotation }),
          ...(marker && { marker }),
        },
  )
  return { ...input, edges }
}

export function paperPalette(color: Palette): Palette {
  return {
    ...color,
    background: "#ffffff",
    text: "#141414",
    ink: "#151515",
    trace: "#222222",
    header: "#f3f3f3",
    muted: "#454545",
    accent: "#202020",
    top: "#ffffff",
    side: "#dddddd",
    board: "#eeeeee",
    shade: "#646464",
    stripe: "#111111",
    gold: "#626262",
    grid: "#bcbcbc",
    warning: "#222222",
  }
}

export function headers(
  bands: readonly { zone: string; x: number; width: number }[],
  color: Palette,
  height: number,
) {
  return bands
    .map(({ zone, x, width }, i) => {
      const title = zone.toUpperCase()
      const start = x + 64 + textWidth(title, 15)
      const right = x + width - 18
      const rule =
        start < right
          ? `<path d="M${start} 85H${right}" stroke="${color.shade}" opacity=".6"/>`
          : ""
      const separator = i
        ? `<path d="M${x} 116V${height - 16}" stroke="${color.shade}" opacity=".5" stroke-dasharray="4 8"/>`
        : ""
      return `<g data-zone="${xml(zone)}" font-family="DM Mono,monospace" font-size="15" letter-spacing="1.25">
 <text x="${x + 16}" y="90" fill="${color.accent}">${String(i + 1).padStart(2, "0")}</text>
 <text x="${x + 51}" y="90" fill="${color.muted}">${xml(title)}</text>${rule}${separator}</g>`
    })
    .join("")
}

const markers = {
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l4 2",
  refresh: "M4 9a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 15a8 8 0 0 1-14 3l-2-3m0 5v-5h5",
  limit: "M3 16h6V8h6v8h6M3 11h2m14 0h2",
}
export function noteMarker(
  edge: DiagramEdge,
  x: number,
  y: number,
  size: number,
  color: Palette,
  width?: number,
) {
  if (!edge.marker || !edge.annotation) {
    return ""
  }

  const left = x - (width || textWidth(edge.annotation, size * 0.8)) / 2 - size * 1.37
  return `<path data-note-marker="${xml(edge.id)}" transform="translate(${left} ${y - size * 0.95}) scale(${size / 20})" d="${markers[edge.marker]}" fill="none" stroke="${color.muted}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
}

export function legend(diagram: Diagram, width: number, y: number, c: Palette) {
  const entries = keys(diagram)
  const stride = Math.min(210, Math.floor((width - 48) / entries.length))
  if (stride < 176) {
    return ""
  }

  return `<g transform="translate(0 ${y})" font-family="Inter,Arial,sans-serif" font-size="16" fill="${c.muted}"><path d="M0 0H${width}" stroke="${c.grid}"/>${entries.map(({ kind, label }, i) => `<g transform="translate(${30 + i * stride} 33)">${sample(kind, c.trace, c.background)}<text x="68" y="6">${label}</text></g>`).join("")}</g>`
}
