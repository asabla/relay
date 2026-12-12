const get = (selector) => document.querySelector(selector)
const items = Array.from(document.querySelectorAll("#symbols a"))
const groups = document.querySelectorAll("#symbols section")
const themes = document.querySelectorAll("[data-theme]")
const filter = get("#filter")
const category = get("#category")
const copy = get("#copy")
const property = get("#property")
let timer

// Terms used in diagrams that differ from the component name.
const keywords = {
  counter: "count increment",
  histogram: "buckets distribution",
  latency: "delay duration stopwatch p95 p99",
  throughput: "rate rps bandwidth",
  percentile: "quantile p50 p95 p99",
  budget: "slo reliability",
  span: "trace timing",
  exemplar: "correlation sample",
  baggage: "context propagation",
  heatmap: "density distribution",
  probe: "synthetic check",
  correlation: "link join",
  redaction: "mask privacy pii",
  scraper: "pull poll",
  detector: "discovery",
  connector: "collector bridge",
  tailsample: "tail sampling",
  annotation: "note comment",
  breakpoint: "debugger pause",
  audit: "compliance history",
  namespace: "kubernetes k8s tenant",
  controlplane: "kubernetes k8s",
  sidecar: "kubernetes k8s envoy",
  replicaset: "kubernetes k8s",
  daemon: "daemonset background process",
  job: "kubernetes task",
  autoscaler: "hpa horizontal kubernetes",
  volume: "pv pvc kubernetes disk",
  rollout: "kubernetes canary release",
  operator: "kubernetes reconciliation",
  fanout: "scatter fork",
  fanin: "gather merge",
  saga: "compensation transaction",
  outbox: "transactional database",
  inbox: "receive incoming",
  dedup: "idempotency duplicate",
  partition: "distribution topic",
  quorum: "consensus majority",
  backoff: "exponential retry",
  mirror: "shadow copy",
  ethernet: "lan rj45",
  fiber: "fibre optical cable",
  modem: "dsl cable broadband",
  bridge: "lan layer two",
  repeater: "relay amplifier",
  patch: "rack cabling",
  socket: "tcp websocket port",
  nat: "network nat",
  uplink: "transmit radio",
  downlink: "receive radio",
  board: "pcb embedded",
  resistor: "resistance",
  capacitor: "charge",
  oscillator: "clock crystal",
  diode: "rectifier",
  led: "led light lamp",
  relay: "coil contact",
  fuse: "protection",
  usb: "flash drive",
  accelerator: "fpga asic npu",
  plc: "programmable logic controller",
  hmi: "human machine interface scada",
  actuator: "piston linear",
  robot: "industrial automation",
  encoder: "rotation rotary position",
  joystick: "manual control",
  scanner: "inventory reader",
  hopper: "bulk feeder",
  crane: "hoist",
  drive: "inverter vfd",
  wind: "renewable generator",
  generator: "alternator",
  grid: "transmission pylon",
  ups: "uninterruptible power supply",
  charger: "ev vehicle",
  substation: "electric switchyard",
  inverter: "dc ac",
  hydro: "water power",
  fuel: "tank gas diesel",
  ground: "electrical earth",
  cooling: "hvac industrial",
  radiator: "thermal radiator",
  chiller: "refrigeration hvac",
  vent: "duct airflow",
  heater: "heating element",
  rain: "weather rain",
  anemometer: "wind speed",
  air: "particulate pollution",
  leak: "water drip",
  thermostat: "set point hvac",
  microscope: "laboratory optics",
  flask: "lab chemistry sample",
  spectrometer: "spectrum prism",
  sample: "specimen",
  waveform: "signal waveform scope",
  magnet: "magnetic field",
  lens: "focus optics",
  prism: "light polarizer",
  experiment: "a b testing split",
  calibration: "alignment reference",
  earth: "planet globe",
  moon: "lunar surface",
  sun: "solar star",
  comet: "meteor",
  constellation: "star map",
  eclipse: "occultation",
  galaxy: "spiral",
  horizon: "attitude reference",
  observations: "observation field",
  array: "radio telescope interferometer",
  console: "ground mission operations",
  radome: "ground station enclosure",
  payload: "cargo experiment",
  habitat: "lunar base habitation",
  airlock: "docking hatch",
  gyroscope: "inertial imu",
  recorder: "black box recording",
  groundtrack: "orbit pass map",
  waypoint: "navigation position",
  chronometer: "time synchronization utc",
  antenna: "dish ground station",
  satellite: "spacecraft",
  balancer: "lb traffic",
  external: "internet third party",
  wifi: "wireless access point wlan",
  dns: "domain name server resolver",
  cdn: "content delivery network",
  proxy: "reverse forward",
  processor: "cpu chip",
  gpu: "graphics accelerator",
  memory: "ram dimm",
  cluster: "kubernetes k8s",
  pod: "kubernetes k8s",
  container: "docker oci",
  vm: "vm hypervisor",
  browser: "web frontend",
  phone: "smartphone android ios",
  terminal: "console shell cli",
  user: "person operator",
  database: "sql postgres mysql",
  bucket: "s3 blob",
  cache: "redis",
  disk: "hdd volume",
  folder: "directory",
  tape: "archive",
  backup: "restore",
  table: "sql",
  document: "json nosql",
  vector: "embedding similarity",
  timeseries: "tsdb",
  queue: "fifo",
  broker: "kafka mqtt amqp",
  mail: "smtp",
  pubsub: "publish subscribe",
  deadletter: "dlq",
  api: "http rest grpc",
  function: "serverless lambda faas",
  scheduler: "cron job",
  worker: "background job",
  mesh: "sidecar",
  lock: "encryption",
  vault: "secret",
  certificate: "tls ssl",
  identity: "auth sso oauth oidc iam",
  fingerprint: "biometric",
  token: "jwt",
  traces: "span",
  metrics: "counter histogram",
  profiles: "flame graph",
  alert: "alarm bell",
  dashboard: "charts",
  git: "source control",
  registry: "artifact",
  flag: "toggle",
  sensor: "iot",
  temperature: "thermometer",
  gps: "location position",
  tower: "cellular mobile",
  model: "llm neural network",
  chatbot: "assistant",
  limiter: "throttle",
  scale: "scaling",
  zone: "az",
  private: "vpc",
  aircraft: "plane",
  vessel: "ship boat",
}
const normalize = (text) => text.toLowerCase().replace(/[-/]/g, " ").trim()
const search = new Map(
  items.map((item) => {
    const id = item.dataset.symbol
    const group = item.parentElement.dataset.group
    const otel = ["Observability", "Pipelines", "Measurements", "Diagnostics"].includes(group)
      ? "otel opentelemetry otlp"
      : ""
    return [item, normalize([id, item.textContent, group, keywords[id], otel].join(" "))]
  }),
)

function matches() {
  const query = normalize(filter.value)
  const words = query.split(/\s+/)
  const visible = []
  for (const link of items) {
    const group = link.parentElement.dataset.group
    link.hidden =
      (category.value !== "" && category.value !== group) ||
      (query === "ai" ? group !== "AI" : !words.every((word) => search.get(link).includes(word)))
    if (!link.hidden) visible.push(link)
  }
  for (const group of groups) group.hidden = !group.querySelector("a:not([hidden])")
  get("#matches").textContent = visible.length + " / " + items.length
  get("#no-results").hidden = visible.length !== 0
  return visible
}

function hash(item, theme) {
  const params = new URLSearchParams({ symbol: item.dataset.symbol, theme })
  if (category.value) params.set("group", category.value)
  return "#" + params
}

function preview(item, theme) {
  const id = item.dataset.symbol
  const catalog = get(".catalog")
  if (catalog.dataset.theme !== theme || catalog.dataset.category !== category.value) {
    for (const link of items) {
      if (catalog.dataset.theme !== theme) {
        link.querySelector("img").src = "./symbols/" + link.dataset.symbol + "-" + theme + ".svg"
      }
      link.href = hash(link, theme)
    }
    catalog.dataset.theme = theme
    catalog.dataset.category = category.value
  }
  for (const button of themes) {
    button.setAttribute("aria-pressed", button.dataset.theme === theme)
    button.onclick = () => {
      const next = button.dataset.theme
      if (next === theme) return
      history.pushState(null, "", hash(item, next))
      preview(item, next)
    }
  }
  get("#symbols [aria-current]")?.removeAttribute("aria-current")
  item.setAttribute("aria-current", "true")
  get("#spec img").src = item.querySelector("img").src
  get("#spec h2").textContent = item.textContent.trim()
  get("#meaning").textContent = item.getAttribute("aria-description")
  get("#part").textContent = "SYM / " + String(items.indexOf(item) + 1).padStart(3, "0")
  get(".download").href = get("#spec img").src
  property.textContent = 'symbol: "' + id + '"'
  copy.textContent = "Copy"
}

function show() {
  const params = new URLSearchParams(location.hash.slice(1))
  const theme = params.get("theme") === "manual" ? "manual" : "mission-control"
  category.value = params.get("group") ?? ""
  if (category.selectedIndex < 0) category.value = ""
  const requested = items.find((el) => el.dataset.symbol === params.get("symbol"))
  if (requested && category.value && requested.parentElement.dataset.group !== category.value) {
    category.value = ""
  }
  let visible = matches()
  if (!visible.length || requested?.hidden) {
    filter.value = ""
    visible = matches()
  }
  preview(requested ?? visible[0], theme)
}

function applyFilters() {
  const visible = matches()
  const query = normalize(filter.value)
  const theme = get(".catalog").dataset.theme
  // Retain a valid link for the selected category even when search hides the preview.
  const item =
    visible.find((link) => link.dataset.symbol === query) ??
    visible.find((link) => link.hasAttribute("aria-current")) ??
    visible[0] ??
    items.find((el) => el.parentElement.dataset.group === category.value) ??
    items[0]
  history.replaceState(null, "", hash(item, theme))
  preview(item, theme)
  if (get(".catalog").getBoundingClientRect().top < 0) {
    get(".housing").scrollIntoView()
  }
}
// A category can end in a partial row, especially when search is active.
function adjacentRow(visible, index, step) {
  const origin = visible[index]
  let i = index + step
  while (visible[i]?.offsetTop === origin.offsetTop) i += step
  const next = visible[i]
  if (!next) return origin
  let nearest = next
  const distance = (item) => Math.abs(item.offsetLeft - origin.offsetLeft)
  while (visible[i]?.offsetTop === next.offsetTop) {
    if (distance(visible[i]) < distance(nearest)) nearest = visible[i]
    i += step
  }
  return nearest
}

get("#symbols").onkeydown = (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const link = event.target.closest("a")
  if (!link) return
  const visible = items.filter((item) => !item.hidden)
  const index = visible.indexOf(link)
  const move = {
    ArrowLeft: () => visible[index - 1],
    ArrowRight: () => visible[index + 1],
    ArrowUp: () => adjacentRow(visible, index, -1),
    ArrowDown: () => adjacentRow(visible, index, 1),
    Home: () => visible[0],
    End: () => visible.at(-1),
  }
  if (!Object.hasOwn(move, event.key)) return
  event.preventDefault()
  move[event.key]()?.focus()
}

filter.oninput = category.onchange = applyFilters
get("#reset").onclick = () => {
  filter.value = ""
  category.value = ""
  applyFilters()
  filter.focus()
}
copy.onclick = async () => {
  const text = property.textContent
  try {
    await navigator.clipboard.writeText(text)
    if (property.textContent !== text) return
    copy.textContent = "Copied"
  } catch {
    if (property.textContent !== text) return
    window.getSelection().selectAllChildren(property)
    copy.textContent = "Selected"
  }
  clearTimeout(timer)
  timer = setTimeout(() => (copy.textContent = "Copy"), 2000)
}

window.addEventListener("hashchange", show)
show()
