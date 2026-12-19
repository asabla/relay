import type { Diagram } from "@relay/core"
import { arrow, cornerPath, type Layer, draw, type RenderOptions } from "./svg.js"
import { neighborhood } from "./focus.js"
import { connectionKind, createInspector as createSidePanel } from "./inspector.js"
import { textWidth, connectionWidth } from "./layout.js"
import { themes, type Palette } from "./themes.js"
import { createTelemetry, type Binding, type Reading } from "./telemetry.js"
import { compactStyle } from "./workspace-style.js"

interface ViewOptions extends RenderOptions {
  /** Explorer layout: single click inspects, focus roves and a side inspector lists connections. */
  readonly compact?: boolean
  readonly bindings?: readonly Binding[]
  readonly onSelect: (target: string | null) => void
  readonly saveTarget?: (id: string) => void
  readonly enter: (node: string) => boolean
  readonly hasDetail: (node: string) => boolean
  readonly detailTitle?: (node: string) => string | undefined
}

type Activate = (inspectOnly: boolean, keyboard: boolean) => void

interface NavigationContext {
  readonly diagram: Diagram
  readonly compact: boolean
  /** The last focused component, used as the hub for connection cycling. */
  readonly anchor: () => string | null
  /** Focus a control and scroll it into the middle of the viewport. */
  readonly reveal: (id: string) => void
}

const SVG_NS = "http://www.w3.org/2000/svg"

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
  const theme = resolveTheme(options.theme)
  const color = themes[theme]
  const root = doc.createElement("section")
  const controls = new Map<string, SVGGElement>()
  const rows = new Map<Reading, () => void>()
  const paint = new Map<string, (reading: Reading) => void>()
  let selected: string | null = null
  let rover: string | null = null
  let anchor: string | null = null
  let disposed = false
  const events = new AbortController()
  const { labelGroups, preview, relate } = createHighlights(root, diagram, controls)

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
  const stage = createStage(doc, viewport, !!options.compact)

  const { items, links, inspect } = createInspector()

  function createInspector() {
    const panel = doc.createElement("div")
    const details = doc.createElement("div")
    const style = viewStyle(doc, color)
    const { name, description, links } = createSelectionPanel()
    const side = options.compact
      ? createSidePanel({
          doc,
          diagram,
          readings: details,
          hasDetail: options.hasDetail,
          detailTitle: options.detailTitle,
          enter: options.enter,
          follow: followTarget,
          clear: clearSelection,
          preview,
        })
      : undefined

    function createSelectionPanel() {
      panel.style.cssText = `border-top:1px solid ${color.grid};background:${color.header};padding:14px 20px;overflow-wrap:anywhere`
      panel.setAttribute("aria-label", "Selection")
      panel.setAttribute("role", "group")
      const name = doc.createElement("strong")
      name.setAttribute("role", "status")
      name.setAttribute("aria-atomic", "true")
      const description = doc.createElement("div")
      description.style.color = color.muted
      details.dataset.readings = ""
      details.style.cssText = options.compact
        ? "display:flex;flex-direction:column;gap:6px;font:13px/1.6 monospace"
        : "display:flex;flex-wrap:wrap;gap:6px 26px;font:13px/1.6 monospace"
      const links = doc.createElement("div")
      links.dataset.related = ""
      links.style.cssText = "display:flex;flex-wrap:wrap;gap:8px"
      panel.append(name, description, details, links)
      return { name, description, links }
    }

    function clearSelection() {
      if (selected === null) {
        return
      }

      const previous = controls.get(selected)!
      select(null)
      previous.focus({ preventScroll: true })
    }

    const container = side?.panel ?? panel
    container.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && selected !== null) {
          event.stopPropagation()
          clearSelection()
        }
      },
      { signal: events.signal },
    )
    root.append(style, stage, container)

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
        row.style.color = ink(reading, color)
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
      action(label, () => followTarget(id))
    }

    const highlighted = new Set<SVGGElement>()

    function highlight(id: string) {
      const group = controls.get(id)!
      group.dataset.connected = ""
      highlighted.add(group)
    }

    function markNeighbors(id: string) {
      const neighbors = neighborhood(diagram, id)
      for (const node of neighbors.nodes) {
        if (node.id !== id) {
          highlight(node.id)
        }
      }

      for (const edge of neighbors.edges) {
        highlight(edge.id)
      }
    }

    function related(id: string) {
      if (options.hasDetail(id)) {
        const open = action(explore(options.detailTitle?.(id)), () => options.enter(id))
        open.style.background = color.trace
        open.style.color = color.board
      }

      const neighbors = neighborhood(diagram, id)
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
        if (edge.id === id) {
          follow("From " + names.get(edge.from) + " · " + edge.from, edge.from)
          follow("To " + names.get(edge.to) + " · " + edge.to, edge.to)
          return
        }

        const key = caption(edge)
        follow(captions.get(key)! > 1 ? key + " · " + edge.id : key, edge.id)
      }
    }

    function renderClassic() {
      if (selected !== null) {
        related(selected)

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
      }

      links.style.marginTop = links.childElementCount ? "12px" : "0"
      const item = selected === null ? undefined : items.get(selected)
      name.textContent = item?.name ?? "Select a component or connection"
      description.textContent = item?.description ?? ""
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
        markNeighbors(selected)
      }

      if (side) {
        side.render(selected)
      } else {
        renderClassic()
      }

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
      setRover(id)
    }

    inspect()
    options.onSelect(id)
  }

  // Explorer maps expose one tab stop. Arrow keys move it between components.
  function setRover(id: string) {
    if (!options.compact || rover === id) {
      return
    }

    if (rover !== null) {
      controls.get(rover)?.setAttribute("tabindex", "-1")
    }

    rover = id
    controls.get(id)?.setAttribute("tabindex", "0")
  }

  const { labels, nodes, edges } = svgParts(svg)
  const navigate = createNavigation({
    diagram,
    compact: !!options.compact,
    anchor: () => anchor,
    reveal: (id) => {
      controls.get(id)!.focus()
      center(id)
    },
  })

  function onKey(event: KeyboardEvent, id: string, activate: Activate) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return
    }

    if (navigate(id, event.key)) {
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
        activate(event.shiftKey, true)
      }
    }
  }

  function markDetail(group: SVGGElement, id: string, description: string) {
    group.dataset.detail = ""
    if (!options.compact) {
      const marker = doc.createElementNS(SVG_NS, "path")
      marker.setAttribute("d", "M33 -43h13v13M46 -43l-12 12")
      marker.setAttribute("stroke", color.text)
      marker.setAttribute("stroke-width", "2")
      marker.setAttribute("fill", "none")
      group.append(marker)
      group.setAttribute("aria-keyshortcuts", "Enter Space Shift+Enter")
      group.setAttribute(
        "aria-description",
        (description + " Press Shift and Enter to inspect this service in place.").trim(),
      )
      return
    }

    // The badge is an explicit way into the nested diagram.
    const destination = options.detailTitle?.(id)
    const opener = createBadge(doc, color, explore(destination))
    opener.addEventListener(
      "click",
      (event) => {
        event.stopPropagation()
        options.enter(id)
      },
      { signal: events.signal },
    )
    opener.addEventListener("dblclick", (event) => event.stopPropagation(), {
      signal: events.signal,
    })
    group.append(opener)
    group.setAttribute("aria-keyshortcuts", "Enter Space")
    group.setAttribute(
      "aria-description",
      `${description} Press Enter to inspect. Press Enter again to explore inside ${destination ?? "its nested diagram"}.`.trim(),
    )
  }

  function bindControl(group: SVGGElement, id: string, expandable: boolean) {
    const activate: Activate = (inspectOnly, keyboard) => {
      if (options.compact) {
        const again = keyboard && selected === id
        if (!inspectOnly && again && expandable && options.enter(id)) {
          return
        }

        select(id)
        return
      }

      if (!inspectOnly && expandable && options.enter(id)) {
        return
      }

      select(id === selected ? null : id)
    }

    const signal = events.signal
    group.addEventListener("click", (event) => activate(event.shiftKey, false), { signal })
    group.addEventListener("keydown", (event) => onKey(event, id, activate), { signal })
    if (!options.compact) {
      return
    }

    group.addEventListener("dblclick", () => expandable && options.enter(id), { signal })
    group.addEventListener(
      "focus",
      () => {
        setRover(id)
        if (group.hasAttribute("data-node")) {
          anchor = id
        }

        relate(id)
      },
      { signal },
    )
    group.addEventListener("blur", () => relate(null), { signal })
    group.addEventListener("pointerenter", () => relate(id), { signal })
    group.addEventListener("pointerleave", () => relate(null), { signal })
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
    group.setAttribute("tabindex", options.compact ? "-1" : "0")
    group.setAttribute("aria-pressed", "false")
    if (description && !group.hasAttribute("data-edge")) {
      group.setAttribute("aria-description", description)
    }

    const expandable = options.hasDetail(id)
    if (expandable) {
      markDetail(group, id, description)
      title += " · " + explore(options.detailTitle?.(id))
    }

    if (group.hasAttribute("data-edge") && description) {
      title += " · " + description
    }

    group.setAttribute("aria-label", title)
    bindControl(group, id, expandable)
    bindReading(group, id, title, expandable, slot)
  }

  function bindReading(
    group: SVGGElement,
    id: string,
    title: string,
    expandable: boolean,
    slot?: SVGTextContentElement,
  ) {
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
          `${label} ${text} · ${id}${expandable ? " · " + explore(options.detailTitle?.(id)) : ""}`,
        )
        group.setAttribute("aria-description", `${describe(reading)} ${action}`.trim())
      } else {
        group.setAttribute("aria-label", summary)
      }

      if (slot) {
        slot.textContent = text
        slot.setAttribute("fill", ink(reading, color))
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
    const hit = doc.createElementNS(SVG_NS, "rect")
    hit.setAttribute("x", "-55")
    hit.setAttribute("y", "-55")
    hit.setAttribute("width", "110")
    hit.setAttribute("height", "151")
    hit.setAttribute("fill", color.text)
    hit.setAttribute("fill-opacity", "0.05")
    hit.setAttribute("stroke", color.muted)
    hit.setAttribute("opacity", "0")
    const corners = doc.createElementNS(SVG_NS, "path")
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

  const branches = new Map(
    Array.from(svg.querySelectorAll<SVGPathElement>("[data-delivery]"), (el) => [
      el.dataset.delivery!,
      el,
    ]),
  )
  diagram.edges.forEach((edge, i) => {
    const group = edges[i]!
    const label = labels.get(edge.id)
    const hit = group.querySelector("path")!.cloneNode() as SVGPathElement
    hit.setAttribute("stroke", "transparent")
    hit.setAttribute("stroke-width", "24")
    hit.setAttribute("vector-effect", "non-scaling-stroke")
    group.append(hit)
    const branch = branches.get(edge.id)
    if (branch) {
      bundlePreview(branch, group, label, events.signal)
    }

    if (label) {
      wrapLabel(edge, group, label)
    }

    if (edge.kind === "stream" || edge.kind === "replication") {
      group.dataset.twin = ""
    }

    if (options.compact) {
      group.dataset.flow = connectionKind(diagram, edge)
    }

    let slot: SVGTextContentElement | undefined = label
    if (label && edge.label && live.has(edge.id)) {
      slot = doc.createElementNS(SVG_NS, "tspan")
      slot.setAttribute("x", label.getAttribute("x")!)
      slot.setAttribute("dy", "26")
      label.append(slot)
    }

    connect(
      group,
      edge.id,
      `${edge.from} ${arrow(edge)} ${edge.to}`,
      [edge.label, edge.bundle, edge.annotation, edge.kind, edge.waypoint, edge.id]
        .filter(Boolean)
        .join(" · "),
      slot,
    )
  })

  // The gap between protocol and value must be clickable too.
  function wrapLabel(edge: Diagram["edges"][number], group: SVGGElement, label: SVGTextElement) {
    const button = doc.createElementNS(SVG_NS, "g")
    const area = doc.createElementNS(SVG_NS, "rect")
    const width = Math.max(68, connectionWidth(edge) + 8)
    area.setAttribute("x", String(Number(label.getAttribute("x")) - width / 2))
    area.setAttribute("y", String(Number(label.getAttribute("y")) - 16))
    area.setAttribute("width", String(width))
    area.setAttribute(
      "height",
      edge.label && (live.has(edge.id) || edge.annotation || edge.span || edge.metric)
        ? "52"
        : "24",
    )
    area.setAttribute("fill", "transparent")
    button.dataset.edgeLabel = edge.id
    button.toggleAttribute("data-marked", !!edge.marker)
    label.removeAttribute("data-edge-label")
    label.replaceWith(button)
    button.append(area, label)
    labelGroups.set(edge.id, button)
    const signal = events.signal
    button.addEventListener(
      "click",
      () => {
        group.focus({ preventScroll: true })
        select(options.compact || selected !== edge.id ? edge.id : null)
      },
      { signal },
    )
    if (options.compact) {
      button.addEventListener("pointerenter", () => relate(edge.id), { signal })
      button.addEventListener("pointerleave", () => relate(null), { signal })
    }
  }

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

  const { pulse, clearPulses } = createPulses(doc, color, controls, () => disposed)

  // Start keyboard focus at the top-left component.
  const first = [...diagram.nodes].sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0])[0]
  if (first) {
    setRover(first.id)
  }

  inspect()
  return {
    diagram,
    root,
    stage,
    viewport,
    svg,
    controls,
    layer: (options.layer ?? "map") as Layer,
    traceId: undefined as string | undefined,
    labelGroups,
    live,
    preview,
    /** The component or link that receives focus when Tab enters the map. */
    get rover() {
      return rover
    },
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

function resolveTheme(theme: ViewOptions["theme"] = "mission-control") {
  if (theme !== "manual" && theme !== "mission-control") {
    throw new TypeError("Unknown Relay theme")
  }

  return theme
}

function ink(r: Reading, color: Palette) {
  return r.state === "warning" ? color.warning : r.state === "nominal" ? color.trace : color.muted
}

/** The action that opens a nested diagram, named by its destination when known. */
function explore(destination: string | undefined) {
  return destination ? "Explore inside " + destination : "Explore inside"
}

function svgElement(doc: Document, tag: string, attributes: Record<string, string>) {
  const element = doc.createElementNS(SVG_NS, tag)
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value)
  }

  return element
}

// Grow the badge outward so it stays clear of the icon and the wire label above it.
function createBadge(doc: Document, color: Palette, label: string) {
  const opener = svgElement(doc, "g", { "data-open": "", transform: "translate(36 -30)" })
  const badge = svgElement(doc, "g", { "data-badge": "" })
  const tooltip = svgElement(doc, "title", {})
  tooltip.textContent = label
  badge.append(
    svgElement(doc, "circle", { cx: "16", cy: "-16", r: "16", fill: "transparent" }),
    svgElement(doc, "circle", {
      "data-disc": "",
      cx: "16",
      cy: "-16",
      r: "11",
      fill: color.background,
      stroke: color.shade,
      "stroke-width": "1.25",
    }),
    svgElement(doc, "path", {
      "data-arrow": "",
      d: "M11.5 -11.5l9 -9M14.5 -20.5h6v6",
      fill: "none",
      stroke: color.muted,
      "stroke-width": "2.4",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }),
  )
  opener.append(tooltip, badge)
  return opener
}

function svgParts(svg: SVGSVGElement) {
  const labels = new Map(
    Array.from(svg.querySelectorAll<SVGTextElement>("[data-edge-label]"), (label) => [
      label.dataset.edgeLabel!,
      label,
    ]),
  )
  const nodes = svg.querySelectorAll<SVGGElement>("[data-node]")
  const edges = svg.querySelectorAll<SVGGElement>("[data-edge]")
  return { labels, nodes, edges }
}

function createHighlights(
  root: HTMLElement,
  diagram: Diagram,
  controls: ReadonlyMap<string, SVGGElement>,
) {
  const marks = new Set<Element>()
  const labelGroups = new Map<string, SVGGElement>()
  let previewed: string | null = null

  function preview(id: string | null) {
    if (previewed !== null) {
      controls.get(previewed)?.removeAttribute("data-preview")
    }

    previewed = id !== null && controls.has(id) ? id : null
    if (previewed !== null) {
      controls.get(previewed)!.setAttribute("data-preview", "")
    }
  }

  // Emphasize direct relationships while a pointer or keyboard focus rests on an item.
  function relate(id: string | null) {
    for (const mark of marks) {
      mark.removeAttribute("data-related")
    }

    marks.clear()
    root.toggleAttribute("data-hovering", id !== null)
    if (id === null) {
      return
    }

    const near = neighborhood(diagram, id)
    for (const item of [...near.nodes, ...near.edges]) {
      for (const mark of [controls.get(item.id), labelGroups.get(item.id)]) {
        if (mark) {
          mark.setAttribute("data-related", "")
          marks.add(mark)
        }
      }
    }
  }

  return { labelGroups, preview, relate }
}

// Pick the closest component ahead of the source, favoring straight lines.
function nearestNode(diagram: Diagram, source: Diagram["nodes"][number], key: string) {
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

  return target
}

function createNavigation({ diagram, compact, anchor, reveal }: NavigationContext) {
  function go(id: string | undefined) {
    if (id === undefined) {
      return false
    }

    reveal(id)
    return true
  }

  // Move between component centers. Keep selection independent of keyboard focus.
  function moveFocus(id: string, key: string) {
    const source = diagram.nodes.find((node) => node.id === id)
    if (source) {
      return go(nearestNode(diagram, source, key))
    }

    const edge = diagram.edges.find((item) => item.id === id)
    if (!edge || !["ArrowLeft", "ArrowRight"].includes(key)) {
      return false
    }

    return go(key === "ArrowLeft" ? edge.from : edge.to)
  }

  // Step through the links of the last focused component with ] and [.
  function cycleConnection(id: string, delta: number) {
    const hub = diagram.nodes.some((node) => node.id === id) ? id : anchor()
    const touching = diagram.edges.filter((edge) => edge.from === hub || edge.to === hub)
    if (!touching.length) {
      return false
    }

    const index = touching.findIndex((edge) => edge.id === id)
    const next = index < 0 ? (delta > 0 ? 0 : touching.length - 1) : index + delta
    return go(touching[(next + touching.length) % touching.length]!.id)
  }

  return function navigate(id: string, key: string) {
    if (key === "Home" || key === "End") {
      return go(diagram.nodes.at(key === "Home" ? 0 : -1)?.id)
    }

    if (key.startsWith("Arrow")) {
      return moveFocus(id, key)
    }

    if (compact && (key === "]" || key === "[")) {
      return cycleConnection(id, key === "]" ? 1 : -1)
    }

    return false
  }
}

function createPulses(
  doc: Document,
  color: Palette,
  controls: ReadonlyMap<string, SVGGElement>,
  isDisposed: () => boolean,
) {
  const pulses = new Map<string, () => void>()

  function clearPulses() {
    for (const stop of pulses.values()) {
      stop()
    }
  }

  function pulse(edgeId: string) {
    const group = controls.get(edgeId)
    if (isDisposed() || !group?.hasAttribute("data-edge")) {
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

  return { pulse, clearPulses }
}

function styleRoot(root: HTMLElement, diagram: Diagram, color: Palette) {
  root.dataset.relay = ""
  root.setAttribute("aria-label", diagram.title)
  root.style.cssText = `background:${color.background};color:${color.text};font:14px/1.5 Arial,sans-serif`
  root.style.setProperty("--relay-focus", color.accent)
  root.style.setProperty("--relay-warning", color.warning)
  root.style.setProperty("--relay-muted", color.muted)
  root.style.setProperty("--relay-text", color.text)
  root.style.setProperty("--relay-grid", color.grid)
  root.style.setProperty("--relay-trace", color.trace)
  root.style.setProperty("--relay-board", color.board)
  root.style.setProperty("--relay-header", color.header)
  root.style.setProperty("--relay-background", color.background)
  root.style.setProperty("--relay-shade", color.shade)
}

function createStage(doc: Document, viewport: HTMLElement, compact: boolean) {
  if (!compact) {
    return viewport
  }

  // The stage hosts overlays such as the minimap above the scrolling viewport.
  const stage = doc.createElement("div")
  stage.dataset.stage = ""
  stage.append(viewport)
  return stage
}

function viewStyle(doc: Document, color: Palette) {
  const style = doc.createElement("style")
  style.textContent =
    compactStyle +
    `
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
  root.toggleAttribute("data-compact", !!options.compact)
  if (options.compact) {
    viewport.dataset.viewport = ""
  }

  const minWidth =
    Math.min(svg.viewBox.baseVal.width, Math.max(760, svg.viewBox.baseVal.width * 0.85)) + "px"

  function fitWidth(enabled: boolean) {
    root.toggleAttribute("data-fit", enabled)
    svg.style.setProperty("min-width", enabled ? "0" : minWidth, enabled ? "important" : "")
  }

  fitWidth(false)

  return { viewport, svg, fitWidth }
}

function bundlePreview(
  branch: SVGPathElement,
  group: SVGGElement,
  label: SVGTextElement | undefined,
  signal: AbortSignal,
) {
  function mark(active: boolean) {
    branch.toggleAttribute("data-branch-hover", active)
  }

  for (const target of [group, label]) {
    target?.addEventListener("pointerenter", () => mark(true), { signal })
    target?.addEventListener("pointerleave", () => mark(false), { signal })
  }

  group.addEventListener("focus", () => mark(true), { signal })
  group.addEventListener("blur", () => mark(false), { signal })
}
