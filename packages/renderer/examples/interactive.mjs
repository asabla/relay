import { mount } from "@relay/renderer/browser"
import { decoder, gateway, station } from "./station.mjs"

const host = document.querySelector("#host")
const transport = document.querySelector("#transport")
const step = document.querySelector("#step")
const play = document.querySelector("#play")
const pauseButton = document.querySelector("#pause")
const route = document.querySelector("#route")
const legs = document.querySelector("#legs")
const hint = document.querySelector("#hint")
const evidence = document.querySelector("#evidence")
const spanLabel = document.querySelector("#span-id")
const feed = document.querySelector("#feed")
const mode = document.querySelector("#mode")
const scenarios = document.querySelector("#scenarios")
let live
const views = { network: station, manual: station, decoder, gateway }
const readings = [
  // Target, key, label, unit, nominal value, slow value, upper limit, scale maximum, lower limit
  ["RX-01", "receive", "Throughput", "frames/s", 1240, 1240],
  ["GW-01", "route", "P95 latency", "ms", 12, 12],
  ["DC-01", "decode.p95", "P95 latency", "ms", 38, 482, 200, 500],
  ["DC-01", "decode.errors", "Error rate", "%", 0.04, 1.8, 1],
  ["ST-01", "store", "Throughput", "tiles/s", 980, 812, undefined, 1200, 900],
  ["MQ-01", "events.rate", "Throughput", "events/s", 260, 260],
  ["UI-01", "display", "P95 latency", "ms", 17, 17],
  ["frames", "queue", "Queue depth", "frames", 4, 97, 50, 100],
  ["GW-IN", "ingress", "Throughput", "frames/s", 1240, 1240],
  ["GW-FILTER", "filter", "P95 latency", "ms", 2, 2],
  ["EXT-01", "policy.p95", "P95 latency", "ms", 7, 7],
  ["GW-OUT", "router", "P95 latency", "ms", 3, 3],
  ["DC-IN", "buffer", "Throughput", "frames/s", 980, 980],
  ["DC-A", "worker.a", "P95 latency", "ms", 31, 31, 200, 500],
  ["DC-B", "worker.b", "P95 latency", "ms", 33, 475, 200, 500],
  ["DC-OUT", "writer", "Throughput", "tiles/s", 980, 812, undefined, 1200, 900],
]

// Fixed trace fixtures keep a request and its log records correlated across views.
const spans = [
  ["RX-01", "receive.frames", 6, "Receiver locked on signal"],
  ["GW-01", "route.frames", 12, "Batch 407 accepted"],
  ["GW-IN", "receive.packets", 1, "Packets buffered"],
  ["GW-FILTER", "check.frames", 8, "Admission check complete"],
  ["EXT-01", "GET /policy", 7, "External policy returned HTTP 200"],
  ["GW-OUT", "forward.frames", 3, "Images and status events routed"],
  ["DC-01", "decode.frames", 38, "Tiles ready for storage", 482, "Worker B exceeded 200 ms"],
  ["DC-IN", "enqueue.frames", 2, "Frames queued"],
  ["DC-A", "decode.worker_a", 31, "First tile decoded"],
  ["DC-B", "decode.worker_b", 33, "Second tile decoded", 475, "Two retries before completion"],
  ["DC-OUT", "write.tiles", 3, "Tiles submitted"],
  ["ST-01", "store.tiles", 28, "Tiles stored"],
  ["MQ-01", "publish.status", 4, "Status event published"],
  ["UI-01", "render.status", 17, "Flight display updated"],
]

let display
let current
let paused = false
let lastSampleAt
let slow = false
let refresh
let timer
let index = 0
let advancing = false
let priorSelection
let flow

// Follow the request into each service before returning to the main route.
const stages = [
  [station, "Receive", ["link"]],
  [gateway, "Gateway", ["packets", "policy", "accepted"]],
  [station, "Dispatch", ["frames"]],
  [decoder, "Decode", ["in-a", "in-b", "out-a", "out-b"]],
  [station, "Archive", ["tiles"]],
  [station, "Notify", ["events", "status"]],
]

function prepareFlow() {
  index = 0
  flow = []
  legs?.replaceChildren()
  for (const [diagram, label, edges] of stages) {
    if (current !== station && diagram !== current) {
      continue
    }

    const first = flow.length
    const button = document.createElement("button")
    button.textContent = label
    button.onclick = () => {
      pause()
      index = first
      advance()
    }

    const track = document.createElement("span")
    track.setAttribute("aria-hidden", "true")
    button.append(track)
    legs?.append(button)
    for (const id of edges) {
      const segment = document.createElement("i")
      track.append(segment)
      flow.push({ diagram, edge: diagram.edges.find((edge) => edge.id === id), button, segment })
    }
  }

  if (legs) {
    legs.hidden = current !== station
  }

  step.textContent = `0/${flow.length} · Ready`
}

function showConnections(id) {
  const list = document.querySelector("#connections")
  if (!list) {
    return
  }

  const connections = current.edges.filter(
    (edge) => !id || [edge.id, edge.from, edge.to].includes(id),
  )
  list.replaceChildren(
    ...connections.map((edge) => {
      const item = document.createElement("li")
      const protocol = document.createElement("b")
      protocol.textContent = edge.label
      item.append(`${edge.from} → ${edge.to}`, protocol)
      return item
    }),
  )
}

function inspect(id) {
  const target = current.edges.find((edge) => edge.id === id)?.to ?? id
  if (live) {
    if (location.hash !== "#manual") {
      live.inspect(target)
    }

    return
  }

  if (location.hash === "#manual") {
    showConnections(id)
  }

  const i = spans.findIndex(([node]) => node === target)
  evidence.hidden = i < 0 || location.hash === "#manual"
  if (evidence.hidden) {
    return
  }

  showSpan(i)
}

function showSpan(i) {
  const [node, operation, duration, message, delay, warning] = spans[i]
  const warn = slow && delay !== undefined
  const spanId = (i + 1).toString(16).padStart(16, "0")
  document.querySelector("#trace").textContent = slow
    ? "7f82ad15c506ae91817560c21fe3db13"
    : "9ba3fc19cab0421288152157a412e590"
  if (spanLabel) {
    spanLabel.textContent = "Span " + spanId
  }

  const prefix = spanLabel ? "" : `${spanId} · ${node} · `
  document.querySelector("#span").textContent =
    `${prefix}${operation} · ${warn ? delay : duration} ms`
  const log = document.querySelector("#log")
  log.textContent = `${warn ? "WARN" : "INFO"} · ${spanLabel ? "" : spanId + " · "}${warn ? warning : message}`
  log.style.color = warn ? "#ffb55f" : "inherit"
}

function pause() {
  display?.clearPulses()
  clearInterval(timer)
  timer = undefined
  play.disabled = false
  if (document.activeElement === pauseButton) {
    play.focus({ preventScroll: true })
  }

  pauseButton.disabled = true
}

function advance() {
  if (index === flow.length) {
    index = 0
  }

  const { diagram, edge, button } = flow[index++]
  advancing = true
  if (current !== diagram) {
    const focused = document.activeElement
    if (current !== station) {
      display.select(priorSelection)
      display.back()
    }

    if (diagram !== station) {
      display.open(station.nodes.find((n) => n.detail === diagram.id).id)
      priorSelection = display.selected
    }

    // Programmatic navigation must leave the playback controls accessible.
    if (focused?.isConnected) {
      focused.focus({ preventScroll: true })
    }
  }

  // Show the destination metrics unless the connection has its own queue gauge.
  display.select(edge.id === "frames" ? edge.id : edge.to)
  advancing = false
  display.center(edge.to)
  display.pulse(edge.id)
  for (const stage of legs?.children ?? []) {
    stage.setAttribute("aria-pressed", stage === button)
  }

  // Position in the route, including jumps and the start of the next cycle.
  flow.forEach(({ segment }, i) => {
    segment.dataset.position = i === index - 1 ? "current" : i < index ? "past" : "ahead"
  })
  step.textContent = `${index}/${flow.length} · ${edge.from} → ${edge.to}`
  if (hint) {
    hint.textContent = edge.label + " · " + diagram.title
  }
}

function updateControls() {
  for (const button of scenarios.querySelectorAll("[data-scenario]")) {
    button.setAttribute("aria-pressed", button.dataset.scenario === (slow ? "slow" : "nominal"))
    button.disabled = paused
  }

  feed.textContent = paused ? "Resume feed" : "Pause feed"
  feed.dataset.paused = String(paused)
  mode.textContent = paused ? "Feed paused · stale after 5 s" : "Simulated · updated every second"
  refresh()
  inspect(display.selected)
}

function bindings(diagram) {
  if (live) {
    return live.bindings(diagram)
  }

  const targets = new Set([...diagram.nodes, ...diagram.edges].map((item) => item.id))
  return readings
    .filter(([target]) => targets.has(target))
    .map(([target, key, label, unit, , , warningAbove, scaleMax, warningBelow]) => ({
      target,
      key,
      label,
      unit,
      warningAbove,
      warningBelow,
      scaleMax,
      staleAfterMs: 5000,
    }))
}

const source = {
  subscribe(emit) {
    refresh = () => {
      // Remounting a paused view must preserve the original sample age.
      if (!paused) {
        lastSampleAt = Date.now()
      }

      for (const [, key, , unit, normal, delayed] of readings) {
        emit({ key, unit, value: slow ? delayed : normal, observedAt: lastSampleAt })
      }
    }

    const timer = setInterval(() => {
      if (!paused) {
        refresh()
      }
    }, 1000)
    return () => clearInterval(timer)
  },
}

function navigate(diagramId) {
  current = [station, decoder, gateway].find((d) => d.id === diagramId)
  const link = document.getElementById("station-export")
  if (link) {
    const slug =
      current === station ? "ground-station" : current === decoder ? "decoder" : "gateway"
    link.hash = new URLSearchParams({ diagram: slug, theme: "manual" })
  }

  if (advancing) {
    return
  }

  pause()
  if (!live && location.hash !== "#manual") {
    prepareFlow()
  }

  if (hint) {
    hint.textContent =
      location.hash === "#manual"
        ? "Select a component to see its connections"
        : current === station
          ? "Play loops through all stages"
          : "Play loops through this service"
  }

  if (!display.selected) {
    display.select(current === decoder ? "DC-B" : current === gateway ? "EXT-01" : "DC-01")
    if (location.hash !== "#manual") {
      display.center()
    }
  }

  inspect(display.selected)
}

function show() {
  const view = Object.hasOwn(views, location.hash.slice(1)) ? location.hash.slice(1) : "network"
  const diagram = views[view]
  current = diagram
  const manual = view === "manual"
  if (route) {
    route.hidden = manual || !!live
  }

  scenarios.style.display = transport.style.display = manual || live ? "none" : "flex"
  for (const button of document.querySelectorAll("[data-view]")) {
    button.setAttribute("aria-pressed", button.dataset.view === view)
  }

  live?.controls(manual)
  display = mount(host, diagram, {
    theme: manual ? "manual" : (host.dataset.theme ?? "mission-control"),
    manualTelemetry: !manual,
    bindings: bindings(diagram),
    details:
      view === "network"
        ? [gateway, decoder].map((d) => ({ diagram: d, bindings: bindings(d) }))
        : [],
    source: live ?? source,
    showNavigator: true,
    onSelect(id) {
      if (!advancing) {
        pause()
      }

      inspect(id)
    },
    onNavigate: navigate,
  })
  navigate(diagram.id)
  if (manual) {
    mode.textContent = "Manual · no telemetry"
  } else if (!live) {
    updateControls()
  }
}

export function startStation(createFeed) {
  live = createFeed?.(mode)
  for (const button of document.querySelectorAll("[data-view]")) {
    button.onclick = () => {
      if (location.hash === "#" + button.dataset.view) {
        display.back()
      } else {
        location.hash = button.dataset.view
      }
    }
  }

  for (const button of scenarios.querySelectorAll("[data-scenario]")) {
    button.onclick = () => {
      slow = button.dataset.scenario === "slow"
      updateControls()
    }
  }

  feed.onclick = () => {
    paused = !paused
    updateControls()
  }

  play.onclick = () => {
    if (timer !== undefined) {
      return
    }

    pauseButton.disabled = false
    if (document.activeElement === play) {
      pauseButton.focus({ preventScroll: true })
    }

    play.disabled = true
    timer = setInterval(advance, 1400)
    advance()
  }

  host.addEventListener("change", pause)
  host.addEventListener("keydown", (event) => {
    if (event.key.startsWith("Arrow")) {
      pause()
    }
  })
  pauseButton.onclick = pause
  document.querySelector("#next").onclick = () => {
    pause()
    advance()
  }

  window.addEventListener("hashchange", show)
  show()
}
