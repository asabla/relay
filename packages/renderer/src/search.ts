import { arrow } from "./svg.js"
import type { Diagram } from "@relay/core"
import { symbolRole } from "./inspector.js"

export interface SearchEntry {
  readonly kind: "view" | "node" | "edge"
  readonly view: string
  /** Null for a view entry. */
  readonly target: string | null
  readonly title: string
  readonly context: string
  readonly id: string
  readonly name: string
  readonly text: string
}

const groups = { view: "Views", node: "Components", edge: "Links" } as const
const limit = 60

/** Index every reachable view with its components and links, including descriptions. */
export function indexSearch(diagrams: readonly Diagram[]): SearchEntry[] {
  return diagrams.flatMap((d) => {
    const names = new Map(d.nodes.map((node) => [node.id, node.label]))
    const view: SearchEntry = {
      kind: "view",
      view: d.id,
      target: null,
      title: d.title,
      context: `View · ${d.nodes.length} components · ${d.edges.length} links · ${d.id}`,
      id: d.id.toLowerCase(),
      name: d.title.toLowerCase(),
      text: [d.title, d.id].join(" ").toLowerCase(),
    }
    const nodes = d.nodes.map((node): SearchEntry => {
      const context = [d.title, node.zone, symbolRole(node.symbol), node.id].filter(Boolean)
      return {
        kind: "node",
        view: d.id,
        target: node.id,
        title: node.label,
        context: context.join(" · "),
        id: node.id.toLowerCase(),
        name: node.label.toLowerCase(),
        text: [...context, node.label, node.description].join(" ").toLowerCase(),
      }
    })
    const edges = d.edges.map((edge): SearchEntry => {
      const route = `${names.get(edge.from)} ${arrow(edge)} ${names.get(edge.to)}`
      const context = [d.title, route, edge.id]
      return {
        kind: "edge",
        view: d.id,
        target: edge.id,
        title: edge.label ?? route,
        context: context.join(" · "),
        id: edge.id.toLowerCase(),
        name: (edge.label ?? "").toLowerCase(),
        text: [
          ...context,
          edge.label,
          edge.from,
          edge.to,
          edge.annotation,
          edge.kind,
          edge.waypoint,
          edge.bundle,
          edge.metric?.label,
          edge.span?.traceId,
        ]
          .join(" ")
          .toLowerCase(),
      }
    })
    return [view, ...nodes, ...edges]
  })
}

/** Exact IDs first, then names, then matches in descriptions and context. */
function rank(entry: SearchEntry, term: string) {
  if (entry.id === term) {
    return 0
  }

  if (entry.name === term) {
    return 1
  }

  if (entry.name.startsWith(term)) {
    return 2
  }

  if (entry.name.includes(term)) {
    return 3
  }

  return entry.id.includes(term) ? 4 : 5
}

export function findEntries(entries: readonly SearchEntry[], query: string, view: string) {
  const term = query.trim().toLowerCase()
  if (!term) {
    return []
  }

  const words = term.split(/\s+/)
  return entries
    .filter((entry) => words.every((word) => entry.text.includes(word)))
    .map((entry, order) => ({
      entry,
      order,
      score: rank(entry, term) + (entry.view === view ? 0 : 0.5),
    }))
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .map(({ entry }) => entry)
}

/**
 * Order the shown results as they are displayed: groups by their best match,
 * each group in rank order, so the keyboard walks the list top to bottom.
 */
function arrange(ranked: readonly SearchEntry[]) {
  const shown = ranked.slice(0, limit)
  const kinds = [...new Set(shown.map((entry) => entry.kind))]
  const grouped = kinds.flatMap((kind) => shown.filter((entry) => entry.kind === kind))
  return [...grouped, ...ranked.slice(limit)]
}

interface ComboboxOptions {
  readonly doc: Document
  readonly input: HTMLInputElement
  readonly list: HTMLElement
  readonly prefix: string
  readonly entries: () => readonly SearchEntry[]
  readonly view: () => string
  readonly announce: (text: string) => void
  readonly preview: (entry: SearchEntry | null) => void
  readonly choose: (entry: SearchEntry) => void
}

/** A search box with a grouped, live list of results and keyboard preview. */
export function createCombobox(options: ComboboxOptions) {
  const { doc, input, list, prefix } = options
  let matches: SearchEntry[] = []
  let active = -1

  function close() {
    list.hidden = true
    input.setAttribute("aria-expanded", "false")
    input.removeAttribute("aria-activedescendant")
    // Reopening recomputes results, so nothing stale can be highlighted or chosen.
    matches = []
    active = -1
    options.preview(null)
    options.announce("")
  }

  function option(entry: SearchEntry, index: number) {
    const item = doc.createElement("div")
    item.id = `${prefix}-option-${index}`
    item.setAttribute("role", "option")
    item.setAttribute("aria-selected", "false")
    const title = doc.createElement("span")
    title.dataset.optionTitle = ""
    title.textContent = entry.title
    const context = doc.createElement("span")
    context.dataset.optionContext = ""
    context.textContent = entry.context
    item.append(title, context)
    item.onclick = () => choose(index)
    return item
  }

  function render() {
    list.replaceChildren()
    const shown = matches.slice(0, limit)
    for (const kind of new Set(shown.map((entry) => entry.kind))) {
      const members = shown.filter((entry) => entry.kind === kind)
      const group = doc.createElement("div")
      group.setAttribute("role", "group")
      const label = doc.createElement("div")
      label.dataset.groupLabel = ""
      label.id = `${prefix}-group-${kind}`
      label.textContent = groups[kind]
      group.setAttribute("aria-labelledby", label.id)
      group.append(label, ...members.map((entry) => option(entry, shown.indexOf(entry))))
      list.append(group)
    }

    if (matches.length > limit) {
      const note = doc.createElement("div")
      note.dataset.optionNote = ""
      note.textContent = `First ${limit} of ${matches.length} shown. Refine the search.`
      list.append(note)
    }
  }

  function update() {
    matches = arrange(findEntries(options.entries(), input.value, options.view()))
    active = -1
    input.removeAttribute("aria-activedescendant")
    options.preview(null)
    if (!input.value.trim()) {
      close()
      return
    }

    render()
    list.hidden = false
    input.setAttribute("aria-expanded", "true")
    const count = matches.length
    options.announce(count ? `${count} ${count === 1 ? "match" : "matches"}` : "No matches")
  }

  function highlight(index: number) {
    const shown = Math.min(matches.length, limit)
    if (!shown) {
      return
    }

    list.querySelector(`[aria-selected=true]`)?.setAttribute("aria-selected", "false")
    active = (index + shown) % shown
    const item = doc.getElementById(`${prefix}-option-${active}`)
    item?.setAttribute("aria-selected", "true")
    item?.scrollIntoView({ block: "nearest" })
    input.setAttribute("aria-activedescendant", `${prefix}-option-${active}`)
    const entry = matches[active]!
    options.announce(entry.title + " · " + entry.context)
    options.preview(entry)
  }

  function choose(index: number) {
    const entry = matches[index]
    if (!entry) {
      return
    }

    close()
    input.value = ""
    options.choose(entry)
  }

  function onKey(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      if (list.hidden && input.value.trim()) {
        update()
      }

      highlight(
        active < 0 && event.key === "ArrowUp" ? -1 : active + (event.key === "ArrowDown" ? 1 : -1),
      )
    } else if (event.key === "Enter") {
      event.preventDefault()
      enter()
    } else if (event.key === "Escape" && (!list.hidden || input.value)) {
      event.preventDefault()
      event.stopPropagation()
      input.value = ""
      close()
    }
  }

  /** Never act on results left over from an earlier query. */
  function enter() {
    if (!input.value.trim()) {
      return
    }

    if (list.hidden) {
      update()
    }

    choose(Math.max(0, active))
  }

  input.oninput = update
  input.onkeydown = onKey
  // Keep focus in the input while a pointer picks a result.
  list.onpointerdown = (event) => event.preventDefault()
  input.onblur = close
  input.onfocus = () => {
    if (input.value.trim()) {
      update()
    }
  }

  return {
    update,
    close,
    destroy() {
      input.oninput = input.onkeydown = input.onblur = input.onfocus = list.onpointerdown = null
    },
  }
}
