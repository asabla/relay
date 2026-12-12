import type { Drawings } from "./drawing.js"

export const signals = {
  // Telemetry
  profiles: ({ side, trace }) =>
    side(
      "M16 71H104V82H16ZM16 55H68V66H16ZM74 55H104V66H74ZM16 39H38V50H16ZM44 39H68V50H44ZM74 39H88V50H74ZM44 23H68V34H44ZM44 8H56V18H44Z",
    ) + trace("M22 76H97M22 60H62M80 60H98M50 44H62M50 28H62", 3),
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
  receiver: ({ base, side, top, board, line, trace }) =>
    base() +
    side("M25 35L45 26H95V57L75 68H25Z") +
    top("M25 35L45 26H95L75 35Z") +
    board("M32 42H68V60H32Z") +
    line("M75 35V68") +
    trace("M50 9V49L40 39M50 49L60 39M82 49L88 46"),
  exporter: ({ base, side, top, line, board, trace }) =>
    base() +
    side("M27 39L48 29H94V58L73 68H27Z") +
    top("M27 39L48 29H94L73 39Z") +
    line("M73 39V68") +
    board("M42 35L49 32H74L67 35Z") +
    trace("M56 34V15H98L89 6M98 15L89 24M35 52H51M35 59H43"),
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
  filter: ({ side, top, board, detail, trace }) =>
    side("M25 15L93 15V31L69 56V78L51 86V56L25 31Z") +
    top("M25 15H93L83 9H35Z") +
    board("M32 22H86V31H32Z") +
    detail("M40 23V31M49 23V31M58 23V31M67 23V31M76 23V31") +
    trace("M43 38H75M50 45H68M60 56V72"),
  transform: ({ box, board, line, trace, top }) =>
    box(10, 25, 36, 46, "side") +
    board("M16 32H40V64H16Z") +
    line("M16 42H40M16 53H40M28 32V64") +
    trace("M50 48H70L62 40M70 48L62 56") +
    board("M76 20H96L110 34V76H76Z") +
    top("M96 20V34H110Z") +
    trace("M83 45H102M83 54H102M83 63H94", 2.5),
  aggregate: ({ line, node, disc, trace }) =>
    line("M23 18L60 48L23 78M23 48H97") +
    node(23, 18) +
    node(23, 48) +
    node(23, 78) +
    disc(60, 48, 20, "side") +
    trace("M60 38V58M50 48H70") +
    node(97, 48, 11),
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
  route: ({ side, top, board, trace }) =>
    side("M54 10H66V86H54Z") +
    top("M18 17H89L103 30L89 43H18Z") +
    board("M16 59L30 46H100V72H30Z") +
    trace("M40 30H83L76 23M83 30L76 37M79 59H36L43 52M36 59L43 66"),
  pipeline: ({ side, board, box, trace, lamp }) =>
    side("M14 34H106V62H14Z") +
    board("M14 39H106V57H14Z") +
    box(10, 27, 10, 42, "top", 1) +
    box(100, 27, 10, 42, "top", 1) +
    box(52, 27, 16, 42, "top", 1) +
    trace("M27 48H44L38 42M44 48L38 54M75 48H92L86 42M92 48L86 54", 2.5) +
    lamp(60, 35, 2) +
    lamp(60, 61, 2),
  metrics: ({ base, side, top, line, trace }) =>
    base() +
    top("M24 42L35 37L47 43L36 49Z") +
    side("M24 42L36 49L47 43V66L36 72L24 66Z") +
    top("M48 24L60 18L72 24L60 30Z") +
    side("M48 24L60 30L72 24V69L60 75L48 69Z") +
    top("M73 35L85 29L97 35L85 41Z") +
    side("M73 35L85 41L97 35V61L85 67L73 61Z") +
    line("M36 49V72M60 30V75M85 41V67") +
    trace("M30 51V62M54 33V64M79 44V57", 3),
  logs: ({ side, top, board, line, trace }) =>
    side("M35 9H88L96 17V63H35Z") +
    top("M26 19Q26 9 36 9H86Q77 9 77 19V73Q77 85 65 85H26Z") +
    board("M16 70H65Q63 83 72 84H26Q16 84 16 70Z") +
    line("M84 28H96") +
    trace("M35 24H36M44 24H66M35 35H36M44 35H60M35 46H36M44 46H66M35 57H36M44 57H54"),
  traces: ({ base, side, board, line, detail, trace }) =>
    base() +
    side("M25 17L36 10H97V62L86 69H25Z") +
    board("M25 17H86V69H25Z") +
    line("M86 17L97 10") +
    detail("M34 27V55H55M34 41H46M46 41V54") +
    trace("M34 27H76M46 41H60M56 55H74", 5),
} satisfies Drawings
