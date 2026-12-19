import { workspaceStyle } from "./workspace-style.js"

let sequence = 0

const shortcuts: readonly (readonly [string, string])[] = [
  ["Tab", "Enter the map at the selected or top-left component"],
  ["← → ↑ ↓", "Move between components. On a link, ← and → go to its ends"],
  ["] [", "Step through the links of the focused component"],
  ["Home End", "First and last component"],
  ["Enter Space", "Inspect. Press again to explore inside a component with a nested diagram"],
  ["Double-click", "Explore inside a component marked with a round arrow badge"],
  ["Escape", "Clear the selection, then go up one level"],
  ["Wheel", "Zoom around the pointer. Drag the map to pan"],
  ["+ − 0", "Zoom in, zoom out and fit the map"],
  ["F", "Fit the selection with its connections or path"],
  ["/", "Search views, components and links"],
  ["?", "Show or hide these shortcuts"],
]

// Simple line icons drawn on a 24 unit grid. They inherit the text color.
const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`

export const icons = {
  minus: icon("M6 12h12"),
  plus: icon("M6 12h12M12 6v12"),
  fitMap: icon("M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9z"),
  fitSelection: icon(
    "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5M12 11.5v1M11.5 12h1",
  ),
  sun: icon(
    "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4",
  ),
  moon: icon("M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"),
  tools: icon("M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4"),
  // The left panel fills while the view list is open.
  views: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path data-panel d="M4 5h5v14H4z"/><path d="M4 5h16v14H4zM9 5v14"/></svg>`,
  // The right panel fills while the inspector is open.
  inspector: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path data-panel d="M15 5h5v14h-5z"/><path d="M4 5h16v14H4zM15 5v14"/></svg>`,
}

/** Static explorer chrome. All dynamic text is added later with textContent. */
export function createToolbar(doc: Document) {
  const id = "relay-" + ++sequence
  const bar = doc.createElement("div")
  bar.dataset.explorer = ""
  bar.dataset.toolbar = ""
  bar.innerHTML = `<style>${workspaceStyle}</style>
  <button type="button" data-views-toggle aria-expanded="false" aria-controls="${id}-views" title="Show the view list" hidden>${icons.views}<span data-label>Views</span></button>
  <button type="button" data-map-tab hidden>${icon("M4 4h6v6H4zM14 14h6v6h-6zM7 10v7h7M14 4h6v6h-6zM10 7h4")}<span data-label>System map</span></button>
  <button type="button" data-investigate hidden>${icon("M2 12h5l3-9 4 18 3-9h5")}<span data-label>Investigate</span></button>
  <button type="button" data-review-toggle hidden>${icon("M5 10V3h10l4 4v14H5zM14 3v5h5M9 13h6M9 17h4")}<span data-label>Export</span></button>
  <button type="button" data-inspector-toggle aria-expanded="false" aria-label="Inspector" title="Show the inspector">${icons.inspector}<span data-label>Inspector</span></button>
  <div data-search>
    <span data-field><input type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-results" placeholder="Search" aria-label="Search all views" title="Search all views (/)" autocomplete="off" spellcheck="false"></span>
    <div role="listbox" id="${id}-results" aria-label="Search results" data-results hidden></div>
  </div>
  <button type="button" data-theme aria-pressed="false" hidden>Light</button>
  <div data-menu>
    <button type="button" data-tools aria-expanded="false" aria-controls="${id}-tools">${icons.tools}<span data-label>Map tools</span></button>
    <div data-popover data-more id="${id}-tools" role="group" aria-label="Map tools" hidden>
      <section><h3>History</h3><div data-row data-navigate>
        <button type="button" data-prev aria-label="Previous selection" title="Previous selection">← Back</button>
        <button type="button" data-next aria-label="Next selection" title="Next selection">Forward →</button>
      </div></section>
      <section><h3>Export</h3><div data-row data-export></div></section>
      <section><h3>Share</h3><div data-row data-share></div></section>
    </div>
  </div>
  <div data-menu>
    <button type="button" data-help aria-expanded="false" aria-controls="${id}-keys" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">?</button>
    <div data-popover data-keys id="${id}-keys" role="group" aria-label="Keyboard shortcuts" hidden><h3>Keyboard</h3><dl></dl></div>
  </div>
  <span role="status"></span>`
  const controls = createMapControls(doc)
  const direction = createDirection(doc)
  return { id, bar, controls, direction, ...query(doc, [bar, controls, direction]) }
}

/** Zoom and fit controls docked on the map stage, outside the scrolling viewport. */
function createMapControls(doc: Document) {
  const controls = doc.createElement("div")
  controls.dataset.mapControls = ""
  controls.setAttribute("role", "group")
  controls.setAttribute("aria-label", "Map view")
  controls.title = "Scroll over the map to zoom. Drag to pan."
  controls.innerHTML = `<div data-zoom role="group" aria-label="Zoom">
    <button type="button" data-out aria-label="Zoom out" title="Zoom out (−)">${icons.minus}</button><output aria-live="off" title="Scale relative to the drawing size">100%</output><button type="button" data-in aria-label="Zoom in" title="Zoom in (+)">${icons.plus}</button>
  </div>
  <button type="button" data-overview aria-label="Fit map" title="Fit map: show the whole map (0)">${icons.fitMap}</button>
  <button type="button" data-fit aria-label="Fit selection" title="Fit selection: frame it with its connections or highlighted path (F)" hidden>${icons.fitSelection}</button>`
  return controls
}

/** Dependency direction for the selection. The explorer places it in the inspector. */
function createDirection(doc: Document) {
  const direction = doc.createElement("label")
  direction.dataset.direction = ""
  direction.hidden = true
  direction.innerHTML = `<span>Highlight</span><select aria-label="Dependency direction" title="Highlight the path through the selection">
    <option value="">All connections</option><option value="upstream">Upstream</option><option value="downstream">Downstream</option>
  </select>`
  return direction
}

function query(doc: Document, roots: readonly HTMLElement[]) {
  const get = <T extends Element = HTMLButtonElement>(selector: string) =>
    roots.map((root) => root.querySelector<T>(selector)).find(Boolean)!
  const list = get<HTMLDListElement>("[data-keys] dl")
  for (const [keys, meaning] of shortcuts) {
    const term = doc.createElement("dt")
    for (const key of keys.split(" ")) {
      const kbd = doc.createElement("kbd")
      kbd.textContent = key
      term.append(kbd, " ")
    }

    const detail = doc.createElement("dd")
    detail.textContent = meaning
    list.append(term, detail)
  }

  return {
    review: get("[data-review-toggle]"),
    mapTab: get("[data-map-tab]"),
    investigate: get("[data-investigate]"),
    viewsToggle: get("[data-views-toggle]"),
    inspectorToggle: get("[data-inspector-toggle]"),
    input: get<HTMLInputElement>("[data-search] input"),
    results: get<HTMLElement>("[role=listbox]"),
    mode: get<HTMLSelectElement>("select"),
    out: get("[data-out]"),
    plus: get("[data-in]"),
    label: get<HTMLOutputElement>("output"),
    overview: get("[data-overview]"),
    fit: get("[data-fit]"),
    theme: get("[data-theme]"),
    toggle: get("[data-tools]"),
    more: get<HTMLElement>("[data-more]"),
    prev: get("[data-prev]"),
    next: get("[data-next]"),
    navigation: get<HTMLElement>("[data-navigate]"),
    exports: get<HTMLElement>("[data-export]"),
    share: get<HTMLElement>("[data-share]"),
    help: get("[data-help]"),
    keys: get<HTMLElement>("[data-keys]"),
    status: get<HTMLElement>("[role=status]"),
  }
}

export type Toolbar = ReturnType<typeof createToolbar>

/** Minimap overlay. It appears when the map overflows its viewport. */
export function createMinimap(doc: Document) {
  const mini = doc.createElement("button")
  mini.type = "button"
  mini.dataset.minimap = ""
  mini.title = "Minimap. Click to move the view."
  mini.setAttribute("aria-label", "Minimap. Center the map.")
  mini.hidden = true
  const canvas = doc.createElement("canvas")
  canvas.setAttribute("aria-hidden", "true")
  mini.append(canvas)
  return { mini, canvas, ctx: canvas.getContext("2d") }
}
