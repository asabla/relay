import type { Drawings } from "./drawing.js"

export const workloads = {
  // AI
  model: ({ side, board, detail, trace, lamp }) =>
    side("M26 23L61 8L94 23V72L61 88L26 72Z") +
    board("M34 28L61 16L86 28V67L61 79L34 67Z") +
    detail("M42 35L60 25L78 48L60 70L42 57L60 48L42 35L60 70M42 57L60 25") +
    trace("M42 35L60 48L78 48M42 57L60 48", 2) +
    lamp(42, 35, 4) +
    lamp(42, 57, 4) +
    lamp(60, 25, 4) +
    lamp(60, 48, 5) +
    lamp(60, 70, 4) +
    lamp(78, 48, 4),
  agent: ({ base, line, node, box, trace, detail }) =>
    base() +
    line("M60 28V12M23 36H17V54H23M97 36H103V54H97") +
    node(60, 12, 6) +
    box(23, 22, 74, 46, "top", 12) +
    box(30, 30, 60, 25, "board", 9) +
    trace("M44 39V46M76 39V46", 5) +
    detail("M52 61H68"),
  inference: ({ side, top, line, trace, lamp }) =>
    side("M15 25L36 14L67 28V66L45 78L15 64Z") +
    top("M15 25L36 14L67 28L45 40Z") +
    line("M45 40V78") +
    trace("M22 40L38 47M22 48L38 55M22 56L38 63M56 48H98L89 39M98 48L89 57") +
    lamp(91, 23, 4) +
    lamp(91, 73, 4) +
    lamp(106, 31) +
    lamp(106, 65),
  embedding: ({ panel, detail, trace }) =>
    panel(
      detail("M35 28V64M46 28V64M57 28V64M68 28V64M79 28V64") +
        trace("M35 35V49M46 42V59M57 32V38M68 49V58M79 36V53", 5),
    ),
  dataset: ({ side, top, line, board, trace }) =>
    side("M22 25L40 16H100V69L82 81H22Z") +
    top("M22 25H82V81H22Z") +
    line("M82 25L100 16M87 31L95 27M87 38L95 34M87 45L95 41") +
    board("M29 32H49V50H29ZM55 32H75V50H55ZM29 56H49V74H29ZM55 56H75V74H55Z") +
    trace("M33 44L39 37L45 44M60 38H70M60 44H66M34 62H43M34 68H40M59 68L64 63L71 69", 2),
  training: ({ panel, detail, trace, lamp }) =>
    panel(
      detail("M32 31V61H79M32 46H79M55 32V61") +
        trace("M36 32Q39 55 75 56M36 58L48 39L59 44L74 33", 2.5) +
        lamp(74, 33),
    ),
  prompt: ({ side, board, trace, line }) =>
    side("M19 15H101V66H70L56 80V66H19Z") +
    board("M26 22H94V59H26Z") +
    trace("M36 32L47 41L36 50M55 50H70") +
    line("M80 29V53M76 29H84M76 53H84"),
  context: ({ side, top, board, trace, lamp }) =>
    side("M29 12H97V67H29Z") +
    top("M22 21H90V76H22Z") +
    board("M15 30H83V85H15Z") +
    trace("M35 42H27V73H35M63 42H71V73H63", 2.5) +
    lamp(39, 58) +
    lamp(49, 58) +
    lamp(59, 58),
  tool: ({ base, side, top, trace }) =>
    base() +
    side("M33 22H47V8H55V22H65V8H73V22H87V41L69 54V69H51V54L33 41Z") +
    top("M33 22H87V32H33Z") +
    trace("M49 40L60 47L71 40M60 52V63"),
  chatbot: ({ side, detail, top, board, trace }) =>
    side("M12 14H83V60H45L29 75V60H12Z") +
    detail("M21 23H52M21 30H43") +
    top("M39 36H108V76H93V88L75 76H39Z") +
    board("M47 44H100V68H47Z") +
    trace("M60 52V60M87 52V60", 4),

  // Reliability
  breaker: ({ side, line, trace, node, detail }) =>
    side("M13 48H34V69H13ZM86 48H107V69H86Z") +
    line("M17 75H103M35 58H46M75 58H86") +
    trace("M36 50L76 20", 5) +
    node(36, 50) +
    node(84, 50) +
    detail("M47 23L42 14M55 19V9M63 19L68 12"),
  timeout: ({ side, top, board, trace }) =>
    side("M32 10H88V18H32ZM32 78H88V86H32Z") +
    top("M38 18H82Q82 37 65 48Q82 59 82 78H38Q38 59 55 48Q38 37 38 18Z") +
    board("M45 29H75L60 45ZM44 73L60 61L76 73Z") +
    trace("M60 47V55M53 71H67", 2.5),
  limiter: ({ side, board, line, trace, node }) =>
    side("M22 65V47A38 38 0 0 1 98 47V65Z") +
    board("M30 65V47A30 30 0 0 1 90 47V65Z") +
    line("M38 46H44M43 32L48 37M60 25V32M77 32L72 37M82 46H76") +
    trace("M60 55L71 40M76 21L85 30M29 77H91M29 72V82M91 72V82") +
    node(60, 55, 6),
  failover: ({ line, detail, trace, node, box, lamp }) =>
    line("M23 48L45 20H80") +
    detail("M80 20H97") +
    trace("M23 48L45 76H77L69 68M77 76L69 84") +
    node(23, 48, 11) +
    box(82, 9, 23, 23, "board") +
    box(82, 64, 23, 23, "top") +
    trace("M88 15L99 26M99 15L88 26", 2) +
    lamp(93, 75, 5),
  redundancy: ({ line, node, box, trace }) =>
    line("M15 48L34 22H86L105 48L86 74H34Z") +
    node(15, 48, 8) +
    node(105, 48, 8) +
    box(39, 10, 42, 24, "side") +
    box(39, 62, 42, 24, "side") +
    trace("M48 22H60M48 74H60M68 22H72M68 74H72"),
  health: ({ side, board, top, trace }) =>
    side("M35 14H85V86H35Z") +
    board("M41 21H79V79H41Z") +
    top("M48 11H54Q60 1 66 11H72V24H48Z") +
    trace("M46 46H53L57 34L63 55L68 46H74M51 67L57 72L69 61", 2.5),
  scale: ({ base, side, trace, node }) =>
    base() +
    side("M29 45H51V67H29ZM69 45H91V67H69ZM49 9H71V31H49Z") +
    trace("M53 36L31 14M31 14V27M31 14H44M67 36L89 14M89 14H76M89 14V27", 2.5) +
    node(40, 56, 6) +
    node(80, 56, 6) +
    node(60, 20, 6),
  snapshot: ({ side, top, board, line, disc, node }) =>
    side("M35 14H100V68H35Z") +
    top("M27 21H92V75H27Z") +
    board("M19 28H84V82H19Z") +
    line("M26 43V35H36M67 35H77V43M26 66V75H36M67 75H77V66") +
    disc(51, 55, 15, "side") +
    node(51, 55, 8),
  incident: ({ base, side, top, detail, trace, lamp }) =>
    base() +
    side("M29 65L34 34A26 26 0 0 1 86 34L91 65Z") +
    top("M25 60H95V70H25Z") +
    detail("M43 37Q45 21 55 20M38 66H82") +
    trace("M60 23V39M25 29L15 24M95 29L105 24M22 44H11M98 44H109") +
    lamp(60, 49, 3),
  maintenance: ({ side, top, board, trace }) =>
    side("M69 42Q61 24 76 15L88 10L82 28L93 36L106 24Q110 47 83 55L44 86L31 74Z") +
    top("M23 15L38 21L43 32L65 54L56 63L34 41L23 36L16 22Z") +
    board("M54 64L66 52L95 78L83 89Z") +
    trace("M67 65L82 79M40 74L49 66", 2.5),
} satisfies Drawings
