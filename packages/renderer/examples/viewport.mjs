// Use SVG coordinates so a zoom transition cannot move the scroll target.
export function centerSelection(host) {
  const svg = host.querySelector("svg")
  const viewport = svg.parentElement
  const selected = svg.querySelector('[data-node][aria-pressed="true"]')
  if (!selected || viewport.scrollWidth <= viewport.clientWidth) return
  const x = selected.transform.baseVal.getItem(0).matrix.e
  viewport.scrollLeft = (x * svg.clientWidth) / svg.viewBox.baseVal.width - viewport.clientWidth / 2
}
