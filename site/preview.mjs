import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"

const root = new URL("../dist/pages/", import.meta.url)
const types = {
  json: "application/json",
  woff2: "font/woff2",
  txt: "text/plain",
  zip: "application/zip",
  html: "text/html",
  js: "text/javascript",
  mjs: "text/javascript",
  css: "text/css",
  svg: "image/svg+xml",
}

// Serve the built artifact under the same prefix as the GitHub project site.
export function preview() {
  return createServer(async (request, response) => {
    const path = request.url.split("?")[0]
    if (path === "/relay" || path === "/") {
      response.writeHead(302, { Location: "/relay/" }).end()
      return
    }

    const match =
      /^\/relay\/((?:[a-z-]+\/)?[a-zA-Z0-9-]+\.(?:html|css|m?js|svg|zip|woff2|txt|json|relay\.json))?$/.exec(
        path,
      )
    const name = match && (match[1] || "index.html")
    const body = name && (await readFile(new URL(name, root)).catch(() => undefined))
    if (!body) {
      response.writeHead(404).end("Not found")
      return
    }

    response.setHeader(
      "Content-Type",
      types[name.split(".").at(-1)] + (/\.(?:zip|woff2)$/.test(name) ? "" : "; charset=utf-8"),
    )
    response.end(body)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  preview().listen(8080, "127.0.0.1", () => console.log("http://127.0.0.1:8080/relay/"))
}
