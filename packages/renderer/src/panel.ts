import { themes, type Theme } from "./themes.js"
import { xml } from "./xml.js"

export type InstrumentKind =
  "dial" | "digital" | "segments" | "warning" | "lamp" | "strip" | "sparkline" | "scope" | "custom"
export interface Instrument {
  kind: InstrumentKind
  label: string
  unit?: string
  values: readonly number[]
  /** Nondecreasing observation times for proportional spacing in trend plots. */
  times?: readonly number[]
  min: number
  max: number
  warningAbove?: number
  theme?: Theme
  /** Local custom geometry for a 200 by 52 plot, using SVG path data only. */
  plot?: (samples: readonly number[]) => string
}
export interface Glyph {
  outline: string
  detail?: string
  signal?: string
}

function path(d: string, ink: string, width = 2) {
  if (typeof d !== "string" || !d.trim() || /[^0-9eE., +\-MmZzLlHhVvCcSsQqTtAa]/.test(d)) {
    throw new TypeError("Expected SVG path coordinates")
  }

  return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
}

export function glyph(g: Glyph, theme: Theme) {
  const c = themes[theme]
  return (
    path(g.outline, c.ink, 2.4) +
    (g.detail ? path(g.detail, c.muted, 1.5) : "") +
    (g.signal ? path(g.signal, c.trace, 3) : "")
  )
}

function ticks(count: number, fn: (i: number) => string) {
  return Array.from({ length: count }, (_, i) => fn(i)).join("")
}

/** A static, script-free instrument. Sample order is oldest to newest. */
export function renderInstrument({
  kind,
  label,
  unit = "",
  min,
  max,
  values,
  times,
  warningAbove,
  theme = "mission-control",
  plot,
}: Instrument) {
  if (!Object.hasOwn(themes, theme)) {
    throw new RangeError("Unknown Relay theme")
  }

  validateScale(values, min, max, warningAbove)
  validateTimes(values, times)
  const c = themes[theme],
    value = values.at(-1)!
  const warn = warningAbove !== undefined && value > warningAbove
  const ink = warn ? c.warning : c.trace
  const ratio = (n: number) => Math.min(1, Math.max(0, (n - min) / (max - min)))
  const level = ratio(value)
  const reading = xml(Number(value.toPrecision(5)) + " " + unit)
  const title = xml(label) + " · " + (warn ? "Warning · " : "") + reading

  function scopeCaption() {
    let caption = ""
    const limit = warningAbove === undefined ? "" : "Limit " + warningAbove + " " + unit
    const short = reading.length <= 9
    caption += `<text x="14" y="32" font-weight="bold" font-size="${short ? 22 : 14}" ${reading.length > 23 ? 'textLength="214" lengthAdjust="spacingAndGlyphs"' : ""}>${reading}</text>`
    if (short && limit && limit.length <= 14) {
      caption += `<text x="230" y="30" text-anchor="end" font-size="10" fill="${warn ? ink : c.muted}">${xml(limit)}</text>`
    }

    return caption
  }

  function trendPlot() {
    let face = ""
    const elapsed = times ? times.at(-1)! - times[0]! : 0
    const xs = (i: number) =>
      14 +
      216 *
        (times && elapsed ? (times[i]! - times[0]!) / elapsed : i / Math.max(1, values.length - 1))
    const scope = kind === "scope"
    const ys = (v: number) => 92 - (scope ? 48 : 41) * ratio(v)
    if (kind !== "sparkline") {
      face =
        ticks(11, (i) => `<path d="M${14 + 21.6 * i} ${scope ? 44 : 50}V92" stroke="${c.grid}"/>`) +
        ticks(5, (i) => `<path d="M14 ${ys(min + (max - min) * (i / 4))}h216" stroke="${c.grid}"/>`)
    }

    if (warningAbove !== undefined && warningAbove >= min && warningAbove <= max) {
      face += `<path d="M14 ${ys(warningAbove)}h216" stroke="${c.warning}" stroke-dasharray="4 4"/>`
    }

    const points = values.map((v, i) => [xs(i), ys(v)].join(",")).join(" ")
    if (kind === "strip" || scope) {
      face += `<polygon points="14,92 ${points} ${xs(values.length - 1)},92" fill="${ink}" opacity=".12"/>`
    }

    face += `<polyline points="${points}" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="${xs(values.length - 1)}" cy="${ys(value)}" r="3" fill="${ink}"/>`
    if (scope) {
      face += scopeCaption()
    } else {
      face += `<text x="14" y="41">${reading}</text>`
    }

    return face
  }

  let face = ""
  switch (kind) {
    case "dial": {
      const angle = (v: number) => -120 + 240 * v
      face =
        ticks(
          21,
          (i) =>
            `<path transform="rotate(${angle(i / 20)} 55 73)" d="M55 32v${i % 5 ? 5 : 10}" stroke="${c.muted}" stroke-width="2"/>`,
        ) +
        `<path d="M55 73V39" transform="rotate(${angle(level)} 55 73)" stroke="${ink}" stroke-width="3"/><circle cx="55" cy="73" r="5" fill="${ink}"/><text x="116" y="58" font-size="18">${reading}</text><text x="116" y="80" fill="${c.muted}">${min} – ${max}</text>`
      break
    }

    case "digital":
      face = `<text x="15" y="79" font-weight="bold" font-size="34">${reading}</text>`
      break
    case "lamp":
    case "warning":
      face = `<g transform="translate(43 63)">${warn ? `<path d="M0 -23L24 19H-24Z" fill="${ink}"/><text x="0" y="12" text-anchor="middle" fill="${c.background}" font-size="23">!</text>` : `<circle r="20" stroke="${ink}" stroke-width="2"/><circle r="14" fill="${ink}"/>`}</g><text x="83" y="59" font-size="18">${warn ? "WARNING" : warningAbove === undefined ? "READING" : "NOMINAL"}</text><text x="83" y="80">${reading}</text>`
      break
    case "segments":
      face =
        ticks(
          20,
          (i) =>
            `<rect x="${13 + i * 11}" y="45" width="8" height="22" fill="${i / 20 < level ? ink : c.grid}"/>`,
        ) +
        `<text x="13" y="89">${reading}</text><text x="230" y="89" text-anchor="end" fill="${c.muted}">${min} – ${max}</text>`
      break
    case "custom":
      if (!plot) {
        throw new TypeError("Supply a plot callback")
      }

      face = `<g transform="translate(22 37)">${path(plot(values.map(ratio)), ink)}</g>`
      break
    case "scope":
    case "strip":
    case "sparkline": {
      face = trendPlot()
      break
    }

    default:
      throw new RangeError("Unknown instrument")
  }

  const height = kind === "scope" ? 126 : 104
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" viewBox="0 0 244 ${height}" width="244" height="${height}" fill="${ink}" font-family="monospace" font-size="12">
 <title>${title}</title><rect width="244" height="100%" rx="3" fill="${c.background}"/>
 <path d="M0 0h244v27H0Z" fill="${c.header}"/><text x="13" y="18" font-weight="bold" fill="${c.text}">${xml(label)}</text>
 ${warn ? `<path d="M216 18l4-9m4 9 4-9m4 9 4-9" stroke="${ink}" stroke-width="3"/>` : ""}
 <g transform="translate(0 ${kind === "scope" ? 23 : 0})">${face}</g></svg>`
}

function validateScale(values: readonly number[], min: number, max: number, warningAbove?: number) {
  if (
    !Array.isArray(values) ||
    !values.length ||
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    !Number.isFinite(max - min) ||
    max <= min ||
    !values.every(Number.isFinite) ||
    (warningAbove !== undefined && !Number.isFinite(warningAbove))
  ) {
    throw new RangeError("Supply finite readings and an increasing scale")
  }
}

function validateTimes(values: readonly number[], times?: readonly number[]) {
  if (
    times &&
    (!Array.isArray(times) ||
      times.length !== values.length ||
      !Number.isFinite(times.at(-1)! - times[0]!) ||
      times.some((v, i) => !Number.isFinite(v) || (i > 0 && v < times[i - 1]!)))
  ) {
    throw new RangeError("Supply one timestamp per sample in chronological order")
  }
}
