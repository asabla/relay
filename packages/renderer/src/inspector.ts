import { evidence } from "./layers.js"
import { arrow } from "./svg.js"
import type { Diagram } from "@relay/core"
import { isSymbolName, symbolGroups, symbols } from "./symbols.js"

type Edge = Diagram["edges"][number]
type Node = Diagram["nodes"][number]

export interface InspectorContext {
  readonly doc: Document
  readonly diagram: Diagram
  /** Live readings for the selection. The view fills this element. */
  readonly readings: HTMLElement
  readonly hasDetail: (id: string) => boolean
  readonly detailTitle?: ((id: string) => string | undefined) | undefined
  readonly enter: (id: string) => boolean
  readonly follow: (id: string) => void
  readonly clear: () => void
  readonly preview: (id: string | null) => void
}

const roles = new Map<string, string>(
  Object.entries(symbolGroups).flatMap(([group, ids]) => ids.map((id) => [id, group] as const)),
)
const messaging = new Set<string>([...symbolGroups.Messaging, "stream"])

// Matches the round arrow badge on the map. The stylesheet colors it.
const badgeGlyph = `<svg viewBox="0 0 24 24" width="22" height="22" focusable="false"><circle cx="12" cy="12" r="11"/><path d="M8 16l8-8M10 8h6v6"/></svg>`

/** Describe the built-in symbol as a role, such as Services · Worker. */
export function symbolRole(symbol: string) {
  const name = isSymbolName(symbol) ? symbols[symbol] : symbol
  return (roles.get(symbol) ?? "Custom") + " · " + name
}

/**
 * Visual style hint: "message" when either endpoint uses a messaging symbol, otherwise "call".
 * Use symbol roles only as a fallback for projects without an explicit connection type.
 */
export function connectionKind(diagram: Diagram, edge: Edge): "message" | "call" {
  if (edge.kind || edge.bundle || edge.direction === "both") {
    return edge.kind === "event" || edge.bundle ? "message" : "call"
  }

  const touches = diagram.nodes.some(
    (node) => (node.id === edge.from || node.id === edge.to) && messaging.has(node.symbol),
  )
  return touches ? "message" : "call"
}

/** Build the side inspector for explorer views. Untrusted text only reaches textContent. */
export function createInspector(context: InspectorContext) {
  const { doc, diagram } = context
  const nodes = new Map(diagram.nodes.map((node) => [node.id, node]))
  const edges = new Map(diagram.edges.map((edge) => [edge.id, edge]))
  const { panel, kind, close, name, body, trace } = createFrame(doc)
  close.onclick = () => context.clear()

  function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", key = "") {
    const item = doc.createElement(tag)
    item.textContent = text
    if (key) {
      item.dataset[key] = ""
    }

    return item
  }

  function meta(entries: readonly (readonly [string, string | undefined])[]) {
    const list = element("dl", "", "meta")
    for (const [term, value] of entries) {
      if (value) {
        list.append(element("dt", term), element("dd", value))
      }
    }

    return list
  }

  function row(label: string, detail: string, id: string, aria: string) {
    const item = element("li")
    const button = element("button", "", "connection")
    button.type = "button"
    button.append(element("span", label, "primary"), element("span", detail, "secondary"))
    button.setAttribute("aria-label", aria)
    button.onclick = () => context.follow(id)
    button.onpointerenter = button.onfocus = () => context.preview(id)
    button.onpointerleave = button.onblur = () => context.preview(null)
    item.append(button)
    return item
  }

  /** The authored label, with the ID only when it is missing or needed to tell repeats apart. */
  function edgeCaption(edge: Edge, duplicates: Set<string>) {
    if (edge.label === undefined) {
      return edge.id
    }

    return duplicates.has(edge.label) ? `${edge.label} · ${edge.id}` : edge.label
  }

  function repeatedLabels(list: readonly Edge[]) {
    const seen = new Set<string>()
    const repeated = new Set<string>()
    for (const { label } of list) {
      if (label === undefined) {
        continue
      }

      if (seen.has(label)) {
        repeated.add(label)
      }

      seen.add(label)
    }

    return repeated
  }

  function connectionList(title: string, list: readonly Edge[], incoming: boolean) {
    const section = element("section", "", "list")
    const heading = element("h3", `${title} · ${list.length}`)
    section.append(heading)
    if (!list.length) {
      section.append(element("p", incoming ? "No incoming links" : "No outgoing links", "empty"))
      return section
    }

    const items = element("ul")
    const duplicates = repeatedLabels(list)
    for (const edge of list) {
      const other = nodes.get(incoming ? edge.from : edge.to)!
      const arrow = edge.direction === "both" ? "↔ " : incoming ? "← " : "→ "
      const caption = edgeCaption(edge, duplicates)
      const aria = `${edge.direction === "both" ? "Two-way link with" : incoming ? "Incoming from" : "Outgoing to"} ${other.label} · ${caption}`
      items.append(row(arrow + other.label, caption, edge.id, aria))
    }

    section.append(items)
    return section
  }

  function detailAction(id: string) {
    if (!context.hasDetail(id)) {
      return undefined
    }

    const title = context.detailTitle?.(id)
    const actions = element("div", "", "actions")
    const open = element("button", "", "open")
    open.type = "button"
    open.onclick = () => context.enter(id)
    open.append(element("span", "Explore inside", "actionLabel"))
    if (title) {
      open.append(element("span", title, "destination"))
    }

    const glyph = element("span", "", "glyph")
    glyph.setAttribute("aria-hidden", "true")
    glyph.innerHTML = badgeGlyph
    open.append(glyph)
    actions.append(open, element("span", "Or double-click the component on the map", "hint"))
    return actions
  }

  function renderNode(node: Node) {
    kind.textContent = "Component"
    kind.dataset.kind = "node"
    name.textContent = node.label
    const id = element("code", node.id, "id")
    const description = node.description ? element("p", node.description, "description") : ""
    const both = diagram.edges
      .filter((e) => e.direction === "both" && (e.from === node.id || e.to === node.id))
      .map((e) => (e.from === node.id ? e : { ...e, from: e.to, to: e.from }))
    const incoming = diagram.edges.filter(
      (edge) => edge.direction !== "both" && edge.to === node.id,
    )
    const outgoing = diagram.edges.filter(
      (edge) => edge.direction !== "both" && edge.from === node.id,
    )
    body.append(
      id,
      meta([
        ["Role", symbolRole(node.symbol)],
        ["Zone", node.zone],
      ]),
      detailAction(node.id) ?? "",
      description,
      context.readings,
      both.length ? connectionList("Two-way", both, false) : "",
      connectionList("Incoming", incoming, true),
      connectionList("Outgoing", outgoing, false),
    )
  }

  function endpoint(title: string, id: string) {
    const node = nodes.get(id)!
    return row(
      `${title} · ${node.label}`,
      symbolRole(node.symbol) + " · " + node.id,
      id,
      `${title} ${node.label} · ${node.id}`,
    )
  }

  function connectionDetails(edge: Edge) {
    if (!edge.metric && !edge.span) {
      body.append(context.readings)
      return body
    }

    const details = doc.createElement("details")
    const summary = doc.createElement("summary")
    summary.textContent = "Connection details and endpoints"
    details.append(summary)
    body.append(context.readings, evidence(doc, edge, diagram), details)
    return details
  }

  function renderEdge(edge: Edge) {
    kind.textContent = "Connection"
    kind.dataset.kind = "edge"
    name.textContent =
      edge.label ?? `${nodes.get(edge.from)!.label} ${arrow(edge)} ${nodes.get(edge.to)!.label}`
    const ends = element("section", "", "list")
    const items = element("ul")
    const both = edge.direction === "both"
    items.append(
      endpoint(both ? "End A" : "From", edge.from),
      endpoint(both ? "End B" : "To", edge.to),
    )
    ends.append(element("h3", "Endpoints"), items)
    const details = connectionDetails(edge)
    details.append(
      element("code", edge.id, "id"),
      meta([
        [
          "Flow",
          both
            ? "Two-way"
            : edge.bundle || edge.kind === "event"
              ? "Event"
              : edge.kind === "call"
                ? "Call"
                : undefined,
        ],
        ["Group", edge.bundle],
        ["Note", edge.annotation],
      ]),

      ends,
    )
    if (edge.bundle) {
      const others = diagram.edges.filter((e) => e.bundle === edge.bundle && e.id !== edge.id)
      if (others.length) {
        details.append(connectionList("Other deliveries", others, others[0]!.to === edge.to))
      }
    }
  }

  function renderEmpty() {
    kind.textContent = "Inspector"
    kind.dataset.kind = ""
    name.textContent = "Select a component or connection"
    const hints = element("ul", "", "hints")
    for (const text of [
      "Click to inspect. A round arrow badge marks a component with a nested diagram.",
      "Click the badge or double-click the component to explore inside.",
      "Hover to see direct connections.",
      "Scroll over the map to zoom. Drag to pan.",
      "Press ? on the map for keyboard shortcuts.",
    ]) {
      hints.append(element("li", text))
    }

    body.append(hints)
  }

  function render(selected: string | null) {
    body.replaceChildren()
    close.hidden = selected === null
    const node = selected === null ? undefined : nodes.get(selected)
    const edge = selected === null ? undefined : edges.get(selected)
    panel.toggleAttribute("data-investigation", !!(edge?.metric || edge?.span))
    trace.hidden = !edge?.span
    if (edge?.span) {
      trace.dataset.showTrace = ""
      trace.title = "Trace " + edge.span.traceId
    } else {
      delete trace.dataset.showTrace
    }

    if (node) {
      renderNode(node)
    } else if (edge) {
      renderEdge(edge)
    } else {
      renderEmpty()
    }
  }

  return { panel, render }
}

function createFrame(doc: Document) {
  const panel = doc.createElement("aside")
  panel.dataset.inspector = ""
  panel.setAttribute("aria-label", "Selection")

  const head = doc.createElement("div")
  head.dataset.head = ""
  const kind = doc.createElement("span")
  kind.dataset.kind = ""
  const close = doc.createElement("button")
  close.type = "button"
  close.textContent = "×"
  close.title = "Clear selection"
  close.setAttribute("aria-label", "Clear selection")
  const trace = doc.createElement("button")
  trace.type = "button"
  trace.hidden = true
  head.append(kind, trace, close)

  // Keep the name element in place so screen readers announce each new selection.
  const name = doc.createElement("strong")
  name.dataset.name = ""
  name.setAttribute("role", "status")
  name.setAttribute("aria-atomic", "true")
  const body = doc.createElement("div")
  body.dataset.body = ""
  panel.append(head, name, body)
  return { panel, kind, close, name, body, trace }
}
