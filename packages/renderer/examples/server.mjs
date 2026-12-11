import { receiver } from "./receiver.mjs"
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"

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
    let file
    if (path === "/" || (receive && path === "/otel")) file = "interactive.html"
    else if (
      path === "/live.mjs" ||
      path === "/signals.mjs" ||
      path === "/station.mjs" ||
      path === "/interactive.mjs"
    )
      file = path.slice(1)
    else if (/^\/(core|renderer)\/[a-z]+\.js$/.test(path)) {
      const [, pkg, name] = path.split("/")
      file = `../../${pkg}/dist/${name}`
    }
    const body = file && (await readFile(new URL(file, import.meta.url)).catch(() => undefined))
    if (!body) {
      response.writeHead(404).end("Not found")
      return
    }
    response.setHeader(
      "Content-Type",
      file === "interactive.html" ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8",
    )
    response.end(body)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const otel = process.argv.includes("--otel")
  exampleServer({ otel }).listen(8080, "127.0.0.1", () => {
    console.log("http://127.0.0.1:8080" + (otel ? "/otel" : ""))
    if (otel) console.log("Run npm run send:otel in a second terminal to send a request.")
  })
}
