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
let source, previous, display, data, timer, first, last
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
function showPanel(active) {
  for (const button of panels) {
    button.setAttribute("aria-expanded", String(active === button))
    el(button.getAttribute("aria-controls")).hidden = active !== button
  }
}
for (const button of panels) {
  const panel = el(button.getAttribute("aria-controls"))
  button.onclick = () => {
    showPanel(panel.hidden ? button : null)
    if (!panel.hidden) panel.querySelector("button,select").focus()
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
  if (!item) return
  el("caption").value = item.label
  el("symbol").value = item.symbol
  el("boundary").value = item.zone ?? ""
}
function select(id, view) {
  const diagram = findView(source, view)
  el("component").replaceChildren(...diagram.nodes.map((n) => option(n.id, n.id)))
  if (diagram.nodes.some((n) => n.id === id)) el("component").value = id
  if (data?.samples.some((s) => s.key === id)) {
    signal.value = id
    meters()
  }
  fields()
}
function draw(next, remember = true) {
  const { project, issues } = readProject(next)
  const old = source
  const mounted = mount(el("drawing"), project, {
    theme: project.theme,
    explorer: true,
    showNavigator: true,
    details: project.details.map((diagram) => ({ diagram })),
    onSelect: select,
    onNavigate: (id) => select(display.selected, id),
  })
  display = mounted
  source = next
  if (remember) previous = old
  el("undo").disabled = !previous
  el("summary").textContent =
    project.title +
    " · " +
    (1 + project.details.length) +
    " views · " +
    issues.length +
    " layout warnings"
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
}
function load(dataSet, demo = false) {
  if (!Array.isArray(dataSet?.samples) || !Array.isArray(dataSet.spans))
    throw Error("Use a Relay history file with samples and spans.")
  const { samples, spans } = dataSet
  const text = (v) => typeof v === "string" && v.trim()
  const time = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000
  const units = new Map()
  for (const s of samples) {
    if (
      !text(s.key) ||
      !time(s.observedAt) ||
      !text(s.unit) ||
      !Number.isFinite(s.value) ||
      (units.has(s.key) && units.get(s.key) !== s.unit)
    )
      throw Error("Check the sample key, time, unit and value.")
    units.set(s.key, s.unit)
  }
  for (const s of spans) {
    if (
      ![s.key, s.traceId, s.spanId, s.name].every(text) ||
      !time(s.startedAt) ||
      !time(s.endedAt) ||
      s.endedAt < s.startedAt ||
      !Number.isFinite(s.durationMs) ||
      s.durationMs < 0 ||
      (s.log &&
        (!time(s.log.observedAt) || !text(s.log.message) || typeof s.log.severity !== "string"))
    )
      throw Error("Invalid recorded span or log.")
  }
  const times = [
    ...samples.map((s) => s.observedAt),
    ...spans.flatMap((s) => [s.startedAt, s.endedAt, s.log?.observedAt ?? s.endedAt]),
  ]
  if (!times.length) throw Error("The recording is empty.")
  first = times.reduce((a, b) => Math.min(a, b))
  last = times.reduce((a, b) => Math.max(a, b))
  stop()
  data = dataSet
  el("record").removeAttribute("data-empty")
  el("playback").disabled = seek.disabled = first === last
  signal.replaceChildren(...Array.from(units, ([key, unit]) => option(key + " · " + unit, key)))
  if (units.has(display.selected)) signal.value = display.selected
  request.replaceChildren(
    option("Latest request", ""),
    ...Array.from(new Set(spans.map((s) => s.traceId)), (id) => option(id, id)),
  )
  seek.max = last - first
  seek.value = demo ? 20000 - first : last - first
  el("filter-log").value = ""
  el("origin").textContent = demo
    ? "Simulated checkout · 30 s"
    : "Local history · " + samples.length + " samples"
  paint()
}
function meters() {
  const box = el("meters")
  const values = data.samples
    .filter((s) => s.key === signal.value && s.observedAt <= first + Number(seek.value))
    .sort((a, b) => a.observedAt - b.observedAt)
    .slice(-120)
  if (!values.length) {
    box.textContent = "No sample at this time."
    return
  }
  const unit = values.at(-1).unit
  const points = values.map((s) => s.value)
  const min = Math.min(0, ...points),
    max = Math.max(data === fixture ? 500 : 1, ...points)
  const kind = el("instrument").value
  box.innerHTML = renderInstrument({
    kind,
    label: { scope: "RECENT SAMPLES", dial: "AT CURSOR", segments: "LEVEL" }[kind],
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
  if (!includes(findView(source, display.diagramId))) {
    const paths = new Map([[source.id, []]])
    for (const [id, path] of paths) {
      for (const node of findView(source, id).nodes)
        if (node.detail && !paths.has(node.detail)) paths.set(node.detail, [...path, node.id])
    }
    const matches = [...paths.keys()].filter((id) => includes(findView(source, id)))
    if (matches.length !== 1) return
    while (display.back()) {}
    for (const id of paths.get(matches[0])) display.open(id)
  }
  display.select(key)
  display.center()
}
function paint() {
  const time = first + Number(seek.value)
  el("timestamp").textContent =
    data === fixture ? "T+" + (time / 1000).toFixed(2) + " s" : new Date(time).toISOString()
  meters()
  const snapshot = replay(data, time)
  const id =
    request.value ||
    snapshot.spans.reduce((last, s) => (!last || s.endedAt > last.endedAt ? s : last), null)
      ?.traceId
  const spans = snapshot.spans.filter((s) => s.traceId === id)
  const filter = el("filter-log").value.trim().toLowerCase()
  const filters = el("filters")
  filters.querySelector("summary").textContent =
    (request.value ? "Pinned request" : "Latest request") + (filter ? " · Filtered" : "")
  const area = el("waterfall")
  area.replaceChildren()
  el("evidence-log").textContent = ""
  for (const { span, left, width } of waterfall(spans)) {
    const log = span.log ? span.log.severity + " · " + span.log.message : ""
    if (filter && !log.toLowerCase().includes(filter)) continue
    const button = document.createElement("button")
    const track = document.createElement("span"),
      mark = document.createElement("i")
    mark.style.marginLeft = left * 100 + "%"
    mark.style.width = width * 100 + "%"
    track.append(mark)
    button.append(span.name, track, Number(span.durationMs.toFixed(2)) + " ms")
    button.onclick = () => {
      stop()
      for (const row of area.children) row.setAttribute("aria-pressed", row === button)
      inspectSpan(span.key)
      el("evidence-log").textContent =
        span.key + " · " + (log || "No matching log") + " · Span " + span.spanId
    }
    area.append(button)
  }
  if (!area.children.length) area.textContent = "No matching spans at this time."
}
function file(button, id, apply) {
  el(button).onclick = () => el(id).click()
  el(id).onchange = async () => {
    const file = el(id).files[0]
    if (!file) return
    el(id).value = ""
    if (file.size > 5000000) return message("Choose a JSON file smaller than 5 MB.")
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
  el("record").dataset.empty = ""
  el("origin").textContent = "Choose Project and Load history to replay a recording."
  el("waterfall").replaceChildren()
  el("evidence-log").textContent = ""
}
file("open-project", "project-file", (p) => {
  draw(p)
  detach()
})
file("open-data", "data-file", (p) => load(p))
el("symbol").replaceChildren(...Object.entries(symbols).map(([k, v]) => option(v, k)))
el("component").onchange = () => {
  display.select(el("component").value)
  display.center()
  fields()
}
el("apply").onclick = () =>
  run(() => {
    const view = display.diagramId,
      id = el("component").value
    const next = structuredClone(source)
    const n = findView(next, view).nodes.find((n) => n.id === id)
    n.label = el("caption").value
    n.symbol = el("symbol").value
    if (el("boundary").value.trim()) n.zone = el("boundary").value.trim()
    else delete n.zone
    const path = display.path
    draw(next)
    for (const dest of path.slice(1))
      display.open(findView(source, display.diagramId).nodes.find((n) => n.detail === dest).id)
    display.select(id)
    display.center()
  })
el("compile").onclick = () =>
  run(() => {
    const id = source.id
    draw(JSON.parse(editor.value))
    if (source.id !== id) detach()
  })
el("reload").onclick = () => (editor.value = JSON.stringify(source, null, 2))
el("undo").onclick = () =>
  run(() => {
    const id = source.id
    draw(previous, false)
    if (source.id !== id) detach()
    previous = undefined
    el("undo").disabled = true
  })
el("save-project").onclick = () =>
  save("system.relay.json", JSON.stringify(source, null, 2), "application/json")
el("notes").onclick = () => save("drawing.svg", display.exportSvg({ notes: true }), "image/svg+xml")
el("sample").onclick = () => {
  draw(sample)
  load(fixture, true)
}
el("playback").onclick = () => {
  if (timer) return stop()
  if (Number(seek.value) >= last - first) seek.value = 0
  el("playback").textContent = "Pause"
  timer = setInterval(() => {
    seek.value = Number(seek.value) + Math.max(1, Math.ceil((last - first) / 120))
    paint()
    if (Number(seek.value) >= last - first) {
      if (data === fixture) {
        seek.value = 0
        request.value = ""
        paint()
      } else stop()
    }
  }, 200)
}
seek.oninput = () => {
  stop()
  paint()
}
signal.onchange = el("instrument").onchange = meters
el("filter-log").oninput = paint
request.onchange = () => {
  stop()
  paint()
}
draw(sample)
load(fixture, true)
