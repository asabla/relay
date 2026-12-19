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
  document.querySelector(".brand span").textContent =
    tasks[scenario?.dataset.scenario] ?? tasks.outage
}

const observer = new MutationObserver(guide)
observer.observe(document.querySelector(".switches"), {
  subtree: true,
  attributes: true,
  attributeFilter: ["aria-pressed"],
})
guide()
