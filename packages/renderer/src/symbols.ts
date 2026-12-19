import { mission } from "./mission.js"
import { environment } from "./environment.js"
import { controls } from "./controls.js"
import { links } from "./links.js"
import { platform } from "./platform.js"
import { instruments } from "./instruments.js"
import { workloads } from "./workloads.js"
import { infrastructure } from "./infrastructure.js"
import { pen } from "./drawing.js"
import { network } from "./network.js"
import { hardware } from "./hardware.js"
import { data } from "./data.js"
import { services } from "./services.js"
import { security } from "./security.js"
import { signals } from "./signals.js"
import { delivery } from "./delivery.js"
import { plant } from "./plant.js"
import { sensors } from "./sensors.js"
import { themes, type Palette } from "./themes.js"

const drawings = {
  ...mission,
  ...environment,
  ...controls,
  ...links,
  ...platform,
  ...instruments,
  ...workloads,
  ...infrastructure,
  ...network,
  ...hardware,
  ...data,
  ...services,
  ...security,
  ...signals,
  ...delivery,
  ...plant,
  ...sensors,
}

const labels = {
  cache: "Cache",
  gateway: "Gateway",
  traces: "Traces",
  logs: "Logs",
  metrics: "Metrics",
  storage: "Storage",
  rover: "Rover",
  observatory: "Observatory",
  telescope: "Telescope",
  station: "Space station",
  capsule: "Capsule",
  lander: "Lander",
  planet: "Planet",
  orbit: "Orbit",
  router: "Router",
  switch: "Switch",
  wifi: "Wi-Fi",
  dns: "DNS",
  proxy: "Proxy",
  cdn: "CDN",
  rack: "Server rack",
  cluster: "Cluster",
  pod: "Pod",
  vm: "Virtual machine",
  gpu: "GPU",
  memory: "Memory",
  edge: "Edge device",
  browser: "Browser",
  laptop: "Laptop",
  phone: "Mobile phone",
  tablet: "Tablet",
  terminal: "Terminal",
  user: "User",
  team: "Team",
  kiosk: "Kiosk",
  watch: "Smartwatch",
  disk: "Disk drive",
  tape: "Tape drive",
  folder: "Folder",
  file: "File",
  backup: "Backup",
  warehouse: "Data warehouse",
  table: "Table",
  graph: "Graph database",
  document: "Document store",
  vector: "Vector index",
  timeseries: "Time series",
  lake: "Data lake",
  stream: "Stream",
  index: "Search index",
  shard: "Shard",
  replica: "Replica",
  topic: "Topic",
  broker: "Broker",
  mail: "Email",
  webhook: "Webhook",
  pubsub: "Pub/sub",
  retry: "Retry",
  deadletter: "Dead letter queue",
  batch: "Batch",
  api: "API",
  function: "Function",
  worker: "Worker",
  scheduler: "Scheduler",
  microservice: "Microservice",
  mesh: "Service mesh",
  workflow: "Workflow",
  search: "Search",
  payment: "Payment",
  notification: "Notification",
  firewall: "Firewall",
  lock: "Lock",
  key: "Key",
  vault: "Vault",
  certificate: "Certificate",
  shield: "Shield",
  identity: "Identity provider",
  fingerprint: "Fingerprint",
  token: "Token",
  vpn: "VPN",
  profiles: "Profiles",
  alert: "Alert",
  dashboard: "Dashboard",
  gauge: "Gauge",
  heartbeat: "Heartbeat",
  events: "Events",
  receiver: "Receiver",
  exporter: "Exporter",
  sampler: "Sampler",
  filter: "Filter",
  transform: "Transform",
  aggregate: "Aggregator",
  buffer: "Buffer",
  enrich: "Enrichment",
  route: "Routing",
  pipeline: "Pipeline",
  git: "Git repository",
  branch: "Branch",
  build: "Build",
  test: "Test",
  deploy: "Deployment",
  package: "Package",
  registry: "Registry",
  config: "Configuration",
  code: "Code",
  flag: "Feature flag",
  factory: "Factory",
  pump: "Pump",
  valve: "Valve",
  tank: "Tank",
  motor: "Motor",
  fan: "Fan",
  power: "Power",
  battery: "Battery",
  solar: "Solar array",
  transformer: "Transformer",
  sensor: "Sensor",
  temperature: "Temperature",
  pressure: "Pressure",
  flow: "Flow meter",
  meter: "Smart meter",
  camera: "Camera",
  radar: "Radar",
  gps: "GPS",
  tower: "Radio tower",
  humidity: "Humidity",
  model: "AI model",
  agent: "AI agent",
  inference: "Inference",
  embedding: "Embedding",
  dataset: "Dataset",
  training: "Training",
  prompt: "Prompt",
  context: "Context",
  tool: "Tool call",
  chatbot: "Chatbot",
  breaker: "Circuit breaker",
  timeout: "Timeout",
  limiter: "Rate limiter",
  failover: "Failover",
  redundancy: "Redundancy",
  health: "Health check",
  scale: "Autoscaling",
  snapshot: "Snapshot",
  incident: "Incident",
  maintenance: "Maintenance",
  region: "Region",
  zone: "Availability zone",
  datacenter: "Data center",
  subnet: "Subnet",
  ingress: "Ingress",
  egress: "Egress",
  peering: "Peering",
  tunnel: "Tunnel",
  endpoint: "Endpoint",
  private: "Private cloud",
  drone: "Drone",
  aircraft: "Aircraft",
  vessel: "Vessel",
  truck: "Truck",
  train: "Train",
  car: "Car",
  depot: "Depot",
  port: "Cargo port",
  beacon: "Beacon",
  conveyor: "Conveyor",
  counter: "Counter",
  histogram: "Histogram",
  latency: "Latency",
  throughput: "Throughput",
  percentile: "Percentile",
  budget: "Error budget",
  span: "Span",
  exemplar: "Exemplar",
  baggage: "Baggage",
  heatmap: "Heatmap",
  probe: "Signal probe",
  correlation: "Correlation",
  redaction: "Redaction",
  scraper: "Scraper",
  detector: "Resource detector",
  connector: "Connector",
  tailsample: "Tail sampler",
  annotation: "Annotation",
  breakpoint: "Breakpoint",
  audit: "Audit trail",
  namespace: "Namespace",
  controlplane: "Control plane",
  sidecar: "Sidecar",
  replicaset: "Replica set",
  daemon: "Daemon",
  job: "Job",
  autoscaler: "Autoscaler",
  volume: "Persistent volume",
  rollout: "Rolling update",
  operator: "Operator",
  fanout: "Fan-out",
  fanin: "Fan-in",
  saga: "Saga",
  outbox: "Outbox",
  inbox: "Inbox",
  dedup: "Deduplication",
  partition: "Partition",
  quorum: "Quorum",
  backoff: "Backoff",
  mirror: "Traffic mirror",
  ethernet: "Ethernet",
  fiber: "Optical fiber",
  modem: "Modem",
  bridge: "Bridge",
  repeater: "Repeater",
  patch: "Patch panel",
  socket: "Socket",
  nat: "Address translation",
  uplink: "Uplink",
  downlink: "Downlink",
  board: "Circuit board",
  resistor: "Resistor",
  capacitor: "Capacitor",
  oscillator: "Oscillator",
  diode: "Diode",
  led: "Indicator",
  relay: "Electrical relay",
  fuse: "Fuse",
  usb: "USB device",
  accelerator: "Accelerator",
  plc: "PLC",
  hmi: "Operator panel",
  actuator: "Actuator",
  robot: "Robot arm",
  encoder: "Encoder",
  joystick: "Joystick",
  scanner: "Barcode scanner",
  hopper: "Hopper",
  crane: "Overhead crane",
  drive: "Motor drive",
  wind: "Wind turbine",
  generator: "Generator",
  grid: "Power grid",
  ups: "UPS",
  charger: "Charging station",
  substation: "Substation",
  inverter: "Power inverter",
  hydro: "Hydroelectric dam",
  fuel: "Fuel supply",
  ground: "Earth ground",
  cooling: "Cooling tower",
  radiator: "Heat exchanger",
  chiller: "Chiller",
  vent: "Air vent",
  heater: "Heater",
  rain: "Precipitation",
  anemometer: "Anemometer",
  air: "Air quality",
  leak: "Leak detector",
  thermostat: "Thermostat",
  microscope: "Microscope",
  flask: "Flask",
  spectrometer: "Spectrometer",
  sample: "Sample vial",
  waveform: "Oscilloscope",
  magnet: "Magnet",
  lens: "Optical lens",
  prism: "Optical filter",
  experiment: "Experiment",
  calibration: "Calibration",
  earth: "Earth",
  moon: "Moon",
  sun: "Sun",
  comet: "Comet",
  constellation: "Constellation",
  eclipse: "Eclipse",
  galaxy: "Galaxy",
  horizon: "Horizon",
  observations: "Sky survey",
  array: "Dish array",
  console: "Flight console",
  radome: "Radome",
  payload: "Payload",
  habitat: "Habitat",
  airlock: "Airlock",
  gyroscope: "Gyroscope",
  recorder: "Data recorder",
  groundtrack: "Ground track",
  waypoint: "Waypoint",
  chronometer: "Mission clock",
} satisfies Record<keyof typeof drawings, string>

/** Display names for the built-in symbols, indexed by diagram symbol ID. */
export const symbols = Object.freeze({
  antenna: "Antenna",
  server: "Server",
  processor: "Processor",
  queue: "Message queue",
  monitor: "Monitor",
  external: "External service",
  satellite: "Satellite",
  balancer: "Load balancer",
  cloud: "Cloud service",
  container: "Container",
  database: "Database",
  bucket: "Object store",
  bus: "Event bus",
  collector: "Collector",
  ...labels,
})

export type SymbolName = keyof typeof symbols

/** Symbol IDs grouped by use. Each symbol belongs to one group. */
export const symbolGroups = Object.freeze({
  Space: Object.freeze([
    "antenna",
    "satellite",
    "rover",
    "observatory",
    "telescope",
    "station",
    "capsule",
    "lander",
    "planet",
    "orbit",
  ] as const),
  Networks: Object.freeze([
    "gateway",
    "balancer",
    "external",
    "cloud",
    "router",
    "switch",
    "wifi",
    "dns",
    "proxy",
    "cdn",
  ] as const),
  Compute: Object.freeze([
    "server",
    "container",
    "processor",
    "rack",
    "cluster",
    "pod",
    "vm",
    "gpu",
    "memory",
    "edge",
  ] as const),
  Clients: Object.freeze([
    "monitor",
    "browser",
    "laptop",
    "phone",
    "tablet",
    "terminal",
    "user",
    "team",
    "kiosk",
    "watch",
  ] as const),
  Storage: Object.freeze([
    "storage",
    "database",
    "bucket",
    "cache",
    "disk",
    "tape",
    "folder",
    "file",
    "backup",
    "warehouse",
  ] as const),
  Data: Object.freeze([
    "table",
    "graph",
    "document",
    "vector",
    "timeseries",
    "lake",
    "stream",
    "index",
    "shard",
    "replica",
  ] as const),
  Messaging: Object.freeze([
    "queue",
    "bus",
    "topic",
    "broker",
    "mail",
    "webhook",
    "pubsub",
    "retry",
    "deadletter",
    "batch",
  ] as const),
  Services: Object.freeze([
    "api",
    "function",
    "worker",
    "scheduler",
    "microservice",
    "mesh",
    "workflow",
    "search",
    "payment",
    "notification",
  ] as const),
  Security: Object.freeze([
    "firewall",
    "lock",
    "key",
    "vault",
    "certificate",
    "shield",
    "identity",
    "fingerprint",
    "token",
    "vpn",
  ] as const),
  Observability: Object.freeze([
    "collector",
    "metrics",
    "logs",
    "traces",
    "profiles",
    "alert",
    "dashboard",
    "gauge",
    "heartbeat",
    "events",
  ] as const),
  Pipelines: Object.freeze([
    "receiver",
    "exporter",
    "sampler",
    "filter",
    "transform",
    "aggregate",
    "buffer",
    "enrich",
    "route",
    "pipeline",
  ] as const),
  Delivery: Object.freeze([
    "git",
    "branch",
    "build",
    "test",
    "deploy",
    "package",
    "registry",
    "config",
    "code",
    "flag",
  ] as const),
  Facilities: Object.freeze([
    "factory",
    "pump",
    "valve",
    "tank",
    "motor",
    "fan",
    "power",
    "battery",
    "solar",
    "transformer",
  ] as const),
  Sensors: Object.freeze([
    "sensor",
    "temperature",
    "pressure",
    "flow",
    "meter",
    "camera",
    "radar",
    "gps",
    "tower",
    "humidity",
  ] as const),
  AI: Object.freeze([
    "model",
    "agent",
    "inference",
    "embedding",
    "dataset",
    "training",
    "prompt",
    "context",
    "tool",
    "chatbot",
  ] as const),
  Reliability: Object.freeze([
    "breaker",
    "timeout",
    "limiter",
    "failover",
    "redundancy",
    "health",
    "scale",
    "snapshot",
    "incident",
    "maintenance",
  ] as const),
  Boundaries: Object.freeze([
    "region",
    "zone",
    "datacenter",
    "subnet",
    "ingress",
    "egress",
    "peering",
    "tunnel",
    "endpoint",
    "private",
  ] as const),
  Transport: Object.freeze([
    "drone",
    "aircraft",
    "vessel",
    "truck",
    "train",
    "car",
    "depot",
    "port",
    "beacon",
    "conveyor",
  ] as const),
  Measurements: Object.freeze([
    "counter",
    "histogram",
    "latency",
    "throughput",
    "percentile",
    "budget",
    "span",
    "exemplar",
    "baggage",
    "heatmap",
  ] as const),
  Diagnostics: Object.freeze([
    "probe",
    "correlation",
    "redaction",
    "scraper",
    "detector",
    "connector",
    "tailsample",
    "annotation",
    "breakpoint",
    "audit",
  ] as const),
  Orchestration: Object.freeze([
    "namespace",
    "controlplane",
    "sidecar",
    "replicaset",
    "daemon",
    "job",
    "autoscaler",
    "volume",
    "rollout",
    "operator",
  ] as const),
  Patterns: Object.freeze([
    "fanout",
    "fanin",
    "saga",
    "outbox",
    "inbox",
    "dedup",
    "partition",
    "quorum",
    "backoff",
    "mirror",
  ] as const),
  Connectivity: Object.freeze([
    "ethernet",
    "fiber",
    "modem",
    "bridge",
    "repeater",
    "patch",
    "socket",
    "nat",
    "uplink",
    "downlink",
  ] as const),
  Electronics: Object.freeze([
    "board",
    "resistor",
    "capacitor",
    "oscillator",
    "diode",
    "led",
    "relay",
    "fuse",
    "usb",
    "accelerator",
  ] as const),
  Automation: Object.freeze([
    "plc",
    "hmi",
    "actuator",
    "robot",
    "encoder",
    "joystick",
    "scanner",
    "hopper",
    "crane",
    "drive",
  ] as const),
  Energy: Object.freeze([
    "wind",
    "generator",
    "grid",
    "ups",
    "charger",
    "substation",
    "inverter",
    "hydro",
    "fuel",
    "ground",
  ] as const),
  Climate: Object.freeze([
    "cooling",
    "radiator",
    "chiller",
    "vent",
    "heater",
    "rain",
    "anemometer",
    "air",
    "leak",
    "thermostat",
  ] as const),
  Research: Object.freeze([
    "microscope",
    "flask",
    "spectrometer",
    "sample",
    "waveform",
    "magnet",
    "lens",
    "prism",
    "experiment",
    "calibration",
  ] as const),
  Astronomy: Object.freeze([
    "earth",
    "moon",
    "sun",
    "comet",
    "constellation",
    "eclipse",
    "galaxy",
    "horizon",
    "observations",
    "array",
  ] as const),
  Mission: Object.freeze([
    "console",
    "radome",
    "payload",
    "habitat",
    "airlock",
    "gyroscope",
    "recorder",
    "groundtrack",
    "waypoint",
    "chronometer",
  ] as const),
} satisfies Record<string, readonly SymbolName[]>)

export function isSymbolName(value: unknown): value is SymbolName {
  return typeof value === "string" && Object.hasOwn(symbols, value)
}

// Symbols use the same 120 by 96 drawing area as the ground station prototype.
function repeat(count: number, draw: (index: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join("")
}

export function drawSymbol(name: string, color: Palette): string {
  return `<g transform="translate(-60 -48)" fill="none" stroke="${color.ink}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${artwork(name, color)}</g>`
}

function artwork(name: string, color: Palette): string {
  if (Object.hasOwn(drawings, name)) {
    return drawings[name as keyof typeof drawings](pen(color))
  }

  const plate = (
    y: number,
    h: number,
    w = 37,
    f: string = color.top,
  ) => `<g transform="translate(60 ${y})">
 <path fill="${color.side}" d="M-${w} 0v${h}l${w} 17  ${w} -17V0Z"/>
 <path fill="${color.board}" d="M0 17v${h}l${w} -17V0Z"/>
 <path fill="${f}" d="M-${w} 0 0 -17 ${w} 0 0 17Z"/>
 </g>`

  function server() {
    return (
      repeat(3, (k) => {
        const y = 59 - k * 19
        return (
          plate(y, 14) +
          `<g transform="translate(23 ${y})">
 <path d="M4 5l27 12m-27 -9 16 7" stroke="${color.shade}" stroke-width="1"/>
 <path d="M43 20l7 -3" stroke-width="3" stroke="${k === 2 ? color.accent : color.trace}"/>
 ${repeat(5, (j) => `<path d="M${60 + j * 2.6} ${11 - j * 1.16}v5" stroke="${color.shade}" stroke-width="1.2"/>`)}
 </g>`
        )
      }) +
      `<path d="M42 20l18 -8 19 9 -18 8Z" stroke="${color.shade}" fill="${color.side}"/>
  <path d="M48 20l13 6 12 -5" stroke="${color.trace}"/>`
    )
  }

  function antenna() {
    return `
 <path d="M22 84H96m-66 4h52" stroke="${color.shade}"/>
 <path d="M40 84l4 -6h31l5 6Z" fill="${color.side}"/>
 <path d="M46 78l9 -29h9l9 29ZM52 78l12 -20m-10 4 14 16m-17 -8h19" fill="${color.board}"/>
 <g transform="rotate(-36 56 39)">
 <path d="M18 37q38 60 76 0Z" fill="${color.side}"/>
 <path d="M19 38Q55 82 93 38M31 38Q55 92 81 38M44 40Q56 92 68 40M56 42v25" stroke="${color.shade}" stroke-width="1.2"/>
 <ellipse cx="56" cy="37" rx="38" ry="10" fill="${color.top}"/>
 <ellipse cx="56" cy="37" rx="31" ry="6.4" stroke="${color.shade}" stroke-width="1"/>
 <path d="M21 36 56 9 91 36M56 9v35" stroke-width="1.5"/>
 <path d="M51 12V6h10v6Z" fill="${color.trace}" stroke="${color.trace}"/>
 <path d="M47 0q9 -7 18 0M42 -5q14 -12 28 0M37 -10q19 -16 38 0" stroke="${color.trace}" stroke-width="2"/>
 </g>
 <circle cx="60" cy="61" r="6" fill="${color.top}"/><circle cx="60" cy="61" r="2" fill="${color.trace}" stroke="none"/>
 <path d="M78 52v13l-9 5" stroke="${color.shade}"/>`
  }

  function processor() {
    return (
      plate(60, 7, 43) +
      repeat(
        8,
        (j) =>
          `<path d="M${23 + j * 4.5} ${69 + j * 1.8}v5l-4 3M${97 - j * 4.5} ${69 + j * 1.8}v5l4 3" stroke-width="1.3"/>`,
      ) +
      `<path d="M29 40V60M60 54V72M91 40V60" stroke="${color.shade}" stroke-dasharray="3 3"/>` +
      plate(44, 6, 32) +
      plate(27, 11, 32, color.side) +
      `<path d="M36 27 60 15 84 27 60 39Z" fill="${color.top}" stroke="${color.trace}"/>
 <path d="M45 27L60 20L75 27L60 34Z" fill="${color.trace}" stroke="${color.trace}"/>
 ${repeat(6, (j) => `<path d="M${33 + j * 4} ${34 + j * 2.1}v4M${87 - j * 4} ${34 + j * 2.1}v4" stroke="${color.trace}" stroke-width="1.6"/>`)}`
    )
  }

  function queue() {
    return (
      plate(64, 7, 43) +
      repeat(4, (i) => {
        const x = 65 - i * 15,
          y = 15 + i * 7
        return `<g transform="translate(${x} ${y}) skewY(24)">
      <rect width="37" height="27" rx="2" fill="${i === 3 ? color.top : color.side}"/>
      <path d="M1 2L18 16L36 2M1 26L13 13M36 26L24 13" stroke="${color.trace}"/>
      </g>`
      }) +
      `<path d="M68 76L90 66M82 64L90 66L87 73" stroke="${color.accent}" stroke-width="3"/>`
    )
  }

  function monitor() {
    return `<path d="M40 81l25 -11 20 9 -25 11Z" fill="${color.side}"/>
  <path d="M53 59v18l10 4 4 -2V65Z" fill="${color.top}"/>
  <path d="M22 11l8 -3 69 26v43l-8 3Z" fill="${color.top}"/>
 <path d="M22 11l69 26v43L22 54Z" fill="${color.side}"/>
 <g transform="matrix(1 .377 0 1 27 18)"><rect width="59" height="31" fill="${color.trace === themes.manual.trace ? "#16383e" : color.board}"/>
 <path d="M1 15h57M15 1v29m15 -29v29m15 -29v29" stroke="${color.shade}" stroke-width=".7"/>
 <path d="M4 17h10l4 -7 6 14 6 -19 6 16 6 -9 4 5h9" stroke="${color.trace === themes.manual.trace ? "#80e6cf" : color.trace}" stroke-width="2"/>
 <path d="M50 34h7" stroke="${color.trace}" stroke-width="2.5"/></g>`
  }

  function satellite() {
    const wing = (x: number) => `<g transform="translate(${x} 30)">
      <rect width="29" height="35" rx="1" fill="${color.trace === themes.manual.trace ? color.trace : color.side}"/>
      <path d="M3 3H26V32H3ZM11 3V32M19 3V32M3 13H26M3 23H26" stroke="${color.trace === themes.manual.trace ? color.top : color.trace}" stroke-width="1.25"/></g>`
    return `<g transform="translate(6 5) scale(.9) rotate(-26 60 48)">
      <path d="M21 47H99" stroke-width="6"/>${wing(9)}${wing(82)}
      <path d="M44 26L52 20H68L76 26V67L68 73H52L44 67Z" fill="${color.top}"/>
      <rect x="51" y="26" width="18" height="41" fill="${color.side}"/>
      <path d="M44 36H76M44 57H76M60 20V10M52 11Q60 5 68 11" stroke="${color.ink}"/>
      <circle cx="60" cy="47" r="6" fill="${color.gold}" stroke="${color.trace}"/>
      <path d="M54 74L51 82H69L66 74M56 31H64" stroke="${color.trace}"/>
    </g>`
  }

  function database() {
    return `<path d="M28 22V72A32 12 0 0 0 92 72V22" fill="${color.side}"/>
      <ellipse cx="60" cy="22" rx="32" ry="12" fill="${color.top}"/>
      <path d="M28 40a32 12 0 0 0 64 0M28 57a32 12 0 0 0 64 0"/>
      <path d="M35 34v39M40 37v38" stroke="${color.shade}" stroke-width="1.3"/>
      ${repeat(3, (i) => `<path d="M68 ${42 + i * 16}l11 -2m4 -2 3 -2" stroke="${color.trace}" stroke-width="3"/>`)}
      <path d="M46 22l14 -6 14 6 -14 6Z" fill="${color.gold}" stroke="${color.trace}"/>`
  }

  function bus() {
    return (
      plate(65, 7, 42) +
      `<path d="M28 57V24M60 45V10M92 57V24" stroke="${color.shade}" stroke-dasharray="3 4"/>
      <path d="M27 58L60 43L93 58L60 73Z" fill="${color.side}"/>
      <path d="M28 32L60 17L92 32M60 17V66M28 32V57M92 32V57" stroke="${color.trace}" stroke-width="3"/>
      ${[
        [28, 31],
        [60, 16],
        [92, 31],
        [28, 57],
        [60, 66],
        [92, 57],
      ]
        .map(
          ([x, y]) =>
            `<circle cx="${x}" cy="${y}" r="8" fill="${color.top}"/><circle cx="${x}" cy="${y}" r="3" fill="${color.accent}" stroke="none"/>`,
        )
        .join("")}`
    )
  }

  function container() {
    return `<path d="M19 31L68 9L101 24V65L52 87L19 72Z" fill="${color.top}"/>
      <path d="M19 31L52 46V87L19 72Z" fill="${color.side}"/>
      <path d="M52 46L101 24V65L52 87Z" fill="${color.board}"/>
      <path d="M35 39V79M25 42V65M45 51V74" stroke="${color.shade}"/>
      ${repeat(6, (i) => `<path d="M${59 + i * 7} ${49 - i * 3.1}v29" stroke="${color.shade}" stroke-width="2.5"/>`)}
      <path d="M25 53L32 56M39 59L45 62M38 31L66 18L82 25L54 38Z" stroke="${color.trace}"/>`
  }

  function bucket() {
    return `<path d="M25 24L34 74Q60 94 86 74L95 24Z" fill="${color.side}"/>
      <ellipse cx="60" cy="24" rx="35" ry="13" fill="${color.top}"/>
      <ellipse cx="60" cy="24" rx="28" ry="8" fill="${color.board}" stroke="${color.shade}"/>
      <path d="M29 45Q60 65 91 45M32 63Q60 83 88 63" stroke="${color.shade}"/>
      <path d="M50 44L60 40L70 44V55L60 60L50 55Z" fill="${color.board}" stroke="${color.trace}"/>
      <path d="M50 44L60 49L70 44M60 49V60" stroke="${color.trace}"/>`
  }

  function collector() {
    return (
      plate(67, 7, 37) +
      `<path d="M52 51V68L60 72L68 68V51Z" fill="${color.side}"/>
     <path d="M24 32L49 56Q60 64 71 56L96 32Z" fill="${color.top}"/>
     <path d="M40 37L55 56M80 37L65 56" stroke="${color.shade}"/>
     <ellipse cx="60" cy="32" rx="36" ry="11" fill="${color.board}"/>
     <ellipse cx="60" cy="32" rx="27" ry="7" stroke="${color.shade}"/>
     <path d="M27 11L43 31M34 29L43 31V22M60 6V33M54 26L60 33L66 26M93 11L77 31M86 29L77 31V22" stroke="${color.trace}" stroke-width="3"/>
     <path d="M60 63V68" stroke="${color.accent}" stroke-width="4"/>`
    )
  }

  function balancer() {
    return (
      plate(58, 14, 42) +
      `<path d="M60 62V35M30 40V26H90V40M60 20V8" stroke="${color.trace}" stroke-width="3"/>
      <path d="M23 35L30 42L37 35M53 51L60 58L67 51M83 35L90 42L97 35" stroke="${color.trace}" stroke-width="3"/>
      <path d="M49 26L60 15L71 26L60 37Z" fill="${color.side}"/>
      <path d="M68 79L74 76M79 74L85 71M90 69L96 66" stroke="${color.trace}" stroke-width="3"/>`
    )
  }

  function cloud() {
    return (
      plate(66, 7, 38) +
      `<path d="M38 59C14 59 12 28 34 27C39 4 73 1 81 24C106 20 111 58 86 59Z" fill="${color.top}"/>
      <path d="M33 51Q19 40 36 34M44 26Q57 7 73 26" stroke="${color.shade}"/>
      <path d="M51 69V36L43 44M51 36L59 44M69 35V69L61 61M69 69L77 61" stroke="${color.trace}" stroke-width="3"/>`
    )
  }

  switch (name) {
    case "satellite":
      return satellite()
    case "balancer":
      return balancer()
    case "cloud":
      return cloud()
    case "container":
      return container()
    case "database":
      return database()
    case "bucket":
      return bucket()
    case "bus":
      return bus()
    case "collector":
      return collector()
    case "antenna":
      return `<g transform="translate(6 16) scale(.89 .85)">${antenna()}</g>`
    case "external":
      // A ground terminal with a globe above its network port.
      return (
        plate(66, 8, 41) +
        `
  <path d="M69 84l15 -6" stroke="${color.trace}" stroke-width="3"/>
  <g transform="translate(60 36)">
    <circle r="31" fill="${color.board}"/>
    <ellipse rx="15" ry="31" stroke="${color.trace}"/>
    <path d="M-31 0h62M0 -31v62M-26 -17Q0 -7 26 -17M-26 17Q0 7 26 17" stroke="${color.trace}" stroke-width="1.5"/>
    <path d="M-21 -23a31 31 0 0 1 43 0" stroke="${color.ink}"/>
  </g>`
      )
    case "server":
      return server()
    case "processor":
      return processor()
    case "queue":
      return queue()
    case "monitor":
      return monitor()
    default:
      return plate(39, 26) + `<path d="M37 39l23 -10 23 10 -23 10Z" stroke="${color.trace}"/>`
  }
}
