import { symbols, symbolGroups } from "@relay/renderer"
import { keywords, normalize } from "../../../site/keywords.mjs"
import { meanings } from "../../../site/meanings.mjs"

const catalog = Object.entries(symbolGroups).flatMap(([category, ids]) =>
  ids.map((id) => ({
    id,
    name: symbols[id],
    category,
    meaning: meanings[id],
    keywords: (keywords[id] ?? "").split(" ").filter(Boolean),
  })),
)

export function search(query) {
  const words = normalize(query).split(/\s+/)
  return catalog
    .filter(({ id, name, category, keywords, meaning }) => {
      const telemetry = ["Observability", "Pipelines", "Measurements", "Diagnostics"].includes(
        category,
      )
      const index = normalize(
        [id, name, category, ...keywords, meaning, telemetry ? "opentelemetry otel otlp" : ""].join(
          " ",
        ),
      )
      return words.every((word) => index.includes(word))
    })
    .sort((a, b) => Number(b.id === normalize(query)) - Number(a.id === normalize(query)))
}
