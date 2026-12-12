// Use SVG coordinates so a zoom transition cannot move the scroll target.
export function centerSelection(host, destination) {
  const svg = host.querySelector("svg")
  const viewport = svg.parentElement
  const selected = destination
    ? Array.from(svg.querySelectorAll("[data-node]")).find(
        (node) => node.dataset.node === destination,
      )
    : svg.querySelector('[data-node][aria-pressed="true"]')
  if (!selected || viewport.scrollWidth <= viewport.clientWidth) return
  const x = selected.transform.baseVal.getItem(0).matrix.e
  viewport.scrollLeft = (x * svg.clientWidth) / svg.viewBox.baseVal.width - viewport.clientWidth / 2
}

// A burst can start another request on the same connection before its pulse ends.
export function activePulses(host) {
  return host
    .getAnimations({ subtree: true })
    .filter((animation) => animation.effect?.target?.closest("[data-edge]"))
}

export function clearPulses(host) {
  for (const pulse of activePulses(host)) pulse.cancel()
}
