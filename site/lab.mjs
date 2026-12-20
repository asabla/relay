import { linkProject } from "./projects.mjs"
import { mount } from "@relay/renderer/browser"
import { symbols, renderInstrument } from "@relay/renderer"
import { replay, waterfall } from "@relay/otlp"
import { readProject, findView } from "../packages/cli/src/project.mjs"
import checkout from "../packages/cli/skill/assets/checkout.relay.json" with { type: "json" }

const el = (id) => document.getElementById(id)
const option = (text, id) => new Option(text, id)
const sample = structuredClone(checkout)
for (const [i, n] of sample.nodes.entries()) {
  n.at = [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [1, 1],
  ][i]
  n.zone = i < 3 ? "Checkout" : "Storage"
  n.description = [
    "Submit the order.",
    "Authenticate the request.",
    "Validate and commit the purchase.",
    "Store order details.",
    "Publish the receipt.",
  ][i]
}

const fixture = { samples: [], spans: [] }
const times = [
  22, 28, 21, 36, 32, 28, 21, 29, 44, 55, 43, 32, 45, 63, 48, 79, 158, 198, 372, 440, 312, 246, 112,
  96, 65, 41, 38, 28, 25, 22,
]
for (const [i, ms] of times.entries()) {
  const end = (i + 1) * 1000,
    start = end - ms
  const traceId = (i + 1).toString(16).padStart(32, "0")
  for (const [key, name, offset, duration] of [
    ["GW", "POST /order", 0, ms],
    ["ORD", "checkout", 1, ms - 2],
    ["DB", "insert", 2, ms - 7],
    ["BUS", "publish", ms - 5, 3],
  ]) {
    const spanId = key.charCodeAt(0).toString(16).padStart(16, "0")
    const slow = duration > 200
    fixture.samples.push({ key, value: duration, unit: "ms", observedAt: end })
    fixture.spans.push({
      key,
      traceId,
      spanId,
      name,
      startedAt: start + offset,
      endedAt: start + offset + duration,
      durationMs: duration,
      log: {
        observedAt: start + offset + duration,
        severity: slow ? "WARN" : "INFO",
        message: slow ? "Operation exceeded 200 ms" : "Completed",
      },
    })
  }
}

let source, previous, display, data, timer, first, last, marks, model
let savedProject
const editor = el("editor"),
  signal = el("signal"),
  seek = el("seek"),
  request = el("request")
const message = (msg) => (el("problem").textContent = msg)

function run(action) {
  try {
    message("")
    action()
  } catch (e) {
    message(e.message)
  }
}

function save(filename, text, type) {
  const a = document.createElement("a")
  a.download = filename
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// Keep the workspace visible while a project or edit panel is open.
const panels = document.querySelectorAll(".lab .heading button[aria-controls]")

el("read").onclick = () => showPanel(null)
el("start-edit").onclick = () => document.querySelector('[aria-controls="edit"]').click()
el("save-copy").onclick = () => el("save-project").click()

function showPanel(active) {
  if (active) {
    stop()
  }

  el("lab-mode").textContent =
    active?.textContent ?? (el("record").hasAttribute("data-empty") ? "Project" : "Recording")
  el("read").setAttribute("aria-pressed", String(!active))
  el("record").hidden = !!active
  el("empty-guide").hidden = !!active || !el("record").hasAttribute("data-empty")
  for (const button of panels) {
    button.setAttribute("aria-expanded", String(active === button))
    el(button.getAttribute("aria-controls")).hidden = active !== button
  }
}

for (const button of panels) {
  const panel = el(button.getAttribute("aria-controls"))
  button.onclick = () => {
    showPanel(panel.hidden ? button : null)
    if (!panel.hidden) {
      panel.querySelector("button,select").focus()
    }
  }

  panel.onkeydown = (event) => {
    if (event.key === "Escape") {
      showPanel(null)
      button.focus()
    }
  }
}

function fields() {
  const view = findView(source, display.diagramId)
  const item = view.nodes.find((n) => n.id === el("component").value)
  if (!item) {
    return
  }

  el("caption").value = item.label
  el("symbol").value = item.symbol
  el("boundary").value = item.zone ?? ""
}

function clearEvidence() {
  el("evidence-log").replaceChildren()
  el("waterfall").querySelector("[aria-pressed=true]")?.setAttribute("aria-pressed", "false")
}

function select(id, view) {
  const diagram = findView(source, view)
  el("component").replaceChildren(...diagram.nodes.map((n) => option(n.id, n.id)))
  if (diagram.nodes.some((n) => n.id === id)) {
    el("component").value = id
  }

  connectionOptions(view, id)
  clearEvidence()
  if (id && data?.samples.length) {
    followSignal(id)
    meters()
  }

  fields()
}

function followSignal(id) {
  signal.querySelector("[data-missing]")?.remove()
  signal.value = id
  if (signal.selectedIndex === -1) {
    const blank = option(id + " · No signal", "")
    blank.dataset.missing = ""
    signal.prepend(blank)
    signal.value = ""
  }
}

function refreshSignals() {
  const labels = new Map()
  for (const view of [model, ...model.details]) {
    for (const node of view.nodes) {
      labels.set(node.id, labels.has(node.id) ? node.id : node.label)
    }
  }

  for (const entry of signal.options) {
    if (entry.value) {
      entry.textContent = (labels.get(entry.value) ?? entry.value) + " · " + entry.dataset.unit
    }
  }
}

// Gallery links reopen the published version. Protect local changes when leaving the Lab.
function warnBeforeLeaving(event) {
  event.preventDefault()
  event.returnValue = true
}

function trackChanges() {
  const changed = savedProject !== source
  el("unsaved").hidden = !changed
  if (changed) {
    window.addEventListener("beforeunload", warnBeforeLeaving)
  } else {
    window.removeEventListener("beforeunload", warnBeforeLeaving)
  }
}

function saved() {
  savedProject = source
  trackChanges()
}

function draw(next, remember = true) {
  const { project, issues } = readProject(next)
  const old = source
  const mounted = mount(el("drawing"), project, {
    theme: next.theme ?? "manual",
    explorer: true,
    showNavigator: true,
    layer: project.edges.some((edge) => edge.annotation) ? "notes" : "map",
    details: project.details.map((diagram) => ({ diagram })),
    onSelect: select,
    onNavigate: (id) => select(display.selected, id),
  })
  display = mounted
  source = next
  trackChanges()
  model = project
  el("lab-title").textContent = next === sample ? "Inspect latency" : "Edit a diagram"
  refreshSignals()
  if (remember) {
    previous = old
  }

  el("undo").disabled = !previous
  const counts = (n, item) => n + " " + item + (n === 1 ? "" : "s")
  el("summary").textContent = [
    counts(project.nodes.length, "component"),
    counts(project.edges.length, "connection"),
    counts(1 + project.details.length, "view"),
    ...(issues.length ? [counts(issues.length, "layout warning")] : []),
  ].join("   /   ")
  el("summary").toggleAttribute("data-warning", issues.length > 0)
  editor.value = JSON.stringify(source, null, 2)
  select(null, project.id)
  if (next === sample) {
    display.select("ORD")
    display.center()
  }
}

function stop() {
  clearInterval(timer)
  timer = undefined
  el("playback").textContent = "Play"
  el("playback").removeAttribute("data-running")
}

const hasText = (v) => typeof v === "string" && v.trim()
const isTimestamp = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000

function sampleUnits(samples) {
  const units = new Map()
  for (const s of samples) {
    if (
      !hasText(s.key) ||
      !isTimestamp(s.observedAt) ||
      !hasText(s.unit) ||
      !Number.isFinite(s.value) ||
      (units.has(s.key) && units.get(s.key) !== s.unit)
    ) {
      throw Error("Check the sample key, time, unit and value.")
    }

    units.set(s.key, s.unit)
  }

  return units
}

function validateSpans(spans) {
  for (const s of spans) {
    if (
      ![s.key, s.traceId, s.spanId, s.name].every(hasText) ||
      !isTimestamp(s.startedAt) ||
      !isTimestamp(s.endedAt) ||
      s.endedAt < s.startedAt ||
      !Number.isFinite(s.durationMs) ||
      s.durationMs < 0 ||
      (s.log &&
        (!isTimestamp(s.log.observedAt) ||
          !hasText(s.log.message) ||
          typeof s.log.severity !== "string"))
    ) {
      throw Error("Invalid recorded span or log.")
    }
  }
}

function load(dataSet, demo = false) {
  if (!Array.isArray(dataSet?.samples) || !Array.isArray(dataSet.spans)) {
    throw Error("Use a Relay history file with samples and spans.")
  }

  const { samples, spans } = dataSet
  const units = sampleUnits(samples)
  validateSpans(spans)

  const times = [
    ...samples.map((s) => s.observedAt),
    ...spans.flatMap((s) => [s.startedAt, s.endedAt, s.log?.observedAt ?? s.endedAt]),
  ]
  if (!times.length) {
    throw Error("The recording is empty.")
  }

  marks = [...new Set(times)].sort((a, b) => a - b)
  first = demo ? 0 : marks[0]
  last = marks.at(-1)
  stop()
  data = dataSet
  if (!demo) {
    el("lab-title").textContent = "Inspect a recording"
  }

  el("record").removeAttribute("data-empty")
  el("read").textContent = "Replay"
  showPanel(null)
  el("playback").disabled = seek.disabled = first === last
  signal.replaceChildren(
    ...Array.from(units, ([key, unit]) => {
      const entry = option(key, key)
      entry.dataset.unit = unit
      return entry
    }),
  )
  refreshSignals()
  el("record").toggleAttribute("data-traces-only", !samples.length)
  el("record").toggleAttribute("data-metrics-only", !spans.length)
  el("filters").open = false
  if (samples.length && display.selected) {
    followSignal(display.selected)
  }

  request.replaceChildren(
    option("Latest request", ""),
    ...Array.from(new Set(spans.map((s) => s.traceId)), (id, i) =>
      option("#" + (i + 1) + " · " + id, id),
    ),
  )
  seek.max = last - first
  seek.value = demo ? 20000 - first : last - first
  el("filter-log").value = ""
  el("lab-help").textContent = demo
    ? "Inspect the checkout recording or open your own Relay project."
    : "Select a span to inspect the recording."
  el("origin").textContent = demo ? "Demo · 30 s" : "Recording"
  el("origin").title = demo
    ? "Simulated checkout"
    : samples.length + " samples · " + spans.length + " spans"
  paint()
}

function meters() {
  const box = el("meters")
  const values = data.samples
    .filter((s) => s.key === signal.value && s.observedAt <= first + Number(seek.value))
    .sort((a, b) => a.observedAt - b.observedAt)
    .slice(-120)
  if (!values.length) {
    box.textContent = signal.value
      ? "No sample at this time."
      : "No recorded signal for this selection."
    return
  }

  const unit = values.at(-1).unit
  const points = values.map((s) => s.value)
  const min = Math.min(0, ...points),
    max = Math.max(data === fixture ? 500 : 1, ...points)
  const kind = el("instrument").value
  box.innerHTML = renderInstrument({
    theme: "manual",
    kind,
    label:
      data === fixture
        ? "LATENCY"
        : { scope: "RECENT SAMPLES", dial: "AT CURSOR", segments: "LEVEL" }[kind],
    times: values.map((s) => s.observedAt),
    values: points,
    unit,
    min,
    max,
    warningAbove: data === fixture ? 200 : undefined,
  })
}

// Keep a local selection when an ID is reused. Otherwise only follow a unique match.
function inspectSpan(key) {
  const includes = (d) => [...d.nodes, ...d.edges].some((item) => item.id === key)
  if (!includes(findView(model, display.diagramId))) {
    const paths = new Map([[source.id, []]])
    for (const [id, path] of paths) {
      for (const node of findView(source, id).nodes) {
        if (node.detail && !paths.has(node.detail)) {
          paths.set(node.detail, [...path, node.id])
        }
      }
    }

    const matches = [...paths.keys()].filter((id) => includes(findView(model, id)))
    if (matches.length !== 1) {
      return false
    }

    while (display.back()) {}

    for (const id of paths.get(matches[0])) {
      display.open(id)
    }
  }

  display.select(key)
  display.center()
  return true
}

function paint() {
  const time = first + Number(seek.value)
  el("timestamp").textContent =
    data === fixture ? (time / 1000).toFixed(2) + " s" : new Date(time).toISOString().slice(11, 23)
  const timestamp = data === fixture ? el("timestamp").textContent : new Date(time).toISOString()
  seek.setAttribute("aria-valuetext", timestamp)
  el("timestamp").title = timestamp
  seek.style.setProperty(
    "--progress",
    (last === first ? 0 : (100 * (time - first)) / (last - first)) + "%",
  )
  meters()
  const snapshot = replay(data, time)
  const id =
    request.value ||
    snapshot.spans.reduce((last, s) => (!last || s.endedAt > last.endedAt ? s : last), null)
      ?.traceId
  const spans = snapshot.spans.filter((s) => s.traceId === id)
  const filter = el("filter-log").value.trim().toLowerCase()
  const filters = el("filters")
  const summary = filters.querySelector("summary")
  summary.textContent =
    (request.value ? "Request #" + request.selectedIndex : "Latest request") +
    (filter ? " · Filtered" : "")
  summary.title = id ?? ""
  renderWaterfall(spans, filter)
}

function renderWaterfall(spans, filter) {
  const area = el("waterfall")
  area.replaceChildren()
  el("evidence-log").textContent = ""
  for (const { span, left, width } of waterfall(spans)) {
    const log = span.log ? span.log.severity + " · " + span.log.message : ""
    if (filter && !log.toLowerCase().includes(filter)) {
      continue
    }

    const button = document.createElement("button")
    const track = document.createElement("span"),
      mark = document.createElement("i")
    const name = document.createElement("span"),
      duration = document.createElement("span")
    const status = Number.isInteger(span.httpStatus) ? span.httpStatus : undefined
    const response = status ? "HTTP " + status : ""
    const warning = /^(warn|error|fatal)/i.test(span.log?.severity ?? "") || status >= 400
    name.textContent = span.name
    duration.textContent = Number(span.durationMs.toFixed(2)) + " ms"
    track.className = "interval"
    track.setAttribute("aria-hidden", "true")
    mark.style.left = left * 100 + "%"
    mark.style.width = width * 100 + "%"
    track.append(mark)
    button.append(name, track, duration)
    button.setAttribute("aria-pressed", "false")
    if (warning) {
      button.dataset.warning = ""
      button.setAttribute("aria-description", span.log?.severity || response)
    }

    button.title = span.name + " · " + duration.textContent + (log ? " · " + log : "")
    button.onclick = () => {
      stop()
      clearEvidence()
      if (!inspectSpan(span.key)) {
        display.select(null)
      }

      if (data.samples.length) {
        followSignal(span.key)
        meters()
      }

      button.setAttribute("aria-pressed", "true")
      const logBox = el("evidence-log")
      logBox.toggleAttribute("data-warning", warning)
      const title = document.createElement("strong")
      title.textContent = [span.key, response, span.log?.severity, duration.textContent]
        .filter(Boolean)
        .join(" · ")
      const ref = document.createElement("small")
      ref.textContent = "Span " + span.spanId
      logBox.append(title, " ", span.log?.message || "No matching log", " ", ref)
    }

    area.append(button)
  }

  if (!area.children.length) {
    area.textContent = "No matching spans at this time."
  }
}

function file(button, id, apply) {
  el(button).onclick = () => el(id).click()
  el(id).onchange = async () => {
    const file = el(id).files[0]
    if (!file) {
      return
    }

    el(id).value = ""
    if (file.size > 5000000) {
      return message("Choose a JSON file smaller than 5 MB.")
    }

    try {
      const parsed = JSON.parse(await file.text())
      run(() => apply(parsed))
    } catch (e) {
      message(e.message)
    }
  }
}

function detach() {
  stop()
  data = { samples: [], spans: [] }
  first = last = 0
  seek.value = 0
  el("playback").disabled = seek.disabled = true
  signal.replaceChildren()
  request.replaceChildren()
  el("timestamp").textContent = ""
  el("meters").replaceChildren()
  el("lab-title").textContent = "Edit a diagram"
  el("record").dataset.empty = ""
  el("read").textContent = "Overview"
  showPanel(null)
  el("origin").textContent = "Choose Project and Load history to replay a recording."
  el("origin").title = ""
  el("lab-help").textContent = "Choose Edit to change the diagram. Save a copy from Project."
  el("waterfall").replaceChildren()
  el("evidence-log").textContent = ""
}

file("open-project", "project-file", (p) => {
  draw(p)
  saved()
  clearExample()
  detach()
})
file("open-data", "data-file", (p) => load(p))
el("symbol").replaceChildren(...Object.entries(symbols).map(([k, v]) => option(v, k)))
el("component").onchange = () => {
  display.select(el("component").value)
  display.center()
  fields()
}

function updateComponent(view) {
  const id = el("component").value
  const n = view.nodes.find((n) => n.id === id)
  n.label = el("caption").value
  n.symbol = el("symbol").value
  if (el("boundary").value.trim()) {
    n.zone = el("boundary").value.trim()
  } else {
    delete n.zone
  }

  return id
}

el("apply").onclick = () =>
  run(() => {
    const next = structuredClone(source)
    const view = findView(next, display.diagramId)
    const id = el("edge-fields").hidden ? updateComponent(view) : updateConnection(view)
    const path = display.path
    draw(next)
    for (const dest of path.slice(1)) {
      display.open(findView(source, display.diagramId).nodes.find((n) => n.detail === dest).id)
    }

    display.select(id)
    display.center()
  })
el("compile").onclick = () =>
  run(() => {
    const id = source.id
    draw(JSON.parse(editor.value))
    if (source.id !== id) {
      detach()
    }
  })
el("reload").onclick = () => (editor.value = JSON.stringify(source, null, 2))
el("undo").onclick = () =>
  run(() => {
    const id = source.id
    draw(previous, false)
    if (source.id !== id) {
      detach()
    }

    previous = undefined
    el("undo").disabled = true
  })
el("save-project").onclick = () => {
  save("system.relay.json", JSON.stringify(source, null, 2), "application/json")
  saved()
}

function clearExample() {
  linkProject(null)
  el("lab-return").hidden = true
  history.replaceState(null, "", location.pathname)
}

el("sample").onclick = () => {
  clearExample()
  draw(sample)
  saved()
  load(fixture, true)
}

el("playback").onclick = () => {
  if (timer) {
    return stop()
  }

  if (Number(seek.value) >= last - first) {
    seek.value = 0
  }

  el("playback").textContent = "Pause"
  el("playback").dataset.running = ""
  paint()
  timer = setInterval(() => {
    seek.value = Number(seek.value) + Math.max(1, Math.ceil((last - first) / 120))
    paint()
    if (Number(seek.value) >= last - first) {
      if (data === fixture) {
        seek.value = 0
        request.value = ""
        paint()
      } else {
        stop()
      }
    }
  }, 200)
}

// End playback before a focused trace row can be replaced by the next frame.
el("waterfall").onfocusin = stop
el("waterfall").onpointerdown = stop
seek.onkeydown = (event) => {
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]
  if (
    !keys.includes(event.key) ||
    event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  ) {
    return
  }

  event.preventDefault()
  stop()
  const at = first + Number(seek.value)
  const next =
    event.key === "ArrowLeft" || event.key === "ArrowDown"
      ? marks.findLast((t) => t < at)
      : marks.find((t) => t > at)
  if (next !== undefined) {
    seek.value = next - first
    paint()
  }
}

seek.oninput = () => {
  stop()
  paint()
}

signal.onchange = () => {
  clearEvidence()
  meters()
}

el("instrument").onchange = meters
el("filter-log").oninput = paint
request.onchange = () => {
  stop()
  paint()
}

const ports = ["left", "right", "top", "bottom"]
const choices = {
  kind: ["call", "event", "stream", "replication", "optional", "fallback"],
  direction: ["forward", "both"],
  waypoint: ["encrypt", "authenticate", "compress", "transform", "retry", "decision"],
  fromPort: ports,
  toPort: ports,
}
for (const [id, values] of Object.entries(choices)) {
  const label = id === "waypoint" ? "None" : "Automatic"
  el(id).replaceChildren(option(label, ""), ...values.map((v) => option(v, v)))
}

function editConnection(enabled) {
  el("node-fields").hidden = enabled
  el("edge-fields").hidden = !enabled
  el("edges").setAttribute("aria-pressed", String(enabled))
  el("nodes").setAttribute("aria-pressed", String(!enabled))
}

el("nodes").onclick = () => editConnection(false)
el("edges").onclick = () => editConnection(true)
el("edge").onchange = () => {
  display.select(el("edge").value)
  display.center()
}

function connectionOptions(view, id) {
  // Match the source by position. The reader assigns IDs to unnamed connections.
  const edges = findView(model, view).edges
  el("edge").replaceChildren(
    ...edges.map((e) => option(e.from + " → " + e.to + " · " + e.id, e.id)),
  )
  el("edges").disabled = !edges.length
  const selected = edges.some((e) => e.id === id)
  editConnection(selected)
  if (!edges.length) {
    return
  }

  if (selected) {
    el("edge").value = id
  }

  const edge = findView(source, view).edges[el("edge").selectedIndex]
  el("edge-label").value = edge.label ?? ""
  el("annotation").value = edge.annotation ?? ""
  for (const key of Object.keys(choices)) {
    el(key).value = edge[key] ?? ""
  }
}

function updateConnection(view) {
  const edge = view.edges[el("edge").selectedIndex]
  for (const key of ["label", "annotation", ...Object.keys(choices)]) {
    const value = el(key === "label" ? "edge-label" : key).value.trim()
    if (value) {
      edge[key] = value
    } else {
      delete edge[key]
    }
  }

  return el("edge").value
}

async function startLab() {
  const slug = new URLSearchParams(location.search).get("example")
  if (!slug) {
    linkProject(null)
    draw(sample)
    load(fixture, true)
    return
  }

  const allowed = linkProject(slug)
  if (!allowed) {
    throw new Error("Unknown example. Choose a project from the skill demo.")
  }

  const response = await fetch("./examples/" + slug + ".relay.json")
  if (!response.ok) {
    throw new Error("Could not load the example. Choose Project to open a local file.")
  }

  draw(await response.json())
  el("lab-return").href = allowed.promptLink
  el("lab-return").hidden = false
  if (slug === "traces" || slug === "traces-edited") {
    const recording = await fetch("./examples/recording.json")
    if (!recording.ok) {
      throw new Error("Could not load the payment trace.")
    }

    display.select("payments")
    load(await recording.json())
    el("origin").textContent = "Synthetic trace"
    el("waterfall").querySelector("button[data-warning]")?.click()
    el("lab-title").textContent = "Payment retry"
    el("lab-help").textContent =
      "Select each payment span to compare HTTP status and duration. The trace has no logs."
    return
  }

  detach()
}

// Do not let a delayed response overwrite a visitor's project or edits.
const lab = document.querySelector("main")
lab.inert = true
lab.setAttribute("aria-busy", "true")
el("lab-help").textContent = "Loading project…"
startLab()
  .catch((error) => {
    clearExample()
    draw(sample)
    load(fixture, true)
    message(error.message)
  })
  .finally(() => {
    saved()
    lab.inert = false
    lab.removeAttribute("aria-busy")
  })
