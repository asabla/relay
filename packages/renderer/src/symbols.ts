import type { Palette } from "./themes.js"

// Symbols use the same 120 by 96 drawing area as the ground station prototype.
function repeat(count: number, draw: (index: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join("")
}

export function drawSymbol(name: string, color: Palette): string {
  const plate = (
    y: number,
    h: number,
    w = 37,
    f: string = color.top,
  ) => `<g transform="translate(60 ${y})">
 <path fill="${color.side}" d="M-${w} 0v${h}l${w} 17  ${w} -17V0Z"/>
 <path fill="${color.board}" d="M0 17v${h}l${w} -17V0Z"/>
 <path fill="${f}" d="M-${w} 0 0 -17 ${w} 0 0 17Z"/>
 </g>`
  function server() {
    return (
      repeat(3, (k) => {
        const y = 59 - k * 19
        return (
          plate(y, 14) +
          `<g transform="translate(23 ${y})">
 <path d="M4 5l27 12m-27 -9 16 7" stroke="${color.shade}" stroke-width="1"/>
 <path d="M43 20l5 -2m4 -2 2 -1" stroke-width="3" stroke="${color.trace}"/>
 ${repeat(5, (j) => `<path d="M${60 + j * 2.6} ${11 - j * 1.16}v5" stroke="${color.shade}" stroke-width="1.2"/>`)}
 </g>`
        )
      }) +
      `<path d="M42 20l18 -8 19 9 -18 8Z" stroke="${color.shade}" fill="${color.side}"/>
  <path d="M48 20l13 6 12 -5" stroke="${color.trace}"/>`
    )
  }
  function antenna() {
    return `
 <path d="M22 84H96m-66 4h52" stroke="${color.shade}"/>
 <path d="M40 84l4 -6h31l5 6Z" fill="${color.side}"/>
 <path d="M46 78l9 -29h9l9 29ZM52 78l12 -20m-10 4 14 16m-17 -8h19" fill="${color.board}"/>
 <g transform="rotate(-36 56 39)">
 <path d="M18 37q38 60 76 0Z" fill="${color.side}"/>
 <path d="M19 38Q55 82 93 38M31 38Q55 92 81 38M44 40Q56 92 68 40M56 42v25" stroke="${color.shade}" stroke-width="1.2"/>
 <ellipse cx="56" cy="37" rx="38" ry="10" fill="${color.top}"/>
 <ellipse cx="56" cy="37" rx="31" ry="6.4" stroke="${color.shade}" stroke-width="1"/>
 <path d="M21 36 56 9 91 36M56 9v35" stroke-width="1.5"/>
 <path d="M51 12V6h10v6Z" fill="${color.trace}" stroke="${color.trace}"/>
 <path d="M47 0q9 -7 18 0M42 -5q14 -12 28 0M37 -10q19 -16 38 0" stroke="${color.trace}" stroke-width="2"/>
 </g>
 <circle cx="60" cy="61" r="6" fill="${color.top}"/><circle cx="60" cy="61" r="2" fill="${color.trace}" stroke="none"/>
 <path d="M78 52v13l-9 5" stroke="${color.shade}"/>`
  }
  function processor() {
    return (
      plate(60, 7, 43) +
      repeat(
        8,
        (j) =>
          `<path d="M${22 + j * 4.5} ${69 + j * 1.8}v5l-4 3m${80 - j * 9} -8v5l4 3" stroke-width="1.3"/>`,
      ) +
      `<path d="M29 40V60M60 54V72M91 40V60" stroke="${color.shade}" stroke-dasharray="3 3"/>` +
      plate(44, 6, 32) +
      plate(27, 11, 32, color.side) +
      `<path d="M36 27 60 15 84 27 60 39Z" fill="${color.top}" stroke="${color.trace}"/>
 <path d="M45 27l6 3 12 -6 6 3 6 -3M55 32l7 -4 5 2" stroke="${color.trace}" stroke-width="2"/>
 ${repeat(6, (j) => `<path d="M${33 + j * 4} ${34 + j * 2.1}v4M${87 - j * 4} ${34 + j * 2.1}v4" stroke="${color.trace}" stroke-width="1.6"/>`)}`
    )
  }
  function storage() {
    return (
      repeat(
        3,
        (j) => `<g transform="translate(60 ${58 - 19 * j})">
 <path d="M-30 0v17a30 10 0 0 0 60 0V0Z" fill="${color.side}"/>
 <path d="M-21 7v16m4 -15v16m4 -15v16M-24 13v8" stroke="${color.shade}" stroke-width="1.2"/>
 <ellipse rx="30" ry="10" fill="${color.top}"/>
 <path d="M11 17l6 -1m3 -1 3 -1" stroke="${color.trace}" stroke-width="2.8"/>
 </g>`,
      ) +
      `<ellipse cx="60" cy="20" rx="21" ry="6" stroke="${color.shade}" stroke-width="1.3"/>
  <ellipse cx="60" cy="20" rx="9" ry="2.6" fill="${color.side}" stroke="${color.shade}"/>`
    )
  }
  function queue() {
    return (
      plate(63, 5, 43) +
      repeat(
        5,
        (j) => `<g transform="translate(${22 + j * 12} ${46 - j * 5.5})">
  <path d="M0 -10l25 12v29l-25 -12Z" fill="${color.side}"/>
  <path d="M0 -10l5 -2 25 12 -5 2ZM25 2l5 -2v29l-5 2Z" fill="${color.top}"/>
  <path d="M4 -2l16 8m-16 -2 12 6m-12 0 16 8" stroke-width="1.3" stroke="${color.trace}"/></g>`,
      )
    )
  }
  function monitor() {
    return `<path d="M40 81l25 -11 20 9 -25 11Z" fill="${color.side}"/>
  <path d="M53 59v18l10 4 4 -2V65Z" fill="${color.top}"/>
  <path d="M22 11l8 -3 69 26v43l-8 3Z" fill="${color.top}"/>
 <path d="M22 11l69 26v43L22 54Z" fill="${color.side}"/>
 <g transform="matrix(1 .377 0 1 27 18)"><rect width="59" height="31" fill="${color.board}"/>
 <path d="M1 15h57M15 1v29m15 -29v29m15 -29v29" stroke="${color.shade}" stroke-width=".7"/>
 <path d="M4 17h10l4 -7 6 14 6 -19 6 16 6 -9 4 5h9" stroke="${color.trace}" stroke-width="2"/>
 <path d="M50 34h7" stroke="${color.trace}" stroke-width="2.5"/></g>`
  }

  switch (name) {
    case "antenna":
      return antenna()
    case "external":
      // A ground terminal with a globe above its network port.
      return plate(66, 8, 41) + `
  <path d="M69 84l15 -6" stroke="${color.trace}" stroke-width="3"/>
  <g transform="translate(60 36)">
    <circle r="31" fill="${color.board}"/>
    <ellipse rx="15" ry="31" stroke="${color.trace}"/>
    <path d="M-31 0h62M0 -31v62M-26 -17Q0 -7 26 -17M-26 17Q0 7 26 17" stroke="${color.trace}" stroke-width="1.5"/>
    <path d="M-21 -23a31 31 0 0 1 43 0" stroke="${color.ink}"/>
  </g>`
    case "server":
      return server()
    case "processor":
      return processor()
    case "storage":
      return storage()
    case "queue":
      return queue()
    case "monitor":
      return monitor()
    default:
      return plate(39, 26) + `<path d="M37 39l23 -10 23 10 -23 10Z" stroke="${color.trace}"/>`
  }
}
