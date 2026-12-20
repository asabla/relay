import { defineDiagram } from "@relay/core"

function diagram(id, title, zones, nodes, edges) {
  return defineDiagram({
    id,
    title,
    nodes: nodes.map(([id, label, symbol, x, y, description, detail]) => ({
      id,
      label,
      symbol,
      at: [x, y],
      zone: zones[x],
      description,
      ...(detail ? { detail } : {}),
    })),
    edges: edges.map(([from, to, label, kind]) => ({
      id: from + "-" + to,
      from,
      to,
      label,
      ...(kind ? { kind } : {}),
    })),
  })
}

export const network = diagram(
  "NET 07",
  "Earth observation",
  ["Downlink", "Ingestion", "Exchange", "Processing", "Delivery"],
  [
    ["rx", "Downlink", "downlink", 0, 1, "Receive an image frame from the spacecraft."],
    [
      "intake",
      "Intake",
      "gateway",
      1,
      1,
      "Authenticate each frame and store the original image.",
      "IN 01",
    ],
    [
      "auth",
      "Auth EXT",
      "identity",
      1,
      0,
      "External identity provider. The verifier records the HTTP response.",
    ],
    ["raw", "Raw store", "bucket", 1, 2, "Store the original frame and publish a receipt."],
    [
      "queue",
      "Job queue",
      "queue",
      2,
      1,
      "Frames waiting for the processor. The active job has left the queue.",
    ],
    [
      "processor",
      "Processor",
      "processor",
      3,
      1,
      "Resolve the orbit, process two tiles in parallel and merge them.",
      "PR 02",
    ],
    [
      "resolver",
      "Resolver",
      "server",
      3,
      0,
      "Request orbit data. Retry failed calls with increasing delays.",
    ],
    [
      "orbit",
      "Orbit EXT",
      "orbit",
      2,
      0,
      "External orbit provider. The resolver records the HTTP response.",
    ],
    ["tiles", "Tile store", "storage", 4, 1, "Write the merged image to object storage."],
    ["catalog", "Catalog", "database", 4, 0, "Index the image for retrieval."],
    ["bus", "Event bus", "bus", 2, 2, "Deliver the receipt independently of image processing."],
    [
      "notify",
      "Notifier",
      "notification",
      3,
      2,
      "Send a receipt when the original frame is stored.",
    ],
    [
      "sms",
      "SMS EXT",
      "phone",
      4,
      2,
      "External message provider. The notifier records the HTTP response.",
    ],
  ],
  [
    ["rx", "intake", "UDP", "stream"],
    ["intake", "auth", "HTTPS"],
    ["intake", "raw", "S3"],
    ["intake", "queue", "AMQP", "event"],
    ["queue", "processor", "AMQP", "event"],
    ["processor", "resolver", "gRPC"],
    ["resolver", "orbit", "HTTPS"],
    ["processor", "tiles", "S3"],
    ["tiles", "catalog", "SQL"],
    ["raw", "bus", "NATS", "event"],
    ["bus", "notify", "NATS", "event"],
    ["notify", "sms", "HTTPS"],
  ],
)

const intake = diagram(
  "IN 01",
  "Frame intake",
  ["Read header", "Authenticate", "Persist"],
  [
    ["parse", "Parser", "processor", 0, 0, "Read the frame header."],
    ["verify", "Verifier", "shield", 1, 0, "Check the sender with the external identity provider."],
    ["write", "Writer", "server", 2, 0, "Store the frame before scheduling work."],
  ],
  [
    ["parse", "verify", "Header"],
    ["verify", "write", "Frame"],
  ],
)

const processor = diagram(
  "PR 02",
  "Image processor",
  ["Dispatch", "Parallel tiles", "Assembly"],
  [
    ["fetch", "Loader", "fanout", 0, 1, "Wait for the orbit solution before dispatching tiles."],
    ["west", "Worker A", "worker", 1, 0, "Process the western tile."],
    ["east", "Worker B", "worker", 1, 2, "Process the eastern tile."],
    ["merge", "Merger", "fanin", 2, 1, "Wait for both workers and combine their tiles."],
  ],
  [
    ["fetch", "west", "West"],
    ["fetch", "east", "East"],
    ["west", "merge", "Tile"],
    ["east", "merge", "Tile"],
  ],
)

export const diagrams = [network, intake, processor]
export const nodes = diagrams.flatMap((d) => d.nodes)
export const external = new Set(["auth", "orbit", "sms"])

export function measurement(id) {
  if (id === "queue") {
    return { label: "Queue depth", unit: "jobs", warningAbove: 1 }
  }

  if (external.has(id)) {
    return { label: "HTTP response", unit: "HTTP", warningAbove: 399 }
  }

  return { label: "Duration", unit: "ms", warningAbove: 200 }
}
