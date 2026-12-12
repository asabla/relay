import { xml } from "./xml.js"
import { glyph, type Glyph } from "./panel.js"
import { neighborhood } from "./focus.js"
import { defineDiagram, type Diagram, type DiagramNode } from "@relay/core"
import { layout, textWidth, type Point, type Route } from "./layout.js"
import { placeLabels } from "./labels.js"
import { drawSymbol, isSymbolName, symbols, type SymbolName } from "./symbols.js"
import { themes, type Palette, type Theme } from "./themes.js"

export type { Theme } from "./themes.js"

export interface RenderOptions {
  readonly theme?: Theme
  /** Named drawings in the centred 120 by 96 symbol frame. */
  readonly glyphs?: Readonly<Record<string, Glyph>>
}

export interface SvgOptions extends RenderOptions {
  /** Emphasize one component or connection and its direct relationships. */
  readonly target?: string
  /** Print descriptions in a keyed technical notes block. */
  readonly notes?: boolean
}

/** Render a single built-in symbol on a transparent background. */
export function renderSymbol(name: SymbolName, { theme = "mission-control" }: RenderOptions = {}) {
  if (!isSymbolName(name)) throw new RangeError("Unknown Relay symbol")
  const color = palette(theme)
  const title = xml(symbols[name])
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="96" viewBox="-60 -48 120 96" role="img" aria-label="${title}">
  <title>${title}</title>
  ${drawSymbol(name, color)}
</svg>`
}

function palette(theme: Theme) {
  if (typeof theme !== "string" || !Object.hasOwn(themes, theme))
    throw new TypeError("Expected a manual or mission-control theme")
  return themes[theme]
}

export const cornerPath = "M-55 -41v-14h14M41 -55h14v14M55 82v14H41M-41 96h-14V82"

function nodeMarkup(
  node: DiagramNode,
  [x, y]: Point,
  color: Palette,
  marked = false,
  selected = false,
  artwork?: string,
): string {
  const name = xml(node.label)
  const id = xml(node.id)
  const corners = marked
    ? `<path d="${cornerPath}" stroke="${color.accent}" stroke-width="${selected ? 3 : 1.75}" fill="none"/>\n    `
    : ""
  return `<g data-node="${id}" transform="translate(${x} ${y})">
    <title>${name}${node.description ? " — " + xml(node.description) : ""}</title>
    ${corners}${artwork ?? drawSymbol(node.symbol, color)}
    <text y="66" font-size="16" font-weight="bold">${name}</text>
    <text y="86" fill="${color.muted}" font-size="12" font-family="monospace">${id}</text>
  </g>`
}

function edgeMarkup({ edge, points }: Route, color: Palette, marked = false): string {
  const ink = marked ? color.accent : color.trace
  const [x, y] = points[0]!
  const [endX, endY] = points.at(-1)!
  const [prevX, prevY] = points.at(-2)!
  const angle = endY === prevY ? (endX > prevX ? 0 : 180) : endY > prevY ? 90 : -90
  const path = "M" + points.map((p) => p.join(" ")).join(" L")
  return `<g data-edge="${xml(edge.id)}" fill="${ink}">
    <title>${xml(edge.from)} → ${xml(edge.to)}${edge.label ? " · " + xml(edge.label) : ""}</title>
    <path d="${path}" fill="none" stroke="${color.background}" stroke-width="7"/>
    <path d="${path}" fill="none" stroke="${ink}" stroke-width="${marked ? 3 : 1.75}" stroke-linejoin="round"/>
    <rect x="${x - 2.5}" y="${y - 2.5}" width="5" height="5" fill="${color.background}" stroke="${ink}" stroke-width="1.5"/>
    <path d="M0 0L-9 -4.5V4.5Z" transform="translate(${endX} ${endY}) rotate(${angle})"/>
  </g>`
}

function grid(width: number, height: number, color: Palette) {
  // Bound the SVG size even for diagrams with very sparse grids.
  const step = Math.max(24, Math.ceil(Math.max(width, height) / 200))
  const lines = []
  const ticks = []
  const cx = width / 2
  const cy = (height + 56) / 2
  // Register the major divisions against the centre of the plotting area.
  for (let i = -Math.floor(cx / step); i <= cx / step; i++) {
    const x = cx + i * step
    lines.push(`M${x} 56V${height}`)
    if (x < 32 || x > width - 32) continue
    const length = i % 5 === 0 ? 9 : 4
    ticks.push(`M${x} 56v${length}M${x} ${height}v-${length}`)
  }
  const rows = Math.floor((cy - 56) / step)
  for (let i = -rows; i <= rows; i++) {
    const y = cy + i * step
    lines.push(`M0 ${y}H${width}`)
    if (y < 88 || y > height - 32) continue
    const length = i % 5 === 0 ? 9 : 4
    ticks.push(`M0 ${y}h${length}M${width} ${y}h-${length}`)
  }
  return `<g aria-hidden="true" fill="none">
    <path d="${lines.join("")}" stroke="${color.grid}" stroke-opacity=".27"/>
    <path d="${ticks.join("")}" stroke="${color.muted}" stroke-opacity=".6"/>
    <path d="M10 79v-13h13M${width - 23} 66h13v13M10 ${height - 23}v13h13M${width - 23} ${height - 10}h13v-13" stroke="${color.muted}" stroke-width="1.5"/>
    <path d="M${cx - 5} 56h10l-5 7ZM${cx - 5} ${height}h10l-5 -7Z" fill="${color.accent}"/>
  </g>`
}

/** Produce a self-contained SVG without accessing the DOM or a telemetry source. */
export function renderSvg(
  input: Diagram,
  { theme = "mission-control", target, glyphs, notes }: SvgOptions = {},
): string {
  return draw(defineDiagram(input), theme, undefined, target, glyphs, notes)
}

export function diagramCounts(diagram: Diagram) {
  const nodes = diagram.nodes.length
  const links = diagram.edges.length
  return `${nodes} NODE${nodes === 1 ? "" : "S"}   /   ${links} LINK${links === 1 ? "" : "S"}`
}

function titleBlock(diagram: Diagram, width: number, color: Palette) {
  const title = xml(diagram.title)
  const idWidth = textWidth(diagram.id, 13) + 32
  const keyX = width - idWidth
  const counts = diagramCounts(diagram)
  const showCounts = keyX > textWidth(diagram.title, 20) + textWidth(counts, 12) + 112
  const id = xml(diagram.id)
  return `<rect width="100%" height="56" fill="${color.header}"/>
  <path d="M0 56H${width}" stroke="${color.grid}"/>
  <path d="M22 38l7 -20h6l-7 20Z" fill="${color.stripe}"/>
  <path d="M31 38l7 -20h6l-7 20Z" fill="${color.accent}"/>
  <path d="M40 38l7 -20h6l-7 20Z" fill="${color.gold}"/>
  <text x="66" y="35" font-size="20" font-weight="bold">${title}</text>
  ${showCounts ? `<text x="${keyX - 18}" y="33" font-family="monospace" font-size="12" fill="${color.muted}" text-anchor="end">${counts}</text>` : ""}
  <path d="M${keyX} 12H${width - 12}v32H${keyX + 6}l-6 -6Z" fill="${color.text}"/>
  <text x="${keyX + (idWidth - 12) / 2}" y="33" fill="${color.background}" font-family="monospace" font-weight="bold" font-size="13" text-anchor="middle">${id}</text>`
}

// Reserve space for live edge readings before placing any components.
export function draw(
  diagram: Diagram,
  theme: Theme,
  live?: ReadonlySet<string>,
  target?: string,
  glyphs?: RenderOptions["glyphs"],
  notes = false,
): string {
  const focused = target === undefined ? undefined : neighborhood(diagram, target)
  const marked = new Set(focused ? [...focused.nodes, ...focused.edges].map((item) => item.id) : [])
  const color = palette(theme)
  const { width, height, centers, routes, halfWidth, bands } = layout(diagram)
  const labels = placeLabels(routes, centers, halfWidth, width, height, live, undefined, bands)
  // Paint emphasized connections last so that they stay visible at crossings.
  if (focused) routes.sort((a, b) => Number(marked.has(a.edge.id)) - Number(marked.has(b.edge.id)))
  // Mounted views put the title in the fixed path bar, outside the scrolling SVG.
  const offset = live ? 56 : 0
  const footnotes = notes
    ? diagram.nodes.flatMap((n) => {
        if (!n.description) return []
        const chars = [...(n.id + "  /  " + n.description)]
        const perLine = Math.floor((width - 52) / 14)
        const lines = []
        for (let i = 0; i < chars.length; i += perLine)
          lines.push(chars.slice(i, i + perLine).join(""))
        return lines
      })
    : []
  const sheetHeight = height + (footnotes.length ? 32 + 20 * footnotes.length : 0)
  const title = xml(diagram.title)
  const id = xml(diagram.id)
  const description = [
    ...(target === undefined ? [] : ["Highlighted " + target]),
    ...diagram.nodes.map((n) => `${n.id}: ${n.label}${n.description ? " — " + n.description : ""}`),
    ...diagram.edges.map((e) => `${e.from} → ${e.to}${e.label ? " (" + e.label + ")" : ""}`),
  ].join(". ")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${sheetHeight - offset}" viewBox="0 ${offset} ${width} ${sheetHeight - offset}" role="img" aria-label="${title}" data-diagram="${id}" font-family="Arial, sans-serif" fill="${color.text}">
  <title>${title}</title>
  <desc>${xml(description || diagram.id)}</desc>
  <rect width="100%" height="${sheetHeight}" fill="${color.background}"/>
  ${grid(width, height, color)}
  ${live ? "" : titleBlock(diagram, width, color)}
  ${bands
    .map(
      ({ zone, x, y, width: w }) => `<g data-zone="${xml(zone)}">
    <rect x="${x + 16}" y="${y - 116}" width="${w - 32}" height="228" rx="5" fill="${color.header}" fill-opacity=".52" stroke="${color.muted}" stroke-dasharray="6 4"/>
    <text x="${x + 30}" y="${y - 93}" font-family="monospace" font-size="12" font-weight="bold" fill="${color.muted}">${xml(zone)}</text>
  </g>`,
    )
    .join("")}
  <g text-anchor="middle">
    ${routes.map((r) => edgeMarkup(r, color, marked.has(r.edge.id))).join("\n    ")}
    ${diagram.nodes.map((n) => nodeMarkup(n, centers.get(n.id)!, color, marked.has(n.id), n.id === target, glyphs && Object.hasOwn(glyphs, n.symbol) ? glyph(glyphs[n.symbol]!, theme) : undefined)).join("\n    ")}
    ${labels.map(({ x, y, text, id }) => `<text${live ? ` data-edge-label="${xml(id)}"` : ""} x="${x}" y="${y}" font-size="12" font-family="monospace" fill="${color.muted}" stroke="${color.background}" stroke-width="5" paint-order="stroke">${xml(text)}</text>`).join("\n    ")}
  </g>
  ${footnotes.length ? `<g font-family="monospace" font-size="12" fill="${color.text}"><rect y="${height}" width="100%" height="${sheetHeight - height}" fill="${color.header}"/>${footnotes.map((line, i) => `<text x="24" y="${height + 24 + i * 20}">${xml(line)}</text>`).join("")}</g>` : ""}
</svg>`
}
