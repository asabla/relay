import { mount } from "@relay/renderer/browser"
const project = JSON.parse(document.querySelector("#project").textContent)
document.title = project.title
mount(document.querySelector("main"), project, {
  theme: project.theme,
  showNavigator: true,
  details: project.details.map((diagram) => ({ diagram })),
})
