import { startStation } from "../packages/renderer/examples/interactive.mjs"
export function startTour() {
  const toggle = document.getElementById("inspect")
  const host = document.getElementById("host")

  function inspect(open) {
    toggle.setAttribute("aria-expanded", String(open))
    toggle.textContent = open ? "Hide details" : "Inspect"
  }

  function reveal(event) {
    if (event.target.closest("[data-node],[data-edge],select,[data-scenario]")) {
      inspect(true)
    }
  }

  document.addEventListener("click", reveal)
  host.addEventListener("change", reveal)
  host.addEventListener("keydown", (event) => {
    if (["Enter", " "].includes(event.key)) {
      reveal(event)
    }
  })
  toggle.onclick = () => inspect(toggle.getAttribute("aria-expanded") !== "true")

  function showView() {
    inspect(location.hash === "#manual" || location.hash === "#decoder")
  }

  window.addEventListener("hashchange", showView)
  startStation()
  showView()
}
