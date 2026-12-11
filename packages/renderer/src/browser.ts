import { defineDiagram, DiagramError, type Diagram } from "@relay/core"
import type { RenderOptions } from "./svg.js"
import type { Binding, Sample, Source } from "./telemetry.js"
import { themes } from "./themes.js"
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
  readonly onSelect?: (target: string | null, diagramId: string) => void
  readonly onNavigate?: (diagramId: string) => void
}

export interface Display {
  readonly diagramId: string
  readonly selected: string | null
  select(target: string | null): void
  open(node: string): boolean
  back(): boolean
  pulse(edge: string): boolean
  update(sample: Sample): boolean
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
  const definitions = new Map<string, Detail>()
  for (const { diagram, bindings = [] } of [
    { diagram: input, bindings: options.bindings },
    ...(options.details ?? []),
  ]) {
    const validated = defineDiagram(diagram)
    if (definitions.has(validated.id)) throw new RangeError(`Duplicate diagram ID: ${validated.id}`)
    definitions.set(validated.id, { diagram: validated, bindings })
  }

  const views = new Map<string, View>()
  const subscribers = new Map<string, { unit: string; targets: Set<View> }>()
  const stack: { view: View; node: string; scroll: number }[] = []
  let active: View
  let disposed = false
  let unsubscribe: (() => void) | undefined

  for (const { diagram, bindings = [] } of definitions.values()) {
    const linked = new Set(
      diagram.nodes
        .filter((node) => node.detail && node.detail !== diagram.id && definitions.has(node.detail))
        .map((node) => node.id),
    )
    const view = createView(doc, diagram, {
      theme,
      bindings,
      hasDetail: (id) => linked.has(id),
      enter: open,
      onSelect: (id) => onSelect?.(id, diagram.id),
    })
    views.set(diagram.id, view)
    if (theme === "manual") continue
    bindings.forEach(({ key, unit }, i) => {
      const channel = subscribers.get(key) ?? { unit, targets: new Set<View>() }
      if (channel.unit !== unit)
        throw new DiagramError(
          diagram.id,
          `bindings[${i}].unit`,
          "inconsistent units for the same key",
        )
      channel.targets.add(view)
      subscribers.set(key, channel)
    })
  }

  const palette = themes[theme]
  nav.style.cssText = `background:${palette.header};color:${palette.text};font:13px monospace`
  function show(view: View) {
    active = view
    nav.replaceChildren()
    stack.forEach(({ view: parent }, i) => {
      const button = doc.createElement("button")
      button.type = "button"
      button.style.cssText = `padding:10px 14px;background:none;border:0;color:${palette.accent};font:inherit;cursor:pointer`
      button.textContent = "‹ " + parent.diagram.title
      button.onclick = () => returnTo(i)
      nav.append(button)
    })
    if (stack.length) nav.append(doc.createTextNode(active.diagram.title))
    wrapper.replaceChildren(nav, active.root)
  }

  function zoom(x: number, y: number, scale: number) {
    if (doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches) return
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
    if (disposed) return false
    const detail = active.diagram.nodes.find((n) => n.id === id)?.detail
    const next = detail && views.get(detail)
    if (!next || next === active || stack.some((item) => item.view === next)) return false
    const box = active.controls.get(id)!.getBoundingClientRect()
    stack.push({ view: active, node: id, scroll: active.viewport.scrollLeft })
    show(next)
    nav.querySelectorAll("button")[stack.length - 1]!.focus({ preventScroll: true })
    zoom(box.x + box.width / 2, box.y + box.height / 2, 0.2)
    onNavigate?.(active.diagram.id)
    return true
  }

  function returnTo(index: number) {
    if (disposed || index < 0 || index >= stack.length) return false
    const { view, node, scroll } = stack[index]!
    stack.length = index
    show(view)
    view.viewport.scrollLeft = scroll
    const control = view.controls.get(node)!
    control.focus({ preventScroll: true })
    const box = control.getBoundingClientRect()
    zoom(box.x + box.width / 2, box.y + box.height / 2, 1.8)
    onNavigate?.(active.diagram.id)
    return true
  }

  function update(sample: Sample) {
    if (disposed || !sample) return false
    let accepted = false
    for (const view of subscribers.get(sample.key)?.targets ?? []) {
      if (view.update(sample)) accepted = true
    }
    return accepted
  }

  const display: Display = {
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
    destroy() {
      if (disposed) return
      disposed = true
      for (const view of views.values()) view.destroy()
      nav.replaceChildren()
      wrapper.onkeydown = null
      wrapper.remove()
      if (mounts.get(host) === display) mounts.delete(host)
      unsubscribe?.()
    },
  }
  wrapper.onkeydown = (event) => {
    if (event.key === "Escape") display.back()
  }
  show(views.get(input.id)!)
  try {
    if (subscribers.size) unsubscribe = options.source?.subscribe(update)
    mounts.get(host)?.destroy()
    host.replaceChildren(wrapper)
    mounts.set(host, display)
    return display
  } catch (error) {
    display.destroy()
    throw error
  }
}
