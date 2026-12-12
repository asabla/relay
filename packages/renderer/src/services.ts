import type { Drawings } from "./drawing.js"

export const services = {
  // Messaging
  topic: ({ base, side, top, board, node, trace }) =>
    base() +
    side("M28 15H65L92 43L68 67L28 27Z") +
    top("M28 14H66L92 40L68 63L28 24Z") +
    board("M38 14H66L92 40L68 63L38 33Z") +
    node(53, 26, 5) +
    trace("M63 32L78 47M58 37L70 49", 2),
  broker: ({ base, line, side, top, node, trace }) =>
    base() +
    line("M20 30V57H100V30M60 12V56") +
    side("M37 28L60 17L83 28V55L60 67L37 55Z") +
    top("M37 28L60 17L83 28L60 40Z") +
    line("M60 40V67") +
    node(20, 24) +
    node(100, 24) +
    node(60, 12, 6) +
    trace("M43 40L54 46M66 54L77 48"),
  mail: ({ side, board, top, trace, detail }) =>
    side("M15 20H105V77H15Z") +
    board("M15 77L60 40L105 77Z") +
    top("M15 20L60 57L105 20Z") +
    trace("M26 23L60 48L94 23", 2) +
    detail("M24 71H96"),
  webhook: ({ line, trace, node }) =>
    line("M45 21A16 16 0 1 1 69 37M97 52A16 16 0 1 1 72 71M38 81A16 16 0 1 1 36 51") +
    trace("M60 24L33 66M87 66L66 34M34 66H74") +
    node(60, 24) +
    node(33, 66) +
    node(87, 66),
  pubsub: ({ trace, box, board, node }) =>
    trace("M25 48H54M54 48L85 19H96M54 48H96M54 48L85 77H96") +
    box(10, 38, 20, 20, "top") +
    board("M37 48L54 31L71 48L54 65Z") +
    node(54, 48, 6) +
    node(96, 19, 9) +
    node(96, 48, 9) +
    node(96, 77, 9),
  retry: ({ side, board, line, trace }) =>
    side("M29 24L41 17H89V65L77 73H29Z") +
    board("M29 24H77V73H29Z") +
    line("M77 24L89 17") +
    trace(
      "M17 47Q19 11 56 8L44 19M56 8L41 6M103 46Q101 82 64 87L76 76M64 87L79 90M41 39L52 49L41 59M58 59H66",
    ),
  deadletter: ({ side, top, line, board, trace }) =>
    side("M13 19H91V70H13Z") +
    top("M13 19L52 51L91 19Z") +
    line("M13 70L42 43M63 43L91 70") +
    board("M78 40H93L105 52V68L93 80H78L66 68V52Z") +
    trace("M78 52L94 68M94 52L78 68"),
  batch: ({ side, top, board, detail, trace }) =>
    side("M37 12H91V69H37Z") +
    top("M29 19H83V76H29Z") +
    board("M21 26H75V83H21Z") +
    detail("M29 35H64M29 40H52M29 70H68M29 75H60") +
    side("M21 47H75L91 33V47L75 61H21Z") +
    trace("M42 54H54M80 49L87 43"),

  // Services
  api: ({ panel, trace }) => panel(trace("M42 34L31 46L42 58M68 34L79 46L68 58M60 32L50 60")),
  function: ({ base, side, trace }) =>
    base() +
    side("M39 13H60L82 56H93V67H75L60 39L43 67H28L53 27H39Z") +
    trace("M44 18H57L79 62H88M39 62L55 36"),
  worker: ({ base, side, disc, node }) =>
    base() +
    side(
      "M54 7H66L68 16L74 18L82 14L90 22L86 30L88 36L96 38V50L88 52L86 58L90 66L82 74L74 70L68 72L66 80H54L52 72L46 70L38 74L30 66L34 58L32 52L24 50V38L32 36L34 30L30 22L38 14L46 18L52 16Z",
    ) +
    disc(60, 44, 21, "board") +
    node(60, 44, 12),
  scheduler: ({ box, top, line, detail, disc, trace }) =>
    box(19, 18, 72, 59, "side") +
    top("M19 18H91V34H19Z") +
    line("M35 11V25M74 11V25") +
    detail("M30 43H41M47 43H58M30 54H41M30 65H41M47 54H58") +
    disc(79, 63, 23, "board") +
    disc(79, 63, 18, "top") +
    trace("M79 51V63L89 68"),
  microservice: ({ base, side, top, line, trace, node }) =>
    base() +
    side("M60 10L89 24V53L60 68L31 53V24Z") +
    top("M31 24L60 10L89 24L60 39Z") +
    line("M60 39V68") +
    trace("M39 37L51 43M39 45L51 51M69 43L81 37M69 51L81 45") +
    node(60, 24, 6),
  mesh: ({ line, trace, node }) =>
    line("M60 11L98 31V66L60 85L22 66V31ZM22 31L98 66M22 66L98 31M60 11V85") +
    trace("M22 31H98L60 85ZM22 66H98L60 11Z", 2) +
    node(60, 11, 6) +
    node(60, 85, 6) +
    node(22, 31) +
    node(98, 31) +
    node(22, 66) +
    node(98, 66) +
    node(60, 48, 9),
  workflow: ({ trace, box, side, node, lamp }) =>
    trace("M20 48H50M62 36V19H91M62 60V77H91M74 48H100") +
    box(10, 38, 20, 20, "top") +
    side("M40 48L62 26L84 48L62 70Z") +
    node(62, 48, 7) +
    box(83, 11, 24, 16, "side") +
    box(83, 69, 24, 16, "side") +
    lamp(100, 48, 5),
  search: ({ base, side, disc, trace, detail }) =>
    base() +
    side("M65 53L76 43L102 68L91 79Z") +
    disc(52, 35, 28) +
    disc(52, 35, 21, "board") +
    trace("M38 35Q39 23 51 21M81 57L91 67") +
    detail("M47 48Q62 54 68 37"),
  payment: ({ box, board, detail, trace }) =>
    box(23, 14, 82, 52, "top", 6) +
    box(14, 28, 82, 52, "side", 6) +
    board("M14 39H96V49H14Z") +
    detail("M23 71H59M70 71H85") +
    trace("M24 60H33M42 60H51M60 60H69M78 60H87"),
  notification: ({ side, top, detail, lamp }) =>
    side("M20 17H100V66H62L38 83V66H20Z") +
    top("M15 12H95V61H57L33 78V61H15Z") +
    detail("M24 51H84") +
    lamp(36, 35, 5) +
    lamp(55, 35, 5) +
    lamp(74, 35, 5),
} satisfies Drawings
