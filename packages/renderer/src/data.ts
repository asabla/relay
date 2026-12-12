import type { Drawings } from "./drawing.js"

export const data = {
  // Storage
  disk: ({ box, disc, lamp, top, detail, trace }) =>
    box(28, 8, 64, 80, "side", 5) +
    box(33, 13, 54, 70, "board") +
    disc(60, 41, 22) +
    disc(60, 41, 8, "side") +
    lamp(60, 41) +
    top("M74 70L56 52L80 62V71Z") +
    detail("M42 43Q41 29 55 24M35 17H40M80 17H85") +
    trace("M39 76H54M61 76H66"),
  tape: ({ box, disc, node, trace, side, detail }) =>
    box(13, 20, 94, 56, "top", 5) +
    box(18, 26, 84, 34, "board") +
    disc(39, 43, 14) +
    disc(81, 43, 14) +
    node(39, 43, 7) +
    node(81, 43, 7) +
    trace("M39 57H81M39 29H81", 2) +
    side("M30 76L36 65H84L90 76Z") +
    detail("M44 70H76"),
  folder: ({ side, top, board, trace, detail }) =>
    side("M14 76V17H47L57 26H97V76Z") +
    top("M21 25H45L53 33H91V67H21Z") +
    board("M14 77L25 39H108L97 77Z") +
    side("M14 77L17 83H99L108 39L97 77Z") +
    trace("M33 49H56M31 57H46") +
    detail("M76 70H91L96 52"),
  file: ({ side, top, board, trace, detail }) =>
    side("M33 8H72L89 25V88H33Z") +
    top("M72 8V25H89Z") +
    board("M26 14H65L82 31V82H26Z") +
    top("M65 14V31H82Z") +
    trace("M37 41H70M37 50H70M37 59H56") +
    detail("M37 70H62"),
  backup: ({ side, oval, line, detail, trace }) =>
    side("M32 30V65A28 11 0 0 0 88 65V30Z") +
    oval(60, 30, 28, 11) +
    line("M32 47A28 11 0 0 0 88 47") +
    detail("M39 42V64M45 44V68") +
    trace(
      "M17 49Q17 12 56 8Q76 6 91 18H76M91 18V6M103 47Q102 82 64 88Q44 90 29 78H44M29 78V90M65 67L77 64",
    ),
  warehouse: ({ side, top, board, detail, box, trace }) =>
    side("M15 33L60 10L105 33V80H15Z") +
    top("M10 33L60 7L110 33L106 39L60 16L14 39Z") +
    board("M28 42H92V80H28Z") +
    detail("M28 48H92M28 54H92M21 45V75M99 45V75") +
    box(35, 61, 19, 19, "top", 0) +
    box(58, 61, 24, 19, "side", 0) +
    trace("M45 62V69M70 62V69M53 32H67"),

  // Data
  table: ({ box, top, line, trace, detail }) =>
    box(19, 15, 82, 66, "side") +
    top("M19 15H101V32H19Z") +
    line("M19 48H101M19 64H101M40 15V81M71 15V81") +
    trace("M26 24H33M48 24H63M78 24H93") +
    detail("M48 40H62M48 56H57M78 72H93M26 72H33"),
  graph: ({ line, trace, node }) =>
    line("M25 27L55 50L83 15L99 58L70 79L55 50L21 72L25 27L83 15") +
    trace("M25 27L55 50L99 58L70 79") +
    node(25, 27, 10) +
    node(83, 15, 9) +
    node(55, 50, 13) +
    node(99, 58) +
    node(70, 79) +
    node(21, 72, 7),
  document: ({ side, top, board, trace, lamp }) =>
    side("M41 8H88V76H41Z") +
    top("M33 14H80V82H33Z") +
    board("M25 20H72V88H25Z") +
    trace(
      "M42 34Q36 34 36 40V48L31 53L36 58V67Q36 73 42 73M55 34Q61 34 61 40V48L66 53L61 58V67Q61 73 55 73",
      2.5,
    ) +
    lamp(48, 53),
  vector: ({ line, detail, trace, node, lamp }) =>
    line("M20 15V75H103M20 75L93 21") +
    detail("M20 56H98M20 36H98M42 17V75M63 17V75M84 17V75") +
    trace("M20 75L49 16L38 23M49 16L50 29M20 75L96 50L83 46M96 50L88 60") +
    node(20, 75, 5) +
    lamp(67, 20) +
    lamp(73, 47) +
    lamp(48, 55) +
    lamp(93, 32),
  timeseries: ({ side, oval, line, detail, disc, trace, lamp }) =>
    side("M23 22V68A29 12 0 0 0 81 68V22Z") +
    oval(52, 22, 29, 12) +
    line("M23 39A29 12 0 0 0 81 39M23 56A29 12 0 0 0 81 56") +
    detail("M30 33V67M35 36V69") +
    disc(77, 62, 25, "board") +
    disc(77, 62, 20, "side") +
    trace("M77 49V62L88 69") +
    lamp(77, 62),
  lake: ({ side, top, line, trace }) =>
    side("M14 41L60 17L106 41V59L60 83L14 59Z") +
    top("M14 41L60 17L106 41L60 65Z") +
    line("M60 65V83M14 50L60 74L106 50") +
    trace(
      "M34 41Q41 35 48 41T62 41T76 41T90 41M46 49Q53 43 60 49T74 49M48 33Q55 27 62 33T76 33",
      2,
    ),
  stream: ({ trace, line, node }) =>
    trace(
      "M12 30H35C53 30 62 66 81 66H107L99 58M107 66L99 74M12 48H34C54 48 62 30 81 30H107L99 22M107 30L99 38",
    ) +
    line("M12 66H32Q46 66 56 56M71 44Q77 48 86 48H105") +
    node(31, 30, 6) +
    node(74, 31, 6) +
    node(91, 66, 6),
  index: ({ side, top, detail, trace, disc }) =>
    side("M21 14H69V81H21Z") +
    top("M69 14H79V28H69ZM69 31H79V45H69ZM69 48H79V62H69Z") +
    detail("M28 15V81M36 55H56M36 63H49") +
    trace("M36 26H61M36 35H52") +
    side("M81 67L87 61L106 80L100 86Z") +
    disc(73, 53, 19, "board") +
    disc(73, 53, 14, "side") +
    trace("M65 52Q66 46 72 45", 2),
  shard: ({ side, top, detail, trace }) =>
    side("M18 32V65Q27 77 53 80V43ZM64 43V80Q91 77 102 65V32Z") +
    top("M18 32Q24 19 54 17V43Q26 42 18 32ZM64 43V17Q95 18 102 32Q96 41 64 43Z") +
    detail("M26 43V65M33 46V69M94 43V65") +
    trace("M39 54L46 55M39 64L46 65M71 55L86 52M71 65L86 62"),
  replica: ({ side, oval, line, trace }) =>
    side("M46 23V55A27 11 0 0 0 100 55V23Z") +
    oval(73, 23, 27, 11) +
    line("M46 39A27 11 0 0 0 100 39") +
    side("M18 41V73A27 11 0 0 0 72 73V41Z") +
    oval(45, 41, 27, 11) +
    line("M18 57A27 11 0 0 0 72 57") +
    trace("M19 24L36 12V24M36 12H23M101 68L84 80V68M84 80H97M48 75L59 73"),
  storage: ({ side, top, board, detail, box, line, lamp }) =>
    side("M14 29L39 15H105V67L81 81H14Z") +
    top("M14 29L39 15H105L81 29Z") +
    board("M14 29H81V81H14Z") +
    detail("M32 23L40 19H68M87 42L99 35M87 49L99 42M87 56L99 49M87 63L99 56") +
    box(20, 35, 14, 39, "side", 1) +
    box(40, 35, 14, 39, "side", 1) +
    box(60, 35, 14, 39, "side", 1) +
    line("M24 41V57H30V41M44 41V57H50V41M64 41V57H70V41") +
    lamp(27, 66) +
    lamp(47, 66) +
    lamp(67, 66),
  cache: ({ base, board, top, side, trace }) =>
    base() +
    board("M28 56L60 42L92 56V64L60 78L28 64Z") +
    top("M28 56L60 42L92 56L60 70Z") +
    side("M28 39L60 25L92 39V48L60 62L28 48Z") +
    top("M28 39L60 25L92 39L60 53Z") +
    side("M28 22L60 8L92 22V31L60 45L28 31Z") +
    top("M28 22L60 8L92 22L60 36Z") +
    trace("M44 22L66 15L59 21L76 22L52 29L60 23ZM67 37L82 30M67 54L82 47M67 70L82 63", 2),
} satisfies Drawings
