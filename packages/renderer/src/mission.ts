import type { Drawings } from "./drawing.js"

export const mission = {
  // Astronomy
  earth: ({ disc, side, top, trace }) =>
    disc(60, 48, 39, "board") +
    side("M26 31L40 17L61 10L63 21L52 23L46 33L38 35L41 42L48 45L51 53L40 49L29 43Z") +
    top("M46 51L57 47L72 58L66 66L61 69L56 81L51 76L51 66L43 59Z") +
    top("M74 15L88 23L98 42L87 41L82 57L75 53L76 42L67 36L69 27L79 25Z") +
    trace("M31 61Q33 69 44 75M89 62L84 69", 2.5),
  moon: ({ disc, top, detail, trace }) =>
    disc(60, 48, 38, "side") +
    top("M43 14Q23 70 87 75A38 38 0 0 1 43 14Z") +
    disc(56, 33, 11, "board") +
    disc(76, 57, 8, "board") +
    disc(50, 58, 4) +
    detail("M49 34Q50 27 57 27M72 58Q72 53 77 53") +
    trace("M87 10V24M80 17H94M100 67V77M95 72H105", 2),
  sun: ({ disc, line, trace }) =>
    disc(60, 48, 25, "side") +
    disc(60, 48, 18, "top") +
    line("M60 7V17M60 79V89M19 48H29M91 48H101M31 19L38 26M82 70L89 77M31 77L38 70M82 26L89 19") +
    trace(
      "M45 13L49 21M71 75L75 83M25 33L33 37M87 59L95 63M25 63L33 59M87 37L95 33M45 83L49 75M71 21L75 13",
      3,
    ),
  comet: ({ side, disc, detail, trace, lamp }) =>
    side("M18 50Q26 32 102 9Q78 35 67 64Q54 92 32 83Q11 75 18 50Z") +
    disc(42, 60, 20, "board") +
    detail("M29 57Q31 48 42 47M54 38L78 25M66 51L80 34") +
    trace("M30 22L57 12M69 79L96 51M75 61L102 34") +
    lamp(46, 65, 5),
  constellation: ({ detail, trace, node, top }) =>
    detail("M17 33L44 14L64 45L96 19M44 14L36 68L83 79") +
    trace("M17 33L36 68L64 45L83 79L96 19", 2) +
    node(17, 33, 6) +
    node(44, 14, 6) +
    node(36, 68, 7) +
    node(83, 79, 6) +
    node(96, 19, 6) +
    top("M64 29L68 41L80 45L68 49L64 61L60 49L48 45L60 41Z"),
  eclipse: ({ disc, trace, detail }) =>
    disc(52, 48, 35, "top") +
    disc(68, 48, 35, "board") +
    trace("M19 38Q24 20 44 15M19 58Q24 76 44 81M15 48H6M27 21L19 13M27 75L19 83", 2.5) +
    detail("M86 25Q103 46 88 68"),
  galaxy: ({ line, trace, lamp }) =>
    line("M21 63C-1 35 72 2 88 31S47 77 37 58M99 33C121 61 48 94 32 65S73 19 83 38") +
    trace("M35 26C62 5 103 43 63 58S37 24 65 35M85 70C58 91 17 53 57 38S83 72 55 61", 2) +
    lamp(60, 48, 6) +
    lamp(22, 17) +
    lamp(98, 79),
  horizon: ({ disc, top, line, trace, lamp }) =>
    disc(60, 48, 39, "side") +
    disc(60, 48, 32, "board") +
    top("M30 59L90 37A32 32 0 0 1 30 59Z") +
    line("M60 13V20M44 18L47 24M76 18L73 24M52 62H68M56 69H64") +
    trace("M36 48H49L60 56L71 48H84") +
    lamp(60, 46),
  observations: ({ box, detail, top, trace, lamp }) =>
    box(15, 13, 90, 70, "board", 3) +
    detail("M45 14V83M75 14V83M15 36H105M15 60H105") +
    top("M46 37H74V59H46Z") +
    trace("M26 26H36M31 21V31M85 70H95M90 65V75M60 41V55M53 48H67", 2.5) +
    lamp(92, 29) +
    lamp(36, 70) +
    lamp(50, 23, 2) +
    lamp(22, 51, 2) +
    lamp(81, 45, 2),
  array: ({ base, line, side, oval, trace, indicator, detail }) => {
    function dish(x: number, y: number) {
      return (
        `<g transform="translate(${x} ${y})">` +
        side("M-8 33L-3 15H3L8 33Z") +
        line("M-10 33H10") +
        side("M-18 0Q0 32 18 0Z") +
        detail("M-10 2Q0 27 10 2") +
        oval(0, 0, 18, 5) +
        trace("M-12 0L0-10L12 0M0-10V1", 1.9) +
        indicator(0, -10, 2.7) +
        "</g>"
      )
    }

    return (
      base() +
      dish(60, 17) +
      dish(27, 30) +
      dish(93, 30) +
      trace("M39 64L60 73L81 64M60 56V73", 2.4)
    )
  },

  // Mission
  console: ({ side, top, board, line, trace, detail, lamp }) =>
    side("M16 20L30 12H105V60L92 80H16Z") +
    top("M16 20H92V58H16Z") +
    board("M22 26H54V52H22ZM60 26H86V52H60Z") +
    line("M92 20L105 12M92 58L105 48") +
    trace("M25 43H31L36 32L42 46L49 37M65 33H80M65 40H76", 2) +
    detail("M24 65H57M24 72H48") +
    lamp(72, 68) +
    lamp(83, 68),
  radome: ({ side, top, detail, board, trace }) =>
    side("M24 50V72Q60 92 96 72V50Z") +
    top("M23 50A37 37 0 0 1 97 50Q60 68 23 50Z") +
    detail(
      "M23 50L43 27L60 58L77 27L97 50M43 27H77M30 29L43 27L60 13L77 27L90 29M38 55L60 13L82 55",
    ) +
    board("M52 63H68V80H52Z") +
    trace("M32 63L43 66M77 66L88 63"),
  payload: ({ side, top, line, board, trace }) =>
    side("M20 36L40 21H97V67L78 82H20Z") +
    top("M20 36L40 21H97L78 36Z") +
    line("M78 36V82M20 45H78L97 30") +
    board("M27 51H71V75H27Z") +
    top("M35 21V12H81V21H74V18H42V21ZM36 51H62V75H36Z") +
    trace("M42 63H56M49 56V70M84 48L91 43M84 57L91 52", 2.5),
  habitat: ({ side, top, board, line, trace }) =>
    side("M12 65Q13 23 53 23T95 65V79H12Z") +
    top("M28 64Q30 28 56 23Q82 30 82 64Z") +
    board("M42 79V56A12 12 0 0 1 66 56V79Z") +
    side("M82 54H107V77H82Z") +
    line("M12 64H42M66 64H82M95 54V17H103") +
    trace("M49 58H59M22 51H30M77 51H85M95 24H105"),
  airlock: ({ side, disc, line, node, trace }) =>
    side("M28 12H92L104 24V72L92 84H28L16 72V24Z") +
    disc(60, 48, 32, "top") +
    disc(60, 48, 24, "board") +
    line("M60 24V72M36 48H84M23 35V61M97 35V61") +
    node(60, 48, 10) +
    trace("M43 31L50 38M70 58L77 65M43 65L50 58M70 38L77 31", 2.5),
  gyroscope: ({ base, disc, oval, trace, node }) =>
    base() +
    disc(60, 39, 32, "side") +
    oval(60, 39, 15, 32, "board") +
    oval(60, 39, 45, 12, "side") +
    trace("M37 62L83 16M30 39H90", 2.5) +
    node(60, 39, 10),
  recorder: ({ side, top, line, board, trace, lamp }) =>
    side("M13 30L34 17H107V65L86 78H13Z") +
    top("M13 30L34 17H107L86 30Z") +
    line("M86 30V78M95 37V65M101 32V62") +
    board("M20 37H79V59H20Z") +
    trace("M26 49H33L38 42L45 55L51 47H58M24 68H41", 2.5) +
    lamp(69, 48, 5),
  groundtrack: ({ box, detail, trace, node, lamp }) =>
    box(11, 17, 98, 62, "side") +
    detail("M34 18V78M60 18V78M86 18V78M12 37H108M12 58H108") +
    trace("M15 60Q36 5 60 47T105 35", 2.5) +
    node(60, 47, 7) +
    lamp(25, 40) +
    lamp(96, 54),
  waypoint: ({ base, side, disc, trace, node }) =>
    base() +
    side("M60 72C53 61 34 44 34 30A26 24 0 1 1 86 30Q86 46 60 72Z") +
    disc(60, 31, 16, "board") +
    trace("M60 18V44M47 31H73", 2.5) +
    node(60, 31, 5),
  chronometer: ({ base, side, top, line, board, trace, lamp }) =>
    base() +
    side("M17 24L30 13H103V52L90 63H17Z") +
    top("M17 24H90V63H17Z") +
    line("M90 24L103 13") +
    board("M22 30H85V57H22Z") +
    trace("M28 36H35V51H28ZM41 36H48V51H41ZM60 36H67V51H60ZM73 36H80V51H73Z", 2) +
    lamp(54, 39, 2) +
    lamp(54, 48, 2),
} satisfies Drawings
