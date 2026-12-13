import type { Diagram } from "@relay/core"
import { cornerPath, draw, type RenderOptions } from "./svg.js"
import { neighborhood } from "./focus.js"
import { textWidth } from "./layout.js"
import { themes, type Palette } from "./themes.js"
import { createTelemetry, type Binding, type Reading } from "./telemetry.js"

interface ViewOptions extends RenderOptions {
  readonly compact?: boolean
  readonly bindings?: readonly Binding[]
  readonly onSelect: (target: string | null) => void
  readonly saveTarget?: (id: string) => void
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
  if (r.value === undefined) {
    return "Unknown"
  }

  if (r.state === "stale") {
    return `Stale ${r.ageSeconds}s`
  }

  const value = formatValue(Number(r.value.toPrecision(4)), r.binding.unit)
  return r.state === "warning" ? `! ${value}` : `● ${value}`
}

export function createView(doc: Document, diagram: Diagram, options: ViewOptions) {
  const { theme = "mission-control", onSelect } = options
  if (theme !== "manual" && theme !== "mission-control") {
    throw new TypeError("Unknown Relay theme")
  }

  const color = themes[theme]
  const root = doc.createElement("section")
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
      if (telemetry.byTarget.get(id)?.[0] === reading) {
        paint.get(id)!(reading)
      }

      rows.get(reading)?.()
    },
    (reading) => rows.get(reading)?.(),
  )

  styleRoot(root, diagram, color)

  const live = new Set(telemetry.byTarget.keys())
  const { viewport, svg, fitWidth } = createViewport(root, diagram, options, live)

  const { items, links, inspect } = createInspector()

  function ink(r: Reading) {
    return r.state === "warning" ? color.warning : r.state === "nominal" ? color.trace : color.muted
  }

  function createInspector() {
    const panel = doc.createElement("div")
    const details = doc.createElement("div")
    const style = viewStyle(doc, color)
    const { name, description, links, connections } = createSelectionPanel()

    function createSelectionPanel() {
      panel.style.cssText = `border-top:1px solid ${color.grid};background:${color.header};padding:14px 20px;overflow-wrap:anywhere`
      panel.setAttribute("aria-label", "Selection")
      panel.setAttribute("role", "group")
      const name = doc.createElement("strong")
      name.setAttribute("role", "status")
      name.setAttribute("aria-atomic", "true")
      const description = doc.createElement("div")
      description.style.color = color.muted
      details.style.cssText = "display:flex;flex-wrap:wrap;gap:6px 26px;font:13px/1.6 monospace"
      const links = doc.createElement("div")
      links.dataset.related = ""
      links.style.cssText = "display:flex;flex-wrap:wrap;gap:8px"
      const connections = doc.createElement("select")
      connections.setAttribute("aria-label", "Follow a connection")
      connections.style.cssText = `min-width:0;flex:1 1 124px;max-width:min(100%,190px);background:${color.header};color:${color.trace};border:1px solid ${color.shade};padding:4px 8px;font:600 13px Arial,sans-serif;min-height:36px;border-radius:2px;cursor:pointer`
      connections.onchange = () => {
        if (connections.value) {
          followTarget(connections.value)
        }
      }

      if (options.compact) {
        panel.style.cssText +=
          ";display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;padding:13px 15px"
        const summary = doc.createElement("div")
        summary.style.cssText = "flex:1 1 190px;min-width:0"
        name.style.fontSize = "16px"
        description.style.fontSize = "13px"
        summary.append(name, description, details)
        links.style.cssText += ";align-items:center;min-width:0"
        panel.append(summary, links)
      } else {
        panel.append(name, description, details, links)
      }

      return { name, description, links, connections }
    }

    function clearSelection() {
      if (selected === null) {
        return
      }

      const previous = controls.get(selected)!
      select(null)
      previous.focus({ preventScroll: true })
    }

    panel.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && selected !== null) {
          event.stopPropagation()
          clearSelection()
        }
      },
      { signal: events.signal },
    )
    root.append(style, viewport, panel)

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

      function appendValueWithUnit() {
        const unitLabel = doc.createElement("span")
        if (unit === "HTTP") {
          unitLabel.textContent = "HTTP "
          number.append(unitLabel, value)
        } else {
          unitLabel.textContent = " " + unit
          number.append(value, unitLabel)
        }
      }

      appendValueWithUnit()

      row.append(number)
      if (warningBelow !== undefined) {
        const range =
          warningAbove === undefined ? `Min ${warningBelow}` : `${warningBelow}–${warningAbove}`
        field("limit", unit === "HTTP" ? `HTTP ${range}` : `${range} ${unit}`)
      } else if (warningAbove !== undefined) {
        field(
          "limit",
          unit === "HTTP" ? `Warning above ${warningAbove}` : `Limit ${warningAbove} ${unit}`,
        )
      }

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

      const source = field("source", reading.binding.key + " · ")
      const time = doc.createElement("time")
      time.textContent = "Awaiting sample"
      source.append(time)
      source.style.cssText =
        "display:block;color:" + color.muted + ";font:12px/1.6 monospace;overflow-wrap:anywhere"

      function update() {
        const { state, ageSeconds, value: sample } = reading
        if (reading.observedAt !== undefined) {
          const utc = new Date(reading.observedAt).toISOString()
          time.dateTime = utc
          time.title = utc
          time.textContent = utc.slice(0, 10) + " " + utc.slice(11, 23) + " UTC"
        }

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
    const names = new Map(diagram.nodes.map((node) => [node.id, node.label]))

    function action(label: string, run: () => void) {
      const button = doc.createElement("button")
      button.textContent = label
      button.type = "button"
      button.style.cssText = `border:1px solid ${color.muted};border-radius:3px;color:${color.trace};background:${color.board};padding:6px 10px;min-height:36px;font:600 13px/1.4 Arial,sans-serif;cursor:pointer;max-width:100%;overflow-wrap:anywhere;white-space:normal`
      button.onclick = () => {
        if (!disposed && root.parentNode && button.parentNode === links) {
          run()
        }
      }

      links.append(button)
      return button
    }

    function followTarget(id: string) {
      select(id)
      controls.get(id)!.focus({ preventScroll: true })
      center(id)
    }

    function follow(label: string, id: string) {
      if (!options.compact) {
        action(label, () => followTarget(id))
        return
      }

      const option = doc.createElement("option")
      option.textContent = label
      option.value = id
      connections.append(option)
    }

    const highlighted = new Set<SVGGElement>()

    function highlight(id: string) {
      const group = controls.get(id)!
      group.dataset.connected = ""
      highlighted.add(group)
    }

    function related(id: string) {
      if (options.hasDetail(id)) {
        const open = action("Open detail", () => options.enter(id))
        open.style.background = color.trace
        open.style.color = color.board
      }

      const neighbors = neighborhood(diagram, id)
      for (const node of neighbors.nodes) {
        if (node.id !== id) {
          highlight(node.id)
        }
      }

      const captions = new Map<string, number>()

      function caption(edge: Diagram["edges"][number]) {
        const label = edge.label ?? edge.id
        if (edge.from === edge.to) {
          return "Loop · " + label
        }

        return (
          (edge.from === id ? "To " + names.get(edge.to) : "From " + names.get(edge.from)) +
          " · " +
          label
        )
      }

      for (const edge of neighbors.edges) {
        const key = caption(edge)
        captions.set(key, (captions.get(key) ?? 0) + 1)
      }

      for (const edge of neighbors.edges) {
        highlight(edge.id)
        if (edge.id === id) {
          follow("From " + names.get(edge.from) + " · " + edge.from, edge.from)
          follow("To " + names.get(edge.to) + " · " + edge.to, edge.to)
          return
        }

        const key = caption(edge)
        follow(captions.get(key)! > 1 ? key + " · " + edge.id : key, edge.id)
      }
    }

    function showConnections(id: string) {
      connections.replaceChildren()
      related(id)
      if (connections.length) {
        const placeholder = doc.createElement("option")
        placeholder.textContent =
          connections.length === 1 ? "1 connection" : connections.length + " connections"
        if (diagram.edges.some((e) => e.id === id)) {
          placeholder.textContent = "Endpoints"
        }

        placeholder.value = ""
        placeholder.selected = true
        connections.prepend(placeholder)
        links.append(connections)
      }
    }

    function inspect() {
      for (const group of highlighted) {
        delete group.dataset.connected
      }

      highlighted.clear()
      rows.clear()
      details.replaceChildren()
      links.replaceChildren()
      if (selected !== null) {
        showConnections(selected)

        const target = selected
        const { saveTarget } = options
        if (saveTarget) {
          action("Save highlighted SVG", () => saveTarget(target))
        }

        const clear = action("Clear selection", clearSelection)
        clear.style.color = color.muted
        clear.style.borderColor = "transparent"
        clear.style.background = "transparent"
        clear.style.textDecoration = "underline"
        clear.style.textUnderlineOffset = "3px"
        if (options.compact) {
          clear.textContent = "×"
          clear.title = "Clear selection"
          clear.setAttribute("aria-label", clear.title)
          clear.style.cssText += ";font:22px/1 Arial,sans-serif;text-decoration:none;min-width:36px"
        }
      }

      links.style.marginTop = !options.compact && links.childElementCount ? "12px" : "0"
      const item = selected === null ? undefined : items.get(selected)
      name.textContent = item?.name ?? "Select a component or connection"
      description.textContent = item?.description ?? ""
      for (const reading of selected === null ? [] : (telemetry.byTarget.get(selected) ?? [])) {
        addReading(reading)
      }
    }

    return { items, links, inspect }
  }

  function select(id: string | null) {
    if (disposed || selected === id) {
      return
    }

    if (id !== null && !controls.has(id)) {
      throw new RangeError(`Unknown target ${id}`)
    }

    if (selected !== null) {
      controls.get(selected)!.setAttribute("aria-pressed", "false")
    }

    selected = id
    if (id !== null) {
      controls.get(id)!.setAttribute("aria-pressed", "true")
    }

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
    if (!source) {
      const edge = diagram.edges.find((item) => item.id === id)
      if (!edge || !["ArrowLeft", "ArrowRight"].includes(key)) {
        return false
      }

      const endpoint = key === "ArrowLeft" ? edge.from : edge.to
      controls.get(endpoint)!.focus()
      center(endpoint)
      return true
    }

    const [x, y] = source.at
    const horizontal = key === "ArrowLeft" || key === "ArrowRight"
    const sign = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1
    let best = Infinity
    let target: string | undefined
    for (const node of diagram.nodes) {
      const dx = node.at[0] - x
      const dy = node.at[1] - y
      const forward = sign * (horizontal ? dx : dy)
      if (forward <= 0) {
        continue
      }

      const lateral = Math.abs(horizontal ? dy : dx)
      const score = forward + 2 * lateral
      if (score < best) {
        best = score
        target = node.id
      }
    }

    if (!target) {
      return false
    }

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
    if (description && !group.hasAttribute("data-edge")) {
      group.setAttribute("aria-description", description)
    }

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
        (description + " Press Shift and Enter to inspect this service in place.").trim(),
      )
    }

    if (group.hasAttribute("data-edge") && description) {
      title += " · " + description
    }

    group.setAttribute("aria-label", title)
    const activate = (inspectOnly: boolean) => {
      if (!inspectOnly && expandable && options.enter(id)) {
        return
      }

      select(id === selected ? null : id)
    }

    group.addEventListener("click", (event) => activate(event.shiftKey), { signal: events.signal })
    group.addEventListener(
      "keydown",
      (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) {
          return
        }

        if (event.key === "Home" || event.key === "End") {
          const end = diagram.nodes.at(event.key === "Home" ? 0 : -1)
          if (end) {
            event.preventDefault()
            controls.get(end.id)!.focus()
            center(end.id)
          }

          return
        }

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
          if (!event.repeat) {
            activate(event.shiftKey)
          }
        }
      },
      { signal: events.signal },
    )

    const first = telemetry.byTarget.get(id)?.[0]
    if (!first) {
      return
    }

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
      } else {
        group.setAttribute("aria-label", summary)
      }

      if (slot) {
        slot.textContent = text
        slot.setAttribute("fill", ink(reading))
        const edge = group.hasAttribute("data-edge")
        if (text.length > (edge ? 8 : 15)) {
          slot.setAttribute("textLength", edge ? "62" : "110")
          slot.setAttribute("lengthAdjust", "spacingAndGlyphs")
        } else {
          slot.removeAttribute("textLength")
        }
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
    corners.setAttribute("d", cornerPath)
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
    hit.setAttribute("stroke-width", "24")
    hit.setAttribute("vector-effect", "non-scaling-stroke")
    group.append(hit)
    if (label) {
      // The gap between protocol and value must be clickable too.
      const button = doc.createElementNS(ns, "g")
      const area = doc.createElementNS(ns, "rect")
      const width = Math.max(68, textWidth(edge.label ?? "", 12) + 8)
      area.setAttribute("x", String(Number(label.getAttribute("x")) - width / 2))
      area.setAttribute("y", String(Number(label.getAttribute("y")) - 16))
      area.setAttribute("width", String(width))
      area.setAttribute("height", edge.label && live.has(edge.id) ? "40" : "24")
      area.setAttribute("fill", "transparent")
      button.dataset.edgeLabel = edge.id
      label.removeAttribute("data-edge-label")
      label.replaceWith(button)
      button.append(area, label)
      button.addEventListener(
        "click",
        () => {
          group.focus({ preventScroll: true })
          select(selected === edge.id ? null : edge.id)
        },
        {
          signal: events.signal,
        },
      )
    }

    let slot: SVGTextContentElement | undefined = label
    if (label && edge.label && live.has(edge.id)) {
      slot = doc.createElementNS(ns, "tspan")
      slot.setAttribute("x", label.getAttribute("x")!)
      slot.setAttribute("dy", "16")
      label.append(slot)
    }

    connect(
      group,
      edge.id,
      `${edge.from} → ${edge.to}`,
      edge.label ? edge.label + " · " + edge.id : edge.id,
      slot,
    )
  })

  // Resolve the target in diagram coordinates, even during a zoom transition.
  function center(id: string | null = selected) {
    const group = id === null ? undefined : controls.get(id)
    if (disposed || !group) {
      return false
    }

    const box = group.getBBox()
    const label = id === null ? undefined : labels.get(id)
    const x = label
      ? Number(label.getAttribute("x"))
      : group.hasAttribute("data-node")
        ? group.transform.baseVal.getItem(0).matrix.e
        : box.x + box.width / 2
    const y = label
      ? Number(label.getAttribute("y"))
      : group.hasAttribute("data-node")
        ? group.transform.baseVal.getItem(0).matrix.f
        : box.y + box.height / 2
    viewport.scrollTop =
      ((y - svg.viewBox.baseVal.y) * svg.clientHeight) / svg.viewBox.baseVal.height -
      viewport.clientHeight / 2
    viewport.scrollLeft =
      (x * svg.clientWidth) / svg.viewBox.baseVal.width - viewport.clientWidth / 2
    return true
  }

  const pulses = new Map<string, () => void>()

  function clearPulses() {
    for (const stop of pulses.values()) {
      stop()
    }
  }

  function pulse(edgeId: string) {
    const group = controls.get(edgeId)
    if (disposed || !group?.hasAttribute("data-edge")) {
      return false
    }

    if (pulses.has(edgeId)) {
      return true
    }

    const path = group.querySelector("path")!.cloneNode() as SVGPathElement
    path.setAttribute("stroke", color.text)
    path.setAttribute("stroke-width", "4")
    path.setAttribute("pointer-events", "none")
    path.setAttribute("pathLength", "100")
    group.append(path)
    const reduced = doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!reduced) {
      path.setAttribute("stroke-dasharray", "12 100")
    }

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
      if (disposed) {
        return
      }

      disposed = true
      links.replaceChildren()
      clearPulses()
      telemetry.stop()
      events.abort()
      for (const animation of root.getAnimations({ subtree: true })) {
        animation.cancel()
      }

      root.remove()
    },
  }
}

export type View = ReturnType<typeof createView>

function styleRoot(root: HTMLElement, diagram: Diagram, color: Palette) {
  root.dataset.relay = ""
  root.setAttribute("aria-label", diagram.title)
  root.style.cssText = `background:${color.background};color:${color.text};font:14px/1.5 Arial,sans-serif`
  root.style.setProperty("--relay-focus", color.accent)
  root.style.setProperty("--relay-warning", color.warning)
  root.style.setProperty("--relay-muted", color.muted)
  root.style.setProperty("--relay-text", color.text)
  root.style.setProperty("--relay-grid", color.grid)
}

function viewStyle(doc: Document, color: Palette) {
  const style = doc.createElement("style")
  style.textContent = `
    @container (max-width:640px) { [data-relay-path] [data-counts] { display:none } }
    @container (max-width:540px) {
      [data-relay-path] [aria-current] ~ :is(button,select) { order:1 }
      [data-relay-path] select { flex:1 1 144px }
    }
    @container (max-width:300px) {
      [data-relay-path] [data-identifier] { display:none }
      [data-relay-path] [aria-current] ~ :is(button,select) { padding-inline:4px !important }
    }
    /* SVG titles are tooltips. The interactive groups carry their own accessible names. */
    [data-relay] [role=button] > title { display:none }
    [data-relay] [role=button], [data-relay] [data-edge-label] { cursor:pointer }
    [data-relay-path] :focus-visible, [data-relay] :focus-visible { outline:3px solid var(--relay-focus);outline-offset:2px }
    @media (forced-colors:active) {
      [data-relay] [aria-pressed=true] {outline:2px dashed Highlight}
      [data-relay-path] :focus-visible, [data-relay] :focus-visible {outline:3px solid CanvasText}
    }
    [data-relay] [data-node]:is(:hover,[aria-pressed=true]) > rect { opacity:1 }
    [data-relay] [data-node]:is([aria-pressed=true],[data-state=warning]) > [data-corners] { opacity:1 }
    [data-relay] [data-node]:is([data-connected]:where(:not([data-faded])),[data-dependency]) > [data-corners] {opacity:1;stroke:var(--relay-focus);stroke-width:1.75}
    [data-relay] [data-node][data-state=warning] > [data-corners] { stroke:var(--relay-warning) }
    [data-relay] [data-limit] { color:var(--relay-muted);margin-inline-start:.6em }
    [data-relay] [data-scale]:not([hidden]) {
      display:block;position:relative;height:8px;margin:10px 0 23px;
      font:11px/34px monospace;letter-spacing:0;
      background:
        repeating-linear-gradient(to right,transparent 0 calc(5% - 1px),${color.header} calc(5% - 1px) 5%),
        linear-gradient(to right,currentColor var(--level),var(--relay-grid) var(--level));
    }
    [data-relay] [data-threshold]::before, [data-relay] [data-lower]::before {
      content:"";position:absolute;left:var(--threshold);top:-4px;
      height:16px;border-left:2px solid var(--relay-text);box-shadow:0 0 0 1px ${color.background}
    }
    [data-relay] [data-lower]::before { left:var(--lower) }
    [data-relay] [data-scale]::after {
      content:attr(data-max);position:absolute;right:0;top:11px;
      font:11px monospace;letter-spacing:0;text-transform:none;color:var(--relay-muted)
    }
    [data-relay] [data-edge]:is([data-connected]:where(:not([data-faded])),[data-dependency]) {fill:var(--relay-focus)}
    [data-relay] [data-edge]:is([data-connected]:where(:not([data-faded])),[data-dependency]) > rect {stroke:var(--relay-focus)}
    [data-relay] [data-edge]:is([data-connected]:where(:not([data-faded])),[data-dependency]) > path:nth-of-type(2) {stroke:var(--relay-focus);stroke-width:3}
    [data-relay] [data-edge]:is(:hover,[aria-pressed=true]) > path:nth-of-type(2) { stroke-width:4 }
    [data-relay] [data-edge][aria-pressed=true] > rect {stroke-width:3}
    [data-relay] [data-edge][aria-pressed=true] > path:first-of-type {stroke-width:9}
  `
  return style
}

function createViewport(
  root: HTMLElement,
  diagram: Diagram,
  options: ViewOptions,
  live: Set<string>,
) {
  const viewport = root.ownerDocument.createElement("div")
  viewport.style.overflowX = "auto"
  viewport.innerHTML = draw(diagram, options, live)
  const svg = viewport.querySelector("svg")!
  svg.setAttribute("role", "group")
  svg.style.cssText = "display:block;width:100%;height:auto"
  const minWidth =
    Math.min(svg.viewBox.baseVal.width, Math.max(760, svg.viewBox.baseVal.width * 0.85)) + "px"

  function fitWidth(enabled: boolean) {
    root.toggleAttribute("data-fit", enabled)
    svg.style.setProperty("min-width", enabled ? "0" : minWidth, enabled ? "important" : "")
  }

  fitWidth(false)

  return { viewport, svg, fitWidth }
}
