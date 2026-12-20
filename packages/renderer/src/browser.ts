import { measureLabelRoom } from "./camera.js"
import { createExplorer, parseLocation, type ExplorerState } from "./explorer.js"
import { defineDiagram, DiagramError, type Diagram } from "@relay/core"
import { renderSvg, diagramCounts, type Layer, type RenderOptions, type SvgOptions } from "./svg.js"
import type { Binding, Sample, Source } from "./telemetry.js"
import { themes, type Palette, type Theme } from "./themes.js"
import { createView, type View } from "./view.js"
import { storedTheme, storeTheme, systemTheme } from "./preference.js"
import { applyPalette } from "./workspace-style.js"

export type { Binding, Sample, Source, State } from "./telemetry.js"

export interface Detail {
  readonly diagram: Diagram
  readonly bindings?: readonly Binding[]
}

export interface MountOptions extends RenderOptions {
  /** Keep live readings on a light background. The manual theme otherwise omits them. */
  readonly manualTelemetry?: boolean
  readonly bindings?: readonly Binding[]
  readonly details?: readonly Detail[]
  readonly source?: Source
  /** Explore nested maps. Choose links to enable local URL fragments. */
  readonly explorer?: boolean | "links"
  /** Open the selection panel when the explorer starts. */
  readonly inspector?: boolean
  /** Add component selection and export to the diagram path. */
  readonly showNavigator?: boolean
  /**
   * Show a light theme switch in the explorer. Relay remembers the choice in local storage when
   * the browser allows it. Without a stored choice or a theme option, it follows the system.
   */
  readonly themeToggle?: boolean
  readonly onSelect?: (target: string | null, diagramId: string) => void
  readonly onNavigate?: (diagramId: string) => void
}

export interface Display {
  readonly diagramId: string
  /** Diagram IDs in order from the root to the current view. */
  readonly path: readonly string[]
  readonly selected: string | null
  /** Export static artwork without live readings. Supply a target to highlight a component or link. */
  exportSvg(options?: SvgOptions): string
  /** Scroll the current view to a node or edge. Defaults to the selection. */
  center(target?: string): boolean
  /** Cancel connection highlights without cancelling navigation. */
  clearPulses(): void
  select(target: string | null): void
  open(node: string): boolean
  back(): boolean
  pulse(edge: string): boolean
  update(sample: Sample): boolean
  /** Process each sample in order. Return the number accepted by at least one view. */
  updateMany(samples: Iterable<Sample>): number
  destroy(): void
}

interface ViewState {
  readonly layer: Layer
  readonly traceId: string | undefined
  readonly selected: string | null
  readonly style: string
  readonly attributes: Readonly<Record<string, string | null>>
  left: number
  top: number
}

interface MountState {
  readonly stack: readonly string[]
  readonly views: ReadonlyMap<string, ViewState>
  readonly explorer: ExplorerState | undefined
}

interface Mounted {
  readonly display: Display
  capture(): MountState
  focusTheme(): void
}

const mounts = new WeakMap<HTMLElement, Display>()
const savedAttributes = ["data-fit", "data-framed", "data-auto-frame", "data-detail-level"]

function resolveTheme(win: Window | null, options: MountOptions): Theme {
  if (!options.themeToggle) {
    return options.theme ?? "mission-control"
  }

  const shared =
    options.explorer === "links" && win ? parseLocation(win.location.hash)?.theme : undefined
  return shared ?? storedTheme(win) ?? options.theme ?? systemTheme(win)
}

/** Mount an overview with optional detail diagrams and one shared source. */
export function mount(host: HTMLElement, input: Diagram, options: MountOptions = {}): Display {
  const win = host.ownerDocument.defaultView
  const follow = !!options.themeToggle && !options.theme && !storedTheme(win)
  const media = follow ? win?.matchMedia?.("(prefers-color-scheme: light)") : undefined
  let theme = resolveTheme(win, options)
  let quiet = false
  let disposed = false
  const settings: MountOptions = {
    ...options,
    onSelect: (target, diagramId) => {
      if (!quiet) {
        options.onSelect?.(target, diagramId)
      }
    },
    onNavigate: (diagramId) => {
      if (!quiet) {
        options.onNavigate?.(diagramId)
      }
    },
  }

  function build(state?: MountState) {
    const toggle = options.themeToggle ? () => switchTheme(other(theme), true) : undefined
    return createDisplay(host, input, { ...settings, theme }, toggle, state)
  }

  // Rebuild with the other palette. The view, selection, zoom, pan, search and direction remain.
  function switchTheme(next: Theme, chosen: boolean) {
    if (disposed || next === theme) {
      return
    }

    if (chosen) {
      storeTheme(win, next)
      media?.removeEventListener("change", onSystemChange)
    }

    const state = inner.capture()
    quiet = true
    try {
      inner.display.destroy()
      theme = next
      inner = build(state)
    } finally {
      quiet = false
    }

    if (chosen) {
      inner.focusTheme()
    }
  }

  function onSystemChange() {
    switchTheme(systemTheme(win), false)
  }

  const previous = mounts.get(host)
  let inner = build()
  previous?.destroy()
  media?.addEventListener("change", onSystemChange)
  const display: Display = {
    get diagramId() {
      return inner.display.diagramId
    },
    get path() {
      return inner.display.path
    },
    get selected() {
      return inner.display.selected
    },
    exportSvg: (svgOptions) => inner.display.exportSvg(svgOptions),
    center: (target) => inner.display.center(target),
    clearPulses: () => inner.display.clearPulses(),
    select: (target) => inner.display.select(target),
    open: (node) => inner.display.open(node),
    back: () => inner.display.back(),
    pulse: (edge) => inner.display.pulse(edge),
    update: (sample) => inner.display.update(sample),
    updateMany: (samples) => inner.display.updateMany(samples),
    destroy() {
      if (disposed) {
        return
      }

      disposed = true
      media?.removeEventListener("change", onSystemChange)
      inner.display.destroy()
      if (mounts.get(host) === display) {
        mounts.delete(host)
      }
    },
  }
  mounts.set(host, display)
  return display
}

function other(theme: Theme): Theme {
  return theme === "manual" ? "mission-control" : "manual"
}

function captureView(view: View): ViewState {
  const attributes: Record<string, string | null> = {}
  for (const name of savedAttributes) {
    attributes[name] = view.root.getAttribute(name)
  }

  return {
    selected: view.selected,
    layer: view.layer,
    traceId: view.traceId,
    style: view.svg.style.cssText,
    attributes,
    left: view.viewport.scrollLeft,
    top: view.viewport.scrollTop,
  }
}

function restoreView(view: View, saved: ViewState) {
  view.layer = saved.layer
  view.svg.style.cssText = saved.style
  for (const [name, value] of Object.entries(saved.attributes)) {
    if (value === null) {
      view.root.removeAttribute(name)
    } else {
      view.root.setAttribute(name, value)
    }
  }
}

function restoreScroll(view: View, saved: ViewState | undefined) {
  if (saved) {
    view.viewport.scrollLeft = saved.left
    view.viewport.scrollTop = saved.top
  }
}

function createDisplay(
  host: HTMLElement,
  input: Diagram,
  options: MountOptions,
  toggleTheme: (() => void) | undefined,
  state: MountState | undefined,
): Mounted {
  const { theme = "mission-control", onSelect, onNavigate } = options
  const doc = host.ownerDocument
  const wrapper = doc.createElement("div")
  const nav = doc.createElement("nav")
  nav.setAttribute("aria-label", "Diagram path")
  wrapper.style.overflow = "clip"
  const definitions = indexDiagrams(input, options)

  const views = new Map<string, View>()
  const subscribers = new Map<string, { unit: string; targets: Set<View> }>()
  const stack: { view: View; node: string; left: number; top: number }[] = []
  let explorer: ReturnType<typeof createExplorer> | undefined
  let active: View
  let disposed = false
  let unsubscribe: (() => void) | undefined

  function detailTitle(diagram: Diagram) {
    return (id: string) => {
      const detail = diagram.nodes.find((node) => node.id === id)?.detail
      return detail === undefined ? undefined : definitions.get(detail)?.diagram.title
    }
  }

  function createViews() {
    for (const { diagram, bindings: supplied = [] } of definitions.values()) {
      const bindings = theme === "manual" && !options.manualTelemetry ? [] : supplied
      const linked = new Set(
        diagram.nodes
          .filter(
            (node) => node.detail && node.detail !== diagram.id && definitions.has(node.detail),
          )
          .map((node) => node.id),
      )
      const view = createView(doc, diagram, {
        theme,
        ...(options.glyphs ? { glyphs: options.glyphs } : {}),
        bindings,
        compact: !!options.explorer,
        layer: options.layer ?? "map",
        hasDetail: (id) => linked.has(id),
        detailTitle: detailTitle(diagram),
        enter: open,
        ...(options.showNavigator && !options.explorer ? { saveTarget: download } : {}),
        onSelect: (id) => {
          const changed = views.get(diagram.id)
          if (
            changed?.traceId &&
            diagram.edges.find((e) => e.id === id)?.span?.traceId !== changed.traceId
          ) {
            changed.traceId = undefined
          }

          explorer?.update()
          onSelect?.(id, diagram.id)
        },
      })
      views.set(diagram.id, view)
      if (options.explorer) {
        measureLabelRoom(view)
      }

      bindings.forEach(({ key, unit }, i) => {
        const channel = subscribers.get(key) ?? { unit, targets: new Set<View>() }
        if (channel.unit !== unit) {
          throw new DiagramError(
            diagram.id,
            `bindings[${i}].unit`,
            "inconsistent units for the same key",
          )
        }

        channel.targets.add(view)
        subscribers.set(key, channel)
      })
    }
  }

  createViews()

  const palette = themes[theme]
  const { mark, title, counts, identifier, picker, fit, save } = createHeader(doc, nav, palette)
  const workspace = options.explorer
    ? createWorkspace(doc, wrapper, nav, palette, theme)
    : undefined
  let observer: ResizeObserver | undefined

  function download(target?: string, options: SvgOptions = {}) {
    const link = doc.createElement("a")
    const svg = display.exportSvg(target === undefined ? options : { ...options, target })
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }))
    const name = target === undefined ? active.diagram.id : active.diagram.id + "-" + target
    link.href = url
    link.download = (name.replace(/[^a-zA-Z0-9_-]+/g, "-") || "diagram") + ".svg"
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function updateFit() {
    fit.hidden =
      !active.root.hasAttribute("data-fit") &&
      active.viewport.scrollWidth <= active.viewport.clientWidth
  }

  function configureNavigator() {
    if (!options.showNavigator || options.explorer) {
      return
    }

    // Ignore height changes and initial layout so Back preserves the saved pan.
    const widths = new WeakMap<Element, number>()
    observer = new ResizeObserver(() => {
      updateFit()
      const viewport = active.viewport
      const previous = widths.get(viewport)
      const width = viewport.clientWidth
      widths.set(viewport, width)
      if (
        previous !== undefined &&
        previous !== width &&
        !fit.hidden &&
        !active.root.hasAttribute("data-fit")
      ) {
        active.center()
      }
    })

    picker.setAttribute("aria-label", "Find component or link")
    fit.type = "button"
    fit.textContent = "Fit"
    fit.setAttribute("aria-label", "Fit diagram to width")
    fit.setAttribute("aria-pressed", "false")
    fit.title = "Fit diagram to width"
    const style = `border:1px solid ${palette.muted};border-radius:2px;background:${palette.board};color:${palette.text};font:600 12px Arial,sans-serif;cursor:pointer;min-height:36px;padding:4px 8px`
    picker.style.cssText = style + ";max-width:min(100%,196px);min-width:0"
    fit.style.cssText = style
    save.style.cssText = style
    save.type = "button"
    save.textContent = "Save SVG"
    save.title = "Save this diagram without live readings"
    save.onclick = () => download()
    picker.onchange = () => {
      const id = picker.value
      picker.selectedIndex = 0
      if (!id) {
        return
      }

      active.select(id)
      active.center(id)
    }

    fit.onclick = () => {
      const enabled = fit.getAttribute("aria-pressed") !== "true"
      fit.setAttribute("aria-pressed", String(enabled))
      fit.style.background = enabled ? palette.trace : palette.board
      fit.style.color = enabled ? palette.background : palette.text
      active.fitWidth(enabled)
      updateFit()
      if (!enabled) {
        active.center()
      }
    }
  }

  configureNavigator()

  function renderCrumbs() {
    nav.replaceChildren(mark)
    stack.forEach(({ view: parent }, i) => {
      const button = doc.createElement("button")
      button.type = "button"
      button.dataset.crumb = ""
      button.textContent = parent.diagram.title
      button.title = "Back to " + parent.diagram.title
      button.onclick = () => returnTo(i)
      const separator = doc.createElement("span")
      separator.dataset.separator = ""
      separator.setAttribute("aria-hidden", "true")
      separator.textContent = "›"
      nav.append(button, separator)
    })
    title.textContent = active.diagram.title
    title.title = active.diagram.title + " · " + active.diagram.id
    nav.append(title)
  }

  function showClassic() {
    nav.replaceChildren()
    if (!stack.length) {
      nav.append(mark)
    }

    stack.forEach(({ view: parent }, i) => {
      const button = doc.createElement("button")
      button.type = "button"
      button.style.cssText = `padding:6px 0;max-width:100%;overflow-wrap:anywhere;white-space:normal;background:none;border:0;color:${palette.trace};font:inherit;cursor:pointer`
      button.textContent = "‹ " + parent.diagram.title
      button.onclick = () => returnTo(i)
      nav.append(button)
    })
    title.textContent = active.diagram.title
    counts.textContent = diagramCounts(active.diagram)
    identifier.textContent = active.diagram.id
    nav.append(title)
    if (options.showNavigator) {
      populatePicker(doc, picker, active)
      active.fitWidth(fit.getAttribute("aria-pressed") === "true")
      observer?.disconnect()
      observer?.observe(active.viewport)
      nav.append(picker, fit, save)
    } else {
      nav.append(counts)
    }

    nav.append(identifier)
    wrapper.replaceChildren(nav, active.root)
  }

  function show(view: View) {
    active?.clearPulses()
    active = view
    if (!workspace) {
      showClassic()
      return
    }

    renderCrumbs()
    workspace.place(explorer, active.root)
    explorer?.changed()
  }

  function zoom(x: number, y: number, scale: number) {
    if (doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return
    }

    const box = active.viewport.getBoundingClientRect()
    const origin = `${x - box.left}px ${y - box.top}px`
    active.viewport.animate(
      [
        { transform: `scale(${scale})`, transformOrigin: origin, opacity: 0.35 },
        { transform: "scale(1)", transformOrigin: origin, opacity: 1 },
      ],
      { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" },
    )
  }

  function openNode(id: string, animate: boolean) {
    if (disposed) {
      return false
    }

    const detail = active.diagram.nodes.find((n) => n.id === id)?.detail
    const next = detail && views.get(detail)
    if (!next || next === active || stack.some((item) => item.view === next)) {
      return false
    }

    const box = active.controls.get(id)!.getBoundingClientRect()
    stack.push({
      view: active,
      node: id,
      left: active.viewport.scrollLeft,
      top: active.viewport.scrollTop,
    })
    show(next)
    if (animate) {
      nav.querySelectorAll("button")[stack.length - 1]!.focus({ preventScroll: true })
      zoom(box.x + box.width / 2, box.y + box.height / 2, 0.2)
    }

    onNavigate?.(active.diagram.id)
    return true
  }

  function open(id: string) {
    return openNode(id, true)
  }

  function returnTo(index: number, animate = true) {
    if (disposed || index < 0 || index >= stack.length) {
      return false
    }

    const { view, node, left, top } = stack[index]!
    stack.length = index
    show(view)
    if (view.root.hasAttribute("data-fit")) {
      view.viewport.scrollLeft = 0
    } else {
      view.viewport.scrollLeft = left
    }

    view.viewport.scrollTop = top
    if (animate) {
      const control = view.controls.get(node)!
      control.focus({ preventScroll: true })
      const box = control.getBoundingClientRect()
      zoom(box.x + box.width / 2, box.y + box.height / 2, 1.8)
    }

    onNavigate?.(active.diagram.id)
    return true
  }

  function update(sample: Sample) {
    if (disposed || !sample) {
      return false
    }

    let accepted = false
    for (const view of subscribers.get(sample.key)?.targets ?? []) {
      if (view.update(sample)) {
        accepted = true
      }
    }

    return accepted
  }

  const glyphs = options.glyphs
  const display: Display = {
    get path() {
      return [...stack.map(({ view }) => view.diagram.id), active.diagram.id]
    },
    exportSvg(options = {}) {
      return renderSvg(active.diagram, {
        ...(glyphs ? { glyphs } : {}),
        layer: active.layer,
        ...(active.traceId && !options.target ? { traceId: active.traceId } : {}),
        ...options,
        theme: options.theme ?? theme,
      })
    },
    center(target) {
      return active.center(target)
    },
    clearPulses() {
      active.clearPulses()
    },
    get selected() {
      return active.selected
    },
    get diagramId() {
      return active.diagram.id
    },
    select(id) {
      active.select(id)
    },
    open,
    back() {
      return returnTo(stack.length - 1)
    },
    pulse(edge) {
      return active.pulse(edge)
    },
    update,
    updateMany(samples) {
      if (disposed) {
        return 0
      }

      let accepted = 0
      for (const sample of samples) {
        if (update(sample)) {
          accepted++
        }
      }

      return accepted
    },
    destroy() {
      if (disposed) {
        return
      }

      disposed = true
      for (const view of views.values()) {
        view.destroy()
      }

      nav.replaceChildren()
      observer?.disconnect()
      picker.onchange = fit.onclick = save.onclick = null
      wrapper.onkeydown = null
      explorer?.destroy()
      wrapper.remove()
      unsubscribe?.()
    },
  }

  function capture(): MountState {
    const saved = new Map<string, ViewState>()
    for (const [id, view] of views) {
      saved.set(id, captureView(view))
    }

    // Detached parents lose their scroll position. The stack keeps it.
    for (const entry of stack) {
      const item = saved.get(entry.view.diagram.id)!
      item.left = entry.left
      item.top = entry.top
    }

    return { stack: stack.map((entry) => entry.node), views: saved, explorer: explorer?.capture() }
  }

  function apply(saved: MountState) {
    explorer?.pause()
    for (const [id, item] of saved.views) {
      const view = views.get(id)
      if (view) {
        restoreView(view, item)
        if (item.selected !== null && view.controls.has(item.selected)) {
          view.select(item.selected)
        }

        view.traceId = item.traceId
      }
    }

    for (const node of saved.stack) {
      restoreScroll(active, saved.views.get(active.diagram.id))
      if (!openNode(node, false)) {
        break
      }
    }

    restoreScroll(active, saved.views.get(active.diagram.id))
    explorer?.apply(saved.explorer)
  }

  function attach(): Mounted {
    wrapper.onkeydown = (event) => {
      if (event.key === "Escape" && !wrapper.querySelector("dialog[open]")) {
        display.back()
      }
    }

    active = views.get(input.id)!
    if (!workspace) {
      show(active)
    }

    try {
      if (subscribers.size) {
        unsubscribe = options.source?.subscribe(update)
      }

      host.replaceChildren(wrapper)
      if (workspace) {
        explorer = createExplorer(display, views, input.id, palette, {
          links: options.explorer === "links",
          glyphs: options.glyphs,
          inspector: !!options.inspector,
          download: options.showNavigator ? download : undefined,
          theme: toggleTheme ? { current: theme, toggle: toggleTheme } : undefined,
          // A restored address shows the view at once, without the drill animation or focus.
          restoring: {
            open: (id) => openNode(id, false),
            back: () => returnTo(stack.length - 1, false),
          },
        })
        show(active)
        if (state) {
          apply(state)
        } else {
          explorer.restore?.()
        }
      }

      return {
        display,
        capture,
        focusTheme: () => explorer?.focusTheme(),
      }
    } catch (error) {
      display.destroy()
      throw error
    }
  }

  return attach()
}

/** Property-based integration for HTML, React, Vue and other DOM renderers. */
export interface RelayMap extends HTMLElement {
  model: { diagram: Diagram; options?: MountOptions } | undefined
  readonly display: Display | undefined
}
export function registerRelayMap(name = "relay-map") {
  if (customElements.get(name)) {
    return
  }

  customElements.define(
    name,
    class extends HTMLElement implements RelayMap {
      private value: RelayMap["model"]
      private active: Display | undefined
      get display() {
        return this.active
      }
      get model() {
        return this.value
      }
      set model(next: RelayMap["model"]) {
        if (this.isConnected) {
          if (!next) {
            this.active?.destroy()
            this.active = undefined
          } else {
            this.active = mount(this, next.diagram, next.options)
          }
        }

        this.value = next
      }
      connectedCallback() {
        if (this.value) {
          this.model = this.value
        }
      }
      disconnectedCallback() {
        this.active?.destroy()
        this.active = undefined
      }
    },
  )
}

function indexDiagrams(input: Diagram, options: MountOptions) {
  const definitions = new Map<string, Detail>()
  for (const { diagram, bindings = [] } of [
    { diagram: input, bindings: options.bindings },
    ...(options.details ?? []),
  ]) {
    const validated = defineDiagram(diagram)
    if (definitions.has(validated.id)) {
      throw new RangeError(`Duplicate diagram ID: ${validated.id}`)
    }

    definitions.set(validated.id, { diagram: validated, bindings })
  }

  return definitions
}

/** Explorer layout: a header with the path and tools above the views list and the map. */
function createWorkspace(
  doc: Document,
  wrapper: HTMLElement,
  nav: HTMLElement,
  palette: Palette,
  theme: Theme,
) {
  wrapper.dataset.relayWorkspace = ""
  wrapper.dataset.relayTheme = theme
  // Popovers may extend below the header. Clip only the animated map area.
  wrapper.style.overflow = "visible"
  applyPalette(wrapper, palette)
  nav.style.cssText = ""
  const header = doc.createElement("div")
  header.dataset.header = ""
  const body = doc.createElement("div")
  body.dataset.workspaceBody = ""
  body.style.overflow = "clip"
  return {
    place(explorer: { bar: HTMLElement; sidebar: HTMLElement } | undefined, root: HTMLElement) {
      header.replaceChildren(nav, ...(explorer ? [explorer.bar] : []))
      body.replaceChildren(...(explorer ? [explorer.sidebar] : []), root)
      if (wrapper.firstChild !== header || header.nextSibling !== body) {
        wrapper.replaceChildren(header, body)
      }
    },
  }
}

function createHeader(doc: Document, nav: HTMLElement, palette: Palette) {
  nav.dataset.relayPath = ""
  nav.style.cssText = `
    display:flex;align-items:center;gap:8px clamp(6px,1vw,14px);flex-wrap:wrap;
    padding:9px clamp(8px,2vw,16px);min-height:30px;box-sizing:content-box;
    background:${palette.header};color:${palette.text};border-bottom:1px solid ${palette.grid};
    font:13px monospace;overflow-wrap:anywhere;container-type:inline-size
  `
  nav.style.setProperty("--relay-focus", palette.accent)
  const mark = doc.createElement("i")
  mark.style.cssText = `flex:none;width:21px;height:16px;transform:skewX(-20deg);
    background:linear-gradient(90deg,${palette.stripe} 5px,transparent 5px 8px,${palette.accent} 8px 13px,transparent 13px 16px,${palette.gold} 16px)`
  const title = doc.createElement("strong")
  title.setAttribute("aria-current", "page")
  title.style.cssText =
    "font:700 17px Arial,sans-serif;margin-right:auto;min-width:0;max-width:100%"
  const counts = doc.createElement("span")
  counts.dataset.counts = ""
  counts.style.cssText = `font:11px monospace;color:${palette.muted}`
  const identifier = doc.createElement("span")
  identifier.dataset.identifier = ""
  identifier.style.cssText = `font:bold 12px monospace;padding:6px 9px;
    background:${palette.text};color:${palette.background};clip-path:polygon(0 0,100% 0,100% 100%,5px 100%,0 calc(100% - 5px))`
  const picker = doc.createElement("select")
  const fit = doc.createElement("button")
  const save = doc.createElement("button")
  return { mark, title, counts, identifier, picker, fit, save }
}

function populatePicker(doc: Document, picker: HTMLSelectElement, view: View) {
  const placeholder = doc.createElement("option")
  placeholder.textContent = "Find component or link"
  placeholder.value = ""
  const components = doc.createElement("optgroup")
  components.label = "Components"
  picker.replaceChildren(placeholder, components)
  for (const node of view.diagram.nodes) {
    const option = doc.createElement("option")
    option.value = node.id
    option.textContent = node.label + " · " + node.id
    components.append(option)
  }

  if (view.diagram.edges.length) {
    const connections = doc.createElement("optgroup")
    connections.label = "Connections"
    for (const edge of view.diagram.edges) {
      const option = doc.createElement("option")
      option.value = edge.id
      option.textContent = [edge.from + " → " + edge.to, edge.label, edge.id]
        .filter(Boolean)
        .join(" · ")
      connections.append(option)
    }

    picker.append(connections)
  }
}
