import { once } from "node:events"
import { mkdirSync, writeFileSync, mkdtempSync } from "node:fs"
import { join } from "node:path"
import { exampleServer } from "../packages/renderer/examples/server.mjs"
import { sendRequest } from "../packages/renderer/examples/send.mjs"
import { station, decoder, gateway } from "../packages/renderer/examples/station.mjs"
import { openHistory } from "@relay/otlp/sqlite"

// Record real SDK exports from the example. No collector or remote backend is required.
const dir = "dist/recordings"
mkdirSync(dir, { recursive: true })
const output = mkdtempSync(join(dir, "station-"))
const db = openHistory(join(output, "readings.sqlite"))
const server = exampleServer({ otel: true }).listen(0, "127.0.0.1")
try {
  await once(server, "listening")
  const endpoint = "http://127.0.0.1:" + server.address().port
  const from = Date.now()
  for (const slow of [false, true, false]) {
    const id = await sendRequest(endpoint, slow)
    const snapshot = await (await fetch(endpoint + "/snapshot")).json()
    if (!snapshot.spans.some((span) => span.traceId === id)) {
      throw Error("Missing SDK trace")
    }

    db.append(snapshot)
  }

  const history = await db.query({ from, to: Date.now() })
  const save = (file, data) =>
    writeFileSync(join(output, file), JSON.stringify(data, null, 2) + "\n")
  save("station.history.json", history)
  save("station.relay.json", { version: "1.0", ...station, details: [gateway, decoder] })
  console.log("Open station.relay.json and load station.history.json in Flight lab from", output)
} finally {
  server.close()
  db.close()
}
