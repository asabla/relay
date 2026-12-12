import type { Drawings } from "./drawing.js"

export const network = {
  // Space
  rover: ({ line, lamp, top, board, node, side, detail, trace, disc }) =>
    line("M40 48V21H46V43M80 39V13") +
    lamp(80, 10) +
    top("M29 13L41 7H60V21L48 27H29Z") +
    board("M29 13H48V27H29Z") +
    node(39, 20, 5) +
    side("M13 44L69 31L106 44V58L52 72L13 58Z") +
    top("M13 44L69 31L106 44L52 57Z") +
    board("M30 44L68 35L89 43L52 52Z") +
    detail("M42 41L63 49M55 38L76 46M41 48L78 39") +
    trace("M20 52L35 57M59 60L81 55", 2.5) +
    disc(25, 67, 11, "side") +
    disc(96, 63, 11, "side") +
    disc(73, 70, 11, "side") +
    disc(49, 76, 11, "side") +
    node(25, 67, 6) +
    node(96, 63, 6) +
    node(73, 70, 6) +
    node(49, 76, 6),
  observatory: ({ side, top, line, detail, trace, oval }) =>
    side("M23 45V72Q60 94 97 72V45Z") +
    oval(60, 45, 37, 11) +
    top("M23 45A37 37 0 0 1 97 45Q60 67 23 45Z") +
    side("M50 10Q73 17 70 55L85 52Q84 16 59 8Z") +
    line("M23 55Q60 77 97 55M48 81V66M71 81V66") +
    detail("M30 44Q31 22 49 15M28 62V71M33 65V74M38 67V76") +
    trace("M60 14Q76 25 77 46M55 73H63"),
  telescope: ({ top, side, board, line, trace, node, detail }) =>
    line("M58 48L36 85H44L59 60L77 85H85L64 47M60 58V79") +
    board("M13 57L33 47L39 58L19 69Z") +
    side("M25 42L66 22L82 51L40 72Z") +
    top("M55 22L84 8L104 44L74 59Z") +
    board("M81 10Q74 16 85 34Q96 51 104 44Q110 36 100 20Q90 4 81 10Z") +
    trace("M86 16Q83 24 98 39M33 47L53 37") +
    detail("M34 38L49 67M49 31L59 50") +
    node(60, 54, 9),
  station: ({ side, top, board, box, detail, trace, node }) =>
    side("M13 42H107V54H13ZM54 15H66V81H54Z") +
    [16, 78]
      .map(
        (x) =>
          box(x, 12, 26, 72, "board", 1) +
          trace(`M${x + 5} 17h16v20h-16ZM${x + 5} 59h16v20h-16Z`, 1.5) +
          detail(`M${x + 13} 17v20m0 22v20M${x} 27h26m-26 15h26m-26 12h26m-26 15h26`),
      )
      .join("") +
    top("M47 25L54 19H66L73 25V71L66 77H54L47 71Z") +
    board("M47 37H73V59H47Z") +
    node(60, 48),
  capsule: ({ top, board, side, line, detail, trace, oval }) =>
    side("M27 58L35 78Q60 91 85 78L93 58Z") +
    oval(60, 58, 33, 12) +
    top("M27 56L48 16H72L93 56Q60 75 27 56Z") +
    oval(60, 16, 12, 5, "side") +
    board("M46 45L53 29H67L74 45L68 52H52Z") +
    detail("M48 23L34 54M72 23L86 54M47 69L49 78M73 69L71 78") +
    line("M60 30V50") +
    trace("M50 43L54 35M66 35L70 43M56 75H64"),
  lander: ({ top, side, board, line, detail, trace, node }) =>
    line("M37 53L19 81M83 53L101 81M25 72L43 64M95 72L77 64M60 60V86M70 29V9H83") +
    side("M11 83L15 78H23L27 83ZM93 83L97 78H105L109 83ZM52 89L56 84H64L68 89Z") +
    side("M29 43L44 33H76L91 43V58L78 65H42L29 58Z") +
    top("M36 41L45 22H72L84 41V49H36Z") +
    board("M43 40L49 28H68L76 40Z") +
    detail("M42 50V64M78 50V64M60 29V39") +
    trace("M49 57H70M71 13H82") +
    node(60, 44, 4),
  planet: ({ disc, trace, detail, line }) =>
    disc(60, 48, 35, "side") +
    detail("M34 29Q53 45 89 31M27 39Q47 52 72 44M40 69Q61 80 82 66") +
    line("M26 48C-18 83 21 91 83 51C124 24 118 9 87 24") +
    trace("M26 55C-3 80 42 73 89 42Q111 26 93 29", 2.5) +
    disc(93, 68, 6) +
    trace("M19 11V23M13 17H25", 2),
  orbit: ({ detail, disc, trace, node }) =>
    detail("M17 30C28 -3 117 43 103 69C86 99 5 61 17 30Z") +
    disc(60, 48, 28, "side") +
    detail("M37 33L53 38L51 48L62 54L59 69M77 27L69 38L82 44L87 41M33 53L41 66") +
    trace("M32 41C2 71 20 89 66 64C105 43 113 11 82 22", 2.5) +
    node(24, 68, 7) +
    node(95, 25, 7),
  // Networking
  router: ({ side, oval, trace, detail }) =>
    side("M18 32V62A42 19 0 0 0 102 62V32Z") +
    oval(60, 32, 42, 19) +
    trace(
      "M30 32H51L43 26M51 32L43 38M90 32H69L77 26M69 32L77 38M60 28V18L54 22M60 18L66 22M60 36V46L54 42M60 46L66 42",
      2.5,
    ) +
    detail("M26 51V65M31 54V68M36 56V70M41 58V72") +
    trace("M68 66L79 64M86 61L91 59"),
  switch: ({ side, top, board, detail, trace }) =>
    side("M10 35L37 19H110V59L85 76H10Z") +
    top("M10 35L37 19H110L85 35Z") +
    board("M10 35H85V76H10Z") +
    detail("M24 29L35 23H63M91 46L104 37M91 52L104 43M91 58L104 49") +
    [17, 33, 49, 65]
      .map((x) => side(`M${x} 42h12v10h-12Zm0 17h12v10h-12Z`) + trace(`M${x + 4} 45h4m-4 17h4`, 2))
      .join(""),
  wifi: ({ side, top, line, detail, trace, lamp }) =>
    side("M17 58L39 47H103V72L81 84H17Z") +
    top("M17 58L39 47H103L81 58Z") +
    line("M81 58V84M26 53V26M95 50V26") +
    trace("M34 22Q60 -1 86 22M41 30Q60 13 79 30M49 38Q60 28 71 38M25 70H40") +
    lamp(60, 44, 4) +
    detail("M88 64L97 59M88 69L97 64") +
    lamp(60, 70) +
    lamp(70, 70),
  dns: ({ base, disc, detail, board, trace, line, node }) =>
    base() +
    disc(50, 36, 28, "side") +
    detail("M22 36H78M50 8Q22 36 50 64Q78 36 50 8M28 20Q50 31 72 20M28 52Q50 41 72 52") +
    board("M37 26H63V46H37Z") +
    trace("M44 41L50 30L56 41M47 37H53", 2) +
    line("M71 17H91V57H69M78 37H91") +
    node(91, 17, 6) +
    node(91, 37, 6) +
    node(91, 57, 6),
  proxy: ({ base, side, top, line, detail, trace }) =>
    base() +
    side("M38 21L61 10L82 20V60L59 71L38 61Z") +
    top("M38 21L61 10L82 20L59 31Z") +
    line("M59 31V71") +
    detail("M64 36L77 30M64 59L77 53") +
    trace("M10 39H50L42 31M50 39L42 47M69 43H109L101 35M109 43L101 51M45 55L52 58"),
  cdn: ({ disc, detail, node, trace }) =>
    disc(60, 49, 33, "side") +
    detail("M27 49H93M60 16Q28 49 60 82Q92 49 60 16M32 31Q60 46 88 31M32 67Q60 52 88 67") +
    trace("M20 62L60 14L100 62ZM20 62L60 47L100 62M60 47V14", 2) +
    node(20, 62, 10) +
    node(60, 14, 10) +
    node(100, 62, 10) +
    node(60, 47),
  gateway: ({ base, side, top, board, detail, trace, lamp }) =>
    base() +
    side("M29 61V21L59 7L91 22V61L76 68V35L59 27L44 34V68Z") +
    top("M29 21L59 7L91 22L60 36Z") +
    board("M44 28L60 36V75L44 68Z") +
    side("M60 36L91 22V61L80 66V40L71 44V70L60 75Z") +
    detail("M35 21L59 10L78 19M50 38V60") +
    trace("M66 39L83 31M16 40L42 52L36 39M42 52L29 55") +
    lamp(54, 65, 2),
} satisfies Drawings
