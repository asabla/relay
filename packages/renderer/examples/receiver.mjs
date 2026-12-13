import { createOtlpStore } from "@relay/otlp"
import { routes } from "./signals.mjs"

// Only the opt-in loopback example exposes these routes.
export function receiver() {
  const store = createOtlpStore(routes)
  const paths = new Map(["metrics", "traces", "logs"].map((signal) => ["/v1/" + signal, signal]))

  return async (request, response) => {
    const reply = (status, data) => {
      response.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      })
      response.end(JSON.stringify(data))
    }

    const signal = paths.get(request.url)
    if (request.url === "/snapshot" && request.method === "GET") {
      return reply(200, store.snapshot())
    }

    if (!signal) {
      return reply(404, {})
    }

    if (request.method !== "POST") {
      return reply(405, {})
    }

    const type = request.headers["content-type"]?.split(";")[0].trim().toLowerCase()
    if (
      type !== "application/json" ||
      (request.headers["content-encoding"] ?? "identity") !== "identity"
    ) {
      return reply(415, { code: 3, message: "Expected uncompressed OTLP JSON" })
    }

    const chunks = []
    let size = 0
    try {
      for await (const chunk of request) {
        size += chunk.length
        if (size > 1024 * 1024) {
          return reply(413, { code: 8, message: "Export exceeds 1 MiB" })
        }

        chunks.push(chunk)
      }

      store.ingest(signal, JSON.parse(Buffer.concat(chunks).toString("utf8")))
    } catch {
      return reply(400, { code: 3, message: "Invalid OTLP JSON" })
    }

    reply(200, {})
  }
}
