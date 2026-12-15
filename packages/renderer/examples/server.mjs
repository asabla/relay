import { receiver } from "./receiver.mjs"
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"

const assets = new Set([
  "/interactive.mjs",
  "/live.mjs",
  "/signals.mjs",
  "/station.mjs",
  "/simulation.css",
  "/console.mjs",
  "/mission.mjs",
  "/simulation.mjs",
])

// Serve only the example and compiled workspace modules on the loopback interface.
export function exampleServer({ otel = false } = {}) {
  const receive = otel && receiver()
  return createServer(async (request, response) => {
    const path = request.url
    if (receive && (path === "/snapshot" || path.startsWith("/v1/"))) {
      if (
        request.headers.host !== "127.0.0.1:" + request.socket.localPort ||
        request.headers.origin
      ) {
        response.writeHead(403).end()
        return
      }

      return receive(request, response)
    }

    const file = assetFile(path, receive)

    const body = file && (await readFile(new URL(file, import.meta.url)).catch(() => undefined))
    if (!body) {
      response.writeHead(404).end("Not found")
      return
    }

    const type = file.endsWith(".html") ? "html" : file.endsWith(".css") ? "css" : "javascript"
    response.setHeader("Content-Type", "text/" + type + "; charset=utf-8")
    response.end(body)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const otel = process.argv.includes("--otel")
  exampleServer({ otel }).listen(8080, "127.0.0.1", () => {
    console.log("http://127.0.0.1:8080" + (otel ? "/otel" : ""))
    if (otel) {
      console.log("Run npm run send:otel in a second terminal to send a request.")
    }
  })
}

function assetFile(path, receive) {
  let file
  if (path === "/" || (receive && path === "/otel")) {
    file = "interactive.html"
  } else if (path === "/simulation") {
    file = "simulation.html"
  } else if (assets.has(path)) {
    file = path.slice(1)
  } else if (/^\/(core|renderer|otlp)\/[a-z]+(?:-[a-z]+)*\.js$/.test(path)) {
    const [, pkg, name] = path.split("/")
    file = `../../${pkg}/dist/${name}`
  }

  return file
}
