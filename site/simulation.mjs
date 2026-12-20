import "../packages/renderer/examples/console.mjs"

// The same cues are available in the event menu and on the timeline.
const tasks = {
  nominal: "Compare the two tile spans at Parallel tiles. Check when the index updates.",
  slow: "Choose Tile B late. Compare both workers and check how many jobs are waiting.",
  outage:
    "Choose HTTP 503. Inspect the first Orbit error, then compare its retry delay with the next attempt.",
  burst: "Compare Burst and Backlog. Check the queue depth as the workers drain it.",
  cascade:
    "Follow the failed Orbit request through Surge and Tile B late. Check when the queue drains.",
}

function guide() {
  const scenario = document.querySelector("[data-scenario][aria-pressed=true]")
  document.getElementById("scenario-title").textContent = scenario?.textContent ?? "API outage"
  document.querySelector("#task").textContent = tasks[scenario?.dataset.scenario] ?? tasks.outage
}

const observer = new MutationObserver(guide)
observer.observe(document.querySelector("[aria-label=Scenario]"), {
  subtree: true,
  attributes: true,
  attributeFilter: ["aria-pressed"],
})
guide()

// Scrolling to a trace must not replace the simulator's replay fragment.
for (const link of document.querySelectorAll('a[href^="#"]:not(.skip)')) {
  link.onclick = (event) => {
    event.preventDefault()
    const section = document.querySelector(link.hash)
    section.tabIndex = -1
    section.focus({ preventScroll: true })
    section.scrollIntoView()
  }
}
