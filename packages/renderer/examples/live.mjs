import { routes } from "./signals.mjs"

// The map always shows current measurements. The inspector can follow one request.
export function liveFeed(mode) {
  const selector = document.querySelector("#request")
  const evidence = document.querySelector("#evidence")
  const trace = document.querySelector("#trace")
  const span = document.querySelector("#span")
  const log = document.querySelector("#log")
  let target
  let spans = []
  let previousIds = []

  function inspect(id) {
    target = id
    evidence.hidden = !id
    if (!id) {
      return
    }

    const traceId = selector.value || spans[0]?.traceId
    const record = spans.find((s) => s.traceId === traceId && s.key === id)
    trace.textContent = traceId ?? "No trace in the last 60 s"
    span.textContent = record
      ? `${record.spanId} · ${id} · ${record.name} · ${record.durationMs.toFixed(1)} ms`
      : "No matching span"
    const entry = record?.log
    log.textContent = entry
      ? `${entry.severity} · ${record.spanId} · ${entry.message}`
      : "No matching log"
    log.style.color = /^(WARN|ERROR|FATAL)/i.test(entry?.severity ?? "") ? "#ffb55f" : "inherit"
  }

  selector.onchange = () => inspect(target)

  function setSpans(incoming) {
    spans = incoming
    const ids = [...new Set(spans.map((s) => s.traceId))]
    if (ids.length !== previousIds.length || ids.some((id, i) => id !== previousIds[i])) {
      const pinned = selector.value
      selector.replaceChildren(new Option("Latest trace", ""))
      if (pinned && !ids.includes(pinned)) {
        selector.add(new Option(pinned.slice(0, 12) + " · expired", pinned))
      }

      for (const id of ids) {
        selector.add(new Option(id.slice(0, 12), id))
      }

      selector.value = pinned
      previousIds = ids
    }

    inspect(target)
  }

  function subscribe(emit) {
    const controller = new AbortController()
    let timer
    mode.textContent = "OTLP · Connecting"

    async function poll() {
      try {
        const response = await fetch("/snapshot", {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]),
        })
        if (!response.ok) {
          throw new Error("Snapshot unavailable")
        }

        const snapshot = await response.json()
        if (controller.signal.aborted) {
          return
        }

        for (const sample of snapshot.samples) {
          emit(sample)
        }

        setSpans(snapshot.spans)
        mode.textContent =
          snapshot.samples.length || snapshot.spans.length
            ? "OTLP · Latest gauges · Traces from the last 60 s"
            : "OTLP · Waiting for data · Run npm run send:otel"
      } catch {
        if (controller.signal.aborted) {
          return
        }

        mode.textContent = "OTLP · Receiver unavailable · Retrying"
        setSpans([])
      }

      timer = setTimeout(poll, 1000)
    }

    poll()
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }

  function bindings(diagram) {
    return routes
      .filter((route) => diagram.nodes.some((n) => n.id === route.key))
      .map(({ key, unit }) => ({
        key,
        target: key,
        label: "Last duration",
        unit,
        warningAbove: 200,
        staleAfterMs: 30_000,
      }))
  }

  function controls(manual) {
    document.querySelector("#live").hidden = manual
    if (manual) {
      evidence.hidden = true
      target = null
    }
  }

  return { inspect, subscribe, bindings, controls }
}
