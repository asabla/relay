import { mount } from "@relay/renderer/browser"
import { network, diagrams, nodes, measurement } from "./mission.mjs"
import { simulate } from "./simulation.mjs"
import { centerSelection } from "./viewport.mjs"

const element = (id) => document.getElementById(id)
const labels = new Map(nodes.map((node) => [node.id, node.label]))
const painted = new Map()
const host = element("host")
const selector = element("frame")
const seek = element("seek")
const play = element("play")
const rows = element("rows")
const scenarioButtons = document.querySelectorAll("[data-scenario]")
const pad = (n) => String(n).padStart(2, "0")
let run, scenario, time, state, focus, display, inspected, animation
let updating = false
let pendingPaint

function bindings(diagram) {
  return diagram.nodes.map(({ id }) => ({
    target: id,
    key: id,
    ...measurement(id),
    staleAfterMs: 86_400_000,
  }))
}

function current() {
  return diagrams.find((d) => d.id === display.diagramId)
}

function choose(id) {
  const target = current().edges.find((edge) => edge.id === id)?.to ?? id
  inspected = focus.findLast((s) => s.key === target)
  showEvidence()
}

function mountMap() {
  painted.clear()
  display = mount(host, network, {
    bindings: bindings(network),
    details: diagrams.slice(1).map((diagram) => ({ diagram, bindings: bindings(diagram) })),
    onSelect(id) {
      if (updating) return
      pause()
      choose(id)
    },
    onNavigate() {
      markActive()
      if (updating) return
      pause()
      const key =
        current() === network
          ? null
          : current().nodes.find((n) => state.visible.some((s) => s.key === n.id && s.end > time))
              ?.id
      const target = key ?? display.selected ?? current().nodes[0].id
      display.select(target)
      choose(target)
      if (current() !== network) centerSelection(host)
    },
  })
}

function markActive() {
  const active = new Set(state.visible.filter((s) => s.end > time).map((s) => s.key))
  for (const node of host.querySelectorAll("[data-node]")) {
    node.toggleAttribute("data-active", active.has(node.dataset.node))
  }
}

function inspectSpan(record) {
  pause()
  updating = true
  if (!current().nodes.some((n) => n.id === record.key)) {
    display.back()
    const detail = diagrams.slice(1).find((d) => d.nodes.some((n) => n.id === record.key))
    if (detail) display.open(network.nodes.find((n) => n.detail === detail.id).id)
  }
  display.select(record.key)
  updating = false
  centerSelection(host)
  selector.value = String(record.frame)
  traceTime()
  inspected = record
  showEvidence()
}

function showEvidence() {
  for (const row of rows.children)
    row.setAttribute("aria-pressed", row.dataset.id === inspected?.spanId)
  const record = inspected
  const ended = record && record.end <= time
  const log = ended ? record.log : undefined
  element("operation").textContent = record
    ? labels.get(record.key) + " · " + record.name
    : "No span at this point"
  element("span").textContent = record ? "SPAN   " + record.spanId : ""
  const parent = focus.find((s) => s.spanId === record?.parentSpanId)
  element("parent").textContent = record ? "PARENT " + (record.parentSpanId ?? "Root") : ""
  element("parent").disabled = !parent
  element("parent").onclick = parent ? () => inspectSpan(parent) : null
  element("log").textContent = log
    ? log.severity + " · " + log.message
    : record
      ? "In progress"
      : "Select another operation or advance the timeline."
  element("log").dataset.severity = log?.severity ?? ""
  element("log").classList.toggle("warn", !!log && log.severity !== "INFO")
}

function traceTime() {
  const pinned = !!selector.value
  const info = element("trace-time")
  const start = (focus[0].start / 1000).toFixed(3)
  const label = `${pinned ? "Pinned" : "Following"} · Started T+${start} s`
  if (info.textContent !== label) {
    info.textContent = label
    info.classList.toggle("pinned", pinned)
  }
}

// Reuse attempt buttons so playback preserves keyboard focus.
function waterfall() {
  const start = focus[0].start
  const scale = Math.max(
    200,
    Math.ceil((Math.min(time, Math.max(...focus.map((s) => s.end))) - start) / 100) * 100,
  )
  element("scale").textContent = "0 – " + scale
  element("trace").textContent = focus[0].traceId
  traceTime()
  if (rows.dataset.trace !== focus[0].traceId) {
    rows.replaceChildren()
    rows.dataset.trace = focus[0].traceId
  }
  while (rows.childElementCount > focus.length) rows.lastChild.remove()
  focus.forEach((s, i) => {
    let row = rows.children[i]
    if (!row) {
      row = document.createElement("button")
      row.dataset.id = s.spanId
      row.innerHTML = "<span></span><i><b></b></i><span></span>"
      row.firstChild.textContent = labels.get(s.key)
      row.dataset.key = s.key
      row.onclick = () => inspectSpan(s)
      rows.append(row)
    }
    const running = s.end > time
    const elapsed = Math.min(time, s.end) - s.start
    const bar = row.querySelector("b")
    bar.style.marginLeft = ((s.start - start) / scale) * 100 + "%"
    bar.style.width = (elapsed / scale) * 100 + "%"
    row.lastChild.textContent = elapsed
    row.classList.toggle("running", running)
    row.classList.toggle("fault", !running && s.log.severity === "ERROR")
    row.classList.toggle("warn", running ? elapsed > 200 : s.log.severity !== "INFO")
    row.title = running ? "In progress" : s.log.message
    row.setAttribute("aria-label", labels.get(s.key) + " · " + elapsed + " ms · " + row.title)
  })
  showEvidence()
}

function status() {
  if (state.latest.get("orbit").value >= 400) {
    return ["API outage", "Orbit API returned 503. The resolver will retry while new frames queue."]
  }
  if (state.visible.some((s) => s.key === "east" && s.end > time && time - s.start > 200)) {
    return [
      "Slow worker",
      "Worker B is delaying the merge. Open Processor to inspect both workers.",
    ]
  }
  if (state.waiting) {
    return ["Draining", "Processing has resumed. Waiting frames leave the queue in arrival order."]
  }
  if (time === run.finish) {
    return [
      scenario === "nominal" ? "Nominal" : "Recovered",
      "All seven frames are indexed. Restart to replay the sequence.",
    ]
  }
  return ["Nominal", "Select a service or a trace row to inspect the request."]
}

function readings() {
  const [phase, narrative] = status()
  element("phase").textContent = phase
  element("phase").classList.toggle("warn", phase !== "Nominal" && phase !== "Recovered")
  element("narrative").textContent = narrative
  element("count").textContent = pad(state.delivered) + " / " + pad(run.batchCount)
  element("progress").style.setProperty(
    "--complete",
    (100 * state.delivered) / run.batchCount + "%",
  )
  element("depth").textContent = pad(state.waiting) + " jobs"
  element("depth").classList.toggle("warn", state.waiting > 1)
  element("retries").textContent = pad(state.retries)
  element("clock").textContent = "T+" + (time / 1000).toFixed(3) + " s"
}

// Deliver a changed measurement once. Two input events can share a millisecond,
// so retry on the next tick if the renderer rejected a duplicate timestamp.
function paintMeasurements(allowRetry = true) {
  clearTimeout(pendingPaint)
  const observedAt = Date.now()
  let retry = false
  for (const { key, value, unit } of state.latest.values()) {
    if (painted.get(key) === value) continue
    if (display.update({ key, value, unit, observedAt })) painted.set(key, value)
    else retry = true
  }
  if (retry && allowRetry) pendingPaint = setTimeout(() => paintMeasurements(false), 4)
}

function draw(next, animate = false) {
  const previous = time
  time = next
  state = run.stateAt(time)
  seek.value = time
  element("step").disabled = time === run.finish
  const frame = Number(selector.value) || state.frame
  focus = state.visible.filter((s) => s.frame === frame)
  const lastFrame = Math.max(...state.visible.map((s) => s.frame))
  for (const option of selector.options) option.disabled = Number(option.value) > lastFrame
  if (!focus.length) {
    selector.value = ""
    focus = state.visible.filter((s) => s.frame === state.frame)
  }
  selector.options[0].textContent = "Follow · " + pad(state.frame)
  // Replaying older offsets delivers a new snapshot to the live renderer.
  paintMeasurements()
  if (animate) {
    for (const s of state.visible) {
      if (s.start <= previous || s.start > time) continue
      for (const edge of current().edges) if (edge.to === s.key) display.pulse(edge.id)
    }
  }
  markActive()
  readings()
  if (!focus.includes(inspected) || (animate && !selector.value)) {
    const target = current().edges.find((e) => e.id === display.selected)?.to ?? display.selected
    inspected = target ? focus.findLast((s) => s.key === target) : focus.at(-1)
  }
  waterfall()
}

function pause() {
  cancelAnimationFrame(animation)
  animation = undefined
  play.textContent = "Play"
}

function jump(next) {
  pause()
  if (!selector.value) inspected = undefined
  draw(next)
}

function load(next) {
  pause()
  scenario = next
  for (const button of scenarioButtons)
    button.setAttribute("aria-pressed", button.dataset.scenario === next)
  run = simulate(next)
  selector.replaceChildren(new Option("Follow", ""))
  for (let i = 1; i <= run.batchCount; i++) selector.add(new Option("Frame " + pad(i), String(i)))
  element("progress").style.setProperty("--frames", run.batchCount)
  seek.min = run.baseline
  seek.max = run.finish
  element("cue").hidden = scenario === "nominal"
  mountMap()
  jump(run.incident)
  display.select(scenario === "outage" ? "orbit" : "processor")
  centerSelection(host)
}

for (const button of scenarioButtons) button.onclick = () => load(button.dataset.scenario)
selector.onchange = () => jump(time)
seek.oninput = () => jump(Number(seek.value))
element("restart").onclick = () => jump(run.baseline)
element("cue").onclick = () => jump(run.incident)
element("end").onclick = () => jump(run.finish)
element("step").onclick = () => {
  pause()
  draw(run.steps.find((t) => t > time) ?? run.finish, true)
}
play.onclick = () => {
  if (animation !== undefined) return pause()
  if (time === run.finish) jump(run.baseline)
  const start = performance.now()
  const offset = time
  play.textContent = "Pause"
  function tick(now) {
    const next = Math.min(run.finish, offset + Math.floor((now - start) / 10))
    if (next >= time + 3 || next === run.finish) draw(next, true)
    if (time >= run.finish) return pause()
    animation = requestAnimationFrame(tick)
  }
  animation = requestAnimationFrame(tick)
}
load("outage")
