import type { Display } from "./browser.js"
import type { View } from "./view.js"
import type { Palette } from "./themes.js"
import { dependencies } from "./focus.js"

type Location = { view: string; target: string | null }

/** Optional controls for large maps. The embedding app owns the URL unless sharing is enabled. */
export function createExplorer(
  display: Display,
  views: Map<string, View>,
  root: string,
  c: Palette,
  links: boolean,
  download?: (target?: string) => void,
) {
  const current = () => views.get(display.diagramId)!
  const doc = current().root.ownerDocument
  const win = doc.defaultView!
  const events = new AbortController()
  const signal = events.signal
  const bar = doc.createElement("div")
  bar.dataset.explorer = ""
  bar.style.display = "contents"
  bar.style.setProperty("--explorer-edge", c.shade)
  bar.style.setProperty("--explorer-panel", c.background)
  bar.style.setProperty("--explorer-trace", c.trace)
  bar.innerHTML = `<style>
 [data-explorer] :is(button,input,select){box-sizing:border-box;min-height:36px;max-width:100%;border:1px solid var(--explorer-edge);background:var(--explorer-panel);color:inherit;padding:5px 9px;border-radius:3px;font:600 13px Arial,sans-serif}
 [data-explorer] :is(button,select){cursor:pointer}
 [data-explorer] button:is([aria-expanded=true],:enabled:hover){border-color:var(--explorer-trace);color:var(--explorer-trace)}
 [data-explorer] :disabled{opacity:.55;cursor:default}
 [data-explorer] input{min-width:0;flex:1}
 [data-explorer] select{min-width:0}
 [data-explorer] canvas{display:block;width:116px;height:54px}
 [data-explorer] button:has(canvas){padding:0}
 [data-explorer] input::placeholder{color:inherit;opacity:.8}
 [data-explorer] :is([data-main],[data-group],[data-more]:not([hidden])){display:flex;align-items:center;gap:8px;min-width:0}
 [data-explorer] [data-main]{flex:1 1 355px;max-width:440px}
 [data-explorer] [data-search]{position:relative;display:flex;min-width:0;flex:1}
 [data-explorer] [data-search] input{padding-left:34px;width:100%;font-weight:400}
 [data-explorer] [data-search]::before,[data-explorer] [data-search]::after{position:absolute;content:"";pointer-events:none}
 [data-explorer] [data-search]::before{top:10px;left:11px;width:9px;height:9px;border:2px solid currentColor;border-radius:50%}
 [data-explorer] [data-search]::after{top:23px;left:21px;width:7px;height:2px;background:currentColor;transform:rotate(45deg)}
 [data-explorer] [data-zoom]{display:flex;align-items:center;border:1px solid var(--explorer-edge);border-radius:3px}
 [data-explorer] [data-zoom] button{font:19px/1 monospace;padding:0;min-width:34px;min-height:34px;border:0;background:transparent}
 [data-explorer] [data-zoom] button:enabled:hover{background:var(--explorer-panel)}
 [data-explorer] [data-zoom] output{min-width:5ch;text-align:center;font:12px monospace}
 [data-explorer] [data-main] button[aria-expanded]::after{content:"";display:inline-block;width:6px;height:6px;border-right:1.5px solid;border-bottom:1.5px solid;transform:rotate(45deg);margin:0 2px 3px 10px}
 [data-explorer] [data-main] button[aria-expanded=true]::after{transform:rotate(225deg);margin-bottom:0}
 [data-explorer] [data-more]{flex:1 1 100%;flex-wrap:wrap;gap:10px 16px;border-top:1px solid var(--explorer-edge);padding-top:10px}
 [data-explorer] [data-group]{gap:5px;flex-wrap:wrap}
 [data-explorer] [data-group]:empty{display:none}
 [data-explorer] [data-group] button{min-width:36px}
 [data-explorer] [data-more] input{flex-basis:100%}
 [data-explorer] [role=status]{flex-basis:100%;overflow-wrap:anywhere}
 [data-explorer] [role=status]:empty{display:none}
 [data-explorer] [data-results]{flex:1 1 100%}
 @container (max-width:480px){
   [data-explorer] [data-main]{max-width:none;flex-basis:100%;gap:6px}
   [data-explorer] [data-main] button{padding-inline:7px}
   [data-explorer] output{display:none}
   [data-explorer] [data-group]{flex:1 1 100%}
   [data-explorer] [data-group] select{flex:1 1 95px}
   [data-explorer] [data-group] button{flex:auto}
   [data-explorer] [data-more]{gap:7px}
 }
 @container (max-width:345px){
   [data-explorer] [data-search] input{font-size:13px;padding:5px 8px}
   [data-explorer] [data-search]::before,[data-explorer] [data-search]::after{display:none}
   [data-explorer] [data-main] button[aria-expanded]::after{display:none}
 }
 [data-relay] [data-faded]{opacity:.25}
 [data-relay] [data-faded]:is(:focus,:hover){opacity:1}
 </style>
 <div data-main>
   <div data-search><input type="search" placeholder="Search" aria-label="Search all views" title="Search all views" autocomplete="off"></div>
   <div data-zoom role="group" aria-label="Zoom">
     <button type="button" data-out aria-label="Zoom out">−</button><output aria-live="off">100%</output><button type="button" data-in aria-label="Zoom in">+</button>
   </div>
   <button type="button" aria-expanded="false">Map tools</button>
 </div>
 <select aria-label="Search results" data-results hidden></select>
 <div data-more hidden>
   <div data-group="navigate" role="group" aria-label="Navigate">
     <button type="button" data-prev aria-label="Previous selection" title="Previous selection">←</button>
     <button type="button" data-next aria-label="Next selection" title="Next selection">→</button>
   </div>
   <div data-group="focus" role="group" aria-label="Focus">
     <select aria-label="Dependency direction"><option value="">All connections</option><option value="upstream">Upstream</option><option value="downstream">Downstream</option></select>
     <button type="button" data-overview>Overview</button><button type="button" data-fit>Fit selection</button>
   </div>
   <div data-group="export" role="group" aria-label="Export"></div>
   <button type="button" title="Click to pan. Use arrow keys on the map for keyboard navigation." aria-label="Center map"><canvas width="240" height="104" aria-hidden="true"></canvas></button>
 </div>
 <span role="status"></span>`
  const button = (selector: string) => bar.querySelector<HTMLButtonElement>(selector)!
  const prev = button("[data-prev]"),
    next = button("[data-next]")
  const out = button("[data-out]"),
    plus = button("[data-in]")
  const overview = button("[data-overview]"),
    fit = button("[data-fit]")
  const toggle = button("[aria-expanded]")
  const more = bar.querySelector<HTMLElement>("[data-more]")!
  const navigation = more.querySelector<HTMLElement>('[data-group="navigate"]')!
  const exports = more.querySelector<HTMLElement>('[data-group="export"]')!
  const canvas = bar.querySelector("canvas")!
  const mini = canvas.closest("button")!
  const ctx = canvas.getContext("2d")!
  const status = bar.querySelector<HTMLElement>("[role=status]")!
  const label = bar.querySelector("output")!
  const input = bar.querySelector("input")!
  const results = bar.querySelector("select")!
  const mode = more.querySelector("select")!
  toggle.onclick = () => {
    more.hidden = !more.hidden
    toggle.setAttribute("aria-expanded", String(!more.hidden))
    if (!more.hidden) map()
  }
  bar.onkeydown = (event) => {
    if (event.key !== "Escape") return
    if (input.value) {
      input.value = ""
      results.hidden = true
      input.focus()
      update()
    } else if (!more.hidden) {
      toggle.click()
      toggle.focus()
    } else return
    event.preventDefault()
    event.stopPropagation()
  }
  const highlighted = doc.createElement("button")
  if (download) {
    const save = doc.createElement("button")
    save.type = highlighted.type = "button"
    save.textContent = "Save SVG"
    highlighted.textContent = "Save highlighted SVG"
    save.onclick = () => download()
    highlighted.onclick = () => {
      if (display.selected) download(display.selected)
    }
    exports.append(save, highlighted)
  }
  const paths = new Map<string, string[]>([[root, []]])
  for (const [id, path] of paths) {
    for (const n of views.get(id)!.diagram.nodes)
      if (n.detail && views.has(n.detail) && !paths.has(n.detail))
        paths.set(n.detail, [...path, n.id])
  }
  const targets = [...paths.keys()].flatMap((view) => {
    const d = views.get(view)!.diagram
    return [...d.nodes, ...d.edges].map((item) => ({
      view,
      target: item.id,
      name: item.label?.toLowerCase(),
      text: [
        d.title,
        item.label,
        item.id,
        "zone" in item ? item.zone : "",
        "from" in item ? item.from + " → " + item.to : "",
      ]
        .filter(Boolean)
        .join(" · "),
    }))
  })
  const history: Location[] = []
  let cursor = -1,
    restoring = false
  const svg = () => current().viewport.querySelector("svg")!
  function map() {
    const { viewport: v, controls } = current()
    const box = svg().viewBox.baseVal
    const x = canvas.width / box.width,
      y = canvas.height / box.height
    label.value = Math.round((100 * svg().clientWidth) / Math.max(1, v.clientWidth)) + "%"
    if (more.hidden) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = c.grid
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    for (const [id, node] of controls)
      if (node.hasAttribute("data-node")) {
        const m = node.transform.baseVal.getItem(0).matrix
        ctx.fillStyle = id === display.selected ? c.accent : c.trace
        ctx.fillRect(
          (m.e - 40) * x,
          (m.f - box.y - 32) * y,
          Math.max(3, 80 * x),
          Math.max(3, 78 * y),
        )
      }
    ctx.strokeStyle = c.text
    ctx.lineWidth = 3
    const sx = canvas.width / Math.max(1, v.scrollWidth),
      sy = canvas.height / Math.max(1, v.scrollHeight)
    ctx.strokeRect(
      v.scrollLeft * sx + 1,
      v.scrollTop * sy + 1,
      Math.max(3, v.clientWidth * sx - 2),
      Math.max(3, v.clientHeight * sy - 2),
    )
  }
  function zoom(width: number, ax = 0.5, ay = 0.5) {
    const v = current().viewport,
      image = svg()
    const x = (v.scrollLeft + ax * v.clientWidth) / Math.max(1, image.clientWidth)
    const y = (v.scrollTop + ay * v.clientHeight) / Math.max(1, image.clientHeight)
    const minimum = overviewWidth()
    const size = Math.max(1, minimum, Math.min(1_000_000, width))
    current().root.removeAttribute("data-fit")
    image.style.width = size + "px"
    image.style.setProperty("min-width", "0", "important")
    v.scrollLeft = x * image.clientWidth - ax * v.clientWidth
    v.scrollTop = y * image.clientHeight - ay * v.clientHeight
    map()
  }
  function fitSelection() {
    const v = current()
    if (!v.selected) return
    const bounds = v.controls.get(v.selected)!.getBoundingClientRect()
    const factor = Math.min(
      v.viewport.clientWidth / Math.max(1, bounds.width + 80),
      v.viewport.clientHeight / Math.max(1, bounds.height + 80),
      4,
    )
    zoom(svg().clientWidth * factor)
    v.center()
  }
  function update() {
    const { diagram, selected, controls } = current()
    const direction = mode.value as "upstream" | "downstream" | ""
    const focus = selected && direction ? dependencies(diagram, selected, direction) : null
    const ids = new Set(focus ? [...focus.nodes, ...focus.edges].map((n) => n.id) : [])
    for (const [id, el] of controls) el.toggleAttribute("data-faded", !!focus && !ids.has(id))
    for (const el of svg().querySelectorAll<SVGElement>("[data-edge-label]"))
      el.toggleAttribute("data-faded", !!focus && !ids.has(el.dataset.edgeLabel!))
    status.textContent = focus
      ? `${mode.selectedOptions[0]!.text} · ${focus.nodes.length} components · ${focus.edges.length} connections`
      : ""
    highlighted.hidden = !selected
    fit.disabled = mode.disabled = !selected
    if (
      !restoring &&
      (history[cursor]?.view !== diagram.id || history[cursor]?.target !== selected)
    ) {
      history.splice(cursor + 1)
      history.push({ view: diagram.id, target: selected })
      if (history.length > 100) history.shift()
      cursor = history.length - 1
    }
    prev.disabled = cursor <= 0
    next.disabled = cursor >= history.length - 1
    map()
  }
  function visit({ view, target }: Location) {
    const path = paths.get(view)
    if (!path || (target !== null && !views.get(view)!.controls.has(target))) return false
    restoring = true
    try {
      if (view !== display.diagramId) {
        while (display.back()) {}
        for (const id of path) display.open(id)
      }
      display.select(target)
      display.center()
    } finally {
      restoring = false
    }
    update()
    return true
  }
  function step(delta: number, control: HTMLButtonElement) {
    cursor += delta
    visit(history[cursor]!)
    const active = control.disabled ? (delta < 0 ? next : prev) : control
    active.focus({ preventScroll: true })
  }
  prev.onclick = () => step(-1, prev)
  next.onclick = () => step(1, next)
  function search() {
    const term = input.value.trim().toLowerCase()
    results.replaceChildren(new win.Option("Choose a match", ""))
    // Rank exact identifiers ahead of substrings in diagram names or endpoint labels.
    const rank = (t: (typeof targets)[number]) =>
      t.target.toLowerCase() === term ? 0 : t.name === term ? 1 : t.name?.startsWith(term) ? 2 : 3
    const matches = term
      ? targets.filter((t) => t.text.toLowerCase().includes(term)).sort((a, b) => rank(a) - rank(b))
      : []
    for (const match of matches.slice(0, 80)) {
      const option = doc.createElement("option")
      option.textContent = match.text
      results.append(option)
    }
    results.hidden = !matches.length
    if (term)
      status.textContent =
        matches.length +
        (matches.length === 1 ? " match" : " matches") +
        (matches.length > 80 ? " · First 80 shown" : "")
    else update()
    const choose = () => {
      if (input.value.trim().toLowerCase() !== term) return
      const hit = matches[Math.max(0, results.selectedIndex - 1)]
      if (hit) {
        visit(hit)
        input.value = ""
        results.hidden = true
        input.focus()
      }
    }
    results.onchange = () => {
      if (results.selectedIndex > 0) choose()
    }
    input.onkeydown = (e) => {
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && matches.length) {
        e.preventDefault()
        const last = results.length - 1
        const index = results.selectedIndex + (e.key === "ArrowDown" ? 1 : -1)
        results.selectedIndex = index < 1 ? last : index > last ? 1 : index
        status.textContent = results.selectedOptions[0]!.text
      } else if (e.key === "Enter") {
        e.preventDefault()
        choose()
      }
    }
    results.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault()
        choose()
      }
    }
  }
  input.oninput = search
  mode.onchange = update
  plus.onclick = () => zoom(svg().clientWidth * 1.25)
  out.onclick = () => zoom(svg().clientWidth / 1.25)
  function overviewWidth() {
    const v = current().viewport,
      box = svg().viewBox.baseVal
    const height = Math.min(
      win.innerHeight * 0.6,
      parseFloat(win.getComputedStyle(v).maxHeight) || Infinity,
    )
    return Math.min(v.clientWidth, (height * box.width) / box.height)
  }
  overview.onclick = () => zoom(overviewWidth())
  fit.onclick = fitSelection
  mini.onclick = (e) => {
    const v = current().viewport,
      b = canvas.getBoundingClientRect()
    v.scrollLeft =
      (e.detail ? (e.clientX - b.left) / b.width : 0.5) * v.scrollWidth - v.clientWidth / 2
    v.scrollTop =
      (e.detail ? (e.clientY - b.top) / b.height : 0.5) * v.scrollHeight - v.clientHeight / 2
  }
  let restore: (() => void) | undefined
  if (links) {
    const share = doc.createElement("button")
    share.type = "button"
    share.textContent = "Link to view"
    const address = doc.createElement("input")
    address.setAttribute("aria-label", "View address")
    address.readOnly = address.hidden = true
    exports.append(share)
    more.append(address)
    share.onclick = () => {
      const url = new URL(win.location.href)
      url.hash = "relay=" + encodeURIComponent(JSON.stringify(history[cursor]))
      address.value = url.href
      address.hidden = false
      address.select()
    }
    address.onblur = () => (address.hidden = true)
    restore = () => {
      if (!win.location.hash.startsWith("#relay=")) return
      try {
        if (visit(JSON.parse(decodeURIComponent(win.location.hash.slice(7))))) return
      } catch {}
      status.textContent = "This view is unavailable."
    }
    win.addEventListener("hashchange", restore, { signal })
  }
  // Re-evaluate the automatic fit on resize without undoing a manual zoom or pan.
  const widths = new WeakMap<View, number>()
  function fitViewport() {
    const view = current(),
      width = view.viewport.clientWidth
    if (!width || widths.get(view) === width) return
    const resized = widths.has(view)
    widths.set(view, width)
    const image = svg()
    if (image.style.width === "100%")
      view.fitWidth(width >= 520 && image.viewBox.baseVal.width <= width * 1.6)
    if (resized && view.selected) view.center()
  }
  const observer = new ResizeObserver(() => {
    fitViewport()
    map()
  })
  for (const view of views.values()) {
    const v = view.viewport
    v.style.maxHeight = "var(--relay-map-height,65vh)"
    v.style.overflow = "auto"
    v.style.cursor = "grab"
    v.tabIndex = 0
    v.setAttribute("aria-label", "Map viewport")
    v.setAttribute("role", "group")
    v.addEventListener("scroll", map, { signal })
    v.addEventListener(
      "keydown",
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return
        if (e.key === "+" || e.key === "=") plus.click()
        else if (e.key === "-") out.click()
        else if (e.key === "0") overview.click()
        else return
        e.preventDefault()
      },
      { signal },
    )
    v.addEventListener(
      "wheel",
      (e) => {
        if (!e.altKey) return
        e.preventDefault()
        const b = v.getBoundingClientRect()
        zoom(
          svg().clientWidth * (e.deltaY < 0 ? 1.2 : 1 / 1.2),
          (e.clientX - b.x) / b.width,
          (e.clientY - b.y) / b.height,
        )
      },
      { passive: false, signal },
    )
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
        if (!distance || e.touches.length !== 2) return
        e.preventDefault()
        const next = span(e)
        const b = v.getBoundingClientRect(),
          a = e.touches[0]!,
          z = e.touches[1]!
        zoom(
          (svg().clientWidth * next) / distance,
          ((a.clientX + z.clientX) / 2 - b.x) / b.width,
          ((a.clientY + z.clientY) / 2 - b.y) / b.height,
        )
        distance = next
      },
      { passive: false, signal },
    )
    let drag: { x: number; y: number; left: number; top: number } | undefined
    v.addEventListener(
      "pointerdown",
      (e) => {
        if (
          e.pointerType !== "mouse" ||
          e.button !== 0 ||
          (e.target as Element).closest("[role=button]")
        )
          return
        drag = { x: e.clientX, y: e.clientY, left: v.scrollLeft, top: v.scrollTop }
        v.setPointerCapture(e.pointerId)
        e.preventDefault()
      },
      { signal },
    )
    v.addEventListener(
      "pointermove",
      (e) => {
        if (drag) {
          v.scrollLeft = drag.left + drag.x - e.clientX
          v.scrollTop = drag.top + drag.y - e.clientY
        }
      },
      { signal },
    )
    v.addEventListener(
      "lostpointercapture",
      () => {
        drag = undefined
      },
      { signal },
    )
  }
  function changed() {
    observer.disconnect()
    fitViewport()
    observer.observe(current().viewport)
    observer.observe(svg())
    update()
  }
  changed()
  return {
    bar,
    navigation,
    update,
    changed,
    restore,
    destroy() {
      events.abort()
      observer.disconnect()
      bar.remove()
    },
  }
}
