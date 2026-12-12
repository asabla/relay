import type { Drawings } from "./drawing.js"

export const signals = {
  // Telemetry
  profiles: ({ box, trace }) =>
    box(13, 68, 94, 14, "top", 2) +
    box(13, 50, 58, 14, "side", 2) +
    box(75, 50, 32, 14, "side", 2) +
    box(13, 32, 22, 14, "board", 2) +
    box(39, 32, 32, 14, "top", 2) +
    box(39, 14, 19, 14, "top", 2) +
    trace("M20 75H99M20 57H63M46 39H64M46 21H51", 4),
  alert: ({ base, disc, top, side, detail, trace, lamp }) =>
    base() +
    disc(60, 68, 9, "side") +
    top("M54 19V12Q60 5 66 12V19Z") +
    side("M26 62Q37 54 37 39A23 23 0 0 1 83 39Q83 54 94 62Q60 76 26 62Z") +
    detail("M44 39Q45 26 57 23M37 59Q60 67 83 59") +
    trace("M60 32V45M28 17L20 29M92 17L100 29") +
    lamp(60, 53),
  dashboard: ({ panel, line, trace }) =>
    panel(
      line("M26 46H84M56 26V66") +
        trace(
          "M32 41L37 33L42 38L49 31M63 40V36M70 40V31M77 40V34M33 53H47M33 59H41M64 60A6 6 0 0 1 76 60M70 60L75 54",
          2.5,
        ),
    ),
  gauge: ({ base, disc, line, trace, node }) =>
    base() +
    disc(60, 40, 33, "side") +
    disc(60, 40, 27, "board") +
    line("M39 40H45M60 19V25M75 25L71 29M81 40H75M45 25L49 29") +
    trace("M52 48L73 33M49 56H71") +
    node(60, 41, 6),
  heartbeat: ({ side, detail, trace }) =>
    side("M60 80L22 44C2 16 42 0 60 26C78 0 118 16 98 44Z") +
    detail("M28 32Q28 21 41 21M78 21Q91 21 92 32") +
    trace("M12 47H43L50 35L59 61L67 29L75 47H108"),
  events: ({ line, board, top, side, node }) =>
    line("M12 47H108M27 47V22M55 47V74M86 47V22") +
    board("M18 11H44L38 19L44 27H18Z") +
    top("M77 11H103L97 19L103 27H77Z") +
    side("M46 67H72L66 75L72 83H46Z") +
    node(27, 47) +
    node(55, 47) +
    node(86, 47),
  // Telemetry processing
  receiver: ({ top, board, side, trace, lamp, detail }) =>
    top("M17 51L29 37H91L103 51V78H17Z") +
    board("M28 51L36 42H84L92 51V65H28Z") +
    side("M17 51H41L49 61H71L79 51H103V81H17Z") +
    trace("M60 10V49M46 35L60 49L74 35", 4) +
    lamp(28, 69) +
    detail("M43 72H77"),
  exporter: ({ top, board, side, trace, lamp, detail }) =>
    top("M17 51L29 37H91L103 51V78H17Z") +
    board("M28 51L36 42H84L92 51V65H28Z") +
    side("M17 51H41L49 61H71L79 51H103V81H17Z") +
    trace("M60 50V10M46 24L60 10L74 24", 4) +
    lamp(92, 69) +
    detail("M43 72H77"),
  sampler: ({ detail, disc, trace, node, lamp }) =>
    detail("M11 31H109M22 32V65M60 32V65M98 32V65") +
    disc(22, 31, 7, "side") +
    disc(41, 31, 7, "board") +
    disc(60, 31, 7, "side") +
    disc(79, 31, 7, "board") +
    disc(98, 31, 7, "side") +
    trace("M17 43L22 48L27 43M55 43L60 48L65 43M93 43L98 48L103 43", 2) +
    node(22, 67) +
    node(60, 67) +
    node(98, 67) +
    lamp(22, 31) +
    lamp(60, 31) +
    lamp(98, 31),
  filter: ({ top, board, line, lamp, disc, trace }) =>
    top("M17 27H103L70 55V76L50 84V55Z") +
    board("M17 27Q60 39 103 27H17Z") +
    line("M50 55H70") +
    lamp(34, 14, 5) +
    disc(51, 14, 5, "side") +
    lamp(68, 14, 5) +
    disc(85, 14, 5, "side") +
    trace("M60 60V74M40 38H80", 3),
  transform: ({ box, board, line, trace, top }) =>
    box(10, 25, 36, 46, "side") +
    board("M16 32H40V64H16Z") +
    line("M16 42H40M16 53H40M28 32V64") +
    trace("M50 48H70L62 40M70 48L62 56") +
    board("M76 20H96L110 34V76H76Z") +
    top("M96 20V34H110Z") +
    trace("M83 45H102M83 54H102M83 63H94", 2.5),
  aggregate: ({ line, node, box, trace }) =>
    line("M15 18H27L39 37M15 48H40M15 78H27L39 59") +
    node(14, 18, 7) +
    node(14, 48, 7) +
    node(14, 78, 7) +
    box(38, 25, 43, 46, "side", 5) +
    trace("M70 38V34H49L60 48L49 62H70V58", 3.5) +
    trace("M82 48H108L101 41M108 48L101 55"),
  buffer: ({ side, board, line, detail, box, trace }) =>
    side("M26 24L38 17H97V66L85 74H26Z") +
    board("M26 24H85V74H26Z") +
    line("M85 24L97 17") +
    detail("M32 31H79M32 67H79") +
    box(35, 38, 11, 22, "top", 1) +
    box(51, 38, 11, 22, "top", 1) +
    box(67, 38, 11, 22, "top", 1) +
    trace("M7 49H30L21 40M30 49L21 58M90 49H113L104 40M113 49L104 58"),
  enrich: ({ side, top, detail, trace, disc }) =>
    side("M21 14H71L84 27V80H21Z") +
    top("M71 14L84 27H71Z") +
    detail("M30 48H59M30 56H49M30 64H52M30 72H44") +
    trace("M30 26H51M30 36H68") +
    disc(82, 62, 22, "board") +
    trace("M82 50V74M70 62H94", 4),
  route: ({ trace, line, side, node, detail }) =>
    trace("M13 48H41M70 45L85 22H107L99 14M107 22L99 30") +
    line("M70 53L85 74H107L99 66M107 74L99 82") +
    side("M34 48L56 26L78 48L56 70Z") +
    trace("M47 48H56L64 40M56 40H64V48", 2.5) +
    node(14, 48, 7) +
    detail("M53 16H59M53 80H59"),
  pipeline: ({ line, box, trace, lamp }) =>
    line("M18 26V15H102V26M18 71V82H102V71") +
    box(9, 33, 23, 30, "top", 3) +
    box(49, 33, 23, 30, "side", 3) +
    box(89, 33, 23, 30, "top", 3) +
    trace("M32 48H47M41 42L47 48L41 54M72 48H87M81 42L87 48L81 54") +
    lamp(20, 48, 4) +
    lamp(60, 48, 4) +
    lamp(100, 48, 4),
  metrics: ({ line, detail, box, trace, node }) =>
    line("M14 13V80H107") +
    detail("M23 46H101M23 23H101") +
    box(26, 58, 13, 16, "side", 1) +
    box(46, 43, 13, 31, "top", 1) +
    box(66, 49, 13, 25, "side", 1) +
    box(86, 31, 13, 43, "top", 1) +
    trace("M30 44L51 25L71 32L94 12", 3.5) +
    node(30, 44, 5) +
    node(51, 25, 5) +
    node(71, 32, 5) +
    node(94, 12, 5),
  logs: ({ side, board, top, detail, lamp, trace, line }) =>
    side("M26 12H97V76L91 82H26Z") +
    board("M17 19H88V86H17Z") +
    top("M17 19H88L97 12H26Z") +
    detail("M23 39H82M23 56H82M23 73H82") +
    lamp(29, 30, 3.5) +
    lamp(29, 47, 3.5) +
    lamp(29, 64, 3.5) +
    trace("M40 30H76M40 47H59M40 64H70") +
    line("M24 80H40M46 80H56"),
  traces: ({ box, line, trace, detail }) =>
    box(14, 12, 92, 14, "top", 2) +
    line("M20 26V67H34M20 40H34M43 47V57H57") +
    box(34, 33, 49, 14, "side", 2) +
    box(57, 51, 24, 11, "top", 2) +
    box(34, 68, 64, 14, "side", 2) +
    trace("M21 19H99M41 40H75M41 75H60", 4) +
    detail("M90 33V59M98 33V59"),
} satisfies Drawings
