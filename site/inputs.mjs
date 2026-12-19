import { createOtlpStore } from "@relay/otlp"
import { mkdir, mkdtemp, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { zipSync } from "fflate"

// Derive both revisions and the downloadable patch from the same package manifests.
export async function repository(directory, discover) {
  const root = await mkdtemp(join(tmpdir(), "relay-sample-"))
  try {
    const manifests = {
      web: { orders: "1.0.0", audit: "1.0.0" },
      orders: { storage: "1.0.0" },
      storage: {},
      audit: {},
    }
    const files = {}
    for (const [name, dependencies] of Object.entries(manifests)) {
      const path = name + "/package.json"
      const data = JSON.stringify({ name, version: "1.0.0", dependencies }, null, 2) + "\n"
      await mkdir(join(root, name))
      await writeFile(join(root, path), data)
      files[path] = Buffer.from(data)
    }

    const initial = discover(root)
    const file = "orders/package.json"
    const original = files[file].toString().trimEnd().split("\n")
    const updated = JSON.parse(files[file])
    updated.dependencies.audit = "1.0.0"
    const content = JSON.stringify(updated, null, 2) + "\n"
    const lines = content.trimEnd().split("\n")
    const patch = [
      `--- a/${file}`,
      `+++ b/${file}`,
      `@@ -1,${original.length} +1,${lines.length} @@`,
      ...original.map((line) => "-" + line),
      ...lines.map((line) => "+" + line),
    ]
    files["orders.patch"] = Buffer.from(patch.join("\n") + "\n")
    await writeFile(new URL("packages.zip", directory), zipSync(files))
    await writeFile(join(root, file), content)
    return [initial, discover(root)]
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

// This synthetic trace predates the site build. Keep all five fixture spans.
export function paymentHistory(input) {
  const routes = input.resourceSpans.map(({ resource }) => {
    const key = resource.attributes.find((item) => item.key === "service.name").value.stringValue
    return {
      key,
      operation: "POST /order",
      resource: { "service.name": key },
      metric: "duration",
      unit: "ms",
    }
  })
  const store = createOtlpStore(routes, Number.MAX_SAFE_INTEGER)
  store.ingest("traces", input)
  const { spans } = store.snapshot()
  const records = input.resourceSpans.flatMap((group) =>
    group.scopeSpans.flatMap((scope) => scope.spans),
  )
  const samples = spans.map((span) => {
    const raw = records.find((item) => item.traceId === span.traceId && item.spanId === span.spanId)
    const status = raw.attributes.find((attr) => attr.key === "http.response.status_code").value
      .intValue
    span.httpStatus = Number(status)
    span.name = span.key + " " + status
    return { key: span.key, value: span.durationMs, unit: "ms", observedAt: span.endedAt }
  })
  return { samples, spans }
}
