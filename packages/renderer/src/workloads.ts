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
  inference: ({ side, detail, lamp, trace }) =>
    side("M32 23L60 9L88 23V65L60 80L32 65Z") +
    detail("M46 31L59 39L46 55L59 55L46 31M59 39L72 47L59 55") +
    lamp(46, 31, 4) +
    lamp(46, 55, 4) +
    lamp(59, 39, 4) +
    lamp(59, 55, 4) +
    lamp(72, 47, 5) +
    trace("M7 45H37L28 36M37 45L28 54M82 45H111L102 36M111 45L102 54"),
  embedding: ({ board, detail, trace, line }) =>
    board("M11 17H44V60H11Z") +
    detail("M18 25H37M18 33H32M18 41H37M18 49H28") +
    trace("M33 67H61L52 58M61 67L52 76") +
    line("M77 13H68V83H77M98 13H107V83H98M87 18V78") +
    trace("M87 25H100M87 40H78M87 55H97M87 70H74", 5),
  dataset: ({ side, top, line, board, trace }) =>
    side("M22 25L40 16H100V69L82 81H22Z") +
    top("M22 25H82V81H22Z") +
    line("M82 25L100 16M87 31L95 27M87 38L95 34M87 45L95 41") +
    board("M29 32H49V50H29ZM55 32H75V50H55ZM29 56H49V74H29ZM55 56H75V74H55Z") +
    trace("M33 44L39 37L45 44M60 38H70M60 44H66M34 62H43M34 68H40M59 68L64 63L71 69", 2),
  training: ({ side, line, lamp, trace }) =>
    side("M36 32L60 20L84 32V62L60 75L36 62Z") +
    line("M47 36L60 44L47 58M47 36L60 55L47 58M60 44L73 50L60 55") +
    lamp(47, 36, 4) +
    lamp(47, 58, 4) +
    lamp(60, 44) +
    lamp(60, 55) +
    lamp(73, 50, 4) +
    trace(
      "M17 44Q21 10 57 8Q87 7 100 31L85 27M100 31L102 15M103 52Q99 86 63 88Q33 89 20 65L35 69M20 65L18 81",
    ),
  prompt: ({ side, board, trace, line }) =>
    side("M19 15H101V66H70L56 80V66H19Z") +
    board("M26 22H94V59H26Z") +
    trace("M36 32L47 41L36 50M55 50H70") +
    line("M80 29V53M76 29H84M76 53H84"),
  context: ({ side, detail, top, trace, lamp }) =>
    side("M10 13H72V50H35L21 62V50H10Z") +
    detail("M18 23H63M18 31H39M18 39H32") +
    top("M46 38H109V72H95V85L78 72H46Z") +
    trace("M63 47H56V63H63M92 47H99V63H92", 2.5) +
    lamp(70, 55, 2) +
    lamp(78, 55, 2) +
    lamp(86, 55, 2),
  tool: ({ side, trace, top, lamp }) =>
    side("M11 17H68V62H43L29 75V62H11Z") +
    trace("M29 29L19 39L29 49M49 29L59 39L49 49M42 26L36 52", 3) +
    top("M72 55Q65 32 89 29L83 43L93 50L106 39Q108 62 85 64L64 85Q55 89 52 79Z") +
    lamp(61, 78, 3),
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
  limiter: ({ line, node, side, trace }) =>
    line("M9 25H45M9 48H45M9 71H45") +
    node(16, 25, 6) +
    node(16, 48, 6) +
    node(16, 71, 6) +
    node(33, 25, 6) +
    node(33, 48, 6) +
    side("M45 13H60V22L76 38H45Z M45 83H60V74L76 58H45Z") +
    trace("M43 48H108L100 40M108 48L100 56") +
    node(83, 48, 6),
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
  scale: ({ box, line, lamp, trace }) =>
    box(14, 35, 26, 47, "side", 2) +
    box(47, 35, 26, 47, "side", 2) +
    box(80, 35, 26, 47, "top", 2) +
    line("M20 43H34M20 50H34M53 43H67M53 50H67M86 43H100M86 50H100") +
    lamp(27, 72) +
    lamp(60, 72) +
    lamp(93, 72) +
    trace("M32 18H88L80 10M88 18L80 26M32 18L40 10M32 18L40 26M11 18H21M99 18H109M104 13V23"),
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
