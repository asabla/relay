import type { Diagram, DiagramNode } from "@relay/core"
import type { DependencyDirection } from "./focus.js"
import { themes, type Palette } from "./themes.js"
import { xml } from "./xml.js"

// Reserve a little extra space for fallback fonts. Never split XML entities
// or surrogate pairs. Only break a word when it cannot fit on a line by itself.
function lines(text: string, width: number) {
  const result: string[] = []
  const advance = (char: string) => (/[ -~]/.test(char) ? 9 : 15)
  for (const paragraph of text.split(/\r\n?|\n/)) {
    let line = ""
    let used = 0
    for (const word of paragraph.match(/\S+/gu) ?? []) {
      let length = 0
      for (const char of word) {
        length += advance(char)
      }

      if (line && used + 9 + length > width) {
        result.push(line)
        line = ""
        used = 0
      }

      if (line) {
        line += " "
        used += 9
      }

      for (const char of word) {
        if (used + advance(char) > width) {
          result.push(line)
          line = ""
          used = 0
        }

        line += char
        used += advance(char)
      }
    }

    if (line) {
      result.push(line)
    }
  }

  return result
}

function key({ id, label }: DiagramNode) {
  return id === label ? id : id + " · " + label
}

/** Append a drawing index below the grid without moving the diagram. */
export function sheetIndex(
  diagram: Diagram,
  width: number,
  top: number,
  color: Palette,
  notes: boolean,
  target: string | undefined,
  direction: DependencyDirection | undefined,
) {
  const entries = notes ? diagram.nodes.filter((node) => node.description) : []
  if (!entries.length && !direction) {
    return { height: top, markup: "" }
  }

  const emphasis = color === themes.manual ? color.stripe : color.accent
  let y = top
  const parts: string[] = []
  if (direction && target) {
    const node = diagram.nodes.find((n) => n.id === target)
    const edge = diagram.edges.find((e) => e.id === target)
    const caption = lines(
      node ? key(node) : edge ? `${target} · ${edge.from} → ${edge.to}` : target,
      width - 162,
    )
    parts.push(`<g data-direction="${direction}">
      <path d="M22 ${y + 13}h4v16h-4z" fill="${color.accent}"/>
      <text x="36" y="${y + 26}" fill="${emphasis}" font-weight="bold" letter-spacing="1">${direction.toUpperCase()}</text>
      ${caption.map((line, i) => `<text x="140" y="${y + 26 + 18 * i}">${xml(line)}</text>`).join("")}
    </g>`)
    y += 42 + (caption.length - 1) * 18
  }

  if (entries.length) {
    const columns = Math.min(entries.length, Math.max(1, Math.floor(width / 480)))
    const stride = (width - 20) / columns
    parts.push(`<path d="M20 ${y + 1}H${width - 20}" stroke="${color.grid}"/>
      <text x="22" y="${y + 27}" fill="${color.muted}" font-weight="bold" letter-spacing="1.5">COMPONENT NOTES</text>
      <text x="${width - 22}" y="${y + 27}" text-anchor="end" fill="${color.muted}">${String(entries.length).padStart(2, "0")}</text>`)
    y += 42
    for (let i = 0; i < entries.length; i += columns) {
      let rowHeight = 0
      entries.slice(i, i + columns).forEach((node, column) => {
        const x = 22 + stride * column
        const title = lines(key(node), stride - 30)
        const body = lines(node.description!, stride - 30)
        const ink = node.id === target ? emphasis : color.trace
        parts.push(`<g data-note="${xml(node.id)}" transform="translate(${x} ${y})">
          <path d="M0 0H${stride - 24}" stroke="${color.grid}"/>
          <path d="M0 0h24" stroke="${ink}" stroke-width="3"/>
          ${title.map((line, j) => `<text y="${21 + 18 * j}" fill="${ink}" font-weight="bold">${xml(line)}</text>`).join("")}
          ${body.map((line, j) => `<text y="${25 + 18 * (title.length + j)}">${xml(line)}</text>`).join("")}
        </g>`)
        rowHeight = Math.max(rowHeight, 26 + 18 * (title.length + body.length))
      })
      y += rowHeight
    }

    y += 4
  }

  return {
    height: y,
    markup: `<g font-family="monospace" font-size="13" fill="${color.text}">
      <rect y="${top}" width="100%" height="${y - top}" fill="${color.header}"/>
      ${parts.join("\n")}
    </g>`,
  }
}
