import metadata from "../package.json" with { type: "json" }
import { once } from "node:events"
import { session } from "./tools.mjs"
import { createInterface } from "node:readline"

const versions = ["2025-11-25", "2025-06-18", "2025-03-26"]
const failure = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } })
const record = (value) => value !== null && typeof value === "object" && !Array.isArray(value)

export async function serve(source, outputDir, workspace) {
  const tools = session(source, outputDir, workspace)
  let phase = "initial"

  function respond(request) {
    if (!isRequest(request)) {
      return failure(null, -32600, "Invalid request")
    }

    const { id, method, params } = request
    if (id === undefined) {
      if (method === "notifications/initialized" && phase === "starting") {
        phase = "ready"
      }

      return
    }

    const ok = (result) => ({ jsonrpc: "2.0", id, result })
    if (method === "ping") {
      return ok({})
    }

    if (method === "initialize") {
      if (phase !== "initial" || !record(params) || typeof params.protocolVersion !== "string") {
        return failure(id, -32602, "Invalid initialization")
      }

      phase = "starting"
      return ok({
        protocolVersion: versions.includes(params.protocolVersion)
          ? params.protocolVersion
          : versions[0],
        capabilities: { tools: {} },
        serverInfo: { name: "relay", version: metadata.version },
      })
    }

    if (phase !== "ready") {
      return failure(id, -32002, "Initialize the session first")
    }

    if (method === "tools/list") {
      return ok({ tools: tools.list })
    }

    if (method === "tools/call") {
      return callTool(tools, id, params, ok)
    }

    return failure(id, -32601, "Unknown method")
  }

  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    let response
    try {
      response = respond(JSON.parse(line))
    } catch (error) {
      response =
        error instanceof SyntaxError
          ? failure(null, -32700, "Invalid JSON")
          : failure(null, -32603, "Internal error")
    }

    if (response && !process.stdout.write(JSON.stringify(response) + "\n")) {
      await once(process.stdout, "drain")
    }
  }
}

function isRequest(request) {
  return (
    record(request) &&
    request.jsonrpc === "2.0" &&
    typeof request.method === "string" &&
    (request.id === undefined || typeof request.id === "string" || Number.isSafeInteger(request.id))
  )
}

function callTool(tools, id, params, ok) {
  if (
    !record(params) ||
    !tools.has(params.name) ||
    (params.arguments !== undefined && !record(params.arguments))
  ) {
    return failure(id, -32602, "Expected a listed tool and its arguments")
  }

  const result = (data, isError = false) =>
    ok({
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: data,
      isError,
    })
  try {
    return result(tools.call(params.name, params.arguments ?? {}))
  } catch (error) {
    return result({ error: error.issue ?? { code: "ERROR", message: error.message } }, true)
  }
}
