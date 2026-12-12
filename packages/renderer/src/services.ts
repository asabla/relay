import type { Drawings } from "./drawing.js"

export const services = {
  // Messaging
  topic: ({ box, board, trace, top, lamp, detail, line }) =>
    box(16, 25, 78, 44, "side", 4) +
    board("M24 32H86V62H24Z") +
    trace("M36 40L54 53L73 40M36 40H73V56H36Z", 2.5) +
    top("M64 17L76 9H105V30H76Z") +
    lamp(77, 19, 3) +
    detail("M85 19H98") +
    line("M55 70V79M33 79H77") +
    lamp(33, 79) +
    lamp(77, 79),
  broker: ({ line, box, board, trace, node }) =>
    line("M22 21L50 48L22 75M72 48H79L98 21M79 48L98 75") +
    box(36, 30, 48, 36, "top") +
    board("M42 36H78V60H42Z") +
    trace("M42 36L60 50L78 36M22 17L34 29M22 79L34 67M88 31L98 21M88 65L98 75", 2) +
    node(19, 18) +
    node(19, 78) +
    node(101, 18) +
    node(101, 78),
  mail: ({ side, board, top, trace, detail }) =>
    side("M15 20H105V77H15Z") +
    board("M15 77L60 40L105 77Z") +
    top("M15 20L60 57L105 20Z") +
    trace("M26 23L60 48L94 23", 2) +
    detail("M24 71H96"),
  webhook: ({ line, trace, node }) =>
    line("M48 32A15 15 0 1 1 72 32M80 52A15 15 0 1 1 73 71M46 71A15 15 0 1 1 39 52") +
    trace("M60 23L33 66M87 66L67 35M47 66H87") +
    node(60, 23) +
    node(33, 66) +
    node(87, 66),
  pubsub: ({ line, box, trace, node }) =>
    line("M32 48H51V18H81M51 48H81M51 48V78H81") +
    box(7, 36, 28, 24, "top", 2) +
    trace("M8 38L21 48L34 38M73 12L80 18L73 24M73 42L80 48L73 54M73 72L80 78L73 84", 2.5) +
    box(87, 8, 24, 20, "side", 2) +
    box(87, 38, 24, 20, "side", 2) +
    box(87, 68, 24, 20, "side", 2) +
    trace("M93 18H105M93 48H105M93 78H105", 2.5) +
    node(51, 48, 6),
  retry: ({ line, box, board, trace }) =>
    line("M10 48H30M90 48H110") +
    box(37, 29, 46, 38, "side") +
    board("M43 35H77V61H43Z") +
    trace("M51 41L58 48L51 55M63 55H71") +
    trace(
      "M21 39A40 40 0 0 1 92 25L79 24M92 25L94 12M99 57A40 40 0 0 1 28 71L41 72M28 71L26 84",
      3.5,
    ),
  deadletter: ({ side, top, line, board, trace }) =>
    side("M13 19H91V70H13Z") +
    top("M13 19L52 51L91 19Z") +
    line("M13 70L42 43M63 43L91 70") +
    board("M78 40H93L105 52V68L93 80H78L66 68V52Z") +
    trace("M78 52L94 68M94 52L78 68"),
  batch: ({ box, trace, line }) =>
    box(34, 15, 57, 47, "side", 3) +
    box(26, 23, 57, 47, "top", 3) +
    box(18, 31, 57, 47, "board", 3) +
    trace("M28 43H64M28 54H53M28 65H59", 3) +
    line("M96 17Q102 17 102 25V38Q102 47 110 47Q102 47 102 56V69Q102 77 96 77"),
  // Services
  api: ({ box, detail, lamp, trace, board }) =>
    box(10, 18, 28, 60, "side") +
    box(82, 18, 28, 60, "side") +
    detail("M16 27H32M16 33H25M88 27H104M88 33H97") +
    lamp(19, 70, 2.5) +
    lamp(91, 70, 2.5) +
    trace("M25 43H95L89 37M95 43L89 49M95 57H25L31 51M25 57L31 63", 2.5) +
    board("M43 32L60 22L77 32V66L60 76L43 66Z") +
    trace("M55 41L49 49L55 57M65 41L71 49L65 57", 2.5),
  function: ({ line, trace }) =>
    line("M30 25L9 48L30 71M90 25L111 48L90 71") + trace("M49 22H57L74 73H81M62 39L42 73", 5),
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
  microservice: ({ side, board, line, node, trace }) =>
    side("M60 10L91 26V64L60 81L29 64V26Z") +
    board("M60 17L84 30V60L60 73L36 60V30Z") +
    line("M22 46H34M85 46H98") +
    node(17, 46, 7) +
    node(103, 46, 7) +
    trace("M53 35L43 45L53 55M67 35L77 45L67 55M63 32L57 58", 2.5),
  mesh: ({ line, trace, node }) =>
    line("M60 19L96 32V64L60 77L24 64V32ZM24 32L96 64M24 64L96 32M60 19V80") +
    trace("M24 32L60 77L96 32Z") +
    node(60, 48, 8) +
    node(24, 32, 6) +
    node(96, 32, 6) +
    node(60, 19, 6) +
    node(60, 77, 6) +
    node(24, 64, 6) +
    node(96, 64, 6),
  workflow: ({ line, box, side, trace, lamp }) =>
    line("M20 18V48H43M77 48H101V18M101 48V78") +
    box(7, 8, 26, 20, "side") +
    side("M40 48L60 28L80 48L60 68Z") +
    box(87, 8, 26, 20, "side") +
    box(87, 68, 26, 20, "side") +
    trace("M11 48H38L32 42M38 48L32 54M95 36L101 30L107 36M95 60L101 66L107 60", 2.5) +
    lamp(60, 48, 5),
  search: ({ side, disc, trace, detail }) =>
    side("M68 58L76 50L101 74L93 82Z") +
    disc(51, 39, 26, "side") +
    trace("M39 29H61M35 39H65M39 49H54", 3) +
    detail("M77 61L94 77"),
  payment: ({ box, board, detail, trace }) =>
    box(22, 12, 84, 54, "top", 6) +
    box(14, 26, 84, 54, "side", 6) +
    board("M14 36H98V45H14Z") +
    box(23, 52, 21, 15, "top", 3) +
    detail("M30 52V67M37 52V67M23 60H44M53 54H90M24 74H68") +
    trace("M55 64H61M69 64H75M83 64H89"),
  notification: ({ side, top, detail, lamp }) =>
    side("M20 17H100V66H62L38 83V66H20Z") +
    top("M15 12H95V61H57L33 78V61H15Z") +
    detail("M24 51H84") +
    lamp(36, 35, 5) +
    lamp(55, 35, 5) +
    lamp(74, 35, 5),
} satisfies Drawings
