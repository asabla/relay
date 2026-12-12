import { mount } from "@relay/renderer/browser"
import { network, diagrams, nodes, measurement } from "./mission.mjs"
import { simulate } from "./simulation.mjs"
import { centerSelection, clearPulses, activePulses } from "./viewport.mjs"

const element = (id) => document.getElementById(id)
const labels = new Map(nodes.map((node) => [node.id, node.label]))
const painted = new Map()
const host = element("host")
const selector = element("frame")
const seek = element("seek")
const play = element("play")
const pauseButton = element("pause")
const speed = element("speed")
const cues = element("cues")
const rows = element("rows")
const scenarioButtons = document.querySelectorAll("[data-scenario]")
const pad = (n) => String(n).padStart(2, "0")
let run, scenario, time, state, focus, display, inspected, animation
let updating = false
let pendingPaint
let cycle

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
      choose(id)
    },
    onNavigate() {
      markActive()
      if (updating) return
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
  if (scenario === "cascade" && state.latest.get("orbit").value >= 400 && state.waiting) {
    return [
      "Cascade",
      "Orbit lookup failed during a burst. Receipts continue while processing is blocked.",
    ]
  }
  if (state.latest.get("orbit").value >= 400) {
    return ["API outage", "Orbit API returned 503. The resolver will retry while new frames queue."]
  }
  if (state.visible.some((s) => s.key === "east" && s.end > time && time - s.start > 200)) {
    return [
      "Slow worker",
      "Worker B is delaying the merge. Open Processor to inspect both workers.",
    ]
  }
  if (scenario === "burst" && state.waiting && time <= run.incident) {
    return [
      "Traffic burst",
      "Frames arrive every 32 ms. The processor needs 67 ms to process each frame.",
    ]
  }
  if (state.waiting) {
    return ["Draining", "Processing has resumed. Waiting frames leave the queue in arrival order."]
  }
  if (time === run.finish) {
    return [
      scenario === "nominal" ? "Nominal" : "Recovered",
      `All ${run.batchCount} frames are indexed. The queue is empty.`,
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
  element("depth").textContent = pad(state.waiting) + (state.waiting === 1 ? " job" : " jobs")
  element("depth").classList.toggle("warn", state.waiting > 1)
  element("retries").textContent = pad(state.retries)
  element("cycle").textContent = "Cycle " + pad(cycle)
  const active = run.cues.findLastIndex((cue) => cue.at <= time)
  for (const [i, button] of Array.from(cues.children).entries()) {
    if (i === active) button.setAttribute("aria-current", "step")
    else button.removeAttribute("aria-current")
  }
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
    let busy
    for (const s of state.visible) {
      if (s.start <= previous || s.start > time) continue
      busy ??= new Set(
        activePulses(host).map((pulse) => pulse.effect.target.closest("[data-edge]").dataset.edge),
      )
      for (const edge of current().edges) {
        if (edge.to !== s.key || busy.has(edge.id)) continue
        display.pulse(edge.id)
        busy.add(edge.id)
      }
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
  clearPulses(host)
  cancelAnimationFrame(animation)
  animation = undefined
  play.disabled = false
  if (document.activeElement === pauseButton) play.focus({ preventScroll: true })
  pauseButton.disabled = true
}

function jump(next) {
  pause()
  if (!selector.value) inspected = undefined
  draw(next)
}

function showCues() {
  cues.replaceChildren(
    ...run.cues.map(({ label, at, target }) => {
      const button = document.createElement("button")
      const stamp = document.createElement("span")
      stamp.textContent = "T+" + (at / 1000).toFixed(3)
      button.append(stamp, label)
      button.onclick = () => {
        if (at === run.finish && selector.value) return jump(at)
        pause()
        selector.value = ""
        if (current() !== network) display.back()
        draw(at)
        display.select(target)
        choose(target)
        centerSelection(host)
        button.focus({ preventScroll: true })
      }
      return button
    }),
  )
}

function load(next) {
  const running = animation !== undefined
  pause()
  cycle = 1
  scenario = next
  for (const button of scenarioButtons)
    button.setAttribute("aria-pressed", button.dataset.scenario === next)
  run = simulate(next)
  selector.replaceChildren(new Option("Follow", ""))
  for (let i = 1; i <= run.batchCount; i++) selector.add(new Option("Frame " + pad(i), String(i)))
  element("progress").style.setProperty("--frames", run.batchCount)
  seek.min = run.baseline
  seek.max = run.finish
  showCues()
  mountMap()
  draw(run.incident)
  display.select(run.cues.find((cue) => cue.at === run.incident).target)
  centerSelection(host)
  if (running) start()
}

// Reuse the finite OTLP recording. A new cycle cannot expose the previous
// cycle's pinned span or completion log before that operation starts.
function nextCycle(count = 1, offset = 0) {
  clearPulses(host)
  cycle += count
  selector.value = ""
  inspected = undefined
  draw(run.baseline + offset)
}

function start() {
  if (animation !== undefined) return
  if (time === run.finish) nextCycle()
  pauseButton.disabled = false
  if (document.activeElement === play) pauseButton.focus({ preventScroll: true })
  play.disabled = true
  let last = performance.now()
  let offset = time - run.baseline
  function tick(now) {
    offset += Math.max(0, now - last) * Number(speed.value)
    last = now
    if (offset >= run.cycleDuration) {
      // A background tab may skip multiple cycles between animation frames.
      const cycles = Math.floor(offset / run.cycleDuration)
      offset %= run.cycleDuration
      nextCycle(cycles, Math.min(Math.floor(offset), run.finish - run.baseline))
    } else {
      const next = Math.min(run.finish, run.baseline + Math.floor(offset))
      if (next >= time + 3 || (next === run.finish && time < run.finish)) draw(next, true)
    }
    animation = requestAnimationFrame(tick)
  }
  animation = requestAnimationFrame(tick)
}

for (const button of scenarioButtons) button.onclick = () => load(button.dataset.scenario)
selector.onchange = () => draw(time)
seek.oninput = () => jump(Number(seek.value))
element("step").onclick = () => {
  pause()
  if (time === run.finish) return nextCycle()
  const next = run.steps.find((t) => t > time)
  draw(next, true)
}
play.onclick = start
pauseButton.onclick = pause
load("outage")
