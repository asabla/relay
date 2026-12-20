const el = (id) => document.getElementById(id)

export function tools(show) {
  const button = el("show-tools")
  button.hidden = false
  button.setAttribute("aria-expanded", String(show))
  button.textContent = show ? "Hide tools" : "Tools"
  el("drawing").toggleAttribute("data-simple", !show)
}

export function setupTools() {
  tools(false)
  const button = el("show-tools")
  button.onclick = () => tools(button.getAttribute("aria-expanded") !== "true")
  // The explorer focuses these controls synchronously. Reveal them before its handlers run.
  el("drawing").addEventListener(
    "keydown",
    (event) => {
      if (
        event.target.closest("[data-viewport]") &&
        ["?", "/"].includes(event.key) &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        tools(true)
      }
    },
    true,
  )
  el("drawing").addEventListener(
    "click",
    (event) => {
      if (event.target.closest("[data-summary] button:not([aria-label])")) {
        tools(true)
      }
    },
    true,
  )
}
