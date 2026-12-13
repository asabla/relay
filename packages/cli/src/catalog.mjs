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

// Keep corrections conservative. Accept one edit or a swapped pair.
export function suggest(query) {
  const found = search(query)
  if (found.length || query.length < 3) {
    return found
  }

  const term = query.toLowerCase()
  return catalog.filter(({ id }) => {
    if (Math.abs(id.length - term.length) > 1) {
      return false
    }

    let i = 0
    while (i < id.length && id[i] === term[i]) {
      i++
    }

    if (id.length !== term.length) {
      return (
        id.slice(i + Number(id.length > term.length)) ===
        term.slice(i + Number(id.length < term.length))
      )
    }

    return (
      id.slice(i + 1) === term.slice(i + 1) ||
      (id[i] === term[i + 1] && id[i + 1] === term[i] && id.slice(i + 2) === term.slice(i + 2))
    )
  })
}

export function search(query) {
  const term = normalize(query)
  const words = term.split(/\s+/)

  function rank({ id, name, keywords }) {
    if (normalize(id) === term) {
      return 4
    }

    if (normalize(name) === term) {
      return 3
    }

    if (normalize(name).startsWith(term)) {
      return 2
    }

    return Number(keywords.includes(term))
  }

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
    .sort((a, b) => rank(b) - rank(a))
}
