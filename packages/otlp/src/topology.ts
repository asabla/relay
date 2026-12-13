import { groups, context, readSpan } from "./decode.js"

/** Infer service calls from parent span IDs. Drop ambiguous parentage or missing evidence. */
export function discoverServices(...exports: unknown[]) {
  const nodes = new Map<string, { id: string; label: string; symbol: string; zone: string }>()
  const calls = new Map<string, { id: string; from: string; to: string; label: string }>()
  const indexed = new Map<string, string | null>()
  const links: { to: string; parent: string }[] = []
  for (const data of exports) {
    for (const { resource, records } of groups("traces", data)) {
      const service = serviceIdentity(resource)
      if (!service) {
        continue
      }

      const { id, name, env, namespace } = service
      for (const record of records) {
        const ids = context(record),
          span = readSpan(record)
        if (!ids || !span) {
          continue
        }

        nodes.set(id, {
          id,
          label: name,
          symbol: "server",
          zone: [env, namespace].filter(Boolean).join(" / ") || "Services",
        })
        const prefix = JSON.stringify([env, ids.traceId])
        const key = prefix + ids.spanId
        indexed.set(key, indexed.has(key) && indexed.get(key) !== id ? null : id)
        if (span.parentSpanId) {
          links.push({ to: id, parent: prefix + span.parentSpanId })
        }
      }
    }
  }

  for (const { to, parent } of links) {
    const from = indexed.get(parent)
    if (from && from !== to) {
      const id = "call:" + from + "→" + to
      calls.set(id, { id, from, to, label: "Span" })
    }
  }

  return {
    id: "services",
    title: "Observed service calls",
    nodes: [...nodes.values()],
    edges: [...calls.values()],
  }
}

function serviceIdentity(resource: Map<string, string>) {
  const name = resource.get("service.name")
  if (!name?.trim()) {
    return
  }

  const env = resource.get("deployment.environment.name") || ""
  const namespace = resource.get("service.namespace") || ""
  const id = [
    env && encodeURIComponent(env),
    namespace && "ns:" + encodeURIComponent(namespace),
    encodeURIComponent(name),
  ]
    .filter(Boolean)
    .join("/")

  return { id, name, env, namespace }
}
