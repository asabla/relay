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

// HTTP status codes use a prefix. Quantities put the unit after the value.
function formatValue(value: number, unit: string) {
  return unit === "HTTP" ? `HTTP ${value}` : `${value} ${unit}`
}

function describe(r: Reading): string {
  const age = r.state === "stale" ? ` · ${r.ageSeconds}s old` : ""
  const value = r.value === undefined ? "" : ` · ${formatValue(r.value, r.binding.unit)}`
  return `${r.binding.label} · ${status[r.state]}${value}${age}`
}

function primary(r: Reading): string {
  if (r.value === undefined) return "Unknown"
  if (r.state === "stale") return `Stale ${r.ageSeconds}s`
  const value = formatValue(Number(r.value.toPrecision(4)), r.binding.unit)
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
  const rows = new Map<Reading, () => void>()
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
      rows.get(reading)?.()
    },
  )

  root.dataset.relay = ""
  root.setAttribute("aria-label", diagram.title)
  root.style.cssText = `background:${color.background};color:${color.text};font:14px/1.5 Arial,sans-serif`
  root.style.setProperty("--relay-warning", color.warning)
  root.style.setProperty("--relay-muted", color.muted)
  root.style.setProperty("--relay-text", color.text)
  root.style.setProperty("--relay-grid", color.grid)
  const viewport = doc.createElement("div")
  viewport.style.overflowX = "auto"
  const live = new Set(telemetry.byTarget.keys())
  viewport.innerHTML = draw(diagram, theme, live)
  const svg = viewport.querySelector("svg")!
  svg.setAttribute("role", "group")
  svg.style.cssText = "display:block;width:100%;height:auto"
  const minWidth = Math.min(svg.viewBox.baseVal.width, 760) + "px"
  function fitWidth(enabled: boolean) {
    root.toggleAttribute("data-fit", enabled)
    svg.style.setProperty("min-width", enabled ? "0" : minWidth, enabled ? "important" : "")
  }
  fitWidth(false)
  const style = doc.createElement("style")
  style.textContent = `
    @container (max-width:640px) { [data-relay-path] [data-counts] { display:none } }
    @container (max-width:275px) { [data-relay-path] [data-identifier] { display:none } }
    [data-relay] [role=button], [data-relay] [data-edge-label] { cursor:pointer }
    [data-relay] [role=button]:focus-visible { outline:2px solid currentColor;outline-offset:3px }
    [data-relay] [data-node]:is(:hover,[aria-pressed=true]) > rect { opacity:1 }
    [data-relay] [data-node]:is([aria-pressed=true],[data-state=warning]) > [data-corners] { opacity:1 }
    [data-relay] [data-node][data-state=warning] > [data-corners] { stroke:var(--relay-warning) }
    [data-relay] [data-limit] { color:var(--relay-muted);margin-inline-start:.6em }
    [data-relay] [data-scale]:not([hidden]) {
      display:block;position:relative;height:5px;margin:6px 0 21px;
      font:11px/28px monospace;letter-spacing:0;
      background:linear-gradient(to right,currentColor var(--level),var(--relay-grid) var(--level));
    }
    [data-relay] [data-threshold]::before, [data-relay] [data-lower]::before {
      content:"";position:absolute;left:var(--threshold);top:-4px;
      height:13px;border-left:2px solid var(--relay-text)
    }
    [data-relay] [data-lower]::before { left:var(--lower) }
    [data-relay] [data-scale]::after {
      content:attr(data-max);position:absolute;right:0;top:8px;
      font:11px monospace;letter-spacing:0;text-transform:none;color:var(--relay-muted)
    }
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
    return r.state === "warning" ? color.warning : r.state === "nominal" ? color.trace : color.muted
  }

  function addReading(reading: Reading) {
    const { label, unit, warningAbove, warningBelow, scaleMax } = reading.binding
    const row = doc.createElement("span")
    const field = (name: string, text = "") => {
      const part = doc.createElement("span")
      part.dataset[name] = ""
      part.textContent = text
      row.append(part)
      return part
    }
    field("label", label)
    field("separator", " · ")
    const indicator = field("indicator")
    const separator = field("separator", " · ")
    const number = doc.createElement("b")
    const value = doc.createTextNode("")
    const unitLabel = doc.createElement("span")
    if (unit === "HTTP") {
      unitLabel.textContent = "HTTP "
      number.append(unitLabel, value)
    } else {
      unitLabel.textContent = " " + unit
      number.append(value, unitLabel)
    }
    row.append(number)
    if (warningBelow !== undefined) {
      const range =
        warningAbove === undefined ? `Min ${warningBelow}` : `${warningBelow}–${warningAbove}`
      field("limit", unit === "HTTP" ? `HTTP ${range}` : `${range} ${unit}`)
    } else if (warningAbove !== undefined)
      field(
        "limit",
        unit === "HTTP" ? `Warning above ${warningAbove}` : `Limit ${warningAbove} ${unit}`,
      )

    const scale = scaleMax === undefined ? undefined : field("scale", "0")
    if (scale && scaleMax !== undefined) {
      scale.setAttribute("aria-hidden", "true")
      scale.dataset.max = formatValue(scaleMax, unit)
      if (warningBelow !== undefined && warningBelow >= 0 && warningBelow <= scaleMax) {
        const lower = doc.createElement("span")
        lower.dataset.lower = ""
        lower.style.setProperty("--lower", `${(warningBelow / scaleMax) * 100}%`)
        scale.append(lower)
      }
      if (warningAbove !== undefined && warningAbove >= 0 && warningAbove <= scaleMax) {
        scale.dataset.threshold = ""
        scale.style.setProperty("--threshold", `${(warningAbove / scaleMax) * 100}%`)
      }
    }

    function update() {
      const { state, ageSeconds, value: sample } = reading
      row.dataset.reading = state
      row.style.color = ink(reading)
      indicator.textContent = status[state] + (state === "stale" ? ` · ${ageSeconds}s old` : "")
      separator.hidden = number.hidden = sample === undefined
      value.data = String(sample ?? "")
      if (scale && scaleMax !== undefined) {
        // Never clip an out-of-range reading to a misleading endpoint.
        if (sample === undefined || state === "stale" || sample < 0 || sample > scaleMax) {
          scale.hidden = true
        } else {
          scale.hidden = false
          scale.style.setProperty("--level", `${(sample / scaleMax) * 100}%`)
        }
      }
    }
    rows.set(reading, update)
    update()
    details.append(row)
  }

  const items = new Map<string, { name: string; description: string }>()
  function inspect() {
    rows.clear()
    details.replaceChildren()
    const item = selected === null ? undefined : items.get(selected)
    name.textContent = item?.name ?? "Select a component or connection"
    description.textContent = item?.description ?? ""
    for (const reading of selected === null ? [] : (telemetry.byTarget.get(selected) ?? [])) {
      addReading(reading)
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

  // Move between component centers. Keep selection independent of keyboard focus.
  function moveFocus(id: string, key: string) {
    const source = diagram.nodes.find((node) => node.id === id)
    if (!source) return false
    const [x, y] = source.at
    const horizontal = key === "ArrowLeft" || key === "ArrowRight"
    const sign = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1
    let best = Infinity
    let target: string | undefined
    for (const node of diagram.nodes) {
      const dx = node.at[0] - x
      const dy = node.at[1] - y
      const forward = sign * (horizontal ? dx : dy)
      if (forward <= 0) continue
      const lateral = Math.abs(horizontal ? dy : dx)
      const score = forward + 2 * lateral
      if (score < best) {
        best = score
        target = node.id
      }
    }
    if (!target) return false
    controls.get(target)!.focus()
    center(target)
    return true
  }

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
      marker.setAttribute("d", "M33 -43h13v13M46 -43l-12 12")
      marker.setAttribute("stroke", color.text)
      marker.setAttribute("stroke-width", "2")
      marker.setAttribute("fill", "none")
      group.append(marker)
      title += " · Open detail"
      group.setAttribute("aria-keyshortcuts", "Enter Space Shift+Enter")
      group.setAttribute(
        "aria-description",
        "Press Shift and Enter to inspect this service in place.",
      )
    }
    group.setAttribute("aria-label", title)
    const activate = (inspectOnly: boolean) => {
      if (!inspectOnly && expandable && options.enter(id)) return
      select(id === selected ? null : id)
    }
    group.addEventListener("click", (event) => activate(event.shiftKey), { signal: events.signal })
    group.addEventListener(
      "keydown",
      (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return
        if (event.key.startsWith("Arrow") && moveFocus(id, event.key)) {
          event.preventDefault()
          return
        }
        if (event.key === "Escape" && selected !== null) {
          event.stopPropagation()
          select(null)
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          if (!event.repeat) activate(event.shiftKey)
        }
      },
      { signal: events.signal },
    )

    const first = telemetry.byTarget.get(id)?.[0]
    if (!first) return
    const tooltip = group.querySelector("title")!
    const label = group.hasAttribute("data-node") ? group.querySelector("text")!.textContent : null
    const action = group.getAttribute("aria-description") ?? ""
    const paintReading = (reading: Reading) => {
      group.dataset.state = reading.state
      const summary = `${title} · ${describe(reading)}`
      tooltip.textContent = summary
      const text = primary(reading)
      if (label) {
        group.setAttribute(
          "aria-label",
          `${label} ${text} · ${id}${expandable ? " · Open detail" : ""}`,
        )
        group.setAttribute("aria-description", `${describe(reading)} ${action}`.trim())
      } else group.setAttribute("aria-label", summary)
      if (slot) {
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
    const corners = doc.createElementNS(ns, "path")
    corners.dataset.corners = ""
    corners.setAttribute("d", "M-55 -41v-14h14M41 -55h14v14M55 82v14H41M-41 96h-14V82")
    corners.setAttribute("fill", "none")
    corners.setAttribute("stroke", color.text)
    corners.setAttribute("stroke-width", "2.5")
    corners.setAttribute("opacity", "0")
    group.querySelector("title")!.after(hit, corners)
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

  // Resolve the target in diagram coordinates, even during a zoom transition.
  function center(id: string | null = selected) {
    const group = id === null ? undefined : controls.get(id)
    if (disposed || !group) return false
    const box = group.getBBox()
    const x = group.hasAttribute("data-node")
      ? group.transform.baseVal.getItem(0).matrix.e
      : box.x + box.width / 2
    viewport.scrollLeft =
      (x * svg.clientWidth) / svg.viewBox.baseVal.width - viewport.clientWidth / 2
    return true
  }

  const pulses = new Map<string, () => void>()
  function clearPulses() {
    for (const stop of pulses.values()) stop()
  }

  function pulse(edgeId: string) {
    const group = controls.get(edgeId)
    if (disposed || !group?.hasAttribute("data-edge")) return false
    if (pulses.has(edgeId)) return true
    const path = group.querySelector("path")!.cloneNode() as SVGPathElement
    path.setAttribute("stroke", color.text)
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
    const release = () => {
      animation.onfinish = animation.oncancel = null
      path.remove()
      pulses.delete(edgeId)
    }
    animation.onfinish = animation.oncancel = release
    pulses.set(edgeId, () => {
      release()
      animation.cancel()
    })
    return true
  }

  inspect()
  return {
    diagram,
    root,
    viewport,
    controls,
    center,
    fitWidth,
    clearPulses,
    pulse,
    get selected() {
      return selected
    },
    select,
    update: telemetry.update,
    destroy() {
      if (disposed) return
      disposed = true
      clearPulses()
      telemetry.stop()
      events.abort()
      for (const animation of root.getAnimations({ subtree: true })) animation.cancel()
      root.remove()
    },
  }
}

export type View = ReturnType<typeof createView>
