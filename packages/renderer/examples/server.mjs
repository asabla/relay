import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"

// Serve only the example and compiled workspace modules on the loopback interface.
export function exampleServer() {
  return createServer(async (request, response) => {
    const path = request.url
    let file
    if (path === "/") file = "interactive.html"
    else if (path === "/station.mjs" || path === "/interactive.mjs") file = path.slice(1)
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
      path === "/" ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8",
    )
    response.end(body)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  exampleServer().listen(8080, "127.0.0.1", () => console.log("http://127.0.0.1:8080"))
}
