import type { Snapshot, Measurement, TraceSpan, Log } from "./index.js"
export interface TimeRange {
  from: number
  to: number
  traceId?: string
  key?: string
  severity?: string
  text?: string
}
export interface HistoryProvider {
  query(range: TimeRange): Promise<Snapshot>
}

/** Apply one time window to samples, completed spans and their correlated evidence. */
export function filterHistory(data: Snapshot, range: TimeRange): Snapshot {
  const { from, to, traceId, key, severity, text } = range
  if (!Number.isFinite(from) || !Number.isFinite(to) || from > to) {
    throw new RangeError("Invalid history window")
  }

  const inside = (t: number) => t >= from && t <= to
  const spans: TraceSpan[] = []
  for (const { log, ...span } of data.spans) {
    if (
      !inside(span.endedAt) ||
      (key && span.key !== key) ||
      (traceId && span.traceId !== traceId.toLowerCase())
    ) {
      continue
    }

    const visible = log && inside(log.observedAt) ? log : undefined
    if (!matchesLog(visible, severity, text)) {
      continue
    }

    spans.push(visible ? { ...span, log: { ...visible } } : span)
  }

  return {
    samples: data.samples
      .filter((s) => inside(s.observedAt) && (!key || key === s.key))
      .map((s) => ({ ...s }))
      .sort((a, b) => a.observedAt - b.observedAt),
    spans: spans.sort((a, b) => a.startedAt - b.startedAt),
  }
}

/** Seek in either direction without carrying a future value or log into the past. */
export function replay(data: Snapshot, at: number): Snapshot {
  const snapshot = filterHistory(data, { from: -Number.MAX_VALUE, to: at })
  const latest = new Map<string, Measurement>()
  for (const sample of snapshot.samples) {
    latest.set(sample.key, sample)
  }

  return { samples: [...latest.values()], spans: snapshot.spans }
}

export function waterfall(spans: readonly TraceSpan[]) {
  if (!spans.length) {
    return []
  }

  const start = Math.min(...spans.map((s) => s.startedAt))
  const duration = Math.max(0.001, ...spans.map((s) => s.startedAt - start + s.durationMs))
  return [...spans]
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((span) => ({
      span,
      offsetMs: span.startedAt - start,
      left: (span.startedAt - start) / duration,
      width: span.durationMs / duration,
    }))
}

function matchesLog(log: Log | undefined, severity?: string, text?: string) {
  if (severity && log?.severity !== severity) {
    return false
  }

  return !text || Boolean(log?.message.toLowerCase().includes(text.toLowerCase()))
}
