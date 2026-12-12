import type { Drawings } from "./drawing.js"

export const signals = {
  // Telemetry
  profiles: ({ panel, trace }) =>
    panel(trace("M32 59H78M32 51H57M64 51H78M32 43H41M48 43H57M64 43H71M48 35H55", 5)),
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
  events: ({ panel, line, lamp }) =>
    panel(
      line("M31 46H79M37 46V33M49 46V59M61 46V33M73 46V59") +
        lamp(37, 33, 4) +
        lamp(49, 59, 4) +
        lamp(61, 33, 4) +
        lamp(73, 59, 4),
    ),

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
  sampler: ({ panel, detail, trace, line }) =>
    panel(
      detail("M31 59V41M38 59V32M45 59V44M52 59V36M59 59V30M66 59V38M73 59V34M80 59V42") +
        trace("M38 59V32M59 59V30M80 59V42", 4) +
        line("M30 60H81"),
    ),
  filter: ({ side, top, board, detail, trace }) =>
    side("M25 15L93 15V31L69 56V78L51 86V56L25 31Z") +
    top("M25 15H93L83 9H35Z") +
    board("M32 22H86V31H32Z") +
    detail("M40 23V31M49 23V31M58 23V31M67 23V31M76 23V31") +
    trace("M43 38H75M50 45H68M60 56V72"),
  transform: ({ line, trace, box, top }) =>
    line("M25 42C25 7 72 3 85 32M95 56C95 88 47 93 35 68") +
    trace("M73 28L86 33L89 19M47 72L34 67L31 81") +
    box(14, 33, 32, 32, "side") +
    top("M88 28L108 48L88 68L68 48Z") +
    trace("M29 43V55M23 49H35M81 48H95M51 48H61L56 43M61 48L56 53", 2),
  aggregate: ({ line, node, disc, trace }) =>
    line("M23 18L60 48L23 78M23 48H97") +
    node(23, 18) +
    node(23, 48) +
    node(23, 78) +
    disc(60, 48, 20, "side") +
    trace("M60 38V58M50 48H70") +
    node(97, 48, 11),
  buffer: ({ side, top, board, line, trace, detail }) =>
    side("M12 28L30 19H108V62L90 75H12Z") +
    top("M12 28L30 19H108L90 28Z") +
    board("M19 36H83V67H19Z") +
    line("M90 28V75") +
    trace("M27 43V60M38 43V60M49 43V60M60 43V60", 6) +
    detail("M70 43V60M78 43V60M96 48L103 43M96 54L103 49"),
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
  pipeline: ({ side, oval, line, trace, detail }) =>
    side("M20 26H97V70H20Z") +
    oval(97, 48, 12, 22) +
    oval(20, 48, 12, 22) +
    oval(20, 48, 7, 15, "board") +
    line("M45 26A12 22 0 0 1 45 70M53 26A12 22 0 0 1 53 70") +
    trace("M70 48H97L88 39M97 48L88 57") +
    detail("M32 32H43M35 37H46"),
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
