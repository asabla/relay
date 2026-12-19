import { setupReview } from "./review.js"
import { createLayers, layerOptions } from "./layers.js"
import type { Display } from "./browser.js"
import type { View } from "./view.js"
import type { Palette, Theme } from "./themes.js"
import type { Layer, SvgOptions } from "./svg.js"
import { dependencies, neighborhood, type DependencyDirection } from "./focus.js"
import { createMinimap, createToolbar, icons, type Toolbar } from "./explorer-ui.js"
import { createCamera, drawMinimap, panFromMinimap, visualScale, type Camera } from "./camera.js"
import { createCombobox, indexSearch, type SearchEntry } from "./search.js"
import { createViewTree } from "./tree.js"

function searchEntries(diagrams: Map<string, View["diagram"]>) {
  const entries = indexSearch([...diagrams.values()])
  return () => entries
}

type Location = {
  view: string
  target: string | null
  direction?: DependencyDirection | ""
  layer?: Layer
  trace?: boolean
  inspector?: boolean
  theme?: Theme
}

// The view list closes when the window or map becomes narrower than this.
const sidebarBreakpoint = 1100
// On-screen width in pixels below which a selected component is too small to read.
const legibleWidth = 80
const legibleTarget = 96
// The largest zoom used to make a selection legible.
const largestSelectionScale = 1.5

/** Explorer settings that survive a theme change. */
export interface ExplorerState {
  readonly direction: string
  readonly query: string
  readonly sidebar: boolean
  readonly inspector: boolean
  /** Views whose child views are shown in the view list. */
  readonly expanded?: readonly string[]
  readonly history: readonly Location[]
  readonly cursor: number
}

export interface ExplorerOptions {
  readonly glyphs?: SvgOptions["glyphs"]
  readonly inspector?: boolean
  /** Keep the location in the URL fragment. */
  readonly links: boolean
  readonly download?: ((target?: string, options?: SvgOptions) => void) | undefined
  readonly theme?: { readonly current: Theme; readonly toggle: () => void } | undefined
  /** Opens and closes views without animation or focus when the URL restores a location. */
  readonly restoring?: Pick<Display, "open" | "back"> | undefined
}

/** Optional controls for large maps. The embedding app owns the URL unless sharing is enabled. */
export function createExplorer(
  display: Display,
  views: Map<string, View>,
  root: string,
  c: Palette,
  options: ExplorerOptions,
) {
  const current = () => views.get(display.diagramId)!
  const doc = current().root.ownerDocument
  const win = doc.defaultView!
  const events = new AbortController()
  const ui = createToolbar(doc)
  const minimap = createMinimap(doc)
  const camera = createCamera(current, () => drawMap())
  const paths = indexPaths(views, root)
  const diagrams = new Map([...paths.keys()].map((id) => [id, views.get(id)!.diagram]))
  const tree = createViewTree(doc, ui.id + "-views", diagrams, root, (view) =>
    visit({ view, target: views.get(view)!.selected }),
  )

  const history = createHistory(ui)
  const exportControls = createExports(doc, ui, display, options.download)
  const direction = () => ui.mode.value as DependencyDirection | ""
  const sync = createUrlSync(win, options.links, history, events.signal)
  const scrolls = rememberScroll(views.values(), events.signal)
  const inspector = createInspector(doc, ui, !!options.inspector)
  const refreshLayers = createLayers(
    doc,
    current,
    () => {
      ui.inspectorToggle.click()
      ui.inspectorToggle.focus()
    },
    display.open,
    update,
  )
  const review = bindReview(ui, display, current, options, inspector, camera, update)

  function drawMap() {
    const view = current()
    ui.label.value = Math.round(100 * camera.scale(view)) + "%"
    drawMinimap(view, minimap.canvas, minimap.ctx, c)
  }

  function applyDirection() {
    const { diagram, selected, controls, svg } = current()
    const scope = selected ? direction() : ""
    const focus = selected && scope ? dependencies(diagram, selected, scope) : null
    const ids = new Set(focus ? [...focus.nodes, ...focus.edges].map((n) => n.id) : [])
    for (const [id, el] of controls) {
      el.toggleAttribute("data-faded", !!focus && !ids.has(id))
      el.toggleAttribute("data-dependency", ids.has(id) && selected !== id)
    }

    for (const el of svg.querySelectorAll<SVGElement>("[data-edge-label]")) {
      el.toggleAttribute("data-faded", !!focus && !ids.has(el.dataset.edgeLabel!))
    }

    ui.status.textContent = focus
      ? `${ui.mode.selectedOptions[0]!.text} · ${focus.nodes.length} component${focus.nodes.length === 1 ? "" : "s"} · ${focus.edges.length} connection${focus.edges.length === 1 ? "" : "s"}`
      : ""
    exportControls.refresh(
      !!selected,
      diagram.nodes.some((node) => node.description),
    )
    ui.fit.disabled = ui.fit.hidden = !selected
    placeDirection(current(), ui.direction, !!selected)
    return scope
  }

  function update() {
    const { diagram, selected } = current()
    const scope = applyDirection()
    refreshLayers(inspector.open)
    const context = review.reviewState()
    if (!sync.flags.restoring) {
      history.remember({ view: diagram.id, target: selected, direction: scope, ...context })
    }

    sync.write()
    drawMap()
  }

  /** Open the path from the root. A location from the URL appears without the drill animation. */
  function enterPath(path: readonly string[]) {
    const navigator = (sync.flags.fromUrl && options.restoring) || display
    while (navigator.back()) {}

    for (const node of path) {
      navigator.open(node)
    }
  }

  function visit(location: Location) {
    const { view: id, target, direction: scope } = location
    const path = paths.get(id)
    const next = views.get(id)
    if (!path || !next || (target !== null && !next.controls.has(target))) {
      return false
    }

    if (scope !== undefined) {
      if (!isDirection(scope)) {
        return false
      }

      ui.mode.value = scope
    }

    // Returning to the same selection keeps the position someone chose. A new one is centered.
    const switching = id !== display.diagramId
    const kept = next.selected === target && (switching || framedByHand(next))

    // Keep a pause from a theme change in place.
    const paused = sync.flags.restoring
    sync.flags.restoring = true
    try {
      if (switching) {
        enterPath(path)
      }

      display.select(target)
      restoreContext(next, location, inspector)
      if (!kept || (switching && !scrolls.restore(next))) {
        display.center()
      }
    } finally {
      sync.flags.restoring = paused
    }

    update()
    return true
  }

  function fitSelection() {
    const view = current()
    if (!view.selected) {
      return
    }

    const scope = direction()
    const near = scope
      ? dependencies(view.diagram, view.selected, scope)
      : neighborhood(view.diagram, view.selected)
    const ids = new Set([...near.nodes, ...near.edges].map((item) => item.id))
    const labels = [...view.svg.querySelectorAll<SVGElement>("[data-edge-label]")].filter((label) =>
      ids.has(label.dataset.edgeLabel!),
    )
    const items = [...ids].map((id) => view.controls.get(id)!)
    camera.frameItems([...items, ...labels])
  }

  function step(delta: number, control: HTMLButtonElement) {
    const location = history.step(delta)
    if (location) {
      visit(location)
    }

    const target = control.disabled ? (delta < 0 ? ui.next : ui.prev) : control
    target.focus({ preventScroll: true })
  }

  function preview(entry: SearchEntry | null) {
    const view = current()
    if (!entry || entry.view !== view.diagram.id || entry.target === null) {
      view.preview(null)
      return
    }

    view.preview(entry.target)
    const box = view.controls.get(entry.target)!.getBoundingClientRect()
    const frame = view.viewport.getBoundingClientRect()
    if (
      box.right < frame.left ||
      box.left > frame.right ||
      box.bottom < frame.top ||
      box.top > frame.bottom
    ) {
      view.center(entry.target)
    }
  }

  function choose(entry: SearchEntry) {
    const target = entry.target ?? views.get(entry.view)!.selected
    if (!visit({ view: entry.view, target })) {
      return
    }

    const view = current()
    const control = target === null ? undefined : view.controls.get(target)
    ;(control ?? view.viewport).focus({ preventScroll: true })
  }

  const search = createCombobox({
    doc,
    input: ui.input,
    list: ui.results,
    prefix: ui.id,
    entries: searchEntries(diagrams),
    view: () => display.diagramId,
    announce: (text) => (ui.status.textContent = text),
    preview,
    choose,
  })
  const menus = bindMenus(doc, ui, events.signal, () => drawMap())

  function setSidebar(open: boolean) {
    const available = tree.count > 1
    const shown = open && available
    const toggle = ui.viewsToggle
    toggle.hidden = !available
    if (!shown && tree.sidebar.contains(doc.activeElement)) {
      toggle.focus({ preventScroll: true })
    }

    tree.sidebar.hidden = !shown
    toggle.setAttribute("aria-expanded", String(shown))
    toggle.title = shown ? "Hide the view list" : "Show the view list"
  }

  // A view list toggle keeps a fitted overview fitted instead of zooming to the selection.
  function toggleSidebar(open: boolean) {
    follower.sidebarToggled()
    setSidebar(open)
  }

  function bindToolbar() {
    ui.viewsToggle.onclick = () => toggleSidebar(tree.sidebar.hidden)
    ui.inspectorToggle.onclick = () => {
      // Like the view list, the inspector changes the map width.
      follower.sidebarToggled()
      inspector.set(!inspector.open, current())
      update()
    }

    tree.close.onclick = () => {
      toggleSidebar(false)
      ui.viewsToggle.focus({ preventScroll: true })
    }

    ui.prev.onclick = () => step(-1, ui.prev)
    ui.next.onclick = () => step(1, ui.next)
    ui.mode.onchange = update
    ui.plus.onclick = () => camera.zoomTo(camera.scale() * 1.25)
    ui.out.onclick = () => camera.zoomTo(camera.scale() / 1.25)
    ui.overview.onclick = () => camera.frame()
    ui.fit.onclick = fitSelection
    minimap.mini.onclick = (event) => {
      panFromMinimap(current(), minimap.canvas, event)
      drawMap()
    }

    if (options.theme) {
      labelThemeSwitch(ui.theme, options.theme.current)
      ui.theme.onclick = options.theme.toggle
    }

    ui.bar.onkeydown = (event) => {
      if (event.key !== "Escape") {
        return
      }

      if (ui.input.value && event.target === ui.input) {
        ui.input.value = ""
        search.close()
        update()
      } else if (!menus.closeAll()) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
    }

    // The view list starts closed on every screen. The Views switch opens it.
    setSidebar(false)
    collapseWhenNarrow(win, tree.sidebar, () => setSidebar(false), events.signal)
  }

  bindToolbar()
  const share = configureSharing(doc, win, ui, options.links, history)

  const restore = listenForLocation(options.links, {
    win,
    ui,
    sync,
    signal: events.signal,
    visit,
    fitSelection,
    framedByHand: () => framedByHand(current()),
  })

  const follower = followViewport(win, camera, current, drawMap)

  for (const view of views.values()) {
    bindViewport(view, {
      camera,
      ui,
      signal: events.signal,
      drawMap,
      fitSelection,
      toggleHelp: () => menus.toggle(ui.help, ui.keys),
    })
  }

  function changed() {
    const view = current()
    view.stage.append(ui.controls, minimap.mini)
    // Before framing, so the frame uses the width the inspector leaves.
    inspector.apply(view)
    follower.observe(view)
    if (!view.root.hasAttribute("data-framed")) {
      camera.frame(view)
    }

    tree.mark(view.diagram.id)
    search.close()
    update()
  }

  return {
    bar: ui.bar,
    sidebar: tree.sidebar,
    update,
    changed,
    restore,
    capture(): ExplorerState {
      return {
        direction: ui.mode.value,
        query: ui.input.value,
        sidebar: !tree.sidebar.hidden,
        inspector: inspector.open,
        expanded: tree.expanded(),
        ...history.capture(),
      }
    },
    /** Hold history and URL updates while a theme change rebuilds the views. */
    pause() {
      sync.flags.restoring = true
    },
    apply(state: ExplorerState | undefined) {
      sync.flags.restoring = false
      if (state) {
        ui.mode.value = state.direction
        ui.input.value = state.query
        setSidebar(state.sidebar)
        inspector.set(state.inspector, current())
        if (state.expanded) {
          tree.expand(state.expanded)
        }
      }

      if (state) {
        history.load(state.history, state.cursor)
      }

      update()

      sync.start(!!state)
    },
    focusTheme() {
      ui.theme.focus({ preventScroll: true })
    },
    destroy() {
      events.abort()
      follower.disconnect()
      search.destroy()
      share?.destroy()
      review.releaseReview()
      ui.bar.remove()
      ui.controls.remove()
      ui.direction.remove()
      tree.sidebar.remove()
      minimap.mini.remove()
    },
  }
}

/** The switch names the theme it selects. */
function labelThemeSwitch(button: HTMLButtonElement, theme: Theme) {
  const light = theme === "manual"
  button.hidden = false
  button.removeAttribute("aria-pressed")
  // The icon and word name the theme the switch selects.
  button.innerHTML = light ? icons.moon : icons.sun
  const label = button.ownerDocument.createElement("span")
  label.dataset.label = ""
  label.textContent = light ? "Dark" : "Light"
  button.append(label)
  button.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme")
  button.title = light
    ? "Switch from the Manual light theme to the Mission Control dark theme"
    : "Switch from the Mission Control dark theme to the Manual light theme"
}

/**
 * Show the direction choice near the top of the inspector while something is selected. It stays
 * in place when already there, so it keeps focus while someone changes it.
 */
function placeDirection(view: View, direction: HTMLElement, selected: boolean) {
  direction.hidden = !selected
  const panel = view.root.querySelector<HTMLElement>(":scope > [data-inspector]")
  const body = panel?.querySelector(":scope > [data-body]")
  if (panel && body && direction.nextElementSibling !== body) {
    panel.insertBefore(direction, body)
  }
}

/** Only the open view's inspector is in the page, so the choice is applied to each view shown. */
function createInspector(doc: Document, ui: Toolbar, initial: boolean) {
  const toggle = ui.inspectorToggle
  let open = initial

  function apply(view: View) {
    const panel = view.root.querySelector<HTMLElement>(":scope > [data-inspector]")
    if (panel) {
      // One view is in the page at a time, so one id serves every panel.
      panel.id ||= ui.id + "-inspector"
      if (!open && panel.contains(doc.activeElement)) {
        toggle.focus({ preventScroll: true })
      }

      panel.hidden = !open
      toggle.setAttribute("aria-controls", panel.id)
    } else {
      toggle.removeAttribute("aria-controls")
    }

    toggle.setAttribute("aria-expanded", String(open))
    toggle.title = open ? "Hide the inspector" : "Show the inspector"
  }

  return {
    get open() {
      return open
    },
    set(value: boolean, view: View) {
      open = value
      apply(view)
    },
    apply,
  }
}

/** True after someone zooms or pans the view. */
function framedByHand(view: View) {
  return view.root.hasAttribute("data-framed") && !view.root.hasAttribute("data-auto-frame")
}

/** Close the view list when the window or map container becomes narrow. Someone may reopen it. */
function collapseWhenNarrow(
  win: Window,
  sidebar: HTMLElement,
  collapse: () => void,
  signal: AbortSignal,
) {
  const narrow = () =>
    Math.min(win.innerWidth, sidebar.parentElement?.clientWidth ?? win.innerWidth) <
    sidebarBreakpoint
  let wasNarrow = narrow()
  win.addEventListener(
    "resize",
    () => {
      const now = narrow()
      if (now && !wasNarrow) {
        collapse()
      }

      wasNarrow = now
    },
    { signal },
  )
}

/** Keep each view's scroll position. A view removed from the page loses its own. */
function rememberScroll(views: Iterable<View>, signal: AbortSignal) {
  const positions = new WeakMap<View, { left: number; top: number }>()
  for (const view of views) {
    const v = view.viewport
    const save = () => {
      if (view.root.isConnected) {
        positions.set(view, { left: v.scrollLeft, top: v.scrollTop })
      }
    }

    v.addEventListener("scroll", save, { passive: true, signal })
  }

  return {
    /** Returns false when the view has no saved position. */
    restore(view: View) {
      const saved = positions.get(view)
      if (!saved) {
        return false
      }

      view.viewport.scrollLeft = saved.left
      view.viewport.scrollTop = saved.top
      return true
    },
  }
}

/**
 * On-screen size of a selection. A node uses its box, since boosted labels keep about the same
 * size at any zoom. The whole group still bounds how far the zoom may go.
 */
function selectionWidth(control: Element, rect: DOMRect) {
  if (!control.hasAttribute("data-node")) {
    return Math.max(rect.width, rect.height)
  }

  const box = control.querySelector(":scope > rect")
  return box ? box.getBoundingClientRect().width : rect.width
}

/**
 * Show the whole map, then enlarge and center a selection the fit made too small to read.
 * Sizes are divided by the viewport's animated scale so a drill animation cannot inflate the zoom.
 */
function showSelection(view: View, camera: Camera) {
  const control = view.selected === null ? undefined : view.controls.get(view.selected)
  if (!control || !camera.frame(view)) {
    return
  }

  const visual = visualScale(view.viewport)
  const rect = control.getBoundingClientRect()
  const width = selectionWidth(control, rect) / visual
  if (width < legibleWidth) {
    const v = view.viewport
    const room = Math.min(
      (v.clientWidth - 48) / Math.max(1, rect.width / visual),
      (v.clientHeight - 48) / Math.max(1, rect.height / visual),
    )
    const now = camera.scale(view)
    const next = now * Math.min(legibleTarget / Math.max(1, width), room)
    // Keep the surrounding map in view. A selection never zooms past a modest scale.
    if (Math.min(next, largestSelectionScale) > now) {
      camera.zoomTo(Math.min(next, largestSelectionScale))
    }
  }

  view.center()
  // Keep following later size changes. Only a manual zoom or pan stops that. The value tells this
  // framing apart from the whole overview, which camera.frame marks with an empty value.
  view.root.dataset.autoFrame = "selection"
}

/**
 * Follow the viewport size until someone zooms or pans by hand. A view shown again at the same
 * size keeps its position. After a resize, a selection stays on screen and legible. Opening or
 * closing the view list keeps a whole overview fitted instead.
 */
function followViewport(win: Window, camera: Camera, current: () => View, drawMap: () => void) {
  const sizes = new WeakMap<HTMLElement, string>()
  let pending = 0
  // Set from a view list toggle until the resize it causes has been handled.
  let sidebarFrame = 0

  function resized() {
    const view = current()
    const { root, viewport } = view
    const size = viewport.offsetWidth + "x" + viewport.offsetHeight
    const previous = sizes.get(viewport)
    sizes.set(viewport, size)
    if (!root.hasAttribute("data-framed")) {
      camera.frame(view)
    } else if (!root.hasAttribute("data-auto-frame") || previous === size) {
      drawMap()
    } else if (sidebarFrame && root.dataset.autoFrame === "") {
      camera.frame(view)
    } else if (previous !== undefined && view.selected !== null) {
      // Zoom on the next frame. Scroll bars it adds would resize the viewport inside this callback.
      // A zoom or pan by hand before this frame keeps its framing.
      pending ||= win.requestAnimationFrame(() => {
        pending = 0
        const shown = current()
        if (shown.root.hasAttribute("data-auto-frame")) {
          showSelection(shown, camera)
        }

        drawMap()
      })
    } else {
      camera.frame(view)
    }
  }

  const observer = new ResizeObserver(resized)
  return {
    observe(view: View) {
      observer.disconnect()
      observer.observe(view.viewport)
    },
    /** Mark the next resize as a view list change. It arrives before the second frame. */
    sidebarToggled() {
      win.cancelAnimationFrame(sidebarFrame)
      sidebarFrame = win.requestAnimationFrame(() => {
        sidebarFrame = win.requestAnimationFrame(() => {
          sidebarFrame = 0
        })
      })
    },
    disconnect() {
      observer.disconnect()
      win.cancelAnimationFrame(pending)
      win.cancelAnimationFrame(sidebarFrame)
      pending = 0
      sidebarFrame = 0
    },
  }
}

function indexPaths(views: Map<string, View>, root: string) {
  const paths = new Map<string, string[]>([[root, []]])
  for (const [id, path] of paths) {
    for (const n of views.get(id)!.diagram.nodes) {
      if (n.detail && views.has(n.detail) && !paths.has(n.detail)) {
        paths.set(n.detail, [...path, n.id])
      }
    }
  }

  return paths
}

function createHistory(ui: Toolbar) {
  let entries: Location[] = []
  let cursor = -1

  function refresh() {
    ui.prev.disabled = cursor <= 0
    ui.next.disabled = cursor >= entries.length - 1
  }

  return {
    get entry(): Location | undefined {
      return entries[cursor]
    },
    remember(location: Location) {
      const entry = entries[cursor]
      if (entry?.view === location.view && entry.target === location.target) {
        entries[cursor] = location
      } else {
        entries.splice(cursor + 1)
        entries.push(location)
        if (entries.length > 100) {
          entries.shift()
        }

        cursor = entries.length - 1
      }

      refresh()
    },
    step(delta: number) {
      const next = cursor + delta
      if (next < 0 || next >= entries.length) {
        return undefined
      }

      cursor = next
      refresh()
      return { ...entries[cursor]! }
    },
    capture() {
      return { history: entries.map((entry) => ({ ...entry })), cursor }
    },
    load(list: readonly Location[], position: number) {
      entries = list.map((entry) => ({ ...entry }))
      cursor = Math.min(position, entries.length - 1)
      refresh()
    },
  }
}

type History = ReturnType<typeof createHistory>

function createExports(
  doc: Document,
  ui: Toolbar,
  display: Display,
  download: ExplorerOptions["download"],
) {
  const save = doc.createElement("button")
  const highlighted = doc.createElement("button")
  const notes = doc.createElement("input")
  const include = doc.createElement("label")
  if (download) {
    save.type = highlighted.type = "button"
    save.textContent = "Save SVG"
    save.title = "Save the open view without highlights or live readings"
    highlighted.textContent = "Save highlighted SVG"
    highlighted.title = "Save the open view with the selection and its connections or path"
    notes.type = "checkbox"
    include.dataset.notes = ""
    include.append(notes, "Include notes")
    save.onclick = () => download(undefined, { notes: notes.checked })
    highlighted.onclick = () => {
      const scope = ui.mode.value as DependencyDirection | ""
      if (display.selected) {
        download(display.selected, { notes: notes.checked, ...(scope && { direction: scope }) })
      }
    }

    ui.exports.append(save, highlighted, include)
  }

  return {
    refresh(selected: boolean, described: boolean) {
      highlighted.hidden = !selected
      include.hidden = notes.hidden = !described
      // Page styles for labels can override the hidden attribute.
      if (described) {
        include.style.removeProperty("display")
      } else {
        include.style.setProperty("display", "none", "important")
      }
    },
  }
}

function configureSharing(
  doc: Document,
  win: Window,
  ui: Toolbar,
  links: boolean,
  history: History,
) {
  if (!links) {
    return undefined
  }

  const share = doc.createElement("button")
  share.type = "button"
  share.textContent = "Link to view"
  share.title = "Create an address for this view, selection and direction"
  const address = doc.createElement("input")
  address.dataset.address = ""
  address.setAttribute("aria-label", "View address")
  address.readOnly = address.hidden = true
  ui.share.append(share, address)
  share.onclick = () => {
    const url = new URL(win.location.href)
    url.hash = "relay=" + encodeURIComponent(JSON.stringify(history.entry))
    address.value = url.href
    address.hidden = false
    address.select()
  }

  address.onblur = () => (address.hidden = true)
  return {
    destroy() {
      share.onclick = address.onblur = null
    },
  }
}

export function parseLocation(hash: string): Location | undefined {
  if (!hash.startsWith("#relay=")) {
    return undefined
  }

  try {
    const value: unknown = JSON.parse(decodeURIComponent(hash.slice(7)))
    if (typeof value !== "object" || value === null) {
      return undefined
    }

    const { view, target, direction } = value as Record<string, unknown>
    if (typeof view !== "string" || (target !== null && typeof target !== "string")) {
      return undefined
    }

    const scope = direction ?? ""
    if (!isDirection(scope)) {
      return undefined
    }

    return { view, target, direction: scope, ...readContext(value) }
  } catch {
    return undefined
  }
}

function isDirection(value: unknown): value is DependencyDirection | "" {
  return value === "" || value === "upstream" || value === "downstream"
}

/** Mirror the location in the fragment so Back, Forward and refresh restore it. */
function createUrlSync(win: Window, links: boolean, history: History, signal: AbortSignal) {
  const flags = { restoring: false, fromUrl: false }
  const encode = (location: Location) => "#relay=" + encodeURIComponent(JSON.stringify(location))
  let scheduled = false
  let ready = false
  // The location the fragment shows, or would show once something changes.
  let shown: string | undefined

  function mark() {
    const entry = history.entry
    shown = entry && encode(entry)
  }

  return {
    flags,
    mark,
    /**
     * Start writing once the mount call returns. The fragment keeps an incoming link until it is
     * restored, and the page may still apply its own first selection.
     */
    start(rebuild = false) {
      if (!links || scheduled) {
        return
      }

      scheduled = true
      queueMicrotask(() => {
        if (!signal.aborted) {
          ready = true
          const entry = history.entry
          // Theme changes rebuild the workspace. Keep a copied address in sync
          // without adding a Back step for a palette change.
          if (rebuild && entry?.theme && win.location.hash.startsWith("#relay=")) {
            try {
              win.history.replaceState(win.history.state, "", encode(entry))
            } catch {
              // Local files may still use the explicit share control.
            }
          }

          mark()
        }
      })
    },
    write() {
      const entry = history.entry
      if (!links || !ready || flags.restoring || flags.fromUrl || !entry) {
        return
      }

      const hash = encode(entry)
      const current = win.location.hash
      if (hash === current || hash === shown) {
        return
      }

      try {
        // Keep the first location one Back away.
        if (!current.startsWith("#relay=") && shown) {
          win.history.replaceState(win.history.state, "", shown)
        }

        win.history.pushState(win.history.state, "", hash)
      } catch {
        // Some file URLs reject history updates. Link to view still works.
      }

      shown = hash
    },
    /** Null when the fragment has no Relay location or already matches the current one. */
    read(): Location | undefined | null {
      const hash = win.location.hash
      if (!hash.startsWith("#relay=")) {
        return null
      }

      const entry = history.entry
      if (entry && hash === encode(entry)) {
        return null
      }

      return parseLocation(hash)
    },
  }
}

type UrlSync = ReturnType<typeof createUrlSync>

interface RestoreContext {
  readonly win: Window
  readonly ui: Toolbar
  readonly sync: UrlSync
  readonly signal: AbortSignal
  readonly visit: (location: Location) => boolean
  readonly fitSelection: () => void
  readonly framedByHand: () => boolean
}

/** Back, Forward and edits to the fragment restore the matching location. */
function listenForLocation(links: boolean, context: RestoreContext) {
  if (!links) {
    return undefined
  }

  const { win, ui, sync, signal } = context
  const restore = () => {
    sync.start()
    const location = sync.read()
    if (location === null) {
      return
    }

    sync.flags.fromUrl = true
    let shown = false
    try {
      shown = !!location && context.visit(location)
    } finally {
      sync.flags.fromUrl = false
      sync.mark()
    }

    // A manual zoom or pan outlasts Back and Forward.
    if (shown && location?.direction && !context.framedByHand()) {
      context.fitSelection()
    } else if (!shown) {
      ui.status.textContent = "This view is unavailable."
    }
  }

  win.addEventListener("popstate", restore, { signal })
  win.addEventListener("hashchange", restore, { signal })
  return restore
}

function bindMenus(doc: Document, ui: Toolbar, signal: AbortSignal, opened: () => void) {
  const menus: [HTMLButtonElement, HTMLElement][] = [
    [ui.toggle, ui.more],
    [ui.help, ui.keys],
  ]

  function set(button: HTMLButtonElement, panel: HTMLElement, open: boolean) {
    panel.hidden = !open
    button.setAttribute("aria-expanded", String(open))
  }

  function toggle(button: HTMLButtonElement, panel: HTMLElement) {
    const open = panel.hidden
    for (const [other, otherPanel] of menus) {
      set(other, otherPanel, false)
    }

    set(button, panel, open)
    if (open) {
      opened()
    }
  }

  function closeAll() {
    for (const [button, panel] of menus) {
      if (!panel.hidden) {
        set(button, panel, false)
        button.focus()
        return true
      }
    }

    return false
  }

  for (const [button, panel] of menus) {
    button.onclick = () => toggle(button, panel)
  }

  // Close a menu when a pointer goes elsewhere. Keep it open for clicks inside.
  doc.addEventListener(
    "pointerdown",
    (event) => {
      for (const [button, panel] of menus) {
        const inside = event.target instanceof Node && panel.parentElement!.contains(event.target)
        if (!panel.hidden && !inside) {
          set(button, panel, false)
        }
      }
    },
    { signal },
  )
  return { toggle, closeAll }
}

interface ViewportContext {
  readonly camera: Camera
  readonly ui: Toolbar
  readonly signal: AbortSignal
  readonly drawMap: () => void
  readonly fitSelection: () => void
  readonly toggleHelp: () => void
}

function viewportKey(event: KeyboardEvent, context: ViewportContext) {
  const { camera, ui } = context
  const actions: Record<string, () => void> = {
    "+": () => camera.zoomTo(camera.scale() * 1.25),
    "=": () => camera.zoomTo(camera.scale() * 1.25),
    "-": () => camera.zoomTo(camera.scale() / 1.25),
    "0": () => camera.frame(),
    f: context.fitSelection,
    F: context.fitSelection,
    "?": context.toggleHelp,
    "/": () => ui.input.focus(),
  }
  const action = Object.hasOwn(actions, event.key) ? actions[event.key] : undefined
  if (event.ctrlKey || event.metaKey || event.altKey || !action) {
    return
  }

  action()
  event.preventDefault()
}

function bindViewport(view: View, context: ViewportContext) {
  const { camera, signal } = context
  const v = view.viewport
  v.tabIndex = 0
  v.setAttribute(
    "aria-label",
    "Map viewport. Scroll to zoom, drag to pan. Press ? for keyboard shortcuts.",
  )
  v.setAttribute("role", "group")
  v.addEventListener("scroll", context.drawMap, { signal })
  v.addEventListener("keydown", (event) => viewportKey(event, context), { signal })
  v.addEventListener("wheel", (event) => wheelZoom(event, v, camera), { passive: false, signal })
  bindPinch(v, camera, signal)
  bindDrag(view, signal)
}

// Pixels in one wheel line, and the largest distance a single wheel event may zoom by.
const wheelLine = 16
const wheelStep = 120

/** Vertical wheel distance in pixels for pixel, line and page modes. */
function wheelPixels(event: WheelEvent, v: HTMLElement) {
  // 1 is DOM_DELTA_LINE and 2 is DOM_DELTA_PAGE.
  if (event.deltaMode === 1) {
    return event.deltaY * wheelLine
  }

  if (event.deltaMode === 2) {
    return event.deltaY * v.clientHeight
  }

  return event.deltaY
}

/**
 * A vertical wheel over the map zooms around the pointer: up zooms in, down zooms out. Shift and
 * mostly horizontal scrolling still scroll. Trackpad pinches arrive with the Control key.
 */
function wheelZoom(event: WheelEvent, v: HTMLElement, camera: Camera) {
  const pinch = event.ctrlKey || event.altKey
  const vertical = Math.abs(event.deltaY) > Math.abs(event.deltaX)
  if (event.defaultPrevented || !event.deltaY || (!pinch && (event.shiftKey || !vertical))) {
    return
  }

  event.preventDefault()
  const b = v.getBoundingClientRect()
  const factor = pinch
    ? Math.exp(-Math.max(-60, Math.min(60, event.deltaY)) / 300)
    : Math.exp(-Math.max(-wheelStep, Math.min(wheelStep, wheelPixels(event, v))) / 400)
  camera.zoomTo(
    camera.scale() * factor,
    (event.clientX - b.x) / b.width,
    (event.clientY - b.y) / b.height,
  )
}

function bindPinch(v: HTMLElement, camera: Camera, signal: AbortSignal) {
  let distance = 0
  const span = (e: TouchEvent) =>
    Math.hypot(
      e.touches[0]!.clientX - e.touches[1]!.clientX,
      e.touches[0]!.clientY - e.touches[1]!.clientY,
    )
  v.addEventListener(
    "touchstart",
    (e) => {
      distance = e.touches.length === 2 ? span(e) : 0
    },
    { passive: true, signal },
  )
  v.addEventListener(
    "touchmove",
    (e) => {
      if (!distance || e.touches.length !== 2) {
        return
      }

      e.preventDefault()
      const next = span(e)
      const b = v.getBoundingClientRect()
      const a = e.touches[0]!
      const z = e.touches[1]!
      camera.zoomTo(
        (camera.scale() * next) / distance,
        ((a.clientX + z.clientX) / 2 - b.x) / b.width,
        ((a.clientY + z.clientY) / 2 - b.y) / b.height,
      )
      distance = next
    },
    { passive: false, signal },
  )
}

// Pixels a press may travel and still count as a click on the background.
const clickTolerance = 4

interface Press {
  readonly pointerId: number
  readonly x: number
  readonly y: number
  readonly left: number
  readonly top: number
  readonly mouse: boolean
  moved: boolean
}

/** A primary mouse button or first finger on the map background, not on a component or control. */
function isBackgroundPress(e: PointerEvent) {
  const target = e.target as Element
  const primary =
    e.pointerType === "mouse" ? e.button === 0 : e.pointerType === "touch" && e.isPrimary
  return primary && !target.closest("[role=button],[data-edge-label],[data-minimap]")
}

function travelled(press: Press, e: PointerEvent) {
  return Math.hypot(e.clientX - press.x, e.clientY - press.y) > clickTolerance
}

/** A mouse drags to pan. A click or tap on the background that stays in place clears the selection. */
function bindDrag(view: View, signal: AbortSignal) {
  const v = view.viewport
  let press: Press | undefined
  v.addEventListener(
    "pointerdown",
    (e) => {
      // A second finger hands the gesture to native pan and pinch.
      if (press) {
        press = undefined
        return
      }

      if (!isBackgroundPress(e)) {
        return
      }

      const mouse = e.pointerType === "mouse"
      press = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        left: v.scrollLeft,
        top: v.scrollTop,
        mouse,
        moved: false,
      }

      if (mouse) {
        v.setPointerCapture(e.pointerId)
        v.style.cursor = "grabbing"
        e.preventDefault()
      }
    },
    { signal },
  )
  v.addEventListener(
    "pointermove",
    (e) => {
      if (!press || e.pointerId !== press.pointerId) {
        return
      }

      // Stays set even if the pointer returns to where it started.
      press.moved ||= travelled(press, e)
      // Touch keeps native scrolling. A mouse pans once it leaves the click tolerance.
      if (!press.mouse || !press.moved) {
        return
      }

      v.scrollLeft = press.left + press.x - e.clientX
      v.scrollTop = press.top + press.y - e.clientY
      view.root.removeAttribute("data-auto-frame")
    },
    { signal },
  )
  v.addEventListener(
    "pointerup",
    (e) => {
      const ended = press
      if (!ended || e.pointerId !== ended.pointerId) {
        return
      }

      press = undefined
      const click = !ended.moved && !travelled(ended, e) && e.button === 0 && !e.ctrlKey
      if (click && view.selected !== null) {
        view.select(null)
      }
    },
    { signal },
  )
  v.addEventListener(
    "pointercancel",
    () => {
      press = undefined
    },
    { signal },
  )
  v.addEventListener(
    "lostpointercapture",
    () => {
      press = undefined
      v.style.cursor = ""
    },
    { signal },
  )
}

function readContext(value: object) {
  const { layer, trace, inspector, theme } = value as Record<string, unknown>
  const result: Partial<Location> = {}
  if (layer === "map" || layer === "notes" || layer === "metrics") {
    result.layer = layer
  }

  if (typeof trace === "boolean") {
    result.trace = trace
  }

  if (typeof inspector === "boolean") {
    result.inspector = inspector
  }

  if (theme === "manual" || theme === "mission-control") {
    result.theme = theme
  }

  return result
}

function restoreContext(view: View, location: Location, panel: ReturnType<typeof createInspector>) {
  if (location.layer && layerOptions(view.diagram).includes(location.layer)) {
    view.layer = location.layer
  }

  if (location.inspector !== undefined) {
    panel.set(location.inspector, view)
  }

  // The link refers to the selected edge. Keep trace IDs and logs out of the URL.
  if (location.trace === false) {
    view.traceId = undefined
  } else if (location.trace && view.layer === "metrics") {
    view.traceId = view.diagram.edges.find((e) => e.id === location.target)?.span?.traceId
  }
}

function bindReview(
  ui: Toolbar,
  display: Display,
  current: () => View,
  options: ExplorerOptions,
  inspector: ReturnType<typeof createInspector>,
  camera: Camera,
  update: () => void,
) {
  const releaseReview = setupReview(ui.review, current, options.glyphs)
  ui.review.hidden = !options.download

  function reviewState() {
    const view = current()
    const rich = layerOptions(view.diagram).length > 1
    ui.investigate.hidden = ui.mapTab.hidden = !rich
    ui.mapTab.setAttribute("aria-pressed", String(!inspector.open))
    ui.investigate.setAttribute("aria-pressed", String(inspector.open))
    ui.bar.toggleAttribute("data-layered", rich)
    const show = rich ? { layer: view.layer, trace: !!view.traceId, inspector: inspector.open } : {}
    return { ...show, ...(rich && options.theme && { theme: options.theme.current }) }
  }

  function investigate() {
    const view = current()
    const links = view.diagram.edges
    const first =
      links.find(
        (e) =>
          e.metric?.warningAbove !== undefined && e.metric.values.at(-1)! > e.metric.warningAbove,
      ) ||
      links.find((e) => e.span) ||
      links.find((e) => e.metric) ||
      links.find((e) => e.annotation)
    if (!first) {
      return
    }

    const chosen = links.find((e) => e.id === view.selected)
    const edge = chosen || first
    view.layer = edge.metric || edge.span ? "metrics" : "notes"
    inspector.set(true, view)
    display.select(edge.id)
    update()
    if (options.theme?.current === "manual") {
      options.theme.toggle()
    }
  }

  function overview() {
    const view = current()
    view.traceId = undefined
    view.layer = layerOptions(view.diagram).includes("notes") ? "notes" : "map"
    inspector.set(false, view)
    display.select(null)
    camera.frame()
    update()
  }

  ui.mapTab.onclick = overview
  ui.investigate.onclick = investigate
  return { reviewState, releaseReview }
}
