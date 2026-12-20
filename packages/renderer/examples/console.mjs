import { mount } from "@relay/renderer/browser"
import { network, diagrams, nodes, measurement } from "./mission.mjs"
import { scenarios, simulate, spanSeverity } from "./simulation.mjs"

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
const scenarioPicker = element("scenario")
const eventPicker = element("event")
const issues = element("issues")
const logTime = element("log-time")
const copyReplay = element("copy-replay")
const replayUrl = element("replay-url")
const copyStatus = element("copy-status")
const scenarioButtons = document.querySelectorAll("[data-scenario]")
const pad = (n) => String(n).padStart(2, "0")
const timestamp = (at) => "T+" + (at / 1000).toFixed(3) + " s"
let run, scenario, time, state, focus, display, inspected, animation
let updating = false
let copied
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
    theme: host.dataset.theme ?? "mission-control",
    manualTelemetry: true,
    bindings: bindings(network),
    details: diagrams.slice(1).map((diagram) => ({ diagram, bindings: bindings(diagram) })),
    showNavigator: true,
    onSelect(id) {
      if (updating) {
        return
      }

      pause()
      choose(id)
    },
    onNavigate() {
      markActive()
      if (updating) {
        return
      }

      pause()
      const key =
        current() === network
          ? null
          : current().nodes.find((n) => state.visible.some((s) => s.key === n.id && s.end > time))
              ?.id
      const target = key ?? display.selected ?? current().nodes[0].id
      display.select(target)
      choose(target)
      if (current() !== network) {
        display.center()
      }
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
  selector.value = String(record.frame)
  if (focus[0].frame !== record.frame) {
    draw(time)
  }

  const control = document.activeElement
  updating = true
  if (!current().nodes.some((n) => n.id === record.key)) {
    display.back()
    const detail = diagrams.slice(1).find((d) => d.nodes.some((n) => n.id === record.key))
    if (detail) {
      display.open(network.nodes.find((n) => n.detail === detail.id).id)
    }
  }

  display.select(record.key)
  updating = false
  display.center()
  control?.focus({ preventScroll: true })
  traceTime()
  inspected = record
  showEvidence()
}

// The renderer timestamps delivery against the local clock. In a replay the
// meaningful time is the offset of the latest measurement, even on rewind.
function showSampleTime() {
  const sample = state.latest.get(display.selected)
  if (!sample || painted.get(sample.key) !== sample.value) {
    return
  }

  const stamp = host.querySelector("[data-source] time")
  if (!stamp) {
    return
  }

  const label = "Latest sample " + timestamp(sample.at)
  if (stamp.textContent === label) {
    return
  }

  stamp.dateTime = "PT" + sample.at / 1000 + "S"
  stamp.title = label
  stamp.textContent = label
}

function clearStaleReplay(record) {
  if (copied && (copied.record !== record || copied.time !== time)) {
    copied = undefined
    copyStatus.textContent = ""
    replayUrl.hidden = true
    replayUrl.value = ""
  }
}

function showEvidence() {
  showSampleTime()
  syncSelectedRow()

  const record = inspected
  clearStaleReplay(record)

  const ended = record && record.end <= time
  const log = ended ? record.log : undefined
  element("operation").textContent = record ? operationLabel(record) : "No span at this point"
  element("duration").textContent = record ? Math.min(time, record.end) - record.start + " ms" : ""
  element("span").textContent = record ? record.name + " · Span " + record.spanId : ""
  logTime.hidden = !ended || record.end < run.baseline
  if (!logTime.hidden) {
    logTime.textContent = timestamp(record.end)
    logTime.setAttribute("aria-label", "Show map at log time " + logTime.textContent)
  }

  copyReplay.hidden = !record
  showParent(record)

  element("log").textContent = log
    ? log.severity + " · " + log.message
    : record
      ? "In progress"
      : "Select another operation or advance the timeline."
  element("log").dataset.severity = log?.severity ?? ""
  element("log").classList.toggle("warn", !!record && spanSeverity(record, time) !== "INFO")
}

function traceTime() {
  const pinned = !!selector.value
  const info = element("trace-time")
  const label = `${pinned ? "Pinned" : "Following"} · Started ${timestamp(focus[0].start)}`
  if (info.textContent !== label) {
    info.textContent = label
    info.classList.toggle("pinned", pinned)
  }
}

// Only count calls that have started. Later retries must stay hidden on rewind.
function operationLabel(record) {
  const name = labels.get(record.key)
  if (record.key !== "orbit") {
    return name
  }

  const attempt = state.visible.filter(
    (s) => s.frame === record.frame && s.key === record.key && s.start <= record.start,
  ).length
  return name + " #" + attempt
}

// Only rebuild when the set changes. Replacing the options on each animation
// frame can dismiss a native picker while someone is using it.
function showIssues() {
  const signature = state.issues.map((s) => s.spanId).join(",")
  if (issues.dataset.spans === signature) {
    return
  }

  issues.dataset.spans = signature
  const count = state.issues.length
  issues.parentElement.hidden = !count
  const prompt = new Option(count === 1 ? "1 issue" : count + " issues", "")
  element("issue-count").textContent = prompt.textContent
  prompt.disabled = true
  issues.replaceChildren(prompt)
  const errors = document.createElement("optgroup")
  errors.label = "Errors"
  const queued = document.createElement("optgroup")
  queued.label = "Queue waits · over 200 ms"
  const slow = document.createElement("optgroup")
  slow.label = "Slow spans · over 200 ms"
  for (const record of state.issues) {
    const group =
      spanSeverity(record, time) === "ERROR" ? errors : record.key === "queue" ? queued : slow
    group.append(
      new Option("Frame " + pad(record.frame) + " · " + operationLabel(record), record.spanId),
    )
  }

  issues.classList.toggle("fault", !!errors.childElementCount)
  for (const group of [errors, slow, queued]) {
    if (group.childElementCount) {
      issues.append(group)
    }
  }

  issues.selectedIndex = 0
}

// Reuse attempt buttons so playback preserves keyboard focus.
function waterfall() {
  const start = focus[0].start
  const scale = Math.max(
    200,
    Math.ceil((Math.min(time, Math.max(...focus.map((s) => s.end))) - start) / 100) * 100,
  )
  element("scale").textContent = "0 – " + scale
  traceTime()
  if (rows.dataset.trace !== focus[0].traceId) {
    element("trace").textContent = focus[0].traceId
    rows.replaceChildren()
    rows.scrollTop = 0
    rows.dataset.trace = focus[0].traceId
  }

  while (rows.childElementCount > focus.length) {
    rows.lastChild.remove()
  }

  focus.forEach((s, i) => {
    let row = rows.children[i]
    if (!row) {
      row = document.createElement("button")
      row.dataset.id = s.spanId
      row.innerHTML = "<span></span> <i><b></b></i> <span></span>"
      row.firstChild.textContent = operationLabel(s)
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
    const severity = spanSeverity(s, time)
    row.classList.toggle("fault", severity === "ERROR")
    row.classList.toggle("warn", severity !== "INFO")
    row.title = running ? "In progress" : s.log.message
    row.setAttribute(
      "aria-label",
      row.firstChild.textContent + " " + elapsed + " ms · " + row.title,
    )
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

  if (state.issues.some((s) => s.key === "east" && s.end > time)) {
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
    if (i === active) {
      button.setAttribute("aria-current", "step")
    } else {
      button.removeAttribute("aria-current")
    }
  }

  const clock = timestamp(time)
  element("clock").textContent = clock
  seek.setAttribute("aria-valuetext", clock)
  // Between events the current stage remains a valid destination.
  const cue = run.cues[active]
  if (eventPicker.options[0].textContent !== cue.label) {
    eventPicker.options[0].textContent = cue.label
  }

  eventPicker.selectedIndex = cue.at === time ? active + 1 : 0
}

// Deliver a changed measurement once. Two input events can share a millisecond,
// so retry on the next tick if the renderer rejected a duplicate timestamp.
function paintMeasurements(allowRetry = true) {
  clearTimeout(pendingPaint)
  const observedAt = Date.now()
  let retry = false
  for (const { key, value, unit } of state.latest.values()) {
    if (painted.get(key) === value) {
      continue
    }

    if (display.update({ key, value, unit, observedAt })) {
      painted.set(key, value)
    } else {
      retry = true
    }
  }

  if (!allowRetry) {
    showSampleTime()
  }

  if (retry && allowRetry) {
    pendingPaint = setTimeout(() => paintMeasurements(false), 4)
  }
}

function draw(next, animate = false) {
  const previous = time
  time = next
  state = run.stateAt(time)
  seek.value = time
  selectFrame()

  // Replaying older offsets delivers a new snapshot to the live renderer.
  paintMeasurements()
  if (animate) {
    for (const s of state.visible) {
      if (s.start <= previous || s.start > time) {
        continue
      }

      for (const edge of current().edges) {
        if (edge.to === s.key) {
          display.pulse(edge.id)
        }
      }
    }
  }

  markActive()
  readings()
  showIssues()
  if (!focus.includes(inspected) || (animate && !selector.value)) {
    const target = current().edges.find((e) => e.id === display.selected)?.to ?? display.selected
    inspected = target ? focus.findLast((s) => s.key === target) : focus.at(-1)
  }

  waterfall()
}

function pause() {
  display?.clearPulses()
  cancelAnimationFrame(animation)
  animation = undefined
  play.disabled = false
  if (document.activeElement === pauseButton) {
    play.focus({ preventScroll: true })
  }

  pauseButton.disabled = true
}

function jump(next) {
  pause()
  if (!selector.value) {
    inspected = undefined
  }

  draw(next)
}

function jumpToEvent({ at, target }, control) {
  if (at === run.finish && selector.value) {
    return jump(at)
  }

  pause()
  selector.value = ""
  if (current() !== network) {
    display.back()
  }

  draw(at)
  display.select(target)
  choose(target)
  display.center()
  control.focus({ preventScroll: true })
}

function showCues() {
  eventPicker.replaceChildren(new Option("", ""))
  eventPicker.options[0].disabled = true
  eventPicker.options[0].hidden = true
  cues.replaceChildren(
    ...run.cues.map((cue) => {
      const button = document.createElement("button")
      const stamp = document.createElement("span")
      stamp.textContent = "T+" + (cue.at / 1000).toFixed(3)
      button.append(stamp, cue.label)
      eventPicker.add(new Option(cue.label, String(cue.at)))
      button.onclick = () => jumpToEvent(cue, button)
      return button
    }),
  )
}

function load(next, replay) {
  const running = animation !== undefined
  pause()
  cycle = 1
  scenario = next
  scenarioPicker.value = next
  for (const button of scenarioButtons) {
    button.setAttribute("aria-pressed", button.dataset.scenario === next)
  }

  run = simulate(next)
  issues.removeAttribute("data-spans")
  rows.removeAttribute("data-trace")
  selector.replaceChildren(new Option("Follow", ""))
  for (let i = 1; i <= run.batchCount; i++) {
    selector.add(new Option("Frame " + pad(i), String(i)))
  }

  element("progress").style.setProperty("--frames", run.batchCount)
  seek.min = run.baseline
  seek.max = run.finish
  showCues()
  mountMap()
  const at = Number(replay?.get("at"))
  if (Number.isInteger(at) && at >= run.baseline && at <= run.finish) {
    const record = run.records.find((s) => s.spanId === replay.get("span") && s.start <= at)
    if (record) {
      selector.value = String(record.frame)
      draw(at)
      inspectSpan(record)
      return
    }
  }

  draw(run.incident)
  display.select(run.cues.find((cue) => cue.at === run.incident).target)
  display.center()
  if (running) {
    start()
  }
}

// Reuse the finite OTLP recording. A new cycle cannot expose the previous
// cycle's pinned span or completion log before that operation starts.
function nextCycle(count = 1, offset = 0) {
  display?.clearPulses()
  cycle += count
  selector.value = ""
  inspected = undefined
  draw(run.baseline + offset)
}

function start() {
  if (animation !== undefined) {
    return
  }

  if (time === run.finish) {
    nextCycle()
  }

  pauseButton.disabled = false
  if (document.activeElement === play) {
    pauseButton.focus({ preventScroll: true })
  }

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
      if (next >= time + 3 || (next === run.finish && time < run.finish)) {
        draw(next, true)
      }
    }

    animation = requestAnimationFrame(tick)
  }

  animation = requestAnimationFrame(tick)
}

for (const button of scenarioButtons) {
  scenarioPicker.add(new Option(button.textContent, button.dataset.scenario))
  button.onclick = () => load(button.dataset.scenario)
}

scenarioPicker.onchange = () => load(scenarioPicker.value)
eventPicker.onchange = () => {
  const cue = run.cues[eventPicker.selectedIndex - 1]
  if (cue) {
    jumpToEvent(cue, eventPicker)
  }
}

issues.onpointerdown = pause
issues.onkeydown = (event) => {
  if (event.key !== "Tab") {
    pause()
  }
}

// Service navigation temporarily transfers focus to the diagram path.
issues.onblur = () => {
  if (!updating) {
    issues.selectedIndex = 0
  }
}

issues.onchange = () => {
  const record = state.issues.find((s) => s.spanId === issues.value)
  if (record) {
    inspectSpan(record)
  }
}

logTime.onclick = () => {
  inspectSpan(inspected)
  jump(inspected.end)
  showMap()
}

selector.onchange = () => {
  pause()
  draw(time)
}

seek.oninput = () => jump(Number(seek.value))
element("step").onclick = () => {
  pause()
  if (time === run.finish) {
    return nextCycle()
  }

  const next = run.steps.find((t) => t > time)
  draw(next, true)
}

play.onclick = start
pauseButton.onclick = pause

function showMap() {
  display.center()
  const target =
    host.querySelector('[aria-pressed="true"][data-node], [aria-pressed="true"][data-edge]') ??
    host.querySelector("select")
  target.focus({ preventScroll: true })
  host.scrollIntoView({ block: "nearest" })
  const box = target.getBoundingClientRect()
  if (box.top < 0 || box.bottom > innerHeight) {
    target.scrollIntoView({ block: "center", inline: "nearest" })
  }
}

element("to-map").onclick = showMap
element("to-trace").onclick = () => {
  pause()
  const control = issues.parentElement.hidden ? selector : issues
  control.focus({ preventScroll: true })
  control.closest("aside").scrollIntoView({ block: "start" })
}

copyReplay.onclick = async () => {
  pause()
  const request = { record: inspected, time }
  copied = request
  replayUrl.hidden = true
  const url = new URL(location.pathname, location.origin)
  url.hash = new URLSearchParams({ scenario, at: time, span: inspected.spanId })
  try {
    await navigator.clipboard.writeText(url.href)
    if (copied === request) {
      copyStatus.textContent = "Copied"
    }
  } catch {
    if (copied !== request) {
      return
    }

    replayUrl.value = url.href
    replayUrl.hidden = false
    replayUrl.select()
    copyStatus.textContent = "Selected"
  }
}

function openReplay() {
  pause()
  const params = new URLSearchParams(location.hash.slice(1))
  const name = params.get("scenario")
  if (scenarios.includes(name)) {
    load(name, params)
  } else {
    load("outage")
    const view = params.get("view")
    if (network.nodes.some((node) => node.id === view && node.detail)) {
      display.open(view)
    }
  }
}

window.addEventListener("hashchange", openReplay)
openReplay()

function syncSelectedRow() {
  for (const row of rows.children) {
    const selected = row.dataset.id === inspected?.spanId
    if (row.getAttribute("aria-pressed") === String(selected)) {
      continue
    }

    row.setAttribute("aria-pressed", selected)
    // Keep the selected operation in the waterfall without scrolling the page.
    if (selected && rows.scrollHeight > rows.clientHeight) {
      const top = row.offsetTop
      if (top < rows.scrollTop) {
        rows.scrollTop = top
      } else if (top + row.offsetHeight > rows.scrollTop + rows.clientHeight) {
        rows.scrollTop = top + row.offsetHeight - rows.clientHeight
      }
    }
  }
}

function showParent(record) {
  const parent = focus.find((s) => s.spanId === record?.parentSpanId)
  element("parent-id").textContent = parent ? "Parent " + parent.spanId : ""
  element("parent").textContent = parent ? "Parent · " + labels.get(parent.key) : ""
  element("parent").hidden = !parent
  element("parent").onclick = parent
    ? () => {
        inspectSpan(parent)
        rows.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true })
      }
    : null
}

function selectFrame() {
  const frame = Number(selector.value) || state.frame
  focus = state.visible.filter((s) => s.frame === frame)
  const lastFrame = Math.max(...state.visible.map((s) => s.frame))
  for (const option of selector.options) {
    option.disabled = Number(option.value) > lastFrame
  }

  if (!focus.length) {
    selector.value = ""
    focus = state.visible.filter((s) => s.frame === state.frame)
  }

  selector.options[0].textContent = "Follow · " + pad(state.frame)
}
