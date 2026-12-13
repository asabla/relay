import { createExplorer } from "./explorer.js"
import { defineDiagram, DiagramError, type Diagram } from "@relay/core"
import { renderSvg, diagramCounts, type RenderOptions, type SvgOptions } from "./svg.js"
import type { Binding, Sample, Source } from "./telemetry.js"
import { themes, type Palette } from "./themes.js"
import { createView, type View } from "./view.js"

export type { Binding, Sample, Source, State } from "./telemetry.js"

export interface Detail {
  readonly diagram: Diagram
  readonly bindings?: readonly Binding[]
}

export interface MountOptions extends RenderOptions {
  readonly bindings?: readonly Binding[]
  readonly details?: readonly Detail[]
  readonly source?: Source
  /** Explore nested maps. Choose links to enable local URL fragments. */
  readonly explorer?: boolean | "links"
  /** Add component selection and export to the diagram path. */
  readonly showNavigator?: boolean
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

const mounts = new WeakMap<HTMLElement, Display>()

/** Mount an overview with optional detail diagrams and one shared source. */
export function mount(host: HTMLElement, input: Diagram, options: MountOptions = {}): Display {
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

  function createViews() {
    for (const { diagram, bindings = [] } of definitions.values()) {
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
        hasDetail: (id) => linked.has(id),
        enter: open,
        ...(options.showNavigator && !options.explorer ? { saveTarget: download } : {}),
        onSelect: (id) => {
          explorer?.update()
          onSelect?.(id, diagram.id)
        },
      })
      views.set(diagram.id, view)
      if (theme === "manual") {
        continue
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
    if (options.showNavigator) {
      if (!options.explorer) {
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
      }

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
  }

  configureNavigator()

  function show(view: View) {
    active?.clearPulses()
    active = view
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
    title.textContent = view.diagram.title
    counts.textContent = diagramCounts(view.diagram)
    identifier.textContent = view.diagram.id
    nav.append(title)
    if (options.showNavigator) {
      populatePicker(doc, picker, view)

      if (!options.explorer) {
        active.fitWidth(fit.getAttribute("aria-pressed") === "true")
      }

      observer?.disconnect()
      observer?.observe(active.viewport)
      if (!options.explorer) {
        nav.append(picker, fit, save)
      }
    } else if (!options.explorer) {
      nav.append(counts)
    }

    if (!options.explorer) {
      nav.append(identifier)
    }

    if (explorer) {
      nav.append(explorer.bar)
    }

    wrapper.replaceChildren(nav, active.root)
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

  function open(id: string) {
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
    nav.querySelectorAll("button")[stack.length - 1]!.focus({ preventScroll: true })
    zoom(box.x + box.width / 2, box.y + box.height / 2, 0.2)
    onNavigate?.(active.diagram.id)
    return true
  }

  function returnTo(index: number) {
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
    const control = view.controls.get(node)!
    control.focus({ preventScroll: true })
    const box = control.getBoundingClientRect()
    zoom(box.x + box.width / 2, box.y + box.height / 2, 1.8)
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
      if (mounts.get(host) === display) {
        mounts.delete(host)
      }

      unsubscribe?.()
    },
  }

  function attach(): Display {
    wrapper.onkeydown = (event) => {
      if (event.key === "Escape") {
        display.back()
      }
    }

    show(views.get(input.id)!)
    try {
      if (subscribers.size) {
        unsubscribe = options.source?.subscribe(update)
      }

      mounts.get(host)?.destroy()
      host.replaceChildren(wrapper)
      if (options.explorer) {
        explorer = createExplorer(
          display,
          views,
          input.id,
          palette,
          options.explorer === "links",
          options.showNavigator ? download : undefined,
        )
        if (options.showNavigator) {
          explorer.navigation.prepend(picker)
        }

        nav.append(explorer.bar)
        explorer.restore?.()
      }

      mounts.set(host, display)
      return display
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
