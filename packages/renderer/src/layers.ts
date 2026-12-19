import type { Diagram, DiagramEdge, ConnectionMetric } from "@relay/core"
import { keys, sample } from "./connections.js"
import { aboveLimit, arrow, layerText, traceTargets, type Layer } from "./svg.js"
import type { View } from "./view.js"

const ns = "http://www.w3.org/2000/svg"

export function layerOptions(diagram: Diagram) {
  const layers: Layer[] = ["map"]
  if (diagram.edges.some((e) => e.annotation)) {
    layers.push("notes")
  }

  if (diagram.edges.some((e) => e.metric || e.span)) {
    layers.push("metrics")
  }

  return layers
}

export function createLayers(
  doc: Document,
  view: () => View,
  inspect: () => void,
  open: (id: string) => boolean,
  changed: () => void,
) {
  const bar = doc.createElement("div")
  bar.dataset.layers = ""
  bar.setAttribute("role", "group")
  bar.setAttribute("aria-label", "Connection layers")
  const summary = doc.createElement("div")
  summary.dataset.summary = ""
  const caption = doc.createElement("span")
  caption.setAttribute("aria-live", "polite")
  const inside = doc.createElement("button")
  inside.type = "button"
  inside.textContent = "Explore inside"
  const show = doc.createElement("button")
  show.type = "button"
  show.textContent = "Inspect"
  show.onclick = inspect
  const clear = doc.createElement("button")
  clear.type = "button"
  clear.textContent = "×"
  clear.setAttribute("aria-label", "Clear selection")
  clear.onclick = () => {
    const current = view()
    current.controls.get(current.selected!)?.focus({ preventScroll: true })
    current.select(null)
  }

  summary.append(caption, inside, show, clear)
  const key = doc.createElement("div")
  key.dataset.legend = ""

  const context = doc.createElement("span")
  context.dataset.layerInfo = ""
  let previous: View | undefined

  function configure(current: View) {
    bar.replaceChildren()
    const choices = layerOptions(current.diagram)
    if (!choices.includes(current.layer)) {
      current.layer = "map"
    }

    bar.hidden = choices.length === 1
    for (const name of choices) {
      const button = doc.createElement("button")
      button.type = "button"
      button.dataset.layer = name
      button.textContent = name[0]!.toUpperCase() + name.slice(1)
      button.onclick = () => {
        current.layer = name
        current.traceId = undefined
        changed()
      }

      bar.append(button)
    }

    const entries = keys(current.diagram)
    const hasPatterns = entries.some(
      ({ kind }) => kind !== "call" && kind !== "both" && kind !== "event",
    )
    current.root.toggleAttribute("data-layered", !bar.hidden || hasPatterns)
    key.innerHTML = entries
      .map(
        ({ kind, label }) =>
          `<span><svg aria-hidden="true" width="46" height="14" viewBox="0 -8 56 16">${sample(kind, "var(--relay-trace)", "var(--relay-background)")}</svg>${label}</span>`,
      )
      .join("")
    context.hidden = bar.hidden
    key.hidden = bar.hidden && !hasPatterns
    current.stage.append(bar, summary, key, context)
  }

  function refresh(current: View) {
    for (const button of bar.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.layer === current.layer))
    }

    if (!bar.hidden) {
      context.textContent = current.traceId
        ? "Trace · " + current.traceId
        : current.layer === "metrics"
          ? "Connection metrics"
          : ""
      context.toggleAttribute("data-tracing", !!current.traceId)
      current.root.dataset.layer = current.layer
      applyLayer(current)
    }

    const trace = current.root.querySelector<HTMLButtonElement>("[data-show-trace]")
    if (trace) {
      trace.textContent = current.traceId ? "Hide trace" : "Show trace"
      trace.setAttribute("aria-pressed", String(!!current.traceId))
      trace.onclick = () => {
        const edge = current.diagram.edges.find((e) => e.id === current.selected)
        current.traceId = current.traceId ? undefined : edge?.span?.traceId
        current.layer = "metrics"
        changed()
      }
    }
  }

  return (inspectorOpen: boolean) => {
    const current = view()
    if (previous !== current) {
      configure(current)
      previous = current
    }

    const id = current.selected
    const node = current.diagram.nodes.find((n) => n.id === id)
    const edge = current.diagram.edges.find((e) => e.id === id)
    summary.hidden = inspectorOpen || !id
    inside.hidden = !node?.detail
    inside.onclick = () => {
      if (node) {
        open(node.id)
      }
    }

    const text = node?.label ?? (edge ? connectionName(current.diagram, edge) : "")
    if (caption.textContent !== text) {
      caption.textContent = text
      caption.title = text
    }

    refresh(current)
  }
}

function connectionName(diagram: Diagram, edge: DiagramEdge) {
  const name = (id: string) => diagram.nodes.find((n) => n.id === id)!.label
  return [
    name(edge.from) + " " + arrow(edge) + " " + name(edge.to),
    edge.label ?? edge.bundle,
    edge.annotation,
  ]
    .filter(Boolean)
    .join(" · ")
}

function applyLayer(view: View) {
  const { diagram, layer, traceId, controls } = view
  const traced = traceId ? traceTargets(diagram, traceId) : undefined
  for (const [id, control] of controls) {
    control.toggleAttribute("data-outside-trace", !!traced && !traced.has(id))
    control.toggleAttribute("data-in-trace", !!traced?.has(id))
  }

  for (const edge of diagram.edges) {
    const control = controls.get(edge.id)!
    const warning = !traced && layer === "metrics" && aboveLimit(edge)
    control.toggleAttribute("data-over-limit", warning)
    const label = view.labelGroups.get(edge.id)
    if (!label || view.live.has(edge.id)) {
      continue
    }

    label.toggleAttribute("data-hot", warning)
    label.toggleAttribute("data-outside-trace", !!traced && !traced.has(edge.id))
    if (hasCaption(edge)) {
      setCaption(
        label,
        layerText(edge, layer, traceId),
        warning,
        layer === "notes" && !!edge.marker,
      )
    }
  }

  highlightBundles(view, traced)
  showMarkers(view, layer === "notes")
}

function showMarkers(view: View, notes: boolean) {
  for (const marker of view.svg.querySelectorAll<SVGPathElement>("[data-note-marker]")) {
    marker.style.display = notes && !view.live.has(marker.dataset.noteMarker!) ? "" : "none"
  }
}

function highlightBundles(view: View, traced: ReadonlySet<string> | undefined) {
  for (const part of view.svg.querySelectorAll<SVGGElement>("[data-bundle]")) {
    let active = false
    for (const segment of part.querySelectorAll<SVGPathElement>("[data-delivery]")) {
      const included = traced
        ? traced.has(segment.dataset.delivery!)
        : view.selected === segment.dataset.delivery
      segment.setAttribute("visibility", included ? "visible" : "hidden")
      active ||= included
    }

    part.toggleAttribute("data-in-trace", active)
    part.toggleAttribute("data-outside-trace", !!traced && !active)
  }
}

function hasCaption(edge: DiagramEdge) {
  return edge.annotation || edge.metric || edge.span
}

function setCaption(group: SVGGElement, value: string, warning: boolean, marked: boolean) {
  const label = group.querySelector("text")!
  let extra = label.querySelector("tspan")
  if (!extra) {
    extra = label.ownerDocument.createElementNS(ns, "tspan")

    extra.setAttribute("dy", label.textContent ? "26" : "0")
    extra.setAttribute("font-family", "DM Mono,monospace")
    extra.setAttribute("font-size", "12")
    label.append(extra)
  }

  extra.setAttribute("x", String(Number(label.getAttribute("x")) + (marked ? 8 : 0)))
  extra.textContent = value
  extra.setAttribute("fill", warning ? "var(--relay-warning)" : "var(--relay-muted)")
  group.style.display = label.textContent ? "" : "none"
}

function heading(doc: Document, title: string) {
  const h = doc.createElement("h3")
  h.textContent = title
  return h
}

function measurements(doc: Document, edge: DiagramEdge) {
  const section = doc.createElement("div")
  const metric = edge.metric
  if (!metric) {
    section.append(heading(doc, "Metric"), "No samples recorded.")
    return section
  }

  const { label, values, unit, warningAbove, window } = metric
  const value = doc.createElement("strong")
  value.textContent = values.at(-1) + " " + unit
  const warning = aboveLimit(edge)
  section.toggleAttribute("data-warning", warning)
  section.append(heading(doc, [label, window].filter(Boolean).join(" · ")), value)
  if (warningAbove !== undefined) {
    const limit = doc.createElement("span")
    limit.textContent = (warning ? "Above limit" : "Limit") + " · " + warningAbove + " " + unit
    section.append(limit)
  }

  if (values.length > 1) {
    section.append(trend(doc, metric))
    const axis = doc.createElement("div")
    axis.dataset.axis = ""

    for (const label of ["Oldest", "Latest"]) {
      const item = doc.createElement("small")
      item.textContent = label
      axis.append(item)
    }

    section.append(axis)
  }

  return section
}

// Individual durations share a scale. Durations alone cannot establish start times.
function spans(doc: Document, edge: DiagramEdge, diagram: Diagram) {
  const list = doc.createElement("div")
  if (!edge.span) {
    list.append(heading(doc, "Span durations"), "No span recorded.")
    return list
  }

  const trace = edge.span.traceId
  const edges = diagram.edges.filter((e) => e.span?.traceId === trace)
  const max = edges.reduce((m, e) => Math.max(m, e.span!.durationMs), 1)
  const names = new Map(diagram.nodes.map((n) => [n.id, n.label]))
  list.append(heading(doc, "Span durations · " + trace))
  for (const e of edges) {
    const item = doc.createElement("div")
    item.dataset.duration = ""
    item.toggleAttribute("data-current", e.id === edge.id)
    const ms = e.span!.durationMs
    const time = doc.createElement("code")
    time.textContent = ms + " ms"
    const bar = doc.createElement("div")
    bar.style.setProperty("--duration", 100 * (ms / max) + "%")
    item.append(e.label ?? names.get(e.to) ?? e.id, time, bar)
    list.append(item)
  }

  return list
}

export function evidence(doc: Document, edge: DiagramEdge, diagram: Diagram) {
  const section = doc.createElement("section")
  section.dataset.evidence = ""
  const events = doc.createElement("div")
  const log = doc.createElement("p")
  log.textContent = edge.span?.log ?? "No log recorded for this connection."
  const id = doc.createElement("code")
  id.textContent = edge.id
  events.append(heading(doc, "Related log"), log, id)
  section.append(measurements(doc, edge), spans(doc, edge, diagram), events)
  return section
}

function trend(doc: Document, { values, unit, warningAbove }: ConnectionMetric) {
  const svg = doc.createElementNS(ns, "svg")
  svg.setAttribute("preserveAspectRatio", "none")
  svg.setAttribute("viewBox", "0 0 260 76")
  svg.setAttribute("role", "img")
  svg.setAttribute("aria-label", "Samples in " + unit + ", oldest first: " + values.join(", "))
  const max = Math.max(0, ...values, warningAbove ?? 0)
  const min = Math.min(0, ...values, warningAbove ?? 0)
  const y = (value: number) => 70 - (64 * (value - min)) / (max - min || 1)
  if (warningAbove !== undefined) {
    const limit = doc.createElementNS(ns, "path")
    limit.setAttribute("d", "M2 " + y(warningAbove) + "H258")
    limit.setAttribute("stroke", "var(--relay-muted)")
    limit.setAttribute("stroke-dasharray", "4 4")
    svg.append(limit)
  }

  const path = doc.createElementNS(ns, "polyline")
  path.setAttribute(
    "points",
    values.map((v, i) => [2 + (256 * i) / (values.length - 1), y(v)].join(",")).join(" "),
  )
  path.setAttribute("stroke", "currentColor")
  path.setAttribute("fill", "none")
  path.setAttribute("stroke-width", "2")
  const area = path.cloneNode() as SVGPolylineElement
  area.setAttribute("points", "2,70 " + path.getAttribute("points") + " 258,70")
  area.setAttribute("fill", "currentColor")
  area.setAttribute("stroke", "none")
  area.setAttribute("opacity", ".12")
  svg.append(area, path)
  return svg
}
