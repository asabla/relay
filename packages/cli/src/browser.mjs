import { mount } from "@relay/renderer/browser"
const main = document.querySelector("main")
const project = JSON.parse(document.querySelector("#project").textContent)
document.title = project.title
// Without a theme option, the export follows the system until the reader picks a theme.
const display = mount(main, project, {
  ...(project.chosenTheme ? { theme: project.chosenTheme } : {}),
  explorer: "links",
  layer: project.layer,
  inspector: project.inspector,
  showNavigator: true,
  themeToggle: true,
  details: project.details.map((diagram) => ({ diagram })),
})
if (project.target !== undefined && !location.hash.startsWith("#relay=")) {
  display.select(project.target)
  display.center()
}

// The map fills the window below the header, even when the header wraps.
// A theme change replaces the header, so observe the new one.
const headerSize = new ResizeObserver(([entry]) => {
  main.style.setProperty("--relay-header-height", entry.target.offsetHeight + "px")
})

function observeHeader() {
  const header = main.querySelector("[data-header]")
  if (header) {
    headerSize.disconnect()
    headerSize.observe(header)
  }
}

new MutationObserver(observeHeader).observe(main, { childList: true })
observeHeader()
