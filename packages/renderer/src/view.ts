import type { Diagram } from "@relay/core"
import { draw, type RenderOptions } from "./svg.js"
import { themes } from "./themes.js"
import { createTelemetry, type Binding, type Reading } from "./telemetry.js"

interface ViewOptions extends RenderOptions {
  readonly bindings?: readonly Binding[]
  readonly onSelect: (target: string | null) => void
  readonly enter: (node: string) => boolean
  readonly hasDetail: (node: string) => boolean
}

const status = { unknown: "Unknown", nominal: "Nominal", warning: "Warning", stale: "Stale" }

function describe(r: Reading): string {
  const age = r.state === "stale" ? ` · ${r.ageSeconds}s old` : ""
  const value = r.value === undefined ? "" : ` · ${r.value} ${r.binding.unit}`
  return `${r.binding.label} · ${status[r.state]}${value}${age}`
}

function primary(r: Reading): string {
  if (r.value === undefined) return "Unknown"
  if (r.state === "stale") return `Stale ${r.ageSeconds}s`
  const value = `${Number(r.value.toPrecision(4))} ${r.binding.unit}`
  return r.state === "warning" ? `! ${value}` : `● ${value}`
}

export function createView(doc: Document, diagram: Diagram, options: ViewOptions) {
  const { theme = "mission-control", onSelect } = options
  if (theme !== "manual" && theme !== "mission-control") throw new TypeError("Unknown Relay theme")
  const color = themes[theme]
  const root = doc.createElement("section")
  const panel = doc.createElement("div")
  const details = doc.createElement("div")
  const controls = new Map<string, SVGGElement>()
  const rows = new Map<Reading, HTMLElement>()
  const paint = new Map<string, (reading: Reading) => void>()
  let selected: string | null = null
  let disposed = false
  const events = new AbortController()

  const telemetry = createTelemetry(
    diagram,
    theme === "manual" ? [] : (options.bindings ?? []),
    (reading) => {
      const id = reading.binding.target
      if (telemetry.byTarget.get(id)?.[0] === reading) paint.get(id)!(reading)
      const row = rows.get(reading)
      if (row) updateRow(row, reading)
    },
  )

  root.dataset.relay = ""
  root.setAttribute("aria-label", diagram.title)
  root.style.cssText = `background:${color.background};color:${color.text};font:14px/1.5 Arial,sans-serif`
  const viewport = doc.createElement("div")
  viewport.style.overflowX = "auto"
  const live = new Set(telemetry.byTarget.keys())
  viewport.innerHTML = draw(diagram, theme, live)
  const svg = viewport.querySelector("svg")!
  svg.setAttribute("role", "group")
  svg.style.cssText = "display:block;width:100%;height:auto"
  svg.style.minWidth = Math.min(svg.viewBox.baseVal.width, 760) + "px"
  const style = doc.createElement("style")
  style.textContent = `
    [data-relay] [role=button], [data-relay] [data-edge-label] { cursor:pointer }
    [data-relay] [role=button]:focus-visible { outline:2px solid currentColor;outline-offset:3px }
    [data-relay] [data-node]:is(:hover,[aria-pressed=true]) > rect { opacity:1 }
    [data-relay] [data-edge]:is(:hover,[aria-pressed=true]) > path:nth-of-type(2) { stroke-width:4 }
  `
  panel.style.cssText = `border-top:1px solid ${color.grid};background:${color.header};padding:14px 20px;overflow-wrap:anywhere`
  panel.setAttribute("aria-label", "Selection")
  panel.setAttribute("role", "group")
  const name = doc.createElement("strong")
  const description = doc.createElement("div")
  description.style.color = color.muted
  details.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 26px;font:13px/1.6 monospace"
  panel.append(name, description, details)
  root.append(style, viewport, panel)

  function ink(r: Reading) {
    return r.state === "warning" ? color.accent : r.state === "nominal" ? color.trace : color.muted
  }

  function updateRow(row: HTMLElement, reading: Reading) {
    row.textContent = describe(reading)
    row.style.color = ink(reading)
  }

  const items = new Map<string, { name: string; description: string }>()
  function inspect() {
    rows.clear()
    details.replaceChildren()
    const item = selected === null ? undefined : items.get(selected)
    name.textContent = item?.name ?? "Select a component or connection"
    description.textContent = item?.description ?? ""
    for (const reading of selected === null ? [] : (telemetry.byTarget.get(selected) ?? [])) {
      const row = doc.createElement("span")
      rows.set(reading, row)
      updateRow(row, reading)
      details.append(row)
    }
  }

  function select(id: string | null) {
    if (disposed || selected === id) return
    if (id !== null && !controls.has(id)) throw new RangeError(`Unknown target ${id}`)
    if (selected !== null) controls.get(selected)!.setAttribute("aria-pressed", "false")
    selected = id
    if (id !== null) controls.get(id)!.setAttribute("aria-pressed", "true")
    inspect()
    onSelect(id)
  }

  const labels = new Map(
    Array.from(svg.querySelectorAll<SVGTextElement>("[data-edge-label]"), (label) => [
      label.dataset.edgeLabel!,
      label,
    ]),
  )
  const nodes = svg.querySelectorAll<SVGGElement>("[data-node]")
  const edges = svg.querySelectorAll<SVGGElement>("[data-edge]")
  const ns = "http://www.w3.org/2000/svg"

  function connect(
    group: SVGGElement,
    id: string,
    title: string,
    description: string,
    slot?: SVGTextContentElement,
  ) {
    items.set(id, { name: title, description })
    controls.set(id, group)
    group.setAttribute("role", "button")
    group.setAttribute("tabindex", "0")
    group.setAttribute("aria-pressed", "false")
    const expandable = options.hasDetail(id)
    if (expandable) {
      group.dataset.detail = ""
      const marker = doc.createElementNS(ns, "path")
      marker.setAttribute("d", "M37 -44h14v14M51 -44l-12 12")
      marker.setAttribute("stroke", color.accent)
      marker.setAttribute("stroke-width", "2")
      marker.setAttribute("fill", "none")
      group.append(marker)
      title += " · Open detail"
    }
    group.setAttribute("aria-label", title)
    const activate = () => {
      if (expandable && options.enter(id)) return
      select(id === selected ? null : id)
    }
    group.addEventListener("click", activate, { signal: events.signal })
    group.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && selected !== null) {
          event.stopPropagation()
          select(null)
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          if (!event.repeat) activate()
        }
      },
      { signal: events.signal },
    )

    const first = telemetry.byTarget.get(id)?.[0]
    if (!first) return
    const tooltip = group.querySelector("title")!
    const paintReading = (reading: Reading) => {
      group.dataset.state = reading.state
      const summary = `${title} · ${describe(reading)}`
      tooltip.textContent = summary
      group.setAttribute("aria-label", summary)
      if (slot) {
        const text = primary(reading)
        slot.textContent = text
        slot.setAttribute("fill", ink(reading))
        const edge = group.hasAttribute("data-edge")
        if (text.length > (edge ? 8 : 15)) {
          slot.setAttribute("textLength", edge ? "62" : "110")
          slot.setAttribute("lengthAdjust", "spacingAndGlyphs")
        } else slot.removeAttribute("textLength")
      }
    }
    paint.set(id, paintReading)
    paintReading(first)
  }

  diagram.nodes.forEach((node, i) => {
    const group = nodes[i]!
    const hit = doc.createElementNS(ns, "rect")
    hit.setAttribute("x", "-55")
    hit.setAttribute("y", "-55")
    hit.setAttribute("width", "110")
    hit.setAttribute("height", "151")
    hit.setAttribute("fill", color.text)
    hit.setAttribute("fill-opacity", "0.05")
    hit.setAttribute("stroke", color.muted)
    hit.setAttribute("opacity", "0")
    group.querySelector("title")!.after(hit)
    connect(
      group,
      node.id,
      `${node.label} · ${node.id}`,
      node.description ?? "",
      group.querySelectorAll("text")[1],
    )
  })

  diagram.edges.forEach((edge, i) => {
    const group = edges[i]!
    const label = labels.get(edge.id)
    const hit = group.querySelector("path")!.cloneNode() as SVGPathElement
    hit.setAttribute("stroke", "transparent")
    hit.setAttribute("stroke-width", "18")
    group.append(hit)
    if (label) {
      // The gap between protocol and value must be clickable too.
      const button = doc.createElementNS(ns, "g")
      const area = doc.createElementNS(ns, "rect")
      area.setAttribute("x", String(Number(label.getAttribute("x")) - 34))
      area.setAttribute("y", String(Number(label.getAttribute("y")) - 12))
      area.setAttribute("width", "68")
      area.setAttribute("height", edge.label && live.has(edge.id) ? "34" : "18")
      area.setAttribute("fill", "transparent")
      button.dataset.edgeLabel = edge.id
      label.removeAttribute("data-edge-label")
      label.replaceWith(button)
      button.append(area, label)
      button.addEventListener("click", () => select(selected === edge.id ? null : edge.id), {
        signal: events.signal,
      })
    }
    let slot: SVGTextContentElement | undefined = label
    if (label && edge.label && live.has(edge.id)) {
      slot = doc.createElementNS(ns, "tspan")
      slot.setAttribute("x", label.getAttribute("x")!)
      slot.setAttribute("dy", "16")
      label.append(slot)
    }
    connect(group, edge.id, `${edge.from} → ${edge.to}`, edge.label ?? edge.id, slot)
  })

  function pulse(edgeId: string) {
    const group = controls.get(edgeId)
    if (disposed || !group?.hasAttribute("data-edge")) return false
    const path = group.querySelector("path")!.cloneNode() as SVGPathElement
    path.setAttribute("stroke", color.accent)
    path.setAttribute("stroke-width", "4")
    path.setAttribute("pointer-events", "none")
    path.setAttribute("pathLength", "100")
    group.append(path)
    const reduced = doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!reduced) path.setAttribute("stroke-dasharray", "12 100")
    const animation = path.animate(
      reduced
        ? [{ opacity: 1 }, { opacity: 1 }]
        : [{ strokeDashoffset: "12" }, { strokeDashoffset: "-100" }],
      { duration: 750 },
    )
    animation.onfinish = animation.oncancel = () => path.remove()
    return true
  }

  inspect()
  return {
    diagram,
    root,
    viewport,
    controls,
    pulse,
    get selected() {
      return selected
    },
    select,
    update: telemetry.update,
    destroy() {
      if (disposed) return
      disposed = true
      telemetry.stop()
      events.abort()
      for (const animation of root.getAnimations({ subtree: true })) animation.cancel()
      root.remove()
    },
  }
}

export type View = ReturnType<typeof createView>
