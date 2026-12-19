import { headers, legend, noteMarker, paperPalette, printFonts, type PrintPlan } from "./paper.js"
import { bridges } from "./routing.js"
import { wire, waypoint, jumpPath, steps } from "./connections.js"
import { xml } from "./xml.js"
import { glyph, type Glyph } from "./panel.js"
import { sheetIndex } from "./sheet.js"
import { dependencies, neighborhood, type DependencyDirection } from "./focus.js"
import { defineDiagram, type Diagram, type DiagramNode, type DiagramEdge } from "@relay/core"
import { metricText, type Bundle, layout, textWidth, type Point, type Route } from "./layout.js"
import { placeLabels, lineSpacing } from "./labels.js"
import { drawSymbol, isSymbolName, symbols, type SymbolName } from "./symbols.js"
import { themes, type Palette, type Theme } from "./themes.js"

export type { Theme } from "./themes.js"

export type Layer = "map" | "notes" | "metrics"

export interface RenderOptions {
  readonly layer?: Layer
  readonly theme?: Theme
  /** Named drawings in the centred 120 by 96 symbol frame. */
  readonly glyphs?: Readonly<Record<string, Glyph>>
}

export interface SvgOptions extends RenderOptions {
  /** Emphasize one component or connection and its direct relationships. */
  readonly target?: string
  /** Highlight only the recorded hops of this trace. */
  readonly traceId?: string
  /** Follow the target’s upstream or downstream connections through the current view. */
  readonly direction?: DependencyDirection
  /** Print descriptions in a keyed technical notes block. */
  readonly notes?: boolean
}

/** Render a single built-in symbol on a transparent background. */
export function renderSymbol(name: SymbolName, { theme = "mission-control" }: RenderOptions = {}) {
  if (!isSymbolName(name)) {
    throw new RangeError("Unknown Relay symbol")
  }

  const color = palette(theme)
  const title = xml(symbols[name])
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="96" viewBox="-60 -48 120 96" role="img" aria-label="${title}">
  <title>${title}</title>
  ${drawSymbol(name, color)}
</svg>`
}

function palette(theme: Theme) {
  if (typeof theme !== "string" || !Object.hasOwn(themes, theme)) {
    throw new TypeError("Expected a manual or mission-control theme")
  }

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
  size = 16,
): string {
  const name = xml(node.label)
  const id = xml(node.id)
  const corners = marked
    ? `<path d="${cornerPath}" stroke="${color.accent}" stroke-width="${selected ? 3 : 1.75}" fill="none"/>\n    `
    : ""
  return `<g data-node="${id}" transform="translate(${x} ${y})">
    <title>${name}${node.description ? " — " + xml(node.description) : ""}</title>
    ${corners}${artwork ?? drawSymbol(node.symbol, color)}
    <text y="66" font-size="${size}" font-weight="bold">${name}</text>
    <text y="87" fill="${color.muted}" font-size="${size === 16 ? 12 : 14}" font-family="DM Mono,monospace">${id}</text>
  </g>`
}

function edgeMarkup(route: Route, color: Palette, marked = false, warning = false): string {
  const { edge, points, joined } = route
  const ink = warning ? color.warning : marked ? color.accent : color.trace
  const [x, y] = points[0]!
  const [endX, endY] = points.at(-1)!
  const [prevX, prevY] = points.at(-2)!
  const angle = endY === prevY ? (endX > prevX ? 0 : 180) : endY > prevY ? 90 : -90
  const path = roundedPath(points, route.jumps)
  const start =
    edge.direction === "both"
      ? reverseArrow(points)
      : joined
        ? ""
        : `<rect x="${x - 2.5}" y="${y - 2.5}" width="5" height="5" fill="${color.background}" stroke="${ink}" stroke-width="1.5"/>`
  return `<g data-edge="${xml(edge.id)}" fill="${ink}">
    <title>${xml(edge.from)} ${arrow(edge)} ${xml(edge.to)}${edge.label ? " · " + xml(edge.label) : ""}</title>
    ${wire(route, path, ink, color, marked)}
    ${start}
    <path d="M0 0L-11 -5.5V5.5Z" transform="translate(${endX} ${endY}) rotate(${angle})"/>
   ${waypoint(route, color)}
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
    if (x < 32 || x > width - 32) {
      continue
    }

    const length = i % 5 === 0 ? 9 : 4
    ticks.push(`M${x} 56v${length}M${x} ${height}v-${length}`)
  }

  const rows = Math.floor((cy - 56) / step)
  for (let i = -rows; i <= rows; i++) {
    const y = cy + i * step
    lines.push(`M0 ${y}H${width}`)
    if (y < 88 || y > height - 32) {
      continue
    }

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
export function renderSvg(input: Diagram, options: SvgOptions = {}): string {
  return draw(defineDiagram(input), options)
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

function focusTarget(
  diagram: Diagram,
  target: SvgOptions["target"],
  direction: SvgOptions["direction"],
) {
  if (direction !== undefined && target === undefined) {
    throw new RangeError("A dependency direction requires a target")
  }

  return target === undefined
    ? undefined
    : direction === undefined
      ? neighborhood(diagram, target)
      : dependencies(diagram, target, direction)
}

// Reserve space for live edge readings before placing any components.
export function draw(
  diagram: Diagram,
  {
    theme = "mission-control",
    target,
    glyphs,
    notes = false,
    direction,
    layer = "map",
    traceId,
  }: SvgOptions,
  live?: ReadonlySet<string>,
  print?: PrintPlan,
  drawing = layout(diagram),
): string {
  const focused = focusTarget(diagram, target, direction)
  const marked = new Set(focused ? [...focused.nodes, ...focused.edges].map((item) => item.id) : [])
  const color = paletteForDrawing(theme, print)
  const trace = traceId === undefined ? undefined : traceTargets(diagram, traceId)
  const { width, height, centers, routes, halfWidth, bands, bundles, columnsLayout } = drawing
  const labels = placeLabels(
    routes,
    centers,
    halfWidth,
    width,
    height,
    live,
    (id) => print?.collisions.add(id),
    bands,
    print?.size,
  )
  // Paint emphasized connections last so that they stay visible at crossings.
  if (focused) {
    routes.sort((a, b) => Number(marked.has(a.edge.id)) - Number(marked.has(b.edge.id)))
  }

  const report = bridges(routes)
  if (print) {
    print.crossings = report
  }

  // Mounted views put the title in the fixed path bar, outside the scrolling SVG.
  const offset = headerOffset(live, print)
  const { height: sheetHeight, markup } = sheetIndex(
    diagram,
    width,
    height,
    color,
    notes,
    target,
    direction,
  )
  const footer = printLegend(diagram, width, sheetHeight, color, print)
  const total = sheetHeight - offset + (footer ? 66 : 0)
  const title = xml(diagram.title)
  const id = xml(diagram.id)
  const description = describeDrawing(diagram, target, direction)
  const { bodyWidth, bodyHeight, backgroundHeight, style, decoration } = frame(
    width,
    height,
    sheetHeight,
    total,
    color,
    print,
    columnsLayout,
    footer,
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${bodyWidth}" height="${bodyHeight}" viewBox="0 ${offset} ${width} ${total}" role="img" aria-label="${title}" data-diagram="${id}" font-family="Inter,Arial,sans-serif" fill="${color.text}">
  <title>${title}</title>
  <desc>${xml(description || diagram.id)}</desc>
  ${style}
  <rect width="${width}" height="${backgroundHeight}" fill="${color.background}"/>
  ${decoration}
  ${offset ? "" : titleBlock(diagram, width, color)}
  ${(print?.profile === "minimal" ? [] : bands)
    .map(
      ({ zone, x, y, width: w }) => `<g data-zone="${xml(zone)}">
    <rect x="${x + 16}" y="${y - 116}" width="${w - 32}" height="228" rx="5" fill="${color.header}" fill-opacity=".52" stroke="${color.muted}" stroke-dasharray="6 4"/>
    <text x="${x + 30}" y="${y - 93}" font-family="monospace" font-size="12" font-weight="bold" fill="${color.muted}">${xml(zone)}</text>
  </g>`,
    )
    .join("")}
  <g text-anchor="middle">
    ${routes.map((r) => edgeMarkup(r, color, (trace ?? marked).has(r.edge.id), !live && !trace && layer === "metrics" && aboveLimit(r.edge))).join("\n    ")}
    ${bundles.map((b) => bundleMarkup(b, color, trace ?? marked, print?.size)).join("")}
    ${diagram.nodes.map((n) => nodeMarkup(n, centers.get(n.id)!, color, (trace ?? marked).has(n.id), n.id === target, glyphs && Object.hasOwn(glyphs, n.symbol) ? glyph(glyphs[n.symbol]!, theme) : undefined, print ? Math.min(20, print.size) : 16)).join("\n    ")}
    ${labels.map((label) => labelMarkup(label, color, layer, live, trace, print?.size)).join("")}
  </g>
  ${markup}${footer}
</svg>`
}

export function arrow(edge: DiagramEdge) {
  return edge.direction === "both" ? "↔" : "→"
}

function reverseArrow(points: Point[]) {
  const [x, y] = points[0]!
  const [u, v] = points[1]!
  const angle = y === v ? (x > u ? 0 : 180) : y > v ? 90 : -90
  return `<path d="M0 0L-11 -5.5V5.5Z" transform="translate(${x} ${y}) rotate(${angle})"/>`
}

function roundedPath(points: Point[], jumps: Route["jumps"]) {
  let path = "M" + points[0]!.join(" ")
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!,
      [a, b] = points[i - 1]!,
      [c, d] = points[i + 1]!
    const r = Math.min(
      10,
      (Math.abs(x - a) + Math.abs(y - b)) / 2,
      (Math.abs(x - c) + Math.abs(y - d)) / 2,
    )
    path += jumpPath(points[i - 1]!, points[i]!, jumps?.get(i - 1))
    path += ` L${x + Math.sign(a - x) * r} ${y + Math.sign(b - y) * r} Q${x} ${y} ${x + Math.sign(c - x) * r} ${y + Math.sign(d - y) * r}`
  }

  path += jumpPath(points.at(-2)!, points.at(-1)!, jumps?.get(points.length - 2))
  return path + " L" + points.at(-1)!.join(" ")
}

function bundleMarkup(bundle: Bundle, c: Palette, marked: Set<string>, size = 13) {
  const { label, start, joint, ends, incoming, ids } = bundle
  const [x, y] = joint
  const positions = ends.map((p) => p[1]).concat(y)
  const emphasized = ids.some((id) => marked.has(id))
  const ink = emphasized ? c.accent : c.trace
  const room = Math.abs(x - start[0]) - 20
  const natural = textWidth(label, size * 0.82)
  const fit =
    natural > room
      ? `textLength="${Math.max(natural * 0.8, room)}" lengthAdjust="spacingAndGlyphs"`
      : ""
  const branches = ends.map((end, i) => {
    const id = ids[i]!
    return `<path data-delivery="${xml(id)}" d="M${x} ${y}V${end[1]}" stroke="${marked.has(id) ? c.accent : c.trace}" stroke-width="3" stroke-dasharray="7 5" visibility="${marked.has(id) ? "visible" : "hidden"}"/>`
  })
  return `<g data-bundle="${xml(label)}" fill="${ink}">
 <path d="M${start.join(" ")}H${x}" stroke="${ink}" stroke-width="2.2" stroke-dasharray="7 5" fill="none"/>
 <path d="M${x} ${Math.min(...positions)}V${Math.max(...positions)}" stroke="${c.trace}" stroke-width="2.2" stroke-dasharray="7 5" fill="none"/>
 ${branches.join("")}
 ${incoming ? reverseArrow([start, joint]) : ""}
 <circle cx="${x}" cy="${y}" r="5" stroke="${c.background}" stroke-width="1.5"/>
 <text ${fit} x="${(x + start[0]) / 2}" y="${y - 15}" font-size="${size}" fill="${c.text}" font-weight="bold" stroke="${c.background}" stroke-width="4" paint-order="stroke">${xml(label)}</text></g>`
}

export function traceTargets(diagram: Diagram, traceId: string) {
  const ids = new Set<string>()
  for (const edge of diagram.edges) {
    if (edge.span?.traceId === traceId) {
      ids.add(edge.id)
      ids.add(edge.from)
      ids.add(edge.to)
    }
  }

  if (!ids.size) {
    throw new RangeError("Unknown trace in this view")
  }

  return ids
}

export function aboveLimit(edge: DiagramEdge) {
  const metric = edge.metric
  return metric?.warningAbove !== undefined && metric.values.at(-1)! > metric.warningAbove
}

export function layerText(edge: DiagramEdge, layer: Layer, traceId?: string) {
  if (traceId !== undefined) {
    return edge.span?.traceId === traceId ? edge.span.durationMs + " ms" : ""
  }

  if (layer === "notes") {
    return edge.annotation ?? ""
  }

  if (layer !== "metrics") {
    return ""
  }

  const metric = metricText(edge)
  if (metric) {
    return (aboveLimit(edge) ? "! " : "") + metric
  }

  return edge.span ? edge.span.durationMs + " ms" : ""
}

function labelMarkup(
  { edge, x, y, text, id, noteWidth, marker }: ReturnType<typeof placeLabels>[number],
  c: Palette,
  layer: Layer,
  live?: ReadonlySet<string>,
  trace?: Set<string>,
  size = 12,
) {
  const secondary = layerText(
    edge,
    layer,
    trace ? (trace.has(id) ? edge.span?.traceId : "") : undefined,
  )
  if (!live && !text && !secondary) {
    return ""
  }

  const extra = live ? ' data-edge-label="' + xml(id) + '"' : ""
  const ink = noteInk(c, edge, layer, trace)
  const dy = lineSpacing(!!live, size, !!text)
  const noteX = x + Number(marker) * size * 0.64
  const note = secondary
    ? `<tspan x="${noteX}" ${noteWidth ? 'textLength="' + noteWidth + '" lengthAdjust="spacingAndGlyphs"' : ""} dy="${dy}" fill="${ink}" font-family="DM Mono,monospace" font-weight="400" font-size="${size}">${xml(secondary)}</tspan>`
    : ""
  const icon = labelIcon(marker, layer, live, edge, noteX, y + dy, size, c, noteWidth)
  return `${icon}<text${extra} x="${x}" y="${y}" font-size="${Math.max(13, size)}" font-weight="bold" fill="${c.text}" stroke="${c.background}" stroke-width="5" paint-order="stroke">${xml(text)}${live?.has(id) ? "" : note}</text>`
}

function describeDrawing(diagram: Diagram, target?: string, direction?: DependencyDirection) {
  return [
    ...(target === undefined
      ? []
      : ["Highlighted " + target + (direction ? " · " + direction : "")]),
    ...diagram.nodes.map((n) => `${n.id}: ${n.label}${n.description ? " — " + n.description : ""}`),
    ...diagram.edges.map(
      (e) =>
        `${e.from} ${arrow(e)} ${e.to}${e.label ? " (" + e.label + ")" : ""}${e.bundle ? " · " + e.bundle : ""}${e.kind ? " · " + e.kind : ""}${e.waypoint ? " · " + steps[e.waypoint] : ""}`,
    ),
  ].join(". ")
}

function printLegend(
  diagram: Diagram,
  width: number,
  height: number,
  color: Palette,
  print?: PrintPlan,
) {
  return print && print.profile !== "minimal" && diagram.edges.length
    ? legend(diagram, width, height, color)
    : ""
}

function frame(
  width: number,
  height: number,
  sheetHeight: number,
  total: number,
  color: Palette,
  print: PrintPlan | undefined,
  columns: ReturnType<typeof layout>["columnsLayout"],
  footer: string,
) {
  return {
    bodyWidth: print?.width ?? width,
    bodyHeight: Math.round(total * (print?.scale ?? 1)),
    backgroundHeight: sheetHeight + (footer ? 66 : 0),
    style: print && printFonts ? `<style>${printFonts}</style>` : "",
    decoration:
      print?.profile === "minimal"
        ? ""
        : grid(width, height, color) + headers(columns, color, height),
  }
}

function headerOffset(live?: ReadonlySet<string>, print?: PrintPlan) {
  return live || print?.profile === "minimal" ? 56 : 0
}

function noteInk(c: Palette, edge: DiagramEdge, layer: Layer, trace?: Set<string>) {
  return !trace && layer === "metrics" && aboveLimit(edge) ? c.warning : c.muted
}

function paletteForDrawing(theme: Theme, print?: PrintPlan) {
  if (print?.profile === "minimal") {
    return { ...themes.manual, background: "#ffffff", header: "#ffffff" }
  }

  return print?.profile === "monochrome" ? paperPalette(themes.manual) : palette(theme)
}

function labelIcon(
  marker: boolean,
  layer: Layer,
  live: ReadonlySet<string> | undefined,
  edge: DiagramEdge,
  x: number,
  y: number,
  size: number,
  color: Palette,
  noteWidth: number,
) {
  if (!marker || (!live && layer !== "notes")) {
    return ""
  }

  return noteMarker(edge, x, y, live ? 16 : size, color, noteWidth)
}
