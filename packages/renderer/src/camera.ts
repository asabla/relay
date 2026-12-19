import { textWidth } from "./layout.js"
import type { View } from "./view.js"

const padding = 24
// Large fits make a single icon fill the screen. Keep enlargement modest.
const largestFit = 1.5
const largestScale = 4
const farScale = 0.7
// Component names are 16 units and links 1.75 units. Far views enlarge them up to these sizes in CSS pixels.
const readableName = 12
const readableLine = 1.1
const largestNameBoost = 3
const largestLineBoost = 2.5
const labelGap = 14
// The detail badge is 22 units wide inside a 32 unit hit circle. Far views keep it about 17 CSS
// pixels wide with a hit circle near 24. The boost stops growing below about 12% zoom.
const badgeSize = 22
const readableBadge = 17
const largestBadgeBoost = 6

interface Bounds {
  left: number
  top: number
  right: number
  bottom: number
}

interface PlacedLabel {
  readonly group: SVGGElement
  readonly x: number
  readonly y: number
  readonly width: number
}

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value))
}

// Names sit below the icons. Neighbors in the same row limit the width. A component below limits the height.
function labelRoom(label: PlacedLabel, labels: readonly PlacedLabel[]) {
  let room = largestNameBoost
  for (const other of labels) {
    const dx = Math.abs(other.x - label.x)
    const dy = other.y - label.y
    if (other === label) {
      continue
    }

    if (Math.abs(dy) < 110) {
      room = Math.min(room, (2 * (dx - labelGap)) / (label.width + other.width))
    } else if (dy > 0 && dx < 110) {
      room = Math.min(room, (dy - 124) / 26)
    }
  }

  return Math.max(1, room)
}

/** Record how much each component name may grow before it meets a neighbor. */
export function measureLabelRoom(view: View) {
  const labels: PlacedLabel[] = []
  for (const group of view.controls.values()) {
    const name = group.hasAttribute("data-node") ? group.querySelector(":scope > text") : null
    if (name) {
      const { e, f } = group.transform.baseVal.getItem(0).matrix
      labels.push({ group, x: e, y: f, width: textWidth(name.textContent ?? "", 16) * 1.08 })
    }
  }

  for (const label of labels) {
    label.group.style.setProperty("--relay-label-room", labelRoom(label, labels).toFixed(2))
  }
}

/** Enlarge names and thin lines when the drawing is far away. The SVG style survives a theme change. */
function applyReadability(view: View, scale: number) {
  const name = clamp(readableName / (16 * scale), 1, largestNameBoost)
  const link = clamp(14 / scale, 16, 22)
  view.svg.style.setProperty("--relay-link-size", link.toFixed(2) + "px")
  const line = clamp(readableLine / (1.75 * scale), 1, largestLineBoost)
  const badge = clamp(readableBadge / (badgeSize * scale), 1, largestBadgeBoost)
  view.svg.style.setProperty("--relay-label-boost", name.toFixed(3))
  view.svg.style.setProperty("--relay-line-boost", line.toFixed(3))
  view.svg.style.setProperty("--relay-badge-boost", badge.toFixed(3))
}

/**
 * On-screen size of an element relative to its layout size. A drill animation scales the viewport
 * for a moment, so measurements inside it are divided by this.
 */
export function visualScale(element: HTMLElement) {
  const width = element.offsetWidth
  const shown = element.getBoundingClientRect().width
  return width && shown ? shown / width : 1
}

/** Position of the drawing inside the scrollable area. Margins center a small drawing. */
export function drawingOffset(view: View) {
  const v = view.viewport
  const outer = v.getBoundingClientRect()
  const inner = view.svg.getBoundingClientRect()
  const visual = visualScale(v)
  return {
    left: (inner.left - outer.left) / visual - v.clientLeft + v.scrollLeft,
    top: (inner.top - outer.top) / visual - v.clientTop + v.scrollTop,
  }
}

/** Zoom and frame the current view. The scale is relative to the drawing size. */
export function createCamera(current: () => View, onChange: () => void) {
  function box(view: View) {
    return view.svg.viewBox.baseVal
  }

  function scale(view = current()) {
    return view.svg.clientWidth / Math.max(1, box(view).width)
  }

  function fitScale(view: View) {
    const v = view.viewport
    const width = Math.max(1, v.clientWidth - 2 * padding) / Math.max(1, box(view).width)
    const height = Math.max(1, v.clientHeight - 2 * padding) / Math.max(1, box(view).height)
    return Math.min(width, height, largestFit)
  }

  function apply(view: View, next: number) {
    const smallest = Math.min(0.25, fitScale(view))
    const value = Math.max(smallest, Math.min(largestScale, next))
    view.root.removeAttribute("data-fit")
    view.svg.style.width = box(view).width * value + "px"
    view.svg.style.setProperty("min-width", "0", "important")
    applyReadability(view, value)
    // Hide component IDs when they would be too small to read. Hover, focus or select shows them.
    view.root.dataset.detailLevel = value < farScale ? "far" : "near"
  }

  /** Scale around an anchor given as a fraction of the viewport. */
  function zoomTo(next: number, ax = 0.5, ay = 0.5) {
    const view = current()
    const { viewport: v, svg } = view
    const before = drawingOffset(view)
    const x = (v.scrollLeft + ax * v.clientWidth - before.left) / Math.max(1, svg.clientWidth)
    const y = (v.scrollTop + ay * v.clientHeight - before.top) / Math.max(1, svg.clientHeight)
    apply(view, next)
    const after = drawingOffset(view)
    v.scrollLeft = after.left + x * svg.clientWidth - ax * v.clientWidth
    v.scrollTop = after.top + y * svg.clientHeight - ay * v.clientHeight
    view.root.removeAttribute("data-auto-frame")
    onChange()
  }

  /** Show the whole diagram. Returns false while the viewport has no size. */
  function frame(view = current()) {
    const v = view.viewport
    if (!v.clientWidth || !v.clientHeight) {
      return false
    }

    apply(view, fitScale(view))
    v.scrollLeft = (v.scrollWidth - v.clientWidth) / 2
    v.scrollTop = (v.scrollHeight - v.clientHeight) / 2
    view.root.dataset.framed = ""
    view.root.dataset.autoFrame = ""
    onChange()
    return true
  }

  function measure(items: Iterable<Element>): Bounds | undefined {
    const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
    for (const item of items) {
      const rect = item.getBoundingClientRect()
      bounds.left = Math.min(bounds.left, rect.left)
      bounds.top = Math.min(bounds.top, rect.top)
      bounds.right = Math.max(bounds.right, rect.right)
      bounds.bottom = Math.max(bounds.bottom, rect.bottom)
    }

    return Number.isFinite(bounds.left) ? bounds : undefined
  }

  /** Frame elements, including bypass bends, labels and parallel links. */
  function frameItems(items: Iterable<Element>) {
    const view = current()
    const { viewport: v, svg } = view
    const frameBox = svg.getBoundingClientRect()
    const bounds = measure(items)
    if (!bounds || !frameBox.width || !v.clientWidth) {
      return
    }

    const now = scale(view) * visualScale(v)
    const width = Math.max(1, bounds.right - bounds.left) / now
    const height = Math.max(1, bounds.bottom - bounds.top) / now
    const next = Math.min(
      (v.clientWidth - 2 * padding) / width,
      (v.clientHeight - 2 * padding) / height,
      largestFit,
    )
    const fx = ((bounds.left + bounds.right) / 2 - frameBox.left) / frameBox.width
    const fy = ((bounds.top + bounds.bottom) / 2 - frameBox.top) / frameBox.height
    apply(view, next)
    const after = drawingOffset(view)
    v.scrollLeft = after.left + fx * svg.clientWidth - v.clientWidth / 2
    v.scrollTop = after.top + fy * svg.clientHeight - v.clientHeight / 2
    view.root.removeAttribute("data-auto-frame")
    onChange()
  }

  return { scale, zoomTo, frame, frameItems }
}

export type Camera = ReturnType<typeof createCamera>

/** Draw components, the selection and the visible region on a small canvas. */
export function drawMinimap(
  view: View,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D | null,
  colors: { grid: string; accent: string; shade: string; trace: string; text: string },
) {
  const v = view.viewport
  const box = view.svg.viewBox.baseVal
  const overflow = v.scrollWidth > v.clientWidth + 1 || v.scrollHeight > v.clientHeight + 1
  const mini = canvas.parentElement!
  mini.hidden = !overflow
  if (!overflow || !ctx) {
    return
  }

  const width = 168
  const height = Math.round(Math.max(48, Math.min(150, (width * box.height) / box.width)))
  if (canvas.width !== width * 2 || canvas.height !== height * 2) {
    canvas.width = width * 2
    canvas.height = height * 2
    canvas.style.width = width + "px"
    canvas.style.height = height + "px"
  }

  const x = canvas.width / box.width
  const y = canvas.height / box.height
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = colors.grid
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (const [id, node] of view.controls) {
    if (node.hasAttribute("data-node")) {
      const m = node.transform.baseVal.getItem(0).matrix
      ctx.fillStyle =
        id === view.selected
          ? colors.accent
          : node.hasAttribute("data-faded")
            ? colors.shade
            : colors.trace
      ctx.fillRect(
        (m.e - box.x - 40) * x,
        (m.f - box.y - 32) * y,
        Math.max(3, 80 * x),
        Math.max(3, 78 * y),
      )
    }
  }

  const svg = view.svg
  const offset = drawingOffset(view)
  const sx = canvas.width / Math.max(1, svg.clientWidth)
  const sy = canvas.height / Math.max(1, svg.clientHeight)
  ctx.strokeStyle = colors.text
  ctx.lineWidth = 3
  ctx.strokeRect(
    (v.scrollLeft - offset.left) * sx + 1,
    (v.scrollTop - offset.top) * sy + 1,
    Math.max(3, v.clientWidth * sx - 2),
    Math.max(3, v.clientHeight * sy - 2),
  )
}

/** Move the viewport so a minimap point becomes its center. */
export function panFromMinimap(view: View, canvas: HTMLCanvasElement, event: MouseEvent) {
  const v = view.viewport
  const svg = view.svg
  const rect = canvas.getBoundingClientRect()
  const fx = event.detail ? (event.clientX - rect.left) / rect.width : 0.5
  const fy = event.detail ? (event.clientY - rect.top) / rect.height : 0.5
  const offset = drawingOffset(view)
  v.scrollLeft = offset.left + fx * svg.clientWidth - v.clientWidth / 2
  v.scrollTop = offset.top + fy * svg.clientHeight - v.clientHeight / 2
  view.root.removeAttribute("data-auto-frame")
}
