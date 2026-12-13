import { mount } from "@relay/renderer/browser"
const project = JSON.parse(document.querySelector("#project").textContent)
document.title = project.title
const display = mount(document.querySelector("main"), project, {
  theme: project.theme,
  explorer: "links",
  showNavigator: true,
  details: project.details.map((diagram) => ({ diagram })),
})
if (project.target !== undefined && !location.hash.startsWith("#relay=")) {
  display.select(project.target)
  display.center()
}
