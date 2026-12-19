import type { Palette } from "./themes.js"

// Draw in the 120 × 96 symbol frame. Keep the primary outline heavier than seams
// and use trace ink for the part that identifies the component at a small size.
export function pen(c: Palette) {
  type Face = "board" | "side" | "top" | "trace"
  const face = (d: string, fill: Face) => `<path d="${d}" fill="${c[fill]}"/>`
  const top = (d: string) => face(d, "top")
  const side = (d: string) => face(d, "side")
  const board = (d: string) => face(d, "board")
  const line = (d: string) => `<path d="${d}"/>`
  const detail = (d: string) => `<path d="${d}" stroke="${c.shade}" stroke-width="1.3"/>`
  const trace = (d: string, width = 3) =>
    `<path d="${d}" stroke="${c.trace}" stroke-width="${width}"/>`
  const oval = (x: number, y: number, rx: number, ry: number, fill: Face = "top") =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c[fill]}"/>`
  const disc = (x: number, y: number, r: number, fill: Face = "top") => oval(x, y, r, r, fill)
  const lamp = (x: number, y: number, r = 3) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.trace}" stroke="none"/>`
  const box = (x: number, y: number, w: number, h: number, fill: Face = "side", r = 3) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c[fill]}"/>`
  const indicator = (x: number, y: number, r = 3) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.accent}" stroke="none"/>`
  const node = (x: number, y: number, r = 8) => disc(x, y, r) + lamp(x, y, r * 0.4)
  const base = () =>
    side("M20 64V72L60 90L100 72V64Z") +
    top("M20 64L60 46L100 64L60 82Z") +
    line("M60 82V90") +
    detail("M27 72L40 78M45 80L51 83") +
    trace("M70 82L78 78M84 76L90 73", 2)
  const panel = (screen: string) =>
    top("M20 20L30 14H100V70L90 76H20Z") +
    side("M20 20H90V76H20Z") +
    line("M90 20L100 14") +
    box(26, 26, 58, 40, "board", 1) +
    detail("M28 71H44M49 71H54M93 30L97 27M93 36L97 33M93 42L97 39M93 48L97 45") +
    trace("M69 71H71M76 71H81", 2.5) +
    screen
  return {
    top,
    side,
    board,
    line,
    detail,
    trace,
    oval,
    disc,
    lamp,
    box,
    node,
    base,
    panel,
    indicator,
  }
}

export type Drawings = Record<string, (p: ReturnType<typeof pen>) => string>
